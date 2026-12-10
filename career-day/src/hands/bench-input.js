import { Group, CanvasTexture, SRGBColorSpace, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, DoubleSide } from 'three';
import { box, cyl } from '../world/kit.js';
import { mountBench } from '../world/department-benches.js';
import { checklist } from './closeup-ui.js';

// 작업대에 인쇄된 글을 바꿀 때 같은 텍스처를 다시 사용한다.
export function print(parent,x,y,z,w,d,lines,bg='#fffaf0',ink='#24394a') {
  const c=document.createElement('canvas'); c.width=640;c.height=Math.max(90,Math.round(640*d/w));
  const ctx=c.getContext('2d'), map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;
  const mesh=new Mesh(new PlaneGeometry(w,d),new MeshBasicMaterial({map}));
  mesh.position.set(x,y,z);mesh.rotation.x=-Math.PI/2;parent.add(mesh);
  function write(rows, background=bg) {
    ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=ink;
    const row=c.height/rows.length;ctx.font='bold '+Math.min(128,row*.77)+'px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
    rows.forEach((v,i)=>ctx.fillText(v,320,(i+.5)*row,612));map.needsUpdate=true;
  }
  write(lines);return write;
}
export function unit(parent,x,y,z) {
  const g=new Group();g.position.set(x,y,z);parent.add(g);return g;
}
// meta = { title, hint, items:[{id,label}] } 를 주면 다른 손 장면과 같은 틀(제목·안내·지금 할 일·진행 동그라미)을 함께 보여 준다.
export function workbench(el,sc,{world,sfx,done},model,meta) {
  const listeners=new AbortController(), targets=[], items=[];
  let list=null;
  if(meta){list=checklist(el,meta);el.querySelector('#cuFallback').innerHTML='<div class="benchControls"></div>';}
  else el.innerHTML='<p class="handsMsg" id="cuMsg" role="status"></p><div class="benchControls"></div>';
  const msg=el.querySelector('#cuMsg'), controls=el.querySelector('.benchControls');
  let errors=0,completed=false,held=null;
  const api={
    done(id){list?.done(id);},
    say(text){msg.textContent=text;msg.classList.remove('bad');},
    wrong(text){errors++;sfx('bad');msg.textContent=text;msg.classList.add('bad');return false;},
    finish(){if(completed)return;completed=true;sfx('good');done(Object.keys(sc.grades)[errors?1:0],{mistakes:errors});},
    button(text,fn){const b=document.createElement('button');b.className='btn ghost';b.textContent=text;controls.append(b);b.onclick=()=>{if(!completed)fn();};return b;},
    area(name,x,y,z,w,d,fn,label){const area={name,x,y,z,w,d,fn,label:label||name};targets.push(area);return area;}, // label: 3D 없는 기기에서 단추에 적는 이름
    drag(g,w,d,drop){items.push({g,w,d,drop,home:g.position.clone()});},
  };
  const surface=document.querySelector('canvas');
  let fallback;
  // 물건을 집으면 놓을 수 있는 자리(누르는 단추가 아닌 칸) 모두에 같은 초록 원을 띄운다 (shared/DESIGN.md §5)
  const rings=[];
  const build=g=>{model(g,api,sc);for(const a of targets){if(a.fn)continue;const r=Math.min(a.w,a.d)*.45;
    const ring=new Mesh(new RingGeometry(r*.82,r,40),new MeshBasicMaterial({color:'#3f9d7d',transparent:true,opacity:.85,side:DoubleSide,depthWrite:false,depthTest:false}));
    ring.rotation.x=-Math.PI/2;ring.position.set(a.x,a.y+.03,a.z);ring.visible=false;ring.renderOrder=3;g.add(ring);rings.push(ring);}return {};};
  const showRings=on=>rings.forEach(r=>{r.visible=on;});
  const handle=world ? mountBench(world,sc.game,build) : null;
  if(!world){
    // 3D 없는 기기: 물건을 고른 다음 놓을 곳을 누른다 (판단은 그대로 남긴다)
    fallback=new Group();model(fallback,api,sc);
    const hintEl=el.querySelector('#cuHint');if(hintEl)hintEl.textContent='3D 화면 대신 아래 버튼으로 해요. 물건을 고른 다음, 놓을 곳을 눌러요.';
    const line=(t)=>{const p=document.createElement('p');p.className='fine benchLine';p.textContent=t;controls.append(p);};
    const picks=[];
    if(items.length&&meta)line('① 옮길 물건');
    for(const item of items){const b=api.button(item.g.name+' 고르기',()=>{if(item.g.userData.fixed||!item.g.visible)return;held=item;picks.forEach(x=>x.classList.toggle('on',x===b));api.say(item.g.name+josa(item.g.name,'을','를')+' 골랐어요. 놓을 곳을 눌러요.');});picks.push(b);item.button=b;}
    if(items.length&&meta)line('② 놓을 곳');
    for(const a of targets)api.button(a.label,()=>{
      if(held){const it=held;held=null;picks.forEach(x=>x.classList.remove('on'));it.drop(a.name);if(it.g.userData.fixed){it.button.disabled=true;it.button.textContent=it.g.name+' ✓';}}
      else if(a.fn)a.fn();else api.say('먼저 옮길 물건을 골라요.');
    });
  }
  // 평행 투영된 작업대 위에서 포인터를 물체 높이의 x,z로 되돌린다.
  function local(e,y){
    const o=world.closeProject(0,y,0),a=world.closeProject(1,y,0),b=world.closeProject(0,y,1);
    const dx=e.clientX-o.x,dy=e.clientY-o.y,ax=a.x-o.x,ay=a.y-o.y,bx=b.x-o.x,by=b.y-o.y,det=ax*by-ay*bx;
    return {x:(dx*by-dy*bx)/det,z:(ax*dy-ay*dx)/det};
  }
  function hit(e,x,y,z,w,d){const p=local(e,y);return Math.abs(p.x-x)<=w/2&&Math.abs(p.z-z)<=d/2;}
  let pressed=null,pointer=null,from=null;
  if(world)for(const type of ['pointerdown','pointermove','pointerup','pointercancel']){
    surface.addEventListener(type,e=>{
      if(completed||(!e.isPrimary)||pointer!==null&&pointer!==e.pointerId)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(type==='pointerdown'){
        pointer=e.pointerId;surface.setPointerCapture(pointer);
        held=items.find(it=>it.g.visible&&!it.g.userData.fixed&&hit(e,it.g.position.x,it.g.position.y,it.g.position.z,it.w,it.d));
        pressed=targets.find(a=>hit(e,a.x,a.y,a.z,a.w,a.d));showRings(!!held);from={x:e.clientX,y:e.clientY};
      }else if(type==='pointermove'&&held){
        const p=local(e,held.home.y);held.g.position.set(p.x,held.home.y+.1,p.z);
      }else if(type==='pointerup'||type==='pointercancel'){
        const a=targets.find(a=>hit(e,a.x,a.y,a.z,a.w,a.d));
        if(held){held.g.position.copy(held.home);if(type==='pointerup'&&a)held.drop(a.name);
          // 누르기만 했거나 초록 원에 못 미쳐 놓았을 때: 말없이 돌아가지 않게 한 줄 알린다 (실수로 세지 않는다)
          else if(type==='pointerup'){const moved=from&&Math.hypot(e.clientX-from.x,e.clientY-from.y)>12;api.say(moved?held.g.name+josa(held.g.name,'은','는')+' 초록 원 안까지 끌어다 놓아요.':held.g.name+josa(held.g.name,'은','는')+' 누른 채로 초록 원까지 끌어요.');}}
        else if(type==='pointerup'&&a&&a===pressed)a.fn?.();
        held=null;pressed=null;pointer=null;showRings(false);
      }
    },{capture:true,signal:listeners.signal});
  }
  return ()=>{listeners.abort();handle?.end();fallback?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});};
}
// 받침이 있으면 a(을·은), 없으면 b(를·는)
const josa=(w,a,b)=>{const c=String(w).trim().slice(-1).charCodeAt(0)-0xac00;return c>=0&&c<11172&&c%28?a:b;};
export function table(g){box(g,0,.25,0,5.9,.5,4.2,'#bb926b');box(g,0,.51,0,5.95,.09,4.25,'#eedfc4');}
export function tray(g,x,z,w,d,color){box(g,x,.6,z,w,.10,d,color);for(const side of [-1,1])box(g,x+side*w/2,.72,z,.07,.23,d,color);box(g,x,.72,z-d/2,w,.23,.07,color);}
export function seal(g,x,y,z){cyl(g,x,y,z,.17,.10,'#dd794c');}

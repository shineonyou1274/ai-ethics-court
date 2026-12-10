// Place each label next to its own workbench, with a short line back to it.
// A label never covers another bench, another label, or the strips reserved for the clock and
// the buttons. When the scene is small it may lean on its own bench or on a person rather than drift away.
export function layoutLabels(container,list,obstacles,active,onTravel,{task='',reserved=[],people=[]}={}){
 const width=container.clientWidth,height=container.clientHeight;if(!width||!height)return;
 const key=active+'|'+task;
 if(container.dataset.active!==key||container.children.length!==list.length){
  container.replaceChildren();container.dataset.active=key;
  for(const s of list){
   const b=document.createElement('button');b.className='station-pin'+(s.id===active?' current':'');b.dataset.station=s.id;
   const name=document.createElement('span');name.className='pin-place';name.textContent=(s.id===active?'📍 ':'')+s.name;b.append(name);
   if(s.id===active&&task){const call=document.createElement('span');call.className='station-call';call.textContent=task;b.append(call)}
   b.onclick=()=>onTravel(s.id);container.append(b);
  }
 }
 const occupied=reserved.map(r=>({...r}));
 const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
 // The station with today's call chooses first, so it gets the spot closest to its bench.
 const order=list.map((s,i)=>i).sort((a,b)=>(list[b].id===active)-(list[a].id===active));
 for(const i of order){
  const s=list[i],own=obstacles[i],others=obstacles.filter((_,k)=>k!==i);
  const b=container.querySelector(`[data-station="${s.id}"]`),w=b.offsetWidth,h=b.offsetHeight,area=Math.max(1,w*h);
  const target={x:s.x-w/2,y:s.y-h-10};let best=null;
  // Search only around the bench: enough to find a free spot, cheap enough for slow tablets.
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),x0=clamp(Math.round(target.x)-160,4,Math.max(4,width-w-4)),x1=Math.min(width-w-4,x0+320),y0=clamp(Math.round(target.y)-140,4,Math.max(4,height-h-4)),y1=Math.min(height-h-4,y0+280);
  for(let y=y0;y<=y1;y+=4)for(let x=x0;x<=x1;x+=4){
   const r={x,y,w,h};let hard=0;for(const o of occupied)hard+=overlap(r,o);for(const o of others)hard+=overlap(r,o);
   let soft=own?overlap(r,own)/area*30:0;for(const o of people)soft+=overlap(r,o)/area*70;
   const score=hard*10000+soft+Math.hypot(x-target.x,y-target.y);
   if(!best||score<best.score)best={...r,score};
  }
  if(!best)best={x:4,y:4,w,h};
  b.style.left=best.x+'px';b.style.top=best.y+'px';
  const cx=Math.max(best.x+8,Math.min(best.x+w-8,s.x)),cy=best.y+h,dx=s.x-cx,dy=s.y-cy;
  b.style.setProperty('--lead-x',(cx-best.x)+'px');
  b.style.setProperty('--lead-length',(dy>2?Math.hypot(dx,dy):0)+'px');b.style.setProperty('--lead-angle',Math.atan2(dy,dx)+'rad');
  occupied.push({x:best.x-3,y:best.y-3,w:w+6,h:h+6});
 }
}

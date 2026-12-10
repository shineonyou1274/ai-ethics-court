// 방송국 하루를 실제 입력(터치·마우스·글자 입력)만으로 처음부터 기록 보내기까지 해 보는 검사예요.
//   python3 -m http.server 8821   (저장소 맨 위에서)
//   node broadcast-day/tests/day-browser.cjs        BROADCAST_DEVICE=phone|se|small|desktop|flat 로 하나만 고를 수 있어요.
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const url=process.env.BROADCAST_URL||'http://127.0.0.1:8821/broadcast-day/dist/';
const review=process.env.BROADCAST_REVIEW||path.resolve(__dirname,'../review');
async function run(browser,name,w,h){
 const touch=name!=='desktop',messy=name==='se',shots=path.join(review,name);mkdirSync(shots,{recursive:true});
 const video=process.env.BROADCAST_VIDEO?{recordVideo:{dir:process.env.BROADCAST_VIDEO,size:{width:w,height:h}}}:{};
 const ctx=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,reducedMotion:touch?'no-preference':'reduce',...video});
 if(name==='flat')await ctx.addInitScript(()=>{const real=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...rest){return /webgl/.test(type)?null:real.call(this,type,...rest)}});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 p.on('console',m=>{if(m.type()==='error'&&!(name==='flat'&&/WebGL/.test(m.text())))errors.push(m.text())});
 p.on('request',r=>{if(!r.url().startsWith(new URL(url).origin))errors.push('바깥 요청 '+r.url())});
 const c=await ctx.newCDPSession(p);p.setDefaultTimeout(9000);
 const shot=async tag=>{assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'가로로 밀리지 않아요');await p.screenshot({path:path.join(shots,tag+'.png')})};
 const press=async b=>{if(touch)await b.tap();else await b.click()};
 const button=name=>p.getByRole('button',{name,exact:true});
 // 주 버튼은 스크롤하지 않아도 보이고, 다른 것에 가려지지 않아요.
 const exposed=async locator=>assert.ok(await locator.evaluate(b=>{const r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),'버튼이 스크롤 없이 보여요');
 const message=()=>p.locator('#feedback').innerText();
 const taskLine=()=>p.locator('#task').innerText();
 const mode=()=>p.evaluate(()=>document.body.dataset.mode);
 const inStage=async sel=>assert.ok(await p.evaluate(sel=>{const s=document.querySelector('#stage').getBoundingClientRect();return [...document.querySelectorAll(sel)].every(n=>{const r=n.getBoundingClientRect();return !r.width||(r.left>=s.left-.5&&r.right<=s.right+.5)})},sel),sel+' 이 3D 칸 밖으로 잘리지 않아요');
 // "나" 표시가 장소 표시를 덮지 않아요.
 const tagClear=async()=>assert.ok(await p.evaluate(()=>{const t=document.querySelector('.name-tag').getBoundingClientRect();return [...document.querySelectorAll('.pin')].every(n=>{const r=n.getBoundingClientRect(),top=r.top+10,bottom=r.bottom-10;return t.right<=r.left+1||t.left>=r.right-1||t.bottom<=top+1||t.top>=bottom-1})}),'"나" 표시와 장소 표시가 겹치지 않아요');
 const studio=await import('../dist/studio.mjs'),T=await import('../dist/vendor/three.module.min.js');
 async function stroke(a,b=a,steps=1,arc=null){
  const stage=p.locator('#stage'),box=await stage.boundingBox(),inset=+await stage.getAttribute('data-inset');
  const cam=new T.PerspectiveCamera(34,1,.1,90);studio.frameBench(cam,box.width,box.height,inset); // 앱과 같은 함수로 카메라를 맞춰요
  const px=([x,y,z=0])=>{const v=new T.Vector3(x,y,z).project(cam);return {x:box.x+(1+v.x)*box.width/2,y:box.y+(1-v.y)*box.height/2}};
  const start=px(a),end=px(b);
  const dispatch=(type,pt)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,radiusX:4,radiusY:4,id:1}]:[]});
  if(touch)await dispatch('touchStart',start);else{await p.mouse.move(start.x,start.y);await p.mouse.down()}
  for(let n=1;n<=steps;n++){const pt=arc?px(arc(n/steps)):{x:start.x+(end.x-start.x)*n/steps,y:start.y+(end.y-start.y)*n/steps};if(touch)await dispatch('touchMove',pt);else await p.mouse.move(pt.x,pt.y);if(steps>2)await p.waitForTimeout(19)}
  if(touch)await dispatch('touchEnd');else await p.mouse.up();
 }
 try{
 await p.goto(url);await button('명찰 달고 출근하기').waitFor();
 assert.deepEqual(await p.evaluate(async()=>{await document.fonts.ready;return ['Jua','Gowun Dodum'].map(f=>document.fonts.check('16px "'+f+'"'))}),[true,true],'글꼴을 앱 안에서 불러와요');
 assert.equal(await p.locator('#status').innerText(),'방송연출가 · 08:50');assert.equal(await p.locator('#title').innerText(),'방송연출가의 하루');
 assert.equal(await p.locator('#flatNote').isVisible(),name==='flat');
 // 자료 안내의 바깥 링크는 모두 새 창으로 열려요.
 await p.waitForTimeout(500);await press(button('자료와 체험 안내'));await p.locator('#sources[open]').waitFor();assert.deepEqual([...new Set(await p.locator('#sources a').evaluateAll(a=>a.map(n=>n.target+' '+n.rel)))],['_blank noopener']);assert.equal(await p.locator('#sources a').count(),4);
 await exposed(p.locator('#sources').getByRole('button',{name:'돌아가기'}));await shot('01b-info');await press(p.locator('#sources').getByRole('button',{name:'돌아가기'}));
 // ♪ 로 소리를 모두 끄고, 고른 것을 기억해요.
 const mute=p.locator('#mute');assert.deepEqual(await mute.evaluate(b=>[b.offsetWidth,b.offsetHeight]),[44,44]);assert.equal(await mute.getAttribute('aria-pressed'),'false');
 await press(mute);assert.equal(await mute.getAttribute('aria-pressed'),'true');await p.reload();await button('명찰 달고 출근하기').waitFor();assert.equal(await mute.getAttribute('aria-pressed'),'true','소리 끔을 기억해요');
 if(!messy){await press(mute);assert.equal(await mute.getAttribute('aria-pressed'),'false')}
 await exposed(button('명찰 달고 출근하기'));await shot('01-badge');await press(button('명찰 달고 출근하기'));
 await exposed(button('헤드셋과 큐시트 챙기기'));await press(button('헤드셋과 큐시트 챙기기'));await shot('02-floor');
 let postponed=false;const later=button('이 일은 나중에 하기 · 10분 밀림');
 for(const i of (messy?[0,1,2,3,4,5,1,6,7,8,9]:[0,1,2,3,4,5,6,7,8,9])){
  if(messy&&i===6){assert.match(await message(),/다시 연락/);assert.equal(await p.locator('#delay').innerText(),'22분 밀림')}
  const go=p.locator('#actions .wd-btn').first();assert.match(await go.innerText(),/로 걸어가기$|에서 일 시작하기$/);await exposed(go);await tagClear();
  if(i===1&&!postponed){assert.ok((await p.locator('.route .dash').getAttribute('points')).split(' ').length>=2);await shot('02b-route')}
  await press(go);await p.waitForFunction(()=>['work','choice'].includes(document.body.dataset.mode));
  if(await mode()==='work'){await inStage('.object-tag');assert.match(await taskLine(),/\d/);
   // 미루기는 보조 버튼이고, 주 버튼 자리(#actions)에 혼자 있지 않아요.
   assert.equal(await later.count(),i===7||(messy&&postponed&&i===1)?0:1);assert.equal(await p.locator('#actions').getByRole('button',{name:/나중에/}).count(),0);
   if(await later.count())assert.ok(await later.evaluate(b=>b.classList.contains('ghost')))}
  if(i===1&&messy&&!postponed){postponed=true;await later.scrollIntoViewIfNeeded();await press(later);assert.equal(await p.locator('#delay').innerText(),'10분 밀림');continue}
  if(i===1){await shot('03-camera-before');const check=button('촬영 화면 확인');
   if(messy){await stroke([-2.18,-.72],[-1.48,-.72],8);assert.match(await message(),/머리가 잘려/);await p.waitForTimeout(300)}
   await stroke([-2.18,-.72],[messy?-3.09:-3.62,-.72],18);
   const arc=f=>[2.02+.81*Math.sin(-1.34+1.34*f),-1.26+.81*Math.cos(-1.34+1.34*f)];
   await stroke(arc(0),arc(1),18,arc);assert.equal(await taskLine(),'구도와 초점 맞추기 2 / 2');await exposed(check);await press(check);assert.match(await message(),/또렷/);await shot('04-camera-after')}
  else if(i===2){await shot('05-mix-before');const listen=button('소리 듣기');await exposed(listen);await press(listen);if(messy)assert.match(await message(),/소리가 꺼져 있어요/);
   for(const [x,v,target] of [[-2.65,.18,.62],[0,.15,.62],[2.65,.84,.18]]){await stroke([x,-1.5+v*2.6,.17],[x,-1.5+target*2.6],17)}
   assert.match(await message(),/두 목소리/);await shot('06-mix-after')}
  else if(i===7){await shot('07-switch-before');
   if(messy){ // 큐 전에 TAKE를 누르면 까닭을 읽을 수 있게 알림이 남아 있어요
    await stroke([2.64,-.44,.23]);assert.match(await message(),/아직 큐 전/);await p.waitForTimeout(1800);assert.match(await message(),/아직 큐 전/,'1.8초 뒤에도 알림이 그대로예요')}
   for(let n=0;n<4;n++){await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('지금 큐'));if(messy&&n===0){await p.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('기다렸어요'));await stroke([2.64,-.44,.23]);assert.match(await message(),/큐시트/)}if(n<3){await stroke([-3.02+1.63*n,-.91,.23]);await stroke([2.64,-.44,.23])}else await stroke([2.64,-1.98,.23])}
   assert.match(await message(),/이름/);await shot('07b-switch-after')}
  else if(i===8){await shot('09-edit-before');assert.equal(await p.locator('#actions button').count(),0,'편집 장면에서 미루기가 혼자 주 버튼이 되지 않아요');
   if(messy){await stroke([-2.9,-2.14,.22]);assert.match(await message(),/먼저/)}
   for(const [x,target] of [[.40,-2.87],[2.62,-.82],[-2.25,2.05]])await stroke([x,1.16,.22],[target,-.45],15);
   // 칼을 눌렀다 떼기만 하면 자른 것으로 치지 않아요(밀림도 없어요).
   const before=await p.locator('#delay').innerText();await stroke([-2.95,-2.03,.34]);assert.match(await message(),/아직 자르지 않았어요/);assert.doesNotMatch(await message(),/밀림/);assert.equal(await p.locator('#delay').innerText(),before);
   await stroke([-2.95,-2.03,.34],[-2.8,-2.0],3);assert.match(await message(),/아직 자르지 않았어요/);assert.equal(await p.locator('#delay').innerText(),before);
   // 알림 두 줄이 작은 폰에서도 잘리지 않아요.
   assert.ok(await p.locator('#feedback').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight),'알림이 화면 안에 다 보여요');
   if(messy){await stroke([-2.95,-2.03,.34],[1.8,-1.89],12);assert.match(await message(),/넘겨요/);assert.ok(await p.locator('#feedback').evaluate(n=>n.getBoundingClientRect().bottom<=innerHeight))}
   await stroke([-2.95,-2.03,.34],[0,-1.89],18);assert.match(await message(),/빈 6초/);await shot('10-edit-after')}
  else{assert.equal(await mode(),'choice');const cards=p.locator('.choice');
   assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('.choice')].map(b=>getComputedStyle(b).backgroundColor)).size),1,'보기 가운데 하나만 짙게 칠하지 않아요');
   for(let k=0;k<await cards.count();k++)await exposed(cards.nth(k));if(i===5)await shot('choice');
   await press(cards.nth(messy&&i===0?1:messy&&i===5?2:messy&&(i===4||i===6)?1:0))}
  const next=button(i===9?'퇴근하기':'다음 장면으로');await next.waitFor();await exposed(next);
  if([1,2,7,8].includes(i)){assert.equal(await p.locator('#feedback').evaluate(n=>n.classList.contains('good')&&n.getBoundingClientRect().bottom<=innerHeight),true,'마친 알림이 화면 안에 다 보여요');assert.equal(await p.locator('#actions .wd-btn').count(),1,'주 버튼은 하나')}
  await press(next);
 }
 if(await p.locator('#title').innerText()==='마감할 시간이에요'){assert.ok(messy);await press(p.locator('.choice').nth(1))}
 await p.locator('.payBig').waitFor();assert.equal(await p.locator('#title').innerText(),'오늘의 일당 명세서');
 assert.match(await p.locator('#panel').innerText(),/커리어넷 방송연출가 직업정보/);assert.doesNotMatch(await p.locator('body').innerText(),/방송 PD/);
 assert.deepEqual(await p.locator('#panel a').evaluateAll(a=>a.map(n=>n.target+' '+n.rel)),['_blank noopener']);
 await shot('11-pay');await exposed(button('퇴근길, 오늘을 돌아보기'));await press(button('퇴근길, 오늘을 돌아보기'));
 assert.match(await p.locator('#eyebrow').innerText(),/퇴근길의 나/);const cards=p.locator('.wd-moment');assert.equal(await cards.count(),6);
 await press(cards.nth(1));assert.match(await cards.nth(1).innerText(),/^💛/);await press(cards.nth(1));assert.doesNotMatch(await cards.nth(1).innerText(),/💛/);
 await press(cards.nth(1));await press(cards.nth(3));assert.match(await cards.nth(3).innerText(),/^🪨/);
 await shot('12-reflect');await exposed(button('출근 기록에 남기기'));await press(button('출근 기록에 남기기'));
 assert.equal(await p.locator('#title').innerText(),'📒 출근 기록에 남겼어요');assert.match(await p.locator('#panel').innerText(),messy?/동료/:/손 신호/);
 assert.equal(await p.getByText('← 다른 일터 고르기').count(),1);await shot('13-saved');
 await press(button('선생님께 출근 기록 보내기'));const dialog=p.locator('dialog.send-records');await dialog.waitFor();
 assert.match(await dialog.innerText(),/방송연출가 ·/);
 await dialog.locator('#sendName').click();await p.keyboard.type('7번');await press(dialog.getByRole('button',{name:'코드 만들기'}));
 assert.match(await dialog.locator('#recordCode').inputValue(),/^WD1\./);assert.match(await dialog.innerText(),/이 코드는 선생님께만 보내요\. 친구들이 보는 곳에는 올리지 않아요\./);
 await exposed(dialog.getByRole('button',{name:'돌아가기'}));await shot('15-send-code');await press(dialog.getByRole('button',{name:'돌아가기'}));
 await press(button('같은 직업 다시 하기'));await button('내 기록이에요').waitFor();
 assert.equal(await p.locator('#title').innerText(),'누구의 기록인가요?');assert.equal(await button('명찰 달고 출근하기').count(),0);assert.equal(await p.locator('#records').isVisible(),false);await shot('16-who');
 await press(button('내 기록이에요'));await button('명찰 달고 출근하기').waitFor();assert.equal(await p.locator('#records').isVisible(),true);
 assert.deepEqual(errors,[]);
 const file=p.video();await ctx.close();console.log(name,'PASS',file?await file.path():'');
 }catch(e){console.error(name,errors,await p.locator('#panel').innerText().catch(()=>''));await p.screenshot({path:path.join(shots,'failure.png')}).catch(()=>{});await ctx.close();throw e}
}
(async()=>{const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});try{for(const [n,w,h] of [['phone',390,844],['se',375,667],['small',320,568],['desktop',1280,800],['flat',390,844]])if(!process.env.BROADCAST_DEVICE||process.env.BROADCAST_DEVICE===n)await run(browser,n,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

// 박물관 하루를 실제 입력(터치·마우스·글자 입력)만으로 처음부터 기록 보내기까지 해 보는 검사예요.
//   python3 -m http.server 8821   (저장소 맨 위에서)
//   node museum-day/tests/day-browser.cjs        MUSEUM_DEVICE=phone|se|small|desktop|flat 로 하나만 고를 수 있어요.
const {chromium}=require('playwright');
const {mkdirSync}=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const url=process.env.MUSEUM_URL||'http://127.0.0.1:8821/museum-day/dist/';
const review=process.env.MUSEUM_REVIEW||path.resolve(__dirname,'../review');
async function run(browser,name,w,h){
 const touch=name!=='desktop',messy=name==='se',shots=path.join(review,name);mkdirSync(shots,{recursive:true});
 const video=process.env.MUSEUM_VIDEO?{recordVideo:{dir:process.env.MUSEUM_VIDEO,size:{width:w,height:h}}}:{};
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
 assert.equal(await p.locator('#status').innerText(),'학예사 · 08:50');assert.equal(await p.locator('#pay').innerText(),'🪙 0원');
 assert.equal(await p.locator('#flatNote').isVisible(),name==='flat');if(name==='flat')assert.equal(await p.locator('#flatNote').innerText(),'3D 화면 대신 그림과 버튼으로 해요');
 assert.equal(await p.locator('#hub').isVisible(),true);assert.equal(await p.locator('#records').isVisible(),false);
 await exposed(button('명찰 달고 출근하기'));await shot('01-badge');await press(button('명찰 달고 출근하기'));
 await exposed(button('대장과 상자 챙기기'));await press(button('대장과 상자 챙기기'));await shot('02-floor');
 assert.equal(await p.locator('#hub').isVisible(),false,'하루 중간에는 허브 링크를 두지 않아요');
 for(let i=0;i<10;i++){
  const go=p.locator('#actions .wd-btn').first();assert.match(await go.innerText(),/로 걸어가기$|에서 일 시작하기$/);await exposed(go);await tagClear();if(i===1){assert.ok((await p.locator('.route .dash').getAttribute('points')).split(' ').length>=2,'다음 방까지 가는 길이 보여요');await shot('02b-route')}
  await press(go);await p.waitForFunction(()=>['work','choice'].includes(document.body.dataset.mode));
  if(await mode()==='work'){await inStage('.object-tag');assert.match(await taskLine(),/\d/)}
  if(i===1){await shot('03-carry-before');if(messy){await stroke([-1,-.6]);assert.match(await message(),/맨손/);assert.match(await message(),/2분 밀림/);assert.equal(await p.locator('#delay').innerText(),'2분 밀림')}
   await stroke([-3.46,1.46,1.5]);if(messy){await stroke([.70,.37,.15]);assert.match(await message(),/손잡이/)}
   await stroke([-1,-.9],[2.4,-.9],18);await shot('04-carry-after')}
  else if(i===2){await shot('05-brush-before');if(messy){await stroke([-3.28,-1.21,1]);assert.match(await message(),/쇠솔/)}
   await stroke([-3.28,1.24,1]);if(messy){await stroke([-1.35,.12],[3.2,.12],1);assert.match(await message(),/너무 빨라/)}
   for(let sweep=0;sweep<4;sweep++){for(const y of [-.85,-.23,.46,1.01]){await stroke([-1.55,y],[3.66,y],32)}if(sweep===0){assert.match(await taskLine(),/흙 털기 \d+%/);await shot('brush-progress')}if((await taskLine()).includes('100%'))break}
   assert.match(await taskLine(),/100%/);await shot('06-brush-after')}
  else if(i===5){await shot('07-fit-before');
   if(messy){await stroke([-1.5,-.78]);assert.match(await message(),/기준/)}
   const angles=[-.32,1.55,3.88,Math.PI*2-.32],homes=[[-3.15,.92],[-1.5,-.78],[-3.51,-.98]];
   for(let j=0;j<3;j++){const a=homes[j],mid=(angles[j]+angles[j+1])/2;
    if(messy&&j===0){await stroke(a,[.2,1.9],10);assert.match(await message(),/방향/)}
    for(let k=0;k<(j===1?2:1);k++)await stroke(a);
    await stroke(a,[1.65+.87*Math.cos(mid),.12+.87*Math.sin(mid)],20);
    assert.match(await message(),/딸깍/);assert.equal(await taskLine(),'뚜껑 조각 맞추기 '+(j+1)+' / 3')}await shot('08-fit-after')}
  else if(i===8){await shot('09-case-before');if(messy){await stroke([-2.05,-1.18]);assert.match(await message(),/경보/)}
   await stroke([3.25,1.22,.15]);
   if(messy){await stroke([2.82,-1.18]);assert.match(await message(),/바래요/)}
   for(const [x,a] of [[-2.05,1.4],[2.05,1.45]]){const arc=f=>[x+.82*Math.sin(a*(1-f)),-1.18+.82*Math.cos(a*(1-f))];await stroke(arc(0),arc(1),20,arc)}
   assert.match(await message(),/안정/);await shot('10-case-after')}
  else{assert.equal(await mode(),'choice');const cards=p.locator('.choice');assert.ok(await cards.count()>=1);
   assert.equal(await p.evaluate(()=>new Set([...document.querySelectorAll('.choice')].map(b=>getComputedStyle(b).backgroundColor)).size),1,'보기 가운데 하나만 짙게 칠하지 않아요');
   for(let k=0;k<await cards.count();k++)await exposed(cards.nth(k));if(i===3)await shot('choice');
   await press(cards.nth(messy&&i===7?2:messy&&i===4?1:0));if(messy&&i===7)assert.match(await message(),/10분 밀림/)}
  const next=button(i===9?'퇴근하기':'다음 장면으로');await next.waitFor();await exposed(next);
  if([1,2,5,8].includes(i)){assert.equal(await p.locator('#feedback').evaluate(n=>n.classList.contains('good')&&n.getBoundingClientRect().bottom<=innerHeight),true,'마친 알림이 화면 안에 다 보여요');assert.equal(await p.locator('#actions .wd-btn').count(),1,'주 버튼은 하나')}
  if(messy&&i===2){ // 다음 버튼을 빠르게 두 번 눌러도 보내기 창이 지도 위에 뜨지 않아요
   const r=await next.boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(300);
   assert.equal(await p.locator('dialog[open]').count(),0);assert.equal(await mode(),'map')}
  else await press(next);
 }
 if(await p.locator('#title').innerText()==='마감할 시간이에요'){assert.ok(messy);await press(p.locator('.choice').nth(1))}
 await p.locator('.payBig').waitFor();assert.equal(await p.locator('#title').innerText(),'오늘의 일당 명세서');
 assert.match(await p.locator('.payBig').innerText(),/^🪙 [\d,]+원/);assert.match(await p.locator('#panel').innerText(),/이 일당은 어떻게 나왔을까\?/);assert.match(await p.locator('#panel').innerText(),/쉬는 시간/);
 assert.deepEqual(await p.locator('#panel a').evaluateAll(a=>a.map(n=>n.target+' '+n.rel)),['_blank noopener']);
 await shot('11-pay');await exposed(button('퇴근길, 오늘을 돌아보기'));await press(button('퇴근길, 오늘을 돌아보기'));
 // 돌아보기: 한 화면에서 카드를 눌러 💛, 🪨. 다시 누르면 풀려요.
 assert.match(await p.locator('#eyebrow').innerText(),/퇴근길의 나/);const cards=p.locator('.wd-moment');assert.equal(await cards.count(),6);
 await press(cards.nth(1));assert.match(await cards.nth(1).innerText(),/^💛/);await press(cards.nth(1));assert.doesNotMatch(await cards.nth(1).innerText(),/💛/);
 await press(cards.nth(1));await press(cards.nth(3));assert.match(await cards.nth(3).innerText(),/^🪨/);assert.equal(await p.locator('.wd-moment.like').count(),1);assert.equal(await p.locator('.wd-moment.hard').count(),1);
 await shot('12-reflect');await press(button('출근 기록에 남기기'));
 assert.equal(await p.locator('#title').innerText(),'📒 출근 기록에 남겼어요');assert.match(await p.locator('#panel').innerText(),messy?/사진/:/함께/);
 assert.equal(await p.getByText('← 다른 일터 고르기').count(),1);assert.equal(await p.locator('#hub').isVisible(),true);await shot('13-saved');
 await press(button('선생님께 출근 기록 보내기'));const dialog=p.locator('dialog.send-records');await dialog.waitFor();await shot('14-send');
 await dialog.locator('#sendName').click();await p.keyboard.type('7번');await press(dialog.getByRole('button',{name:'코드 만들기'}));
 assert.match(await dialog.locator('#recordCode').inputValue(),/^WD1\./);assert.match(await dialog.innerText(),/이 코드는 선생님께만 보내요\. 친구들이 보는 곳에는 올리지 않아요\./);
 await exposed(dialog.getByRole('button',{name:'돌아가기'}));await shot('15-send-code');await press(dialog.getByRole('button',{name:'돌아가기'}));assert.equal(await p.locator('dialog[open]').count(),0);
 // 다시 열면: 앞사람 기록이 있으니 "누구의 기록인가요?"를 먼저 물어요.
 await press(button('같은 직업 다시 하기'));await button('내 기록이에요').waitFor();
 assert.equal(await p.locator('#title').innerText(),'누구의 기록인가요?');assert.equal(await button('명찰 달고 출근하기').count(),0);await shot('16-who');
 await press(button('새로 출근하는 사람이에요'));await button('명찰 달고 출근하기').waitFor();assert.equal(await p.locator('#records').isVisible(),false,'새 사람에게는 앞사람 기록을 보내는 길이 없어요');
 // 하루 중간에 새로 고쳐도 이어 할 수 있어요.
 await press(button('명찰 달고 출근하기'));await press(button('대장과 상자 챙기기'));await press(button('사무실에서 일 시작하기'));await press(p.locator('.choice').first());await press(button('다음 장면으로'));await button('수장고로 걸어가기').waitFor();
 await p.reload();await press(button('09:30부터 이어 하기'));await button('수장고로 걸어가기').waitFor();assert.match(await p.locator('#eyebrow').innerText(),/2 \/ 10/);
 assert.deepEqual(errors,[]);
 const file=p.video();await ctx.close();console.log(name,'PASS',file?await file.path():'');
 }catch(e){console.error(name,errors,await p.locator('#panel').innerText().catch(()=>''));await p.screenshot({path:path.join(shots,'failure.png')}).catch(()=>{});await ctx.close();throw e}
}
(async()=>{const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});try{for(const [n,w,h] of [['phone',390,844],['se',375,667],['small',320,568],['desktop',1280,800],['flat',390,844]])if(!process.env.MUSEUM_DEVICE||process.env.MUSEUM_DEVICE===n)await run(browser,n,w,h)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

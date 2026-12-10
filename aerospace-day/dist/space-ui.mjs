import {SpaceWork} from './space-model.mjs';
import {todoNow} from './ui.mjs';
// A self-contained ground simulator. No real flight/suit operating instructions.
export async function mountSpace({stage,panel,flat=false,canSwitch=true,step=0,baseDelay=0,getDelay=()=>baseDelay,onBoltMistake=()=>0,onComplete,checkSession,work:providedWork=null,mode='full',onExit=null,onModeChange=()=>{}}){
 const work=providedWork||new SpaceWork();if(mode==='prepare')work.phase='suit';if(mode==='assembly')work.phase='inspect';if(mode==='cockpit')work.phase=work.results.length?'result':'design';let disposed=false,view=null,canvas=null,ctx=null,raf=0,last=performance.now(),cwristn=null,turnDrag=null,joystickId=null,input={x:0,y:0,throttle:0,brake:false},pulseUntil=0,needsDraw=true;
 const surface=document.createElement('div');surface.className='space-surface';stage.append(surface);
 const statusNames={docked:'범위 안에 멈춤',fast:'너무 빨리 다가감',offset:'중심에서 벗어남',fuel:'연료를 다 씀',timeout:'시험 시간이 끝남',stopped:'멈추고 기록함'};
 const $=id=>document.getElementById(id);const btn=(id,label)=>`<button class="wd-btn" id="${id}">${label}</button>`;
 async function setFlat(next){
  // Load first: the current scene remains painted while the module is in flight.
  let createView=null;if(!next)try{createView=(await import('./space-world.mjs')).createSpaceView}catch{next=true}
  if(disposed)return;flat=next;view?.dispose();view=null;surface.replaceChildren();canvas=document.createElement('canvas');canvas.id='spaceCanvas';canvas.setAttribute('aria-label','시험 준비, 도킹 장치 모형과 조종석');surface.append(canvas);ctx=null;
  if(!flat)try{view=createView(canvas)}catch{flat=true;canvas.replaceWith(canvas=document.createElement('canvas'));canvas.id='spaceCanvas';surface.append(canvas)}
  if(flat)ctx=canvas.getContext('2d');onModeChange(flat);render();
 }

 function point(id){if(view)return view.gearPoint(id);const b=canvas.getBoundingClientRect();return {x:b.width*({workwear:.43,badge:.55,wrist:.66}[id]),y:b.height*({workwear:.48,badge:.45,wrist:.57}[id])}}
 function boltPoint(id){if(view)return view.boltPoint(id);const b=canvas.getBoundingClientRect();const a=id*Math.PI/3,r=Math.min(b.width,b.height)*.3;return {x:b.width/2+Math.sin(a)*r,y:b.height/2-Math.cos(a)*r}}
 function flatDraw(){if(!ctx)return;const b=canvas.getBoundingClientRect(),w=b.width,h=b.height;canvas.width=w*devicePixelRatio;canvas.height=h*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);ctx.fillStyle=['flight','result'].includes(work.phase)?'#14223b':'#dce5e6';ctx.fillRect(0,0,w,h);
  if(work.phase==='suit'){ctx.fillStyle=work.gear.has('workwear')?'#7e9fba':'#fffdf8';ctx.fillRect(w*.4,h*.35,w*.2,h*.36);ctx.beginPath();ctx.arc(w*.5,h*.25,h*.12,0,Math.PI*2);ctx.fillStyle='#e3b98d';ctx.fill();for(const x of [.34,.66]){ctx.fillStyle='#e3b98d';ctx.fillRect(w*x-8,h*.53,16,22)}if(work.gear.has('badge')){ctx.fillStyle='#fffdf8';ctx.fillRect(w*.52,h*.4,18,25)}if(work.gear.has('wrist')){ctx.strokeStyle='#63a68d';ctx.lineWidth=6;ctx.strokeRect(w*.66-9,h*.56,18,6)}}
  else if(work.phase==='inspect'){ctx.strokeStyle='#90a9b6';ctx.lineWidth=12;ctx.beginPath();ctx.arc(w/2,h/2,Math.min(w,h)*.3,0,Math.PI*2);ctx.stroke();for(let i=0;i<6;i++){const p=boltPoint(i),done=work.turns[i]>=180;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(.3-work.turns[i]*Math.PI/180);ctx.strokeStyle=done?'#3f806b':'#df8552';ctx.lineWidth=done?2:8;ctx.strokeRect(-14,-14,28,28);ctx.fillStyle='#50657b';ctx.fillRect(-11,-11,22,22);ctx.restore()}}
  else if(work.phase==='design'){ctx.fillStyle='#5965ac';ctx.fillRect(w*.2,h*.45,w*.6,12);ctx.fillStyle='#f4f0e7';ctx.beginPath();ctx.moveTo(w*.5,h*.12);ctx.lineTo(w*.62,h*.67);ctx.lineTo(w*.38,h*.67);ctx.closePath();ctx.fill();ctx.fillStyle='#e0b754';ctx.fillRect(w*.43,h*.65,w*.14,10+work.config.power*4)}
  else{const t=work.trial,r=Math.min(h*.42,h*2/Math.max(2,t.distance));ctx.strokeStyle='#83cbb9';ctx.lineWidth=5;ctx.beginPath();ctx.arc(w/2-t.x*16,h/2+t.y*16,r,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#e7edf3';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w/2-14,h/2);ctx.lineTo(w/2+14,h/2);ctx.moveTo(w/2,h/2-14);ctx.lineTo(w/2,h/2+14);ctx.stroke();ctx.fillStyle='#526277';ctx.fillRect(0,h-20,w,20)}
 }
 function bindGear(button){
  const id=button.dataset.gear;
  button.onclick=()=>{if(work.gear.has(id))return;cwristn=id;syncSuit();overlays()};
  let start,ghost;
  button.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   if(work.gear.has(id))return;cwristn=id;syncSuit();overlays();start={x:e.clientX,y:e.clientY};button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{
   if(!start||!e.isPrimary)return;
   if(!ghost&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<6)return;
   if(!ghost){ghost=document.createElement('span');ghost.className='gear-in-hand';ghost.textContent=({workwear:'🧥',badge:'🪪',wrist:'⌚'})[id];surface.append(ghost)}
   ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  };
  button.onpointerup=e=>{
   if(!start)return;start=null;if(!ghost)return;
   ghost.remove();ghost=null;const target=surface.querySelector('.gear-target')?.getBoundingClientRect();
   if(target&&Math.hypot(e.clientX-target.x-target.width/2,e.clientY-target.y-target.height/2)<=38&&checkSession()){work.equip(id);cwristn=null;syncSuit();redraw()}
   else $('spaceHint').textContent='사람에게 나타난 ＋ 자리에 놓아요.';
  };
  button.onpointercancel=()=>{start=null;ghost?.remove();ghost=null};
 }
 function overlays(){surface.querySelectorAll('.space-target').forEach(x=>x.remove());if(work.phase==='suit'&&cwristn){const p=point(cwristn),b=document.createElement('button');b.className='space-target gear-target';b.textContent='＋';b.setAttribute('aria-label','고른 장비를 놓을 자리');b.style.left=p.x+'px';b.style.top=p.y+'px';b.onclick=()=>{if(checkSession()&&work.equip(cwristn)){cwristn=null;syncSuit();redraw()}};surface.append(b)}if(work.phase==='inspect')for(let id=0;id<6;id++){const p=boltPoint(id),b=document.createElement('button');b.className='space-target bolt-target';b.dataset.bolt=id;b.textContent=id+1;b.setAttribute('aria-label',`${id+1}번 볼트를 둥글게 끌어 조이기`);b.style.left=p.x+'px';b.style.top=p.y+'px';b.onpointerdown=e=>{if(!checkSession())return;e.preventDefault();if(id!==work.nextBolt){const added=work.repaired?0:onBoltMistake(id,work.nextBolt);syncBolt();$('spaceHint').textContent=work.repaired?'여섯 볼트를 모두 조였어요. 아래 버튼을 눌러요.':'한쪽만 먼저 조이면 링이 비틀려요. '+(work.nextBolt+1)+'번을 먼저 조여요. '+(added?'순서를 다시 확인하느라 2분 밀림.':'같은 실수는 시간이 더 밀리지 않아요.');return}b.classList.add('turning');b.setPointerCapture(e.pointerId);const r=canvas.getBoundingClientRect();turnDrag={id:e.pointerId,bolt:id,angle:Math.atan2(e.clientY-r.top-p.y,e.clientX-r.left-p.x)};$('spaceHint').textContent=(id+1)+'번을 시계 방향으로 둥글게 끌어요. 별 순서 1→4→2→5→3→6.'};b.onpointermove=e=>{if(turnDrag?.id!==e.pointerId)return;const r=canvas.getBoundingClientRect(),a=Math.atan2(e.clientY-r.top-p.y,e.clientX-r.left-p.x);let delta=a-turnDrag.angle;if(delta>Math.PI)delta-=Math.PI*2;if(delta<-Math.PI)delta+=Math.PI*2;work.tighten(delta*180/Math.PI,turnDrag.bolt);if(work.turns[turnDrag.bolt]>=180)$('spaceHint').textContent=work.repaired?'여섯 볼트를 모두 조였어요. 아래 버튼을 눌러요.':'다음은 '+(work.nextBolt+1)+'번이에요. 반대편으로 번갈아 조여요.';b.style.setProperty('--tool-angle',a+'rad');turnDrag.angle=a;syncBolt();needsDraw=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{turnDrag=null;b.classList.remove('turning')};surface.append(b)}}
 function clearInput(){input={x:0,y:0,throttle:0,brake:false};joystickId=null;turnDrag=null;if($('throttle'))$('throttle').value=0;if($('stickKnob'))$('stickKnob').style.transform='translate(-50%,-50%)'}
 function pause(){if(work.phase==='flight'){work.paused=true;clearInput();if($('resumeSpace'))$('resumeSpace').hidden=false}}
 const visibility=()=>{if(document.hidden)pause()};document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',pause);
 // Every phase paints the same frame: scrolling content, a row of small tools, and one main button that stays in view.
 const place={prepare:'준비 구역',assembly:'조립대',cockpit:'조종석'}[mode]||'지상 시험',time={prepare:'09:10',assembly:'10:30',cockpit:'13:00'}[mode]||'';
 const heading=()=>`<p class="eyebrow">${time?time+' · ':''}${step?step+' / 9 · ':''}${place}</p>`;
 const tools=extra=>`<div class="scene-tools">${extra||''}${onExit&&work.phase!=='flight'?'<button class="wd-btn ghost mini" id="returnHall">← 시험동으로</button>':''}<button class="wd-btn ghost mini" id="spaceMode"${canSwitch?'':' hidden'}>${flat?'3D로 보기':'평면으로 보기'}</button></div>`;
 const paint=(content,foot,extra='')=>{panel.innerHTML=`<div class="scroll">${content}${tools(extra)}</div><div class="foot">${foot}</div>`;panel.scrollTop=0};
 const delayText=()=>getDelay()?`${getDelay()}분 밀림`:'';
 const trialsDone=()=>work.comparable&&work.results.some(r=>r.fuelUsed>.2);
 function syncBolt(){
  if(!$('boltProgress'))return;
  $('boltProgress').innerHTML=todoNow('볼트 조이기',Math.round(work.turn/180*100)+'%',work.repaired);$('boltProgress').classList.toggle('all',work.repaired);
  $('spaceDelay').textContent=delayText();$('spaceDelay').hidden=!getDelay();
  const b=$('launchSpace');if(mode==='assembly'){b.classList.toggle('ghost',!work.repaired);b.textContent=work.repaired?'다음 장면으로':'덜 조인 채로 넘기기 · 15분 밀림'}
 }
 const redraw=()=>{view?.draw(work);flatDraw();overlays()};
 // The gear buttons stay in the page while the student works: only their state changes.
 // (Replacing a button while a finger is still on it made the browser drop the next tap.)
 const gearNames={workwear:'작업복',badge:'출입증',wrist:'손목띠'};
 function syncSuit(){
  if(!$('suitReady'))return;const all=work.gear.size===3;
  panel.querySelectorAll('[data-gear]').forEach(b=>{const id=b.dataset.gear,on=work.gear.has(id);b.classList.toggle('worn',on);b.setAttribute('aria-disabled',String(on));b.setAttribute('aria-pressed',String(cwristn===id));b.textContent=(on?'✓ ':'')+gearNames[id]});
  $('gearNow').innerHTML=todoNow('장비 갖추기',work.gear.size+' / 3',all);$('gearNow').classList.toggle('all',all);
  $('spaceHint').textContent=all?'모두 갖췄어요. 아래 버튼을 눌러요.':cwristn?'사람에게 나타난 ＋ 자리를 눌러요. 끌어다 놓아도 돼요.':'장비를 눌러서 고르고, 사람에게 나타난 ＋ 자리를 눌러요. 끌어다 놓아도 돼요.';
  $('suitReady').disabled=!all;
 }
 function render(){if(disposed)return;document.body.classList.add('space-session');document.body.dataset.spacePhase=work.phase;
  if(work.phase==='suit'){
   paint(heading()+`<h2>시험동에 들어갈 준비를 해요.</h2><div class="space-gear">${Object.keys(gearNames).map(id=>`<button class="wd-btn ghost" data-gear="${id}"></button>`).join('')}</div><div class="todo-now" id="gearNow"></div><p id="spaceHint" role="status"></p><details><summary>왜 준비할까요?</summary><p>작업복을 입고 출입증을 확인해요. 정전기 손목띠는 전자 부품을 다치지 않게 하려고 차요. 실제 작업 순서를 쉽게 줄인 체험이에요.</p></details>`,btn('suitReady',mode==='prepare'?'다음 장면으로':'설정하러 가기'));
   panel.querySelectorAll('[data-gear]').forEach(bindGear);syncSuit();$('suitReady').onclick=()=>{if(checkSession()&&work.prepare()){if(mode==='prepare')onComplete({prepared:true});else render()}};}
  else if(work.phase==='design'){
   paint(heading()+`<h2>화물선 모형을 설정해요.</h2><div class="todo-now">${todoNow('설정을 바꿔 두 번 시험하기',Math.min(2,work.results.length)+' / 2')}</div><div class="ship-settings"><label>질량 <output id="massValue">${work.config.mass}</output><input id="shipMass" aria-label="화물선 모형 질량" type="range" min="1" max="3" value="${work.config.mass}"></label><label>추력 <output id="powerValue">${work.config.power}</output><input id="shipPower" aria-label="추력 장치 크기" type="range" min="1" max="3" value="${work.config.power}"></label></div><label class="ship-assist"><input id="shipAssist" type="checkbox" ${work.config.assist?'checked':''}> 자세 안정 보조 켜기</label><details><summary>설정을 바꾸면 무엇이 달라질까요?</summary><p>질량과 추력은 빨라지는 정도와 연료에, 안정 보조는 옆으로 흔들리는 움직임에 영향을 줘요.</p></details>`,btn('inspectShip',mode==='cockpit'?'시험 시작하기':'모형의 볼트 살피기'));
   for(const [id,key] of [['shipMass','mass'],['shipPower','power']])$(id).oninput=()=>{work.config[key]=Number($(id).value);$(key+'Value').textContent=work.config[key];needsDraw=true};$('shipAssist').onchange=()=>work.config.assist=$('shipAssist').checked;$('inspectShip').onclick=()=>{if(!checkSession())return;work.phase='inspect';if(mode==='cockpit')work.start();clearInput();render()};}
  else if(work.phase==='inspect'){
   paint(heading()+`<h2>별 순서로 볼트를 조여요.</h2><div class="todo-row"><div class="todo-now" id="boltProgress"></div><span class="chip time" id="spaceDelay" role="status"></span></div><p id="spaceHint" role="status">1→4→2→5→3→6 순서예요. 볼트 둘레를 시계 방향으로 둥글게 끌어요.</p><details><summary>시험과 이어지는 점</summary><p>이 모형은 볼트가 느슨하면 오른쪽으로 밀려요. 그대로 시험해서 차이를 볼 수도 있어요. 실제 정비 방법이 아니에요.</p></details>`,btn('launchSpace',mode==='assembly'?'다음 장면으로':'조종석에서 시험하기'),mode==='assembly'?'':'<button class="wd-btn ghost mini" id="backDesign">설정 바꾸기</button>');
   syncBolt();$('launchSpace').onclick=()=>{if(!checkSession())return;if(mode==='assembly'){onComplete({repaired:work.repaired});return}if(work.start()){clearInput();render()}};if($('backDesign'))$('backDesign').onclick=()=>{work.phase='design';render()};}
  else if(work.phase==='flight'){
   paint(`<div id="flightStats" role="status" aria-label="지상 시험 수치"></div><p id="spaceHint">조종간으로 중심을 맞추고, 추력을 줄여 천천히 다가가요.</p><div class="flight-controls"><div class="steering"><div id="joystickSpace" role="group" aria-label="좌우 상하 조종간"><span id="stickKnob"></span></div><div class="nudge-controls" aria-label="조종간 대신 한 번씩 움직이기" hidden><button data-nudge="left" aria-label="왼쪽">←</button><button data-nudge="up" aria-label="위">↑</button><button data-nudge="down" aria-label="아래">↓</button><button data-nudge="right" aria-label="오른쪽">→</button></div></div><div><label>추력 <output id="throttleValue">0%</output><input id="throttle" aria-label="화물선 모형 추력 레버" type="range" min="0" max="100" value="0"></label><button id="brakeSpace">누르는 동안 속도 줄이기</button></div></div><button class="wd-btn ghost mini" id="resumeSpace" hidden>멈춘 시험 이어서 하기</button>`,btn('stopSpace','시험 멈추고 기록하기'),'<button class="wd-btn ghost mini" id="steerMode">버튼으로 조종하기</button>');
   const padNode=$('joystickSpace'),nudges=panel.querySelector('.nudge-controls'),toggle=$('steerMode');toggle.onclick=()=>{const buttons=nudges.hidden;nudges.hidden=!buttons;padNode.hidden=buttons;toggle.textContent=buttons?'조종간으로 조종하기':'버튼으로 조종하기';input.x=input.y=0};
   const pad=$('joystickSpace');const steer=e=>{const r=pad.getBoundingClientRect();input.x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.4)));input.y=-Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/(r.height*.4)));$('stickKnob').style.transform=`translate(calc(-50% + ${input.x*26}px),calc(-50% - ${input.y*26}px))`};pad.onpointerdown=e=>{if(!checkSession())return;e.preventDefault();joystickId=e.pointerId;pad.setPointerCapture(e.pointerId);steer(e)};pad.onpointermove=e=>{if(joystickId===e.pointerId)steer(e)};pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=()=>{input.x=input.y=0;joystickId=null;if($('stickKnob'))$('stickKnob').style.transform='translate(-50%,-50%)'};
   $('throttle').oninput=()=>{input.throttle=Number($('throttle').value)/100;$('throttleValue').textContent=$('throttle').value+'%'};const brake=$('brakeSpace');brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);input.brake=true};brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=()=>input.brake=false;
   panel.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=()=>{const v={left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]}[b.dataset.nudge];[input.x,input.y]=v;pulseUntil=performance.now()+550});$('stopSpace').onclick=()=>{if(checkSession()&&work.trial.elapsed>=3){work.trial.stop();work.finish();clearInput();render()}};$('resumeSpace').hidden=!work.paused;$('resumeSpace').onclick=()=>{if(checkSession()){work.paused=false;$('resumeSpace').hidden=true;last=performance.now()}};
  }else{
   const ok=trialsDone(),retry=primary=>`<button class="wd-btn${primary?'':' ghost mini'}" id="retrySpace">${work.results.length<2?'설정 바꿔서 한 번 더 시험하기':'다시 시험하기'}</button>`;
   paint(heading()+`<h2>시험 결과를 비교해요.</h2><div class="todo-row"><div class="todo-now${ok?' all':''}">${todoNow('설정을 바꿔 두 번 시험하기',Math.min(2,work.results.length)+' / 2',ok)}</div><span class="chip time" id="spaceDelay" role="status"${getDelay()?'':' hidden'}>${delayText()}</span></div><p id="spaceReason">${!work.comparable?'설정을 바꿔서 한 번 더 시험하고, 두 결과를 비교해요.':!ok?'추력을 써서 다가간 시험이 한 번은 있어야 해요.':'두 시험을 비교했어요. 기록을 들고 회의실로 가요.'} 시험을 멈추거나 실패해도 시간이 더 밀리지 않아요.</p><div class="space-results" aria-label="내 도킹 장치 비교 시험">${work.results.map((r,i)=>`<article class="space-result"><b>${i+1}차 · ${r.repaired?'볼트 조임':'볼트에 틈 있음'} · ${statusNames[r.status]}</b><span>연료 ${r.fuelUsed} · 중심 오차 ${r.offset} · 옆으로 흔들림 ${r.drift}</span><details><summary>설정과 속도 보기</summary><p>질량 ${r.config.mass} / 추력 ${r.config.power} / 보조 ${r.config.assist?'켬':'끔'} · 접근 속도 ${r.speed}<br>시험한 시간 ${r.seconds}초</p></details></article>`).join('')}</div>`,ok?btn('finishSpace',mode==='cockpit'?'다음 장면으로':'보고서 쓰기'):retry(true),ok?retry(false):'');
   $('retrySpace').onclick=()=>{work.phase='design';render()};if($('finishSpace'))$('finishSpace').onclick=()=>{if(checkSession()&&trialsDone())onComplete({results:work.results.map(r=>({...r,config:{...r.config}})),repaired:work.repaired})};}
  if($('returnHall'))$('returnHall').onclick=()=>{pause();onExit()};
  $('spaceMode').onclick=async()=>{if(!checkSession())return;pause();$('spaceMode').disabled=true;await setFlat(!flat)};view?.resize();view?.draw(work);flatDraw();overlays();
 }
 function tick(now){if(disposed)return;if(!$('spaceMode')){clearInput();return;}const dt=Math.min(.05,(now-last)/1000);last=now;if(pulseUntil&&now>pulseUntil){input.x=input.y=0;pulseUntil=0}if(work.phase==='flight'&&!work.paused){work.trial.step(dt,input);if(work.trial.status!=='running'){work.finish();clearInput();render()}}
  if(needsDraw||work.phase==='flight'){view?.draw(work);flatDraw();needsDraw=false}if(work.phase==='flight'){const t=work.trial;$('flightStats').textContent=`거리 ${t.distance.toFixed(1)} · 속도 ${t.speed.toFixed(1)}\n연료 ${Math.round(t.fuel)} · 중심 오차 ${Math.hypot(t.x,t.y).toFixed(1)}`;$('stopSpace').disabled=t.elapsed<3;$('spaceHint').textContent=work.paused?'시험을 잠시 멈췄어요.':t.distance<4&&t.speed>.65?'가까워요. 속도 줄이기 버튼을 누르고 추력을 낮춰요.':Math.hypot(t.x,t.y)>.55?`조종간을 ${t.x>.35?'왼쪽':t.x<-.35?'오른쪽':''}${Math.abs(t.x)>.35&&Math.abs(t.y)>.35?'·':''}${t.y>.35?'아래':t.y<-.35?'위':''}${Math.abs(t.y)>.35?'로':'으로'} 움직여 중심을 맞춰요.`:'중심이 맞아요. 천천히 다가가요.'}
  raf=requestAnimationFrame(tick);
 }
 const resize=()=>{if(disposed||!canvas)return;view?.resize();view?.draw(work);flatDraw();if(!turnDrag)overlays()};const surfaceObserver=new ResizeObserver(resize);surfaceObserver.observe(surface);window.addEventListener('resize',resize);
 const api={dispose(){disposed=true;surfaceObserver.disconnect();cancelAnimationFrame(raf);clearInput();view?.dispose();surface.remove();document.body.classList.remove('space-session');delete document.body.dataset.spacePhase;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',pause);window.removeEventListener('resize',resize)}};
 // If the scene cannot open, leave nothing behind so the caller can go back to the hall.
 try{await setFlat(flat)}catch(e){api.dispose();throw e}
 raf=requestAnimationFrame(tick);return api;
}

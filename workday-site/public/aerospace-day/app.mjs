import {layoutLabels} from './station-labels.mjs';
import {comparisonHTML} from './report.mjs';
import {mountControl} from './control-ui.mjs';
import {mountDrawing,mountSensors} from './task-ui.mjs';
import {Day,JOB,ORG,MOMENTS,STEPS} from './model.mjs';
import {SpaceWork} from './space-model.mjs';
import {createWorld,STATIONS} from './world.mjs';
import {salaryDay,PAY_NOTE,won,manwon,RIASEC,MIN_WAGE,saveRecordSafe,loadMine,needsWhoCheck,keepSession,startNewSession,walletSummary,careernetUrl,currentSession} from './shared/workday.js';
import {mountSpace} from './space-ui.mjs';
import {openSendDialog} from './send-records.mjs';
import {button,ghost,choice,chip,tapSafe} from './ui.mjs';

const $=id=>document.getElementById(id),day=new Day(),work=new SpaceWork(),panel=$('panel'),stage=$('stage');
let world=null,flat=new URLSearchParams(location.search).has('flat'),noGL=false;
let spaceSession=null,opening=false,atStation=false,moving=false;
let like=null,hard=null,saved=false,saveFailed=false,endStep='slip',leaving=false;
let session=currentSession().id,radio='',position={x:0,z:2.4};
const inSite=/\/aerospace-day\/(index\.html)?$/.test(location.pathname);
const home=inSite?'<a class="home" href="../">← 다른 일터 고르기</a>':'';

// Station labels and the "나" tag are HTML on top of the scene, so 3D and flat mode share them.
const pins=document.createElement('div');pins.id='stations';
const meTag=document.createElement('span');meTag.id='meTag';meTag.textContent='나';meTag.setAttribute('aria-hidden','true');
stage.append(pins,meTag);
tapSafe(document);

// ── 아래 칸: 스크롤되는 내용 + 늘 보이는 주 버튼 한 줄 ──
function say(text){radio=text;if($('speech'))$('speech').textContent=text}
function show(body,{foot='',radioAt='top'}={}){
 const message=`<p id="speech" class="radio" role="status">${radio}</p>`;
 const top=radioAt==='top'?message:radioAt==='fold'?`<details class="decision-radio"><summary>무전 다시 듣기</summary>${message}</details>`:'';
 panel.innerHTML=`<div class="scroll">${top}${body}${radioAt==='bottom'?message:''}</div>${foot?`<div class="foot">${foot}</div>`:''}`;
 panel.scrollTop=0;
}
function wallet(){
 const w=walletSummary();if(!w.days)return '';
 return `<p class="wallet">🔖 다녀온 직업 ${w.jobs.length}개 · ⏱ 일한 시간 ${Math.floor(w.minutes/60)}시간 ${w.minutes%60}분<br>🪙 받은 일당 ${won(w.total)}</p>`;
}
function checkSession(){
 if(currentSession().id===session)return true;
 leaving=true;
 show('<h2>출근하는 사람이 바뀌었어요.</h2><p class="lead">다른 사람 기록에 이 하루가 섞이지 않게 새로 시작해요.</p>',{foot:button('reload','새 사람으로 시작하기'),radioAt:'none'});
 $('reload').onclick=()=>location.reload();return false;
}

// ── 위쪽 띠: 직업 이름 · 시각 → N분 밀림 → 🪙 금액 ──
const endTime=()=>`${18+Math.floor(day.overtime/60)}:${String(day.overtime%60).padStart(2,'0')}`;
function hud(){
 const step=STEPS[day.stage],closing=day.stage===9&&day.reportChecked;
 const time=day.stage===10?endTime():closing?'18:00':step.time,[h,m]=time.split(':').map(Number);
 const worked=day.stage===10?day.worked:Math.max(0,(h-9)*60+m-(day.stage>=6?60:0)),delay=day.stage<10?day.delay:0;
 $('clock').innerHTML=`<i>${JOB.name}<em> · </em></i><span>${time}</span>${delay?`<small>${delay}분 밀림</small>`:''}`;
 $('money').textContent='🪙 '+won(salaryDay(JOB.annual,worked,480).total);
}

// ── 시험동(걸어 다니는 곳) ──
function reserved(){
 const s=stage.getBoundingClientRect();
 return [$('clock'),$('money'),$('groundTag'),$('flatNote'),stage.querySelector('.stage-controls')].filter(e=>e&&e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {x:r.x-s.x-4,y:r.y-s.y-4,w:r.width+8,h:r.height+8}});
}
function modeButton(){
 $('flat').textContent=flat?'3D로 보기':'평면으로 보기';$('flat').hidden=noGL;
 document.body.classList.toggle('flat',flat);document.body.classList.toggle('nogl',noGL);$('flatNote').hidden=!noGL;
}
function initWorld(){
 if(world){position=world.getPosition();world.dispose();world=null}
 $('world').hidden=flat;$('flatCanvas').hidden=!flat;
 const active=()=>day.stage>0&&day.stage<10?STEPS[day.stage].station:'';
 const options={flat,position,
  onPins(list,desks,people){layoutLabels(pins,list,desks,active(),travel,{task:active()?STEPS[day.stage].name:'',reserved:reserved(),people})},
  onMe(p){meTag.style.left=p.x+'px';meTag.style.top=p.y+'px'},
  onMove(name){moving=true;say(name?`${name} 쪽으로 걸어가는 중이에요.`:'시험동을 둘러보는 중이에요.');if($('goWork'))$('goWork').disabled=true},
  onArrive(id){
   moving=false;
   if(day.stage>0&&day.stage<10&&id===STEPS[day.stage].station){atStation=true;render();return}
   if(day.stage>0&&day.stage<10)say('지금 무전은 '+STATIONS.find(s=>s.id===STEPS[day.stage].station).name+'에서 기다리고 있어요.');
   if($('goWork'))$('goWork').disabled=false;
  }};
 try{world=createWorld(flat?$('flatCanvas'):$('world'),options)}
 catch(e){
  // 3D를 못 쓰는 기기: 같은 화면에서 그림과 버튼으로 바꿔요.
  if(flat)throw e;
  flat=true;noGL=true;initWorld();return;
 }
 world.setTask(STEPS[day.stage].station);modeButton();
}
function travel(id){
 if(!checkSession()||opening||spaceSession||day.stage===0||day.stage===10)return;
 atStation=false;world.go(id);
}
$('flat').onclick=()=>{if(opening||spaceSession)return;flat=!flat;moving=false;initWorld();if(!atStation)render()};
$('expand').onclick=()=>{const on=document.body.classList.toggle('expanded');$('expand').setAttribute('aria-pressed',String(on));$('expand').setAttribute('aria-label',on?'3D 작게 보기':'3D 크게 보기')};

function tracker(){
 const steps=STEPS.slice(1,10);
 return `<details class="todo"><summary><span class="dots" aria-hidden="true">${steps.map((s,i)=>`<i class="${i+1<day.stage?'done':i+1===day.stage?'cur':''}"></i>`).join('')}</span>하루 할 일 ${Math.max(0,day.stage-1)} / 9</summary><ol>${steps.map((s,i)=>`<li class="${i+1<day.stage?'done':''}">${s.time} ${s.name}${i+1<day.stage?' ✓':''}</li>`).join('')}</ol></details>`;
}
function advance(pick){
 if(!checkSession())return;
 const previous=STEPS[day.stage].station,was=atStation;
 if(day.next(pick)){atStation=was&&previous===STEPS[day.stage].station;moving=false;render()}
}

// ── 손으로 하는 장면 ──
function enterScene(){$('world').hidden=$('flatCanvas').hidden=true}
function leaveScene(){spaceSession?.dispose();spaceSession=null;opening=false;atStation=false;initWorld();render()}
function sceneFailed(error){
 console.error(error);document.body.classList.remove('space-session');delete document.body.dataset.spacePhase;
 stage.querySelectorAll('.space-surface').forEach(n=>n.remove());
 spaceSession=null;opening=false;atStation=false;initWorld();render();say('장면을 열지 못했어요. 한 번 더 걸어가 볼까요?');
}
async function hands(mode){
 if(spaceSession||opening)return;
 opening=true;world.pause(true);
 let created=null;
 try{
  created=await mountSpace({stage,panel,flat,canSwitch:!noGL,work,mode,step:day.stage,getDelay:()=>day.delay,checkSession,onModeChange:v=>flat=v,onExit:leaveScene,
   onBoltMistake:(id,next)=>{const added=day.noteBolt(id,next);hud();return added},
   onComplete:result=>{
    let ok=false;
    if(mode==='prepare')ok=day.prepare();else if(mode==='assembly')ok=day.assemble(result.repaired);else ok=day.completeSpace(result);
    if(ok){day.next();leaveScene()}
   }});
 }catch(e){sceneFailed(e);return}
 finally{opening=false}
 spaceSession=created;enterScene();
}
function tableScene(mode){
 if(spaceSession||opening)return;
 world.pause(true);
 try{
  spaceSession=(mode==='result'?mountControl:mode==='sensor'?mountSensors:mountDrawing)({stage,panel,day,flat,step:day.stage,reportHTML:results(),onChange:hud,checkSession,onExit:leaveScene,
   onComplete(){day.next(mode);leaveScene()}});
  enterScene();
 }catch(e){sceneFailed(e)}
}
const results=()=>comparisonHTML(day.spaceResults);

// ── 화면 그리기 ──
function render(){
 if(!checkSession())return;
 hud();
 const picking=atStation&&(day.stage===7||(day.stage===9&&day.reportChecked&&day.delay>0));
 document.body.classList.toggle('judging',picking);
 document.body.classList.toggle('ending',day.stage===10);
 pins.hidden=meTag.hidden=day.stage===0||day.stage===10;
 world?.setTask(STEPS[day.stage].station);
 const step=STEPS[day.stage];radio=`${step.team} 무전 · “${step.radio}”`;
 if(day.stage===0)return intro();
 if(day.stage===10)return endView();
 if(!atStation)return hall(step);
 if([1,3,6].includes(day.stage))return void hands({1:'prepare',3:'assembly',6:'cockpit'}[day.stage]);
 if([2,4,8].includes(day.stage))return tableScene({2:'drawing',4:'sensor',8:'result'}[day.stage]);
 desk(step);
}

function intro(){
 if(needsWhoCheck()){
  show(`<p class="eyebrow">${ORG}</p><h2>누구의 기록인가요?</h2><p class="lead">이 기기에 앞서 남긴 출근 기록이 있어요.</p>${choice('keep',1,'내 기록이에요','이어서 출근해요')}${choice('new',2,'새로 출근하는 사람이에요','앞사람 기록은 보이지 않게 숨겨요')}`,{radioAt:'none'});
  $('keep').onclick=()=>{keepSession();render()};$('new').onclick=()=>{session=startNewSession().id;render()};return;
 }
 const hourly=salaryDay(JOB.annual,480).hourly;
 show(`<p class="eyebrow">오늘의 명찰 · ${ORG}</p><h1>${JOB.name}</h1><p class="lead">오후 4시, 무인 화물선이 정거장에 도킹해요. 그 전에 지상에서 장치를 시험해요.</p>
  <div class="wd-card"><b class="card-title">오늘 하는 일</b><ul><li>도킹 장치의 도면과 조립 상태를 확인해요.</li><li>지상 조종석에서 시험하고 결과를 비교해요.</li><li>진행할지 미룰지 의견을 내고 기록을 넘겨요.</li></ul>
  <p>09:00–18:00 · 쉬는 시간 60분<br>시급 ${won(hourly)} · 8시간 일당 ${won(day.pay.base)}</p><small>자료: 커리어넷 직업정보(워크넷 2021년, 항공공학기술자)</small></div>
  ${wallet()}${loadMine().length?ghost('send','선생님께 출근 기록 보내기'):''}${ghost('new','새로 출근하는 사람이에요')}
  ${home?`<p>${home}</p>`:''}<p class="fine">가상 일터의 지상 시험을 쉽게 줄여서 만들었어요. 실제 우주 비행이나 정비 훈련이 아니고, 적성을 판정하지도 않아요.</p>`,
  {foot:button('start','명찰 받고 출근하기'),radioAt:'bottom'});
 $('start').onclick=()=>advance();
 $('new').onclick=()=>{session=startNewSession().id;render()};
 if($('send'))$('send').onclick=openSendDialog;
}

function hall(step){
 const station=STATIONS.find(s=>s.id===step.station);
 show(`<p class="eyebrow">${step.time} · ${day.stage} / 9</p><h2>${step.name}</h2><p class="lead">${step.meet||station.name+'에서 만나요.'} 장소 표시나 바닥을 눌러 걸어가요.</p>${tracker()}`,
  {foot:button('goWork',station.to+' 걸어가기')});
 $('goWork').disabled=moving;$('goWork').onclick=()=>travel(step.station);
}

function desk(step){
 const head=`<p class="eyebrow">${day.stage===9&&day.reportChecked?'18:00 · 퇴근 준비':`${step.time} · ${day.stage} / 9`}</p>`,back=ghost('backHall','← 시험동 둘러보기');
 let body='',foot='';
 if(day.stage===5)body=`<h2>점심 먹고 잠깐 쉬어요.</h2>${choice('rest',1,'점심 먹고 푹 쉬기')}${choice('talk',2,'동료와 이야기 나누며 쉬기')}<p class="lead">지금 60분은 근무 시간에 넣지 않는 쉬는 시간이에요. 오후에는 조종석에서 시험해요.</p>`;
 if(day.stage===7){
  const last=day.spaceResults.at(-1)?.status==='docked';
  body=`<h2>16시 도킹, 어떻게 할까요?</h2><div class="chips">${chip(day.repaired?'볼트 모두 조임':'볼트에 틈 남음',day.repaired?'good':'time')}${chip(last?'마지막 시험: 범위 안에 멈춤':'마지막 시험: 안전 범위 확인 못 함',last?'good':'time')}</div>${choice('go',1,'16:00 도킹 진행하기')}${choice('hold',2,'오늘은 미루고 내일 다시 확인하기')}<details><summary>내 시험 기록 ${day.spaceResults.length}회 보기</summary>${results()}</details><p class="fine">진행을 골라도 위험해 보이면 관제가 접근을 멈춰요. 안전하게 미루는 것도 엔지니어의 일이에요.</p>`;
 }
 if(day.stage===9&&!day.reportChecked){
  body=`<h2>다음 팀이 이어 볼 수 있게 정리해요.</h2><p class="lead">오늘은 ${day.ending}였어요.</p><div class="wd-card">볼트 ${day.repaired?'모두 조임':'더 확인해야 함'} · 시험 ${day.spaceResults.length}회<br>내일 확인할 것: ${day.outcome==='docked'?'다른 접근 조건에서도 다시 시험하기':'안전한 접근 조건과 중심 맞추기'}</div><details><summary>시험 결과 비교 보기</summary>${results()}</details>`;
  foot=button('cleanup','시험기 정리하고 기록 넘기기');
 }
 if(day.stage===9&&day.reportChecked){
  if(day.delay)body=`<h2>18시, 퇴근할 시간이에요.</h2><p class="lead">다시 확인하느라 밀린 일이 ${day.delay}분 남았어요.</p>${choice('stay',1,`남아서 ${day.delay}분 더 일하고 마치기`)}${choice('handover',2,'다음 팀에 넘기고 제시간에 퇴근하기')}`;
  else{body='<h2>18시, 퇴근할 시간이에요.</h2><p class="lead">오늘 기록과 시험기를 모두 정리했어요.</p>';foot=button('handover','기록 넘기고 퇴근하기')}
 }
 show(head+body+back+tracker(),{foot,radioAt:day.stage===7||(day.stage===9&&day.reportChecked)?'fold':'top'});
 $('backHall').onclick=()=>{atStation=false;render()};
 for(const id of ['rest','talk','go','hold','stay','handover'])if($(id))$(id).onclick=()=>advance(id);
 if($('cleanup'))$('cleanup').onclick=()=>{if(checkSession()&&day.cleanup())render()};
}

// ── 퇴근 뒤: 일당 명세서 → 퇴근길의 나 → 출근 기록에 남겼어요 ──
function endView(){
 radio='동료 다온 · “결과를 보고 다음 질문을 만든 것도 오늘 한 일이에요.”';
 if(saved)return savedView();
 if(endStep==='reflect')return reflectView();
 const p=day.pay;
 show(`<p class="eyebrow">퇴근 · ${endTime()}</p><h2>오늘의 일당 명세서</h2>
  <p class="pay">🪙 ${won(p.total)}<small>세금·보험료 떼기 전</small></p><p class="pay-note">${PAY_NOTE}</p>
  <div class="wd-card"><table class="wd-slip"><tr><td>기본급<small>시급 ${won(p.hourly)} × 8시간</small></td><td>${won(p.base)}</td></tr>${p.overMin?`<tr><td>연장 근무 수당<small>시급 × 1.5 × ${p.overMin}분</small></td><td>+${won(p.overtime)}</td></tr>`:''}<tr class="sum"><td>오늘 번 돈<small>세금·보험료 떼기 전</small></td><td>${won(p.total)}</td></tr></table></div>
  <div class="fact"><b>이 일당은 어떻게 나왔을까?</b>커리어넷에 실린 ${JOB.basis}의 평균 연봉(중앙값) ${manwon(JOB.annual*10000)}을 한 달 209시간으로 나눠 시급을 냈어요. ${p.floored?`이렇게 계산한 시급이 ${MIN_WAGE.year}년 최저 시급 ${won(MIN_WAGE.hourly)}보다 낮아서, 오늘 일당은 최저 시급으로 계산했어요.`:`${MIN_WAGE.year}년 최저 시급 ${won(MIN_WAGE.hourly)}의 ${(p.hourly/MIN_WAGE.hourly).toFixed(1)}배예요. 처음 일을 시작하면 이보다 적고,`} 경력과 일터에 따라 달라져요.</div>
  <p class="fine">자료: 커리어넷 직업정보(워크넷, ${JOB.year}년 기준). 직업끼리 순위를 매기는 데 쓰면 안 돼요. <a href="${careernetUrl(JOB.careernet)}" target="_blank" rel="noopener">커리어넷에서 이 직업 보기</a></p>`,
  {foot:button('toReflect','퇴근길, 오늘을 돌아보기'),radioAt:'none'});
 $('toReflect').onclick=()=>{if(!checkSession())return;endStep='reflect';render()};
}
function reflectView(){
 const handed=day.delay-day.overtime;
 show(`<p class="eyebrow">${JOB.name}의 하루</p><h2>퇴근길의 나</h2>
  <div class="wd-card badge"><span class="big" aria-hidden="true">🚀</span><b>${day.ending}</b><p class="fine">🔋 에너지 ${Math.round(day.energy)} · ${day.overtime?`${day.overtime}분 더 남아 일했어요.`:handed?`${handed}분어치 일을 다음 팀에 넘겼어요.`:'제시간에 마쳤어요.'}</p></div>
  <h3 id="ask"></h3><div class="wd-moments" id="moments"></div><div id="meaning"></div><p id="status" role="status"></p>`,
  {foot:button('save','출근 기록에 남기기'),radioAt:'top'});
 const paint=()=>{
  $('moments').innerHTML=MOMENTS.map((m,k)=>`<button class="wd-moment ${k===like?'like':k===hard?'hard':''}" data-k="${k}" aria-pressed="${k===like||k===hard}">${k===like?'💛 ':k===hard?'🪨 ':''}${m.label}</button>`).join('');
  // 카드 하나로 고르기: 처음 누르면 💛, 다른 카드를 누르면 🪨, 고른 카드를 다시 누르면 풀려요.
  $('moments').querySelectorAll('.wd-moment').forEach(b=>b.onclick=()=>{
   const k=Number(b.dataset.k);
   if(k===like)like=null;else if(k===hard)hard=null;else if(like===null)like=k;else hard=k;
   paint();
  });
  $('ask').textContent=like===null?'먼저, 오늘 가장 끌렸던 순간을 눌러 보세요. 💛':hard===null?'이번엔 가장 버거웠던 순간을 눌러 보세요. 🪨':'다른 순간을 눌러 바꿀 수도 있어요.';
  const both=like!==null&&hard!==null;$('save').disabled=!both;
  if(both){
   const a=RIASEC[MOMENTS[like].type],b=RIASEC[MOMENTS[hard].type];
   $('meaning').innerHTML=`<div class="fact"><b>내 마음이 가리키는 쪽</b>끌린 순간은 흥미 유형으로 치면 <b>${a.name}</b> 쪽의 일이에요.<br>버거웠던 순간은 <b>${b.name}</b> 쪽의 일이에요.<br>${MOMENTS[like].type===MOMENTS[hard].type?'같은 종류의 일이 끌리기도, 버겁기도 했네요. 어떤 점이 달랐는지 떠올려 봐요.':'이 직업의 하루에는 둘 다 들어 있어요.'}<span class="fine">순간 하나로 나를 정할 수는 없어요. 여러 직업의 하루를 보내 보고, 흥미검사 결과와도 견주어 보세요.</span></div>`;
  }else $('meaning').innerHTML='';
 };
 paint();
 $('save').onclick=()=>{
  if(!checkSession()||$('save').disabled)return;
  try{const result=saveRecordSafe(day.make(like,hard));saved=true;saveFailed=!result.ok;render()}
  catch(e){$('status').textContent=e.message}
 };
}
function savedView(){
 show(`<div class="wd-card badge"><span class="big" aria-hidden="true">📒</span><h2 id="status" role="status">${saveFailed?'이 기기에 저장하지 못했어요':'출근 기록에 남겼어요'}</h2>${saveFailed?'<p class="fine">저장 공간이 막혀 있거나 개인 정보 보호 모드일 수 있어요. 아래 버튼으로 다시 남겨 볼 수 있어요.</p>':''}<p>${JOB.name}의 하루 · 🪙 ${won(day.pay.total)}</p><p class="fine">💛 ${MOMENTS[like].label}<br>🪨 ${MOMENTS[hard].label}</p></div>
  ${wallet()}${saveFailed?button('retry','출근 기록에 다시 남기기'):''}${saveFailed?ghost('again','같은 직업 다시 하기'):button('again','같은 직업 다시 하기')}${saveFailed?'':ghost('send','선생님께 출근 기록 보내기')}${home?`<p>${home}</p>`:''}`,
  {radioAt:'none'});
 if($('retry'))$('retry').onclick=()=>{if(!checkSession())return;saveFailed=!saveRecordSafe(day.make(like,hard)).ok;render()};
 if($('send'))$('send').onclick=()=>checkSession()&&openSendDialog();
 $('again').onclick=()=>{leaving=true;location.reload()};
}

// 하루 도중에 새로 고치거나 나가면 처음부터 다시 해야 해서, 한 번 물어봐요.
window.addEventListener('beforeunload',e=>{if(day.stage>0&&!leaving&&!(saved&&!saveFailed)){e.preventDefault();e.returnValue=''}});

initWorld();render();

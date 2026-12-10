import {Studio,tvCamera,box} from './studio.mjs';
import {openHand} from './hands.mjs';
import {annual,day,rooms,clock,moments,finish,earned,endings,jobName} from './day.mjs';
import {currentSession} from './shared/workday.js';
import {el,setup,onLeave,say,task,btn,choices,note,screen,hud,flatNotice,whoGate,badgeView,saveRun,payslipView,reflectView,savedView} from './frame.mjs';

const studio=new Studio(el('stage'));
setup({key:'broadcast-day',job:jobName,place:'새빛 방송국',annual,careernet:301,wageYear:2021,clock,scenes:day.length,shift:'09:00–18:00',
 duties:['방송을 기획하고 출연자를 만나요.','영상과 소리를 고르게 맞춰요.','생방송과 다시보기 편집을 맡아요.']});
flatNotice(studio.flat);

// ♪ 소리 전체 끄고 켜기. 고른 것은 이 기기에 기억해요.
const SOUND='broadcast-day-sound';
let muted=false;try{muted=localStorage.getItem(SOUND)==='off'}catch{/* 저장이 막혀도 소리는 나요 */}
const paintMute=()=>{const b=el('mute');b.setAttribute('aria-pressed',muted);b.setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');b.title=muted?'소리 꺼짐':'소리 켜짐'};
el('mute').onclick=()=>{muted=!muted;try{localStorage.setItem(SOUND,muted?'off':'on')}catch{/* 무시 */}paintMute();document.dispatchEvent(new CustomEvent('wd-sound'))};
paintMute();

let index=0,at=0,delay=0,rest=60,first=true,stay=false,record,session;
let rehearsalDeadline=6,signalPractice=false,correctionPending=false,deferred=[],revisiting=false,recheckMinutes=0;
const currentTime=()=>revisiting?day[rehearsalDeadline].time-5:day[index].time;
const bar=minute=>hud(minute,delay,earned(minute,index>4||revisiting?rest:0));
const remember=()=>saveRun({index,at,delay,rest,first,rehearsalDeadline,signalPractice,correctionPending,deferred,revisiting,recheckMinutes,clock:index<day.length?currentTime()+delay:1080});

function badge(){
 studio.reset();box(studio.root,9.6,4.9,.24,0x466e62,0,0,-1.4);box(studio.root,3,.24,1.9,0xbda17c,0,-1.67,0);const rig=tvCamera(studio.root,0,-1.65,.1,1.45);rig.rotation.y=-.65;studio.resize();
 index=0;at=0;delay=0;rest=60;first=true;stay=false;record=undefined;rehearsalDeadline=6;signalPractice=false;correctionPending=false;deferred=[];revisiting=false;recheckMinutes=0;
 hud(530,0,0);
 badgeView({line:'떡집 사장 보람 님이 처음으로 방송에 나와요. 오늘, 누구의 어떤 장면을 내보낼까요? 방송연출가는 흔히 PD라고 불러요.',again:badge,
  start:()=>{session=currentSession().id;prepare()},
  resume:run=>{session=currentSession().id;({index,at,delay,rest,first,rehearsalDeadline,signalPractice,correctionPending,revisiting,recheckMinutes}=run);deferred=Array.isArray(run.deferred)?run.deferred.filter(i=>day[i]?.hand):[];
   if(index>=day.length)closing();else travel()}});
}
function prepare(){
 screen('map',{eyebrow:'08:55',who:'회의실',title:'방송 준비',line:'헤드셋을 쓰고 오늘의 큐시트를 펼쳐요. 첫 연락은 시장 떡집에서 왔어요.'});
 hud(535,0,0);studio.floor(0,0,false,()=>{});btn('헤드셋과 큐시트 챙기기',travel);
}
const eyebrow=()=>clock(currentTime()+delay)+' · '+(index+1)+' / '+day.length;
function travel(){
 const s=day[index];
 const correction=index===6&&correctionPending&&!revisiting;
 if(correction){delay+=10;correctionPending=false}
 remember();
 screen('map',{eyebrow:eyebrow(),who:(revisiting?'미뤄 둔 일 · ':[0,2,3,5,6,9].includes(index)?'새 연락 ':'')+s.voice,title:s.title,line:s.voice+' · '+rooms[s.room]+'에서 만나요.'});
 bar(currentTime()+delay);
 if(correction)say('작가가 다시 연락했어요. 시장 위치가 달랐어요. 자막을 바로잡느라 방송 준비가 밀렸어요.',{bad:true,late:10});
 const arrive=i=>{at=i;if(i===s.room)event();else say(rooms[i]+'에 왔어요. 다음 일은 '+rooms[s.room]+'에 있어요.')};
 studio.floor(at,s.room,true,arrive);
 if(at===s.room)btn(rooms[s.room]+'에서 일 시작하기',event);else btn(rooms[s.room]+'로 걸어가기',()=>studio.walk(s.room));
 note('장소 표시나 위 버튼을 누르면 걸어가요.');
 if(deferred.length)note('미뤄 둔 일 · '+deferred.map(i=>day[i].title).join(' / '));
 if(index>0)note((signalPractice?'🤝 15:00 눈을 맞추고 손 신호':'🤝 15:00 보람 님께 손 신호(약속)')+(index>6?(first?' · 신호를 줬어요':' · 동료에게 맡겼어요'):''),'promise');
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='받은 일 · 앞으로 할 일';details.append(summary);
 for(const job of (revisiting?[s,...deferred.map(i=>day[i]),...day.slice(rehearsalDeadline)]:day.slice(index))){const p=document.createElement('p');p.textContent=clock(job.time)+' · '+rooms[job.room]+' · '+job.title;details.append(p)}el('extra').append(details);
}
function event(){
 const s=day[index],line=index===9?(first?'손을 펴 주셔서 첫마디가 나왔어요. 할머니에게도 제 방송을 보여 드리려고요.':'누구를 볼지 잠깐 헤맸어요. 다음에는 신호를 줄 분을 미리 소개해 주세요.'):s.line;
 if(s.hand){
  screen('work',{eyebrow:eyebrow(),who:rooms[s.room]+' · '+s.voice,title:s.title});
  const again=document.createElement('details'),sum=document.createElement('summary');sum.textContent='상황 다시 보기';again.open=matchMedia('(min-width:900px)').matches;
  const p=document.createElement('p');p.textContent=s.voice+': “'+line+'”';again.append(sum,p);
  // 미루기는 보조 버튼이에요. 생방송 스위처와 이미 미뤘던 일은 미룰 수 없어요.
  const later=revisiting||s.hand==='switch'?null:document.createElement('div');
  el('extra').append(again);note('방송 장비 다루기를 단순하게 만든 체험이에요.');
  if(later){el('extra').append(later);btn('이 일은 나중에 하기 · 10분 밀림',()=>{deferred.push(index);delay+=10;next()},{ghost:true,parent:later})}
  onLeave(openHand(studio,s.hand,{say,task,muted:()=>muted,
   mistake:text=>{const old=delay;delay+=Math.min(2,Math.max(0,40-recheckMinutes));recheckMinutes+=delay-old;bar(currentTime()+delay);say(text,{bad:true,late:delay-old})},
   done:text=>{later?.remove();el('actions').replaceChildren();say(text,{good:true});btn('다음 장면으로',next)}}));
  return}
 screen('choice',{eyebrow:eyebrow(),who:rooms[s.room]+' · '+s.voice,title:s.title,line:'“'+line+'”'});
 studio.floor(at,s.room,false,()=>{});
 studio.host.querySelectorAll('.pin').forEach(b=>{b.disabled=true});
 choices(s.choices,i=>{
  if(index===0)signalPractice=i===1;if(index===4)rest=i===0?60:30;if(index===6)first=i===0;if(index===5&&i===2)correctionPending=true;
  el('actions').replaceChildren();say(s.reply[i]);btn(index===9?'퇴근하기':'다음 장면으로',next)});
}
function next(){
 index=revisiting?rehearsalDeadline:index+1;revisiting=false;
 if((index===6||index===9)&&deferred.length){rehearsalDeadline=index;index=deferred.shift();revisiting=true}
 if(index<day.length){travel();return}closing()}
function closing(){
 remember();
 if(!delay){payslip(false);return}
 screen('choice',{eyebrow:'18:00',who:'회의실 · 마감',title:'마감할 시간이에요',line:'다시 살피고 미루느라 일이 '+delay+'분 밀렸어요. 남은 정리 기록을 어떻게 할까요?'});
 hud(1080,delay,earned(1080,rest));studio.floor(at,0,false,()=>{});studio.host.querySelectorAll('.pin').forEach(b=>{b.disabled=true});
 choices(['다음 근무자에게 넘기고 퇴근하기','남아서 '+delay+'분 더 정리하기'],i=>payslip(i===1));
}
function payslip(overtime){
 stay=overtime;studio.reset();const end=1080+(stay?delay:0);
 hud(end,0,earned(end,rest));
 payslipView({end,rest,delay,stay,next:reflect});
}
function reflect(){
 reflectView({icon:'🎬',ending:endings[first?0:1],moments,
  summary:stay?delay+'분 더 남아 정리를 마쳤어요.':delay?'밀린 '+delay+'분어치 일은 다음 근무자에게 넘겼어요.':'제시간에 마쳤어요.',
  keep:(like,hard)=>{record??=finish({rest,delay,stay,first,like,hard,session});savedView({record,session})}});
}
whoGate(badge);

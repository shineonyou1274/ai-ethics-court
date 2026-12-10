import {Studio,vessel,box} from './studio.mjs';
import {openHand} from './hands.mjs';
import {annual,day,rooms,clock,moments,finish,earned,endings} from './day.mjs';
import {currentSession} from './shared/workday.js';
import {el,setup,onLeave,say,task,btn,choices,note,screen,hud,flatNotice,whoGate,badgeView,saveRun,clearRun,payslipView,reflectView,savedView} from './frame.mjs';

const studio=new Studio(el('stage'));
setup({key:'museum-day',job:'학예사',place:'누리 역사박물관',annual,careernet:348,wageYear:2021,clock,scenes:day.length,shift:'09:00–18:00',
 duties:['유물이 어디서 왔고 어떻게 쓰였는지 조사해요.','보존 담당자와 전시 환경을 살펴요.','관람객에게 유물의 이야기를 전해요.']});
flatNotice(studio.flat);
let index=0,at=0,delay=0,rest=60,first=true,stay=false,record,session;
const bar=minute=>hud(minute,delay,earned(minute,index>4?rest:0));
const alarmOn=()=>index===7||index===8;
const remember=()=>saveRun({index,at,delay,rest,first,clock:index<day.length?day[index].time+delay:1080});

function badge(){
 studio.reset();box(studio.root,9.6,4.9,.24,0x466e62,0,0,-1.4);box(studio.root,3,.24,1.9,0xbda17c,0,-1.67,0);const jar=vessel(studio.root,0,-.16,0,1.67);jar.rotation.x=.17;studio.resize();
 index=0;at=0;delay=0;rest=60;first=true;stay=false;record=undefined;
 hud(530,0,0);
 badgeView({line:'단비 님이 할머니의 질그릇을 안고 왔어요. 이 그릇을 오늘 누구에게, 어떻게 보여 줄까요?',again:badge,
  start:()=>{session=currentSession().id;prepare()},
  resume:run=>{session=currentSession().id;({index,at,delay,rest,first}=run);if(index>=day.length)closing();else travel()}});
}
function prepare(){
 screen('map',{eyebrow:'08:55',who:'사무실',title:'기증 접수 준비',line:'빈 기증 대장과 완충재 상자를 꺼내요. 단비 님께 그릇을 어디에 쓰셨는지 물어볼 차례예요.'});
 hud(535,0,0);studio.floor(0,0,false,()=>{});btn('대장과 상자 챙기기',travel);
}
const arrivals=['💬 기증 접수','📞 수장고 호출','📞 보존처리실 호출','💬 관람객 질문','💬 교대 연락','📞 보존 담당 연락','💬 촬영 문의','🎫 단체 관람 · 경보','📞 환경 점검','💬 기증자 연락'];
const eyebrow=s=>clock(s.time+delay)+' · '+(index+1)+' / '+day.length;
function travel(){
 const s=day[index];remember();
 screen('map',{eyebrow:eyebrow(s),who:'새 연락 '+arrivals[index],title:s.title,line:s.voice+' · '+rooms[s.room]+'에서 만나요.'});
 bar(s.time+delay);
 const arrive=i=>{at=i;if(i===s.room)event();else say(rooms[i]+'에 왔어요. 다음 일은 '+rooms[s.room]+'에 있어요.')};
 studio.floor(at,s.room,true,arrive,alarmOn());
 if(at===s.room)btn(rooms[s.room]+'에서 일 시작하기',event);else btn(rooms[s.room]+'로 걸어가기',()=>studio.walk(s.room));
 note('장소 표시나 위 버튼을 누르면 걸어가요.');
 if(index>0)note('🤝 15:00 단비 님 첫 관람(약속)'+(index>7?(first?' · 함께 관람':' · 사진으로 전하기'):''),'promise');
 const details=document.createElement('details'),summary=document.createElement('summary');summary.textContent='받은 일 · 앞으로 할 일';details.append(summary);
 for(const job of day.slice(index)){const p=document.createElement('p');p.textContent=clock(job.time)+' · '+rooms[job.room]+' · '+job.title;details.append(p)}el('extra').append(details);
}
function event(){
 const s=day[index],line=index===9?(first?'할머니 그릇을 제일 먼저 보게 해 주셨네요. 저 빗살 사이에 콩가루가 끼곤 했어요.':'보내 주신 사진을 할머니와 봤어요. 다음에는 둘이 같이 갈게요.'):s.line;
 if(s.hand){
  screen('work',{eyebrow:eyebrow(s),who:rooms[s.room]+' · '+s.voice,title:s.title});
  const again=document.createElement('details'),sum=document.createElement('summary');sum.textContent='상황 다시 보기';again.open=matchMedia('(min-width:900px)').matches;
  const p=document.createElement('p');p.textContent=s.voice+': “'+line+'”';again.append(sum,p);el('extra').append(again);
  note('보존 담당자와 함께하는 모형 작업을 단순하게 만든 체험이에요.');
  onLeave(openHand(studio,s.hand,{say,task,
   mistake:text=>{const old=delay;delay=Math.min(60,delay+2);bar(s.time+delay);say(text,{bad:true,late:delay-old})},
   done:text=>{say(text,{good:true});btn('다음 장면으로',next)}}));
  return}
 screen('choice',{eyebrow:eyebrow(s),who:rooms[s.room]+' · '+s.voice,title:s.title,line:'“'+line+'”'});
 studio.floor(at,s.room,false,()=>{},alarmOn());
 // 대화하는 동안 장소 표시는 알려 주기만 해요.
 studio.host.querySelectorAll('.pin').forEach(b=>{b.disabled=true});
 choices(s.choices,i=>{
  let late=0;
  if(index===4)rest=i===0?60:30;
  if(index===7){first=i===0;if(i===2){const before=delay;delay=Math.min(60,delay+10);late=delay-before;bar(s.time+delay)}}
  el('actions').replaceChildren();say(s.reply[i],{late,bad:late>0});btn(index===9?'퇴근하기':'다음 장면으로',next)});
}
function next(){if(++index<day.length){travel();return}closing()}
function closing(){
 remember();
 if(!delay){payslip(false);return}
 screen('choice',{eyebrow:'18:00',who:'사무실 · 마감',title:'마감할 시간이에요',line:'다시 살피느라 일이 '+delay+'분 밀렸어요. 남은 정리 기록을 어떻게 할까요?'});
 hud(1080,delay,earned(1080,rest));studio.floor(at,0,false,()=>{});studio.host.querySelectorAll('.pin').forEach(b=>{b.disabled=true});
 choices(['다음 근무자에게 넘기고 퇴근하기','남아서 '+delay+'분 더 정리하기'],i=>payslip(i===1));
}
function payslip(overtime){
 stay=overtime;studio.reset();const end=1080+(stay?delay:0);
 hud(end,0,earned(end,rest));
 payslipView({end,rest,delay,stay,next:reflect});
}
function reflect(){
 reflectView({icon:'🏺',ending:endings[first?0:1],moments,
  summary:stay?delay+'분 더 남아 정리를 마쳤어요.':delay?'밀린 '+delay+'분어치 일은 다음 근무자에게 넘겼어요.':'제시간에 마쳤어요.',
  keep:(like,hard)=>{record??=finish({rest,delay,stay,first,like,hard,session});savedView({record,session})}});
}
whoGate(badge);

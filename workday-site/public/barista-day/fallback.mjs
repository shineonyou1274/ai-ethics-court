// 3D를 그릴 수 없는 기기에서 같은 하루를 그림과 버튼으로 하는 화면.
// 주문, 계산, 일당, 퇴근 뒤 화면은 3D 카페와 같은 규칙(shift.mjs, career.mjs)을 쓴다.
import {currentSession,won} from './shared/workday.js';
import {Shift} from './shift.mjs';
import {hudClock,hudDelay,earnedLabel,clockLabel,renderWorkdayEnd} from './career.mjs';
const $=id=>document.getElementById(id);
const state=new Shift();state.accessibleMode=true;state.workdaySession=currentSession().id;
const tasks=$('tasks'),status=$('status');
let amount=1,water=false,note='';
const scrub=new Map();
const PLACE={sink:['🚰','싱크대'],sign:['🚪','문 옆 간판'],customer:['🙂','카운터'],pay:['🧾','계산대'],make:['☕','커피 만드는 곳'],table:['🧽','손님 테이블'],fridge:['🧊','냉장고'],register:['🧾','계산대'],break:['🍱','쉬는 시간']};
function place(key){const [icon,where]=PLACE[key]||PLACE.make;$('flatIcon').textContent=icon;$('flatWhere').textContent=where}
function button(label,fn,{ghost=false,parent=tasks}={}){const b=document.createElement('button');b.className='wd-btn'+(ghost?' ghost':'');b.textContent=label;b.onclick=()=>{note='';fn();render()};parent.append(b);return b}
function act(id){const result=state.act(id);note=result.msg;return result}
function rub(label,onMove){const area=document.createElement('div');area.id='rub';area.textContent=label;let last=null;
 area.onpointerdown=e=>{area.setPointerCapture?.(e.pointerId);last={x:e.clientX,y:e.clientY}};
 area.onpointermove=e=>{if(!last)return;const d=Math.hypot(e.clientX-last.x,e.clientY-last.y);last={x:e.clientX,y:e.clientY};if(onMove(d,area))render()};
 area.onpointerup=area.onpointercancel=()=>last=null;tasks.append(area)}
function head(task){const delay=hudDelay(state);$('workClock').innerHTML=hudClock(state)+(delay?` <small>${delay}</small>`:'');$('wallet').textContent=earnedLabel(state);$('flatPhase').textContent=clockLabel(state);$('flatTask').textContent=task;status.textContent=note}
function render(){
 tasks.replaceChildren();
 if(state.phase==='end'){head('오늘도 수고했어요');renderWorkdayEnd($('sheet'),state);return}
 if(state.phase==='break'){place('break');note='두 번째 손님까지 마쳤어요. 동료에게 카운터를 맡기고 점심을 먹으며 쉬어요. 쉬는 시간 60분은 일한 시간과 일당에 넣지 않아요.';head('잠깐 쉬어 가요');button('60분 쉬고 오후 영업 시작하기',()=>state.takeBreak());return}
 const [id,label]=state.objective();
 // 손님이 자리에서 마시는 동안: 반응을 본 뒤에 다음 일을 한다.
 if(state.tables.includes('occupied')){place('table');head('내가 만든 커피를 맛보는 순간');if(!note)status.textContent='손님이 자리에 앉았어요. 한 모금 마시는 모습을 지켜봐요.';button('손님이 한 모금 마시는 모습 보기',()=>{const i=state.tables.indexOf('occupied');note=`${state.records[i].reaction}`;state.leaveTable(i)});return}
 // 계산
 if(id==='customer'&&state.order&&!state.payment.ready){const p=state.payment;place('pay');head(label);
  if(!p.paid){
   if(p.method==='card')button('카드를 단말기에 대기',()=>{p.tap();state.completePayment();note='카드로 계산했어요. 영수증을 뽑아요.'});
   else if(!p.received){if(!note)status.textContent=`${state.order.drink} ${won(p.price)} · 손님이 ${won(p.tender)}을 내밀어요.`;button(`${won(p.tender)} 받기`,()=>p.receive())}
   else{status.textContent=note||`주문 ${won(p.price)} · 받은 돈 ${won(p.tender)} · 고른 거스름돈 ${won(p.selected)}`;
    const coins=document.createElement('div');coins.className='coins';tasks.append(coins);
    for(const n of [5000,1000,500,100])button(n.toLocaleString('ko-KR'),()=>p.add(n),{ghost:true,parent:coins}).setAttribute('aria-label',won(n)+' 고르기');
    button('빼기',()=>p.undo(),{ghost:true,parent:coins}).setAttribute('aria-label','마지막에 고른 돈 빼기');
    button('거스름돈 건네기',()=>{if(!p.give())note=`거스름돈이 맞지 않아요. 받은 돈 ${won(p.tender)}에서 ${won(p.price)}을 빼 봐요.`;else{state.completePayment();note='거스름돈을 건넸어요. 영수증을 뽑아요.'}})}
  }
  else if(p.printProgress<1)button('영수증 뽑기',()=>{for(let i=0;i<12;i++)p.print(.1)});
  else button('영수증을 손님에게 건네기',()=>{p.handReceipt();note='“영수증 잘 받았어요. 고맙습니다!”'});
  return}
 // 테이블 닦기
 if(id.startsWith('table')&&state.tables[Number(id.at(-1))]==='dirty'){place('table');head(label);let n=scrub.get(id)||0;
  rub(`얼룩 ${Math.round(n/4)}% 닦음 · 여기를 좌우로 문질러요`,(d,area)=>{n=Math.min(400,n+d);scrub.set(id,n);if(n>=400){scrub.delete(id);act(id);return true}area.textContent=`얼룩 ${Math.round(n/4)}% 닦음 · 여기를 좌우로 문질러요`;return false});return}
 // 컵 씻기
 if(id==='sink'&&state.washCups.some(c=>!c.shelved)){place('sink');head(label);
  const cup=state.washCups.find(c=>!c.shelved);
  if(cup.dry){button('건조대의 컵을 선반에 놓기',()=>{state.storeCup(cup);note='컵을 선반에 놓았어요. 다음 커피에 다시 써요.'});return}
  if(cup.progress<1){
   if(water){let n=scrub.get(cup)||0;rub(`커피 자국 ${Math.round(n/4)}% 지움 · 여기를 좌우로 문질러요`,(d,area)=>{n=Math.min(400,n+d);scrub.set(cup,n);if(n>=400){for(let z=-.35;z<=.4;z+=.1)cup.rub({x:-.4,z},{x:.4,z},true);note='자국을 다 지웠어요. 이제 헹궈요.';return true}area.textContent=`커피 자국 ${Math.round(n/4)}% 지움 · 여기를 좌우로 문질러요`;return false})}
   else if(!note)status.textContent='먼저 수도를 켜요.';
  }
  else if(!cup.rinsed){if(water)button('흐르는 물에 컵 헹구기',()=>{for(let i=0;i<16;i++)cup.rinse(.1,true,true);note='컵을 헹궜어요. 수도를 잠그고 건조대에 놓아요.'});else if(!note)status.textContent='먼저 수도를 켜요.'}
  else button('컵을 건조대에 놓기',()=>{cup.rack();water=false;note='컵을 건조대에 놓았어요.'});
  if(!cup.rinsed||water)button(water?'💧 수도 잠그기':'💧 수도 켜기',()=>water=!water,{ghost:water||cup.rinsed});
  return}
 // 물이나 우유 붓기
 if(id==='water'||id==='steam'){place('make');head(label);status.textContent=note||`손님 취향: ${state.order.preference} · 붓는 양 ${Math.round(amount*100)}%`;
  const input=document.createElement('input');input.type='range';input.min='.15';input.max='1.55';input.step='.05';input.value=amount;input.setAttribute('aria-label','붓는 양');
  input.oninput=()=>{amount=Number(input.value);status.textContent=`손님 취향: ${state.order.preference} · 붓는 양 ${Math.round(amount*100)}%`};tasks.append(input);
  button('이 양으로 완성하기',()=>{note=state.finishDrink(amount).msg;amount=1});return}
 place(id.startsWith('table')?'table':['sink','sign','customer','fridge','register'].includes(id)?id:'make');head(label);
 if(state.order&&!note)status.textContent=`${state.order.name} 님의 주문 · ${state.order.drink} · ${state.order.preference}`;
 button(label,()=>act(id));
 if(id==='customer'&&state.order&&state.cup===state.order.drink)button('싱크대에 비우고 다시 만들기',()=>act('sink'),{ghost:true});
}
$('start').onclick=()=>{$('intro').hidden=true};
render();

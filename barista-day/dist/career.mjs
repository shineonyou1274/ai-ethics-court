// 체험 시계, 위쪽 띠의 글, 퇴근 뒤 화면(남기·넘기기 → 일당 명세서 → 돌아보기 → 기록을 남긴 화면).
// 낱말과 순서는 shared/DESIGN.md 8절을 따른다.
import {openSendDialog} from './send-records.mjs';
import {salaryDay, RIASEC, makeRecord, checkRecord, saveRecordSafe, careernetUrl, walletSummary, loadMine, currentSession, won, MIN_WAGE, PAY_NOTE} from './shared/workday.js';

export const MOMENTS = [
  {label:'간판을 뒤집고 하루를 연 순간',type:'E'},
  {label:'주문을 받고 손님과 이야기한 순간',type:'S'},
  {label:'원두를 갈고 에스프레소를 내린 순간',type:'R'},
  {label:'손님 취향에 맞춰 붓는 양을 조절한 순간',type:'I'},
  {label:'계산 금액과 영수증을 확인한 순간',type:'C'},
  {label:'컵을 씻어 선반에 정리한 순간',type:'C'},
  {label:'테이블을 닦아 다음 손님 자리를 준비한 순간',type:'R'},
];
const ANNUAL = 3004; // 커리어넷 180, 음료조리사 평균 연봉(중앙값, 만 원)
const hhmm = min => `${String(Math.floor(min/60)).padStart(2,'0')}:${String(min%60).padStart(2,'0')}`;
const hours = min => `${Math.floor(min/60)}시간 ${min%60}분`;

// 실제로 기다린 시간이 아니라, 마친 일에 따라 가는 체험 시계. 쉬는 시간 60분은 두 번째 손님 뒤에 넣는다.
// 다시 만든 음료 한 잔은 15분 밀림. 120분을 넘는 일은 다음 근무자에게 넘기는 것으로 단순하게 했다.
export function workClock(state) {
  let base = state.phase==='prep' ? (state.washed?15:0) : Math.min(420,30+state.index*130);
  // 문 닫는 일은 테이블 → 컵과 도구 씻기 → 남은 재료 넣기. 앞 손님 때 씻은 기록이 남아 있어도 시계가 뒤로 가지 않게 센다.
  if(state.phase==='close'){const c=state.cleaned,table=c.has('table');base=420+((table?1:0)+(table&&c.has('sink')?1:0)+(c.has('stock')?1:0))*15}
  if(state.phase==='end') base=480;
  const overtime=state.departureChoice==='stay' ? Math.min(120,state.wasted*15) : 0;
  const workedMin=base+overtime;
  const breakMin=state.breakTaken||state.phase==='end'?60:0;
  const endMin=510+workedMin+breakMin;
  return {start:'08:30',end:hhmm(endMin),breakMin,workedMin,shiftMin:480};
}
export function inWorkdaySite(path = globalThis.location?.pathname || '') {
  return /\/barista-day\/(?:index\.html|fallback\.html)?$/.test(path);
}
// 위쪽 띠: `바리스타 · 09:00` → 밀리면 `15분 밀림` → `🪙 12,300원`
export function earnedLabel(state) {
  return `🪙 ${won(salaryDay(ANNUAL,workClock(state).workedMin,480).total)}`;
}
export function hudClock(state) {
  return `바리스타 · ${workClock(state).end}`;
}
export function hudDelay(state) {
  return state.wasted && !state.departureChoice ? `${state.wasted*15}분 밀림` : '';
}
export function clockLabel(state) {
  const c=workClock(state);
  return `${c.end} · ${{prep:'문 열 준비',serve:`손님 ${Math.min(3,state.index+1)} / 3`,break:'쉬는 시간',close:'문 닫을 준비',end:'퇴근'}[state.phase]}`;
}
export function departureInfo(state) {
  const delayedMin=state.wasted*15;
  const overtimeMin=state.departureChoice==='stay'?Math.min(120,delayedMin):0;
  return {delayedMin,overtimeMin,handedOverMin:state.departureChoice?delayedMin-overtimeMin:0,
    energy:100-Math.ceil(overtimeMin/15)*4};
}
export function chooseDeparture(state,choice) {
  if(state.phase!=='end'||state.departureChoice||state.wasted===0||!['stay','handover'].includes(choice))return false;
  state.departureChoice=choice;return true;
}
export function endingFor(state) {
  const {handedOverMin,overtimeMin}=departureInfo(state);
  const matched=state.records.filter(r=>r.match).length;
  if(state.departureChoice==='handover')return {name:'남은 일을 넘기고 제시간에 마친 하루',icon:'🤝'};
  if(overtimeMin)return {name:handedOverMin?'두 시간 더 일하고 남은 일을 넘긴 하루':'남아서 다시 만든 잔까지 마무리한 하루',icon:'🌙'};
  if(state.wasted)return {name:'다시 만들어 보며 배운 하루',icon:'🔄'};
  if(state.records.length>0&&matched===state.records.length)return {name:'모든 손님의 취향에 맞춘 하루',icon:'☕'};
  if(matched>0)return {name:'서로 다른 커피 취향을 알아간 하루',icon:'🌱'};
  return {name:'손님 반응에서 다음 한 잔을 배운 하루',icon:'📝'};
}
export function recordFor(state, like, hard) {
  if(state.workdaySession && state.workdaySession!==currentSession().id)throw new Error('출근하는 사람이 바뀌었어요. 새로 출근한 뒤에 기록을 남겨 주세요.');
  if(state.phase!=='end') throw new Error('하루를 마친 뒤에 기록을 남길 수 있어요.');
  if(state.wasted>0&&!state.departureChoice)throw new Error('남을지 넘길지 먼저 골라 주세요.');
  const clock=workClock(state);
  return makeRecord({app:'barista-day',place:'cafe',job:{id:'barista',name:'바리스타',careernet:'180'},
    annual:ANNUAL,wageYear:2021,wageBasis:'음료조리사',shift:clock,workedMin:clock.workedMin,shiftMin:480,
    ending:endingFor(state),like,hard,
    extra:{sales:state.sales,materials:state.cost,drinks:state.records.length,satisfaction:state.tips,
      remakes:state.wasted,handedOverMin:departureInfo(state).handedOverMin,energy:departureInfo(state).energy,departureChoice:state.departureChoice||'on-time',matchedDrinks:state.records.filter(r=>r.match).length,mode:state.accessibleMode?'touch':'3d'}});
}

const sessions=new WeakMap();
// 순간 카드: 한 번 누르면 💛 끌린 순간, 다른 카드를 누르면 🪨 버거운 순간, 다시 누르면 풀린다.
export function pickMoment(pick,k) {
  if(k===pick.like)pick.like=null;
  else if(k===pick.hard)pick.hard=null;
  else if(pick.like===null)pick.like=k;
  else if(pick.hard===null)pick.hard=k;
  else pick.like=k;
  return pick;
}

export function renderWorkdayEnd(container,state) {
  container.hidden=false;
  const find=id=>container.querySelector('#'+id);
  const show=html=>{container.innerHTML=`<section class="sheet career-end">${html}</section>`;container.querySelector('.sheet')?.scrollTo?.(0,0)};

  // ── 늦게 마친 날: 남을지 넘길지 ──
  if(state.wasted>0&&!state.departureChoice){
    const delayed=state.wasted*15,over=Math.min(120,delayed),extraPay=salaryDay(ANNUAL,480+over,480).overtime;
    show(`<p class="eyebrow">17:30 · 퇴근 시간</p><h2>남은 일을 어떻게 할까요?</h2>
      <p>음료 ${state.wasted}잔을 다시 만들어서 문 닫는 일이 ${delayed}분 밀렸어요.</p>
      <button id="stayLate" class="choice"><span class="n">1</span><span><b>남아서 마치기</b>${over}분 더 일해요. 연장 근무 수당 +${won(extraPay)}<br>에너지 100 → ${100-Math.ceil(over/15)*4}${delayed>120?` · 남은 ${delayed-120}분은 다음 근무자에게 넘겨요`:''}</span></button>
      <button id="handOver" class="choice"><span class="n">2</span><span><b>넘기고 제시간에 퇴근하기</b>17:30에 퇴근해요. 연장 근무 수당은 없어요.<br>${delayed}분어치 일을 다음 근무자에게 넘겨요 · 에너지 100 그대로</span></button>
      <p class="fine">체험 속 시간이에요. 어느 쪽도 정답이 아니고, 적성 점수도 아니에요. 연장 근무는 120분까지예요. 에너지는 이 체험에서만 쓰는 단순한 표시예요.</p><div class="dock"></div>`);
    for(const [id,choice] of [['stayLate','stay'],['handOver','handover']])find(id).onclick=()=>{if(chooseDeparture(state,choice))renderWorkdayEnd(container,state)};
    return;
  }

  const clock=workClock(state),pay=salaryDay(ANNUAL,clock.workedMin,480),ending=endingFor(state),info=departureInfo(state);
  let session=sessions.get(state);
  if(!session){session={step:'slip',saved:false,record:null,like:null,hard:null};sessions.set(state,session)}

  // ── 1. 일당 명세서 ──
  if(session.step==='slip'){
    show(`<p class="eyebrow">퇴근 · ${clock.end}</p><h2>오늘의 일당 명세서</h2>
      <p class="pay-big">🪙 ${won(pay.total)}<small>세금·보험료 떼기 전</small></p>
      <p class="pay-note">${PAY_NOTE}</p>
      <div class="wd-card"><table class="wd-slip">
        <tr><td>기본급<small>시급 ${won(pay.hourly)} × 8시간</small></td><td>${won(pay.base)}</td></tr>
        ${pay.overMin?`<tr><td>연장 근무 수당<small>시급 × 1.5 × ${pay.overMin}분</small></td><td class="up">+${won(pay.overtime)}</td></tr>`:''}
        <tr class="sum"><td>오늘 번 돈</td><td>${won(pay.total)}</td></tr></table>
        <p class="fine">08:30–${clock.end} · 쉬는 시간 60분 · 일한 시간 ${hours(clock.workedMin)}${state.wasted>0?`<br>다음 근무자에게 넘긴 일 ${info.handedOverMin}분 · 남은 에너지 ${info.energy} / 100`:''}</p></div>
      <details class="wd-card" open><summary>이 일당은 어떻게 나왔을까?</summary>
        <p>커리어넷에 실린 음료조리사의 평균 연봉(중앙값) 3,004만 원을 한 달 209시간으로 나눠 시급을 냈어요. ${pay.floored?`이렇게 계산하면 시급이 ${won(pay.raw)}인데, ${MIN_WAGE.year}년 최저 시급 ${won(MIN_WAGE.hourly)}보다 낮아서 최저 시급으로 계산했어요.`:`${MIN_WAGE.year}년 최저 시급 ${won(MIN_WAGE.hourly)}의 ${(pay.hourly/MIN_WAGE.hourly).toFixed(1)}배예요.`} 처음 일을 시작하면 이보다 적고, 경력과 일터에 따라 달라져요.</p>
        <p class="fine">자료: <a href="${careernetUrl('180')}" target="_blank" rel="noopener">커리어넷 직업정보</a>(워크넷, 2021년 기준, 음료조리사). 직업마다 조사한 사람 수가 적어서, 직업끼리 순위를 매기는 데 쓰면 안 돼요.</p>
        <p class="fine">체험 시계는 일을 하나 마칠 때마다 가요. 쉬는 시간 60분은 일한 시간에서 빼요. 음료를 다시 만들면 한 잔에 15분씩 밀려요. 연장 근무 수당은 시급의 1.5배이고 120분까지예요. 실제로 화면을 본 시간이나 실제 급여와는 달라요.</p></details>
      <details class="wd-card"><summary>가게 기록</summary>
        <p>판 돈 ${won(state.sales)} · 재료비 ${won(state.cost)}<br>만든 음료 ${state.records.length}잔 · 다시 만든 음료 ${state.wasted}잔<br>손님 만족 표시 ${state.tips}점</p>
        <p class="fine">가게가 번 돈은 내 일당과 달라요. 만족 표시는 일당에 더하지 않아요. 맛과 재료비는 단순하게 만든 체험이에요.</p></details>
      <div class="dock"><button id="toReflect" class="wd-btn">퇴근길, 오늘을 돌아보기</button></div>`);
    find('toReflect').onclick=()=>{session.step='reflect';renderWorkdayEnd(container,state)};
    return;
  }

  // ── 3. 기록을 남긴 화면 ──
  if(session.step==='done'){
    const w=walletSummary(loadMine());
    show(`<div class="done-badge"><div class="big">📒</div><h2>출근 기록에 남겼어요</h2><p>바리스타의 하루 · 🪙 ${won(pay.total)}</p></div>
      <div class="wd-card"><p>🔖 다녀온 직업 ${w.jobs.length}개 · ⏱ 일한 시간 ${hours(w.minutes)}</p><p class="fine">🪙 지금까지 받은 일당 ${won(w.total)}</p></div>
      <button id="again" class="wd-btn">같은 직업 다시 하기</button>
      <button id="sendDay" class="wd-btn ghost">선생님께 출근 기록 보내기</button>
      ${inWorkdaySite()?'<a class="home-link" href="../">← 다른 일터 고르기</a>':''}<div class="dock"></div>`);
    find('sendDay').onclick=openSendDialog;
    find('again').onclick=()=>location.reload();
    return;
  }

  // ── 2. 퇴근길 돌아보기 ──
  show(`<p class="eyebrow">바리스타의 하루</p><h2>퇴근길의 나</h2>
    <p class="ending-name">${ending.icon} ${ending.name}</p>
    <h3 id="ask"></h3>
    <div class="wd-moments">${MOMENTS.map((m,i)=>`<button id="moment-${i}" class="wd-moment" aria-pressed="false">${m.label}</button>`).join('')}</div>
    <div id="meaning" aria-live="polite"></div>
    <p class="fine">순간 하나로 나를 정할 수는 없어요. 여러 직업의 하루를 보내 보고, 흥미검사 결과와도 견주어 보세요.</p>
    <p id="recordStatus" role="status"></p>
    <div class="dock"><button id="saveDay" class="wd-btn" disabled>출근 기록에 남기기</button></div>`);
  const save=find('saveDay'),status=find('recordStatus');
  function paint(){
    const a=MOMENTS[session.like],b=MOMENTS[session.hard];
    for(let i=0;i<MOMENTS.length;i++){
      const button=find('moment-'+i),kind=session.like===i?'like':session.hard===i?'hard':'';
      button.className='wd-moment'+(kind?' '+kind:'');
      button.textContent=(kind==='like'?'💛 ':kind==='hard'?'🪨 ':'')+MOMENTS[i].label;
      button.setAttribute('aria-pressed',String(!!kind));
      button.setAttribute('aria-label',(kind==='like'?'끌린 순간: ':kind==='hard'?'버거운 순간: ':'')+MOMENTS[i].label);
    }
    find('ask').textContent=!a?'먼저, 오늘 가장 끌렸던 순간을 눌러 보세요. 💛':!b?'이번엔 가장 버거웠던 순간을 눌러 보세요. 🪨':'다시 누르면 풀려요. 다른 순간으로 바꿀 수 있어요.';
    find('meaning').innerHTML=a&&b?`<div class="wd-msg"><b>내 마음이 가리키는 쪽</b><br>끌린 순간은 <b>${RIASEC[a.type].what}</b>이었어요. 흥미 유형으로 치면 <b>${RIASEC[a.type].name}</b> 쪽의 일이에요.<br>버거웠던 순간은 <b>${RIASEC[b.type].what}</b>이었어요(${RIASEC[b.type].name} 쪽).<br>${a.type===b.type?'같은 종류의 일이 끌리기도, 버겁기도 했네요. 어떤 점이 달랐는지 떠올려 봐요.':'바리스타의 하루에는 둘 다 들어 있어요. 끌림이 버거움보다 클지 생각해 봐요.'}</div>`:'';
    save.disabled=!a||!b;
  }
  for(let i=0;i<MOMENTS.length;i++)find('moment-'+i).onclick=()=>{pickMoment(session,i);status.textContent='';paint()};
  save.onclick=()=>{
    if(session.saved||save.disabled)return;
    try {
      if(state.workdaySession && state.workdaySession!==currentSession().id)throw new Error('출근하는 사람이 바뀌었어요. 새로 출근해 주세요.');
      session.record ||= recordFor(state,MOMENTS[session.like],MOMENTS[session.hard]);
    } catch(e) {status.textContent=e.message;return}
    const errors=checkRecord(session.record);if(errors.length){status.textContent=errors.join(' / ');return}
    const result=saveRecordSafe(session.record);
    if(!result.ok){status.textContent='이 기기에 저장하지 못했어요. 저장 공간이 막혀 있거나 개인 정보 보호 모드일 수 있어요. 저장을 허용한 뒤 다시 눌러 주세요.';return}
    session.saved=true;session.step='done';
    renderWorkdayEnd(container,state);
  };
  paint();
}

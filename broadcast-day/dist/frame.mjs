// 박물관·방송국이 함께 쓰는 화면 틀이에요. 두 앱에 같은 파일을 둬요(고칠 때는 둘 다 같게).
// 낱말과 순서는 shared/DESIGN.md 8절을 따라요. 일터마다 다른 것은 setup() 에 넘기는 값뿐이에요.
import {won,manwon,PAY_NOTE,MIN_WAGE,salaryDay,RIASEC,hourlyOf,currentSession,needsWhoCheck,keepSession,startNewSession,checkRecord,saveRecordSafe,walletSummary,careernetUrl,loadMine} from './shared/workday.js';
import {openSendDialog} from './send-records.mjs';

export const el=id=>document.getElementById(id);
let cfg={},leave=null,quiet=0;

// cfg: {key, job, place, annual, careernet, wageYear, clock, duties:[세 줄], shift:'09:00–18:00'}
export function setup(config){
 cfg=config;
 const guarded=fn=>()=>{if(performance.now()>quiet)fn()}; // 화면이 막 바뀐 직후의 두 번째 누름이 아래 링크에 닿지 않게
 el('info').onclick=guarded(()=>el('sources').showModal());
 el('records').onclick=guarded(openSendDialog);
}
export const onLeave=fn=>{leave=fn};

// ── 알림 한 줄: 결과와 실수(밀린 시간은 칩으로) ──
export function say(text,{late=0,good=false,bad=false}={}){
 const box=el('feedback');box.className=good?'good':bad?'bad':'';box.replaceChildren();
 if(!text)return;
 if(good){const tick=document.createElement('b');tick.className='tick';tick.textContent='✓';tick.setAttribute('aria-hidden','true');box.append(tick,' ')}
 box.append(text);
 if(late){const chip=document.createElement('span');chip.className='chip';chip.textContent=late+'분 밀림';box.append(' ',chip)}
}
// 손 장면의 "지금 할 일 · 34%" 줄
export function task(name,progress=''){
 const box=el('task');box.replaceChildren();if(!name)return;
 box.append(name);if(progress!==''){const b=document.createElement('b');b.textContent=progress;box.append(' ',b)}
}
export function btn(label,fn,{ghost=false,parent=el('actions')}={}){
 const b=document.createElement('button');b.type='button';b.className='wd-btn'+(ghost?' ghost':'');b.textContent=label;b.onclick=fn;parent.append(b);return b;
}
export function link(label,fn,parent=el('extra')){
 const b=document.createElement('button');b.type='button';b.className='link';b.textContent=label;b.onclick=fn;parent.append(b);return b;
}
// 판단 장면의 번호 붙은 보기 카드. 어느 것도 먼저 칠하지 않아요.
export function choices(labels,pick){
 const list=document.createElement('div');list.className='choices';el('actions').append(list);
 labels.forEach((label,i)=>{const b=document.createElement('button');b.type='button';b.className='choice';
  const n=document.createElement('span');n.className='n';n.textContent=i+1;n.setAttribute('aria-hidden','true');
  const t=document.createElement('span');t.textContent=label;b.append(n,t);b.onclick=()=>pick(i);list.append(b)});
}
export function note(text,cls='fine',parent=el('extra')){const p=document.createElement('p');p.className=cls;p.textContent=text;parent.append(p);return p}

// mode: badge(첫 화면) · map(걷기) · choice(판단) · work(손 장면) · end(퇴근 뒤)
export function screen(mode,{eyebrow='',who='',title='',line=''}={}){
 leave?.();leave=null;document.body.dataset.mode=mode;
 const eye=el('eyebrow');eye.replaceChildren(eyebrow);if(who){const s=document.createElement('span');s.textContent=who;eye.append(' ',s)}
 el('title').textContent=title;el('line').textContent=line;el('line').hidden=!line;
 say('');task('');el('actions').replaceChildren();el('extra').replaceChildren();
 // 걷는 동안·퇴근 뒤 화면에서만 허브로 가는 길과 보내기를 둬요(한 화면에 한 번).
 el('hub').hidden=mode!=='badge'&&mode!=='saved';el('records').hidden=mode!=='badge'||!loadMine().length;
 if(mode==='saved')document.body.dataset.mode='end';
 quiet=performance.now()+450;window.scrollTo(0,0);
}
// 위쪽 띠: 직업 이름 · 시각 → N분 밀림 → 🪙 금액
export function hud(minute,delay,pay){
 el('status').textContent=cfg.job+' · '+cfg.clock(minute);el('delay').textContent=delay?delay+'분 밀림':'';el('pay').textContent='🪙 '+won(pay);
}
export function flatNotice(flat){el('flatNote').hidden=!flat}

// 저장이 막힌 기기에서는 세션 id 가 부를 때마다 달라져요. 그때는 "사람이 바뀌었다"고 보지 않아요.
export const sameSession=id=>{const now=currentSession().id;return now===id||now!==currentSession().id};

// ── 첫 화면: 함께 쓰는 기기면 "누구의 기록인가요?"를 먼저 물어요 ──
export function whoGate(then,{force=false}={}){
 if(!force&&!needsWhoCheck()){then();return}
 const n=loadMine().length;
 screen('badge',{eyebrow:cfg.place,title:'누구의 기록인가요?',line:'이 기기에 출근 기록 '+n+'개가 있어요. 학교 기기를 여럿이 함께 쓰면 앞사람 기록이 남아 있을 수 있어요.'});
 el('records').hidden=true; // 누구인지 고르기 전에는 보내기 길을 두지 않아요
 btn('내 기록이에요',()=>{keepSession();then()});
 btn('새로 출근하는 사람이에요',()=>{startNewSession();clearRun();then()},{ghost:true});
 note('새로 출근하면 앞사람 기록은 지우지 않고 숨겨요.');
}
export function badgeView({line,start,resume,again}){
 screen('badge',{eyebrow:cfg.place+' · 오늘의 명찰',title:cfg.job+'의 하루',line});
 const run=loadRun();
 if(run){btn(cfg.clock(run.clock)+'부터 이어 하기',()=>resume(run));btn('처음부터 출근하기',()=>{clearRun();start()},{ghost:true})}
 else btn('명찰 달고 출근하기',start);
 const h=hourlyOf(cfg.annual).hourly,box=el('extra');
 const card=document.createElement('div');card.className='wd-card badgeCard';
 const head=document.createElement('b');head.className='jua';head.textContent=cfg.job+'가 하는 일';
 const list=document.createElement('ul');for(const d of cfg.duties){const li=document.createElement('li');li.textContent=d;list.append(li)}
 const shift=document.createElement('p');shift.textContent=cfg.shift+' · 쉬는 시간 1시간 · 시급 '+won(h)+' · 8시간 일당 '+won(salaryDay(cfg.annual,480).total);
 card.append(head,list,shift);box.append(card);
 if(loadMine().length)link('다른 사람이 쓰던 기기인가요? 새로 출근하기',()=>whoGate(again,{force:true}));
}

// ── 하루 중간 저장: 이 탭 안에서만(새로 고침해도 이어 하기). 탭을 닫으면 사라져요 ──
const runKey=()=>cfg.key+'-run-v1';
export function saveRun(state){try{sessionStorage.setItem(runKey(),JSON.stringify({...state,session:currentSession().id}))}catch{/* 저장이 막혀도 체험은 돼요 */}}
export function clearRun(){try{sessionStorage.removeItem(runKey())}catch{/* 무시 */}}
function loadRun(){try{const r=JSON.parse(sessionStorage.getItem(runKey()));return r&&r.session===currentSession().id&&Number.isInteger(r.index)&&r.index>=0&&r.index<=cfg.scenes&&Number.isFinite(r.clock)?r:null}catch{return null}}

// ── 퇴근 뒤 1: 오늘의 일당 명세서 ──
export function payslipView({end,rest,delay,stay,next}){
 const worked=end-540-rest,pay=salaryDay(cfg.annual,worked),h=hourlyOf(cfg.annual);
 screen('end',{eyebrow:'퇴근 · '+cfg.clock(end),title:'오늘의 일당 명세서'});
 const big=document.createElement('p');big.className='payBig';big.textContent='🪙 '+won(pay.total);
 const fine=document.createElement('small');fine.textContent='세금·보험료 떼기 전';big.append(fine);
 const payNote=document.createElement('p');payNote.className='payNote';payNote.textContent=PAY_NOTE;
 const table=document.createElement('table');table.className='wd-slip';
 const row=(name,small,value,cls='')=>{const tr=table.insertRow();tr.className=cls;const a=tr.insertCell();a.textContent=name;if(small){const s=document.createElement('small');s.textContent=small;a.append(s)}tr.insertCell().textContent=value};
 row('기본급','시급 '+won(pay.hourly)+' × '+Math.min(worked,480)/60+'시간',won(pay.base));
 if(pay.overMin)row('연장 근무 수당','시급 × 1.5 × '+pay.overMin+'분','+'+won(pay.overtime));
 if(rest<60)row('쉬는 시간에 일한 시간','쉬는 시간 60분 가운데 '+rest+'분만 쉬었어요',(60-rest)+'분');
 row('오늘 번 돈','세금·보험료 떼기 전',won(pay.total),'sum');
 const head=el('title');head.after(big,payNote,table);
 leave=()=>{big.remove();payNote.remove();table.remove()};
 btn('퇴근길, 오늘을 돌아보기',next);
 const box=document.createElement('div');box.className='fact';
 const b=document.createElement('b');b.textContent='이 일당은 어떻게 나왔을까?';
 const text=document.createElement('p');
 text.textContent='커리어넷에 실린 '+cfg.job+'의 평균 연봉(중앙값) '+manwon(cfg.annual*10000)+'을 한 달 209시간으로 나눠 시급 '+won(h.hourly)+'을 냈어요. '+MIN_WAGE.year+'년 최저 시급 '+won(MIN_WAGE.hourly)+'의 '+(h.hourly/MIN_WAGE.hourly).toFixed(1)+'배예요. 처음 일을 시작하면 이보다 적고, 경력과 일터에 따라 달라져요.';
 const hours=document.createElement('p');
 hours.textContent=cfg.shift.slice(0,5)+'–'+cfg.clock(end)+' · 쉬는 시간 '+rest+'분 · 일한 시간 '+Math.floor(worked/60)+'시간'+(worked%60?' '+worked%60+'분':'')+(stay?' · '+delay+'분 더 남아 일했어요.':delay?' · 밀린 '+delay+'분어치 일은 다음 근무자에게 넘겼어요.':'');
 const src=document.createElement('a');src.href=careernetUrl(cfg.careernet);src.target='_blank';src.rel='noopener';src.className='src';src.textContent='자료: 커리어넷 '+cfg.job+' 직업정보 ('+cfg.wageYear+'년 기준)';
 const rank=document.createElement('p');rank.className='fine';rank.textContent='직업마다 조사한 사람 수가 적어서, 직업끼리 순위를 매기는 데 쓰지 않아요.';
 box.append(b,text,hours,src,rank);el('extra').append(box);
}

// ── 퇴근 뒤 2: 퇴근길의 나 — 카드를 눌러 💛 끌린 순간, 🪨 버거운 순간을 골라요 ──
export function reflectView({icon,ending,summary,moments,keep}){
 screen('end',{eyebrow:cfg.job+'의 하루 · 퇴근길의 나',title:icon+' '+ending,line:summary});
 let like=null,hard=null;
 const ask=document.createElement('h2');ask.id='ask';ask.setAttribute('aria-live','polite');
 const grid=document.createElement('div');grid.className='wd-moments';grid.id='moments';
 const meaning=document.createElement('div');meaning.id='meaning';
 el('line').after(ask,grid);leave=()=>{ask.remove();grid.remove()};
 const paint=()=>{
  grid.replaceChildren();
  moments.forEach(([label],k)=>{const b=document.createElement('button');b.type='button';b.className='wd-moment'+(k===like?' like':k===hard?' hard':'');
   b.textContent=(k===like?'💛 ':k===hard?'🪨 ':'')+label;b.setAttribute('aria-pressed',k===like||k===hard);
   b.onclick=()=>{ // 병원·소방서와 같은 순서: 첫 카드 💛, 다른 카드 🪨, 다시 누르면 풀려요
    if(like===null||(hard!==null&&k!==hard)){like=k===hard?like:k;if(k===hard)hard=null}
    else if(k===like)like=null;else hard=k;
    paint();grid.children[k]?.focus({preventScroll:true})};
   grid.append(b)});
  ask.textContent=like===null?'먼저, 오늘 가장 끌렸던 순간을 눌러요. 💛':hard===null?'이번엔 가장 버거웠던 순간을 눌러요. 🪨':'다른 순간을 눌러 바꿀 수도 있어요.';
  el('extra').replaceChildren(meaning);meaning.replaceChildren();el('actions').replaceChildren();
  if(like===null||hard===null)return;
  const a=RIASEC[moments[like][1]],b=RIASEC[moments[hard][1]];
  const box=document.createElement('div');box.className='fact';
  const head=document.createElement('b');head.textContent='내 마음이 가리키는 쪽';
  const p1=document.createElement('p');p1.textContent='끌린 순간은 '+a.what+'이었어요. 흥미 유형으로 치면 '+a.name+' 쪽의 일이에요.';
  const p2=document.createElement('p');p2.textContent='버거웠던 순간은 '+b.what+'이었어요('+b.name+' 쪽).';
  const p3=document.createElement('p');p3.textContent=moments[like][1]===moments[hard][1]?'같은 종류의 일이 끌리기도, 버겁기도 했네요. 어떤 조건에서 달랐는지 떠올려 봐요.':'이 직업의 하루에는 둘 다 들어 있어요. 끌림이 버거움보다 클지 생각해 봐요.';
  const p4=document.createElement('p');p4.className='fine';p4.textContent='순간 하나로 나를 정할 수는 없어요. 여러 직업의 하루를 보내 보고, 흥미검사 결과와도 견주어 봐요.';
  box.append(head,p1,p2,p3,p4);meaning.append(box);
  btn('출근 기록에 남기기',()=>keep(like,hard));
 };
 paint();
}

// ── 퇴근 뒤 3: 출근 기록을 남긴 화면 ──
export function savedView({record,session}){
 const draw=()=>{
  const changed=!sameSession(session),errors=changed?[]:checkRecord(record);
  const result=changed||errors.length?{ok:false}:saveRecordSafe(record);
  if(errors.length)console.warn('출근 기록 약속 어긋남',errors);
  if(result.ok)clearRun();
  screen('saved',{eyebrow:cfg.job+'의 하루 · 🪙 '+won(record.pay.total),title:result.ok?'📒 출근 기록에 남겼어요':'이 기기에 저장하지 못했어요',
   line:result.ok?'':changed?'출근하는 사람이 바뀌었어요. 처음 화면에서 내 기록으로 다시 시작해 주세요.':errors.length?'기록이 약속과 달라 남기지 못했어요. 선생님께 이 화면을 보여 주세요.':'저장 공간이 막혀 있거나 개인 정보 보호 모드일 수 있어요. 일당과 돌아보기는 화면에 남아 있어요.'});
  const list=document.createElement('ul');list.className='kept';
  for(const text of [record.ending.icon+' '+record.ending.name,'💛 끌린 순간 · '+record.like.label,'🪨 버거운 순간 · '+record.hard.label]){const li=document.createElement('li');li.textContent=text;list.append(li)}
  el('extra').append(list);
  if(result.ok){const w=walletSummary();note('지금까지 다녀온 직업 '+w.jobs.length+'곳 · 일한 시간 '+Math.floor(w.minutes/60)+'시간'+(w.minutes%60?' '+w.minutes%60+'분':'')+' · 받은 일당 '+won(w.total)+'(세전)')}
  if(!result.ok&&!changed&&!errors.length)btn('다시 남기기',draw);
  btn('같은 직업 다시 하기',()=>location.reload(),{ghost:!result.ok&&!changed&&!errors.length});
  if(result.ok||loadMine().length)btn('선생님께 출근 기록 보내기',openSendDialog,{ghost:true});
 };
 draw();
}

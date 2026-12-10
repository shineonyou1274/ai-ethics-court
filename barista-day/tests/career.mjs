import assert from 'node:assert/strict';
import {Shift} from '../dist/shift.mjs';
import {MOMENTS,inWorkdaySite,earnedLabel,hudClock,hudDelay,pickMoment,clockLabel,workClock,recordFor,renderWorkdayEnd,endingFor,chooseDeparture,departureInfo} from '../dist/career.mjs';
import {checkRecord,loadRecords,walletTotal,saveRecordSafe,careernetUrl,PAY_NOTE} from '../dist/shared/workday.js';
const s=new Shift();assert.throws(()=>recordFor(s,MOMENTS[0],MOMENTS[1]));
assert.equal(workClock(s).end,'08:30');s.phase='end';s.sales=13500;s.cost=2150;s.tips=600;
const r=recordFor(s,MOMENTS[3],MOMENTS[5]);assert.deepEqual(checkRecord(r),[]);assert.equal(r.pay.total,95840);assert.equal(r.shift.end,'17:30');assert.ok(new Set(MOMENTS.map(m=>m.type)).size>=4);assert.ok(r.id);
for(const wasted of [1,8,9])for(const choice of ['stay','handover']){
 const late=new Shift();late.phase='end';late.wasted=wasted;assert.equal(workClock(late).end,'17:30');assert.throws(()=>recordFor(late,MOMENTS[0],MOMENTS[1]));assert.equal(chooseDeparture(late,'bad'),false);assert.equal(chooseDeparture(late,choice),true);assert.equal(chooseDeparture(late,choice),false);
 const record=recordFor(late,MOMENTS[0],MOMENTS[1]);assert.deepEqual(checkRecord(record),[]);
 const over=choice==='stay'?Math.min(120,wasted*15):0;assert.equal(record.pay.overMin,over);assert.equal(record.extra.handedOverMin,wasted*15-over);assert.equal(record.extra.energy,100-Math.ceil(over/15)*4);
 if(!over){assert.equal(record.pay.total,95840);assert.equal(record.shift.end,'17:30')}else if(wasted===1){assert.equal(record.pay.total,100330);assert.equal(record.shift.end,'17:45')}else assert.equal(record.shift.end,'19:30');
}
assert.equal(chooseDeparture(s,'stay'),false);
s.records=[{match:true},{match:true},{match:true}];assert.match(endingFor(s).name,/모든/);s.records[1].match=false;assert.match(endingFor(s).name,/서로 다른/);s.records=[];assert.match(endingFor(s).name,/다음 한 잔/);
let raw=null;globalThis.localStorage={getItem:k=>k==='workday-session-v1'?JSON.stringify({id:'test-person'}):raw,setItem:(_,v)=>raw=v};
const els=new Map();const container={hidden:true,innerHTML:'',querySelector(sel){if(!els.has(sel))els.set(sel,{value:'',disabled:false,textContent:'',setAttribute(k,v){this[k]=v}});return els.get(sel)}};
// 1) 일당 명세서 → 2) 돌아보기 → 3) 기록을 남긴 화면
renderWorkdayEnd(container,s);assert.match(container.innerHTML,/오늘의 일당 명세서/);assert.match(container.innerHTML,/<details class="wd-card" open><summary>이 일당은 어떻게 나왔을까\?/);assert.match(container.innerHTML,/<details class="wd-card"><summary>가게 기록/);assert.ok(container.innerHTML.includes(PAY_NOTE));assert.ok(container.innerHTML.includes(careernetUrl('180')));assert.ok(!container.innerHTML.includes('<select'));assert.ok(!container.innerHTML.includes('남은 힘'));assert.ok(!container.innerHTML.includes('id="saveDay"'));
els.get('#toReflect').onclick();assert.match(container.innerHTML,/퇴근길의 나/);assert.ok(!container.innerHTML.includes('오늘의 일당 명세서'));
const save=els.get('#saveDay');assert.equal(save.disabled,true);
els.get('#moment-0').onclick();assert.equal(save.disabled,true);assert.equal(els.get('#moment-0').className,'wd-moment like');assert.match(els.get('#moment-0').textContent,/^💛/);
els.get('#moment-0').onclick();assert.equal(els.get('#moment-0').className,'wd-moment');
els.get('#moment-0').onclick();els.get('#moment-1').onclick();assert.equal(save.disabled,false);assert.equal(els.get('#moment-1').className,'wd-moment hard');assert.match(els.get('#moment-1').textContent,/^🪨/);assert.equal(els.get('#moment-1')['aria-pressed'],'true');
assert.deepEqual(pickMoment({like:0,hard:1},2),{like:2,hard:1});assert.deepEqual(pickMoment({like:0,hard:1},1),{like:0,hard:null});
globalThis.localStorage.setItem=()=>{throw Error('blocked')};save.onclick();assert.match(els.get('#recordStatus').textContent,/저장하지 못/);assert.equal(save.disabled,false);
// Write succeeds but verification fails once; retry must retain the same record id.
let failRead=false;globalThis.localStorage.setItem=(_,v)=>{raw=v;failRead=true};globalThis.localStorage.getItem=k=>{if(k==='workday-session-v1')return JSON.stringify({id:'test-person'});if(failRead){failRead=false;throw Error('transient')}return raw};save.onclick();assert.match(container.innerHTML,/퇴근길의 나/);const firstId=JSON.parse(raw)[0].id;
globalThis.localStorage.setItem=(_,v)=>raw=v;save.onclick();assert.match(container.innerHTML,/출근 기록에 남겼어요/);assert.match(container.innerHTML,/같은 직업 다시 하기/);assert.match(container.innerHTML,/선생님께 출근 기록 보내기/);save.onclick();assert.equal(loadRecords().length,1);assert.equal(loadRecords()[0].id,firstId);assert.equal(walletTotal(),95840);assert.equal(saveRecordSafe(loadRecords()[0]).duplicate,true);renderWorkdayEnd(container,s);assert.match(container.innerHTML,/출근 기록에 남겼어요/);assert.equal(loadRecords().length,1);
const late=new Shift();late.phase='end';late.wasted=1;renderWorkdayEnd(container,late);assert.match(container.innerHTML,/남아서 마치기/);assert.match(container.innerHTML,/넘기고 제시간에 퇴근하기/);assert.ok(!container.innerHTML.includes('id="saveDay"'));els.get('#handOver').onclick();assert.equal(departureInfo(late).handedOverMin,15);assert.match(container.innerHTML,/오늘의 일당 명세서/);assert.match(container.innerHTML,/95,840원/);
console.log('PASS: departure branches/cap/energy, varied endings, source link/cards, safe save failure/retry with stable ID and no duplicate.');

for(const path of ['/barista-day/','/barista-day/index.html','/barista-day/fallback.html'])assert.equal(inWorkdaySite(path),true);
for(const path of ['/','/index.html','/dist/','/barista-day-extra/'])assert.equal(inWorkdaySite(path),false);
const hud=new Shift();assert.match(earnedLabel(hud),/0원/);hud.washed=true;assert.match(earnedLabel(hud),/3,000원/);hud.sales=999999;assert.ok(!earnedLabel(hud).includes('999'));assert.equal(earnedLabel(new Shift()),'🪙 0원');assert.equal(hudClock(new Shift()),'바리스타 · 08:30');assert.equal(hudDelay(hud),'');hud.wasted=2;assert.equal(hudDelay(hud),'30분 밀림');
globalThis.location={pathname:'/barista-day/'};renderWorkdayEnd(container,s);assert.match(container.innerHTML,/href="\.\.\/"/);assert.equal(container.innerHTML.split('다른 일터 고르기').length,2,'home link appears once');
globalThis.location={pathname:'/'};renderWorkdayEnd(container,s);assert.ok(!container.innerHTML.includes('href="../"'));
const onTime=new Shift();onTime.phase='end';renderWorkdayEnd(container,onTime);assert.ok(container.innerHTML.includes(PAY_NOTE));assert.ok(!container.innerHTML.includes('<td>연장 근무 수당'));
console.log('PASS: contextual home link, earned wages independent of sales, delay HUD and no empty overtime row.');

const resting=new Shift();resting.phase='break';assert.match(clockLabel(resting),/쉬는 시간/);assert.doesNotMatch(clockLabel(resting),/undefined/);

// 문 닫을 준비: 앞에서 컵을 씻어 둔 기록이 있어도 시계와 일당이 뒤로 가지 않는다.
const closing=new Shift();closing.phase='close';closing.index=3;closing.breakTaken=true;closing.cleaned=new Set(['sink']);assert.equal(workClock(closing).end,'16:30');closing.cleaned.delete('sink');assert.equal(workClock(closing).end,'16:30');closing.cleaned.add('table');assert.equal(workClock(closing).end,'16:45');closing.cleaned.add('sink');assert.equal(workClock(closing).end,'17:00');closing.cleaned.add('stock');assert.equal(workClock(closing).end,'17:15');
console.log('PASS: closing clock never runs backwards.');

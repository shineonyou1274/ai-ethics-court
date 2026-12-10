import assert from 'node:assert/strict';
// 그림과 버튼 화면(3D 없음)으로 하루를 끝까지: 세 주문, 현금·카드·영수증, 붓기, 문지르기, 컵 씻어 다시 쓰기, 일당 명세서.
const elements=new Map();function element(){return {children:[],textContent:'',value:'',hidden:false,className:'',append(e){this.children.push(e)},replaceChildren(){this.children=[]},setAttribute(k,v){this[k]=v},setPointerCapture(){},querySelector(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)}}}
globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},createElement:element};
await import('../dist/fallback.mjs');const tasks=elements.get('tasks'),status=elements.get('status');
assert.equal(elements.get('workClock').innerHTML,'바리스타 · 08:30');assert.equal(elements.get('wallet').textContent,'🪙 0원');
elements.get('start').onclick();assert.equal(elements.get('intro').hidden,true);
const flat=list=>list.flatMap(e=>[e,...flat(e.children||[])]);
let cashOrder=0,selected=false,sawBreak=false,statuses=new Set();
for(let step=0;step<200;step++){
 if(elements.get('sheet')?.innerHTML?.includes('오늘의 일당 명세서'))break;
 statuses.add(status.textContent);
 const all=flat(tasks.children),buttons=all.filter(e=>e.onclick),rub=all.find(e=>e.onpointerdown),find=text=>buttons.find(e=>e.textContent===text);
 for(const b of buttons)assert.match(b.className,/^wd-btn/,'every control is a shared button');
 if(find('60분 쉬고 오후 영업 시작하기'))sawBreak=true;
 if(rub){rub.onpointerdown({pointerId:1,clientX:0,clientY:0});for(let i=1;i<=4;i++)rub.onpointermove({clientX:i*120,clientY:0});continue}
 if(find('💧 수도 켜기')){find('💧 수도 켜기').onclick();continue}
 if(find('거스름돈 건네기')){
  if(!selected){cashOrder++;find(cashOrder===1?'1,000':'5,000').onclick();if(cashOrder===2)all.filter(e=>e.onclick).find(e=>e.textContent==='500').onclick();selected=true;assert.match(status.textContent,/고른 거스름돈 (1,000|5,500)원/);continue}
  find('거스름돈 건네기').onclick();selected=false;continue}
 const b=buttons.find(e=>!['💧 수도 잠그기','싱크대에 비우고 다시 만들기'].includes(e.textContent));assert.ok(b,`step ${step}: actionable control`);b.onclick();
}
const sheet=elements.get('sheet').innerHTML;assert.match(sheet,/오늘의 일당 명세서/);assert.match(sheet,/95,840원/);assert.match(sheet,/13,500원/);assert.ok(sawBreak);assert.equal(cashOrder,2);
for(const text of statuses)assert.doesNotMatch(text,/undefined|NaN|주세요|니다\./);
console.log('PASS: flat mode completes three orders, cash/card/receipt, pouring, rubbing, washing, reuse, break and the payslip with shared buttons.');

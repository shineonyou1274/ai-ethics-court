// Small HTML pieces shared by every screen, so buttons and chips look the same everywhere.
export const button=(id,label)=>`<button class="wd-btn" id="${id}">${label}</button>`;
export const ghost=(id,label)=>`<button class="wd-btn ghost mini" id="${id}">${label}</button>`;
// 판단 보기: 번호 붙은 카드. 어느 보기도 주 버튼처럼 칠하지 않아요.
export const choice=(id,n,label,sub='')=>`<button class="choice" id="${id}"><span class="n">${n}</span><span>${label}${sub?`<small>${sub}</small>`:''}</span></button>`;
export const chip=(text,kind='')=>`<span class="chip ${kind}">${text}</span>`;
// 손 장면: 지금 할 일 이름과 진행(n / m 또는 %). 마치면 초록 체크.
export const todoNow=(name,progress,done=false)=>`<b>${done?'✓ ':''}${name}</b><small>${progress}</small>`;
export const delayChip=min=>min?`${min}분 밀림`:'';

// Safety net for scene changes under a finger (or a held mouse button).
// 1) If the thing that was pressed has been replaced by a new screen, the release must not press
//    whatever now lies under the finger (the trial ended while holding the joystick, and the release
//    landed on "← 시험동으로").
// 2) After such a change Chrome can drop the click of the very next tap. If a tap on a button ends
//    without a click, we deliver that click ourselves, once.
export function tapSafe(root=document){
 let down=null,stale=null,pending=null,made=null;
 root.addEventListener('pointerdown',e=>{down={target:e.target,b:e.target.closest?.('button'),x:e.clientX,y:e.clientY,touch:e.pointerType==='touch'}},true);
 root.addEventListener('pointerup',e=>{
  const d=down;down=null;if(!d)return;
  if(!d.target.isConnected){stale=performance.now();return}
  if(!d.touch||!d.b)return;
  const b=e.target.closest?.('button');if(b!==d.b||b.disabled||Math.hypot(e.clientX-d.x,e.clientY-d.y)>12)return;
  clearTimeout(pending?.timer);
  pending={b,timer:setTimeout(()=>{pending=null;if(b.isConnected&&!b.disabled){made={b,at:performance.now()};b.click()}},160)};
 },true);
 root.addEventListener('pointercancel',()=>{down=null},true);
 root.addEventListener('click',e=>{
  if(!e.isTrusted)return;
  if(stale&&performance.now()-stale<500){stale=null;e.stopImmediatePropagation();e.preventDefault();return}
  const b=e.target.closest?.('button');
  if(pending&&pending.b===b){clearTimeout(pending.timer);pending=null}
  if(made&&made.b===b&&performance.now()-made.at<600){made=null;e.stopImmediatePropagation();e.preventDefault()}
 },true);
}

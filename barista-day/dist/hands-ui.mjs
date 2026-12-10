// 손 장면의 "지금 할 일" 한 줄: 동그라미(마친 것은 초록) + 이름 + %(또는 n / m).
// 네 가지 손 장면(계산, 커피 만들기, 테이블 정리, 컵 씻기)이 같은 모양을 쓴다.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function showNow(el,{step=0,total=1,name='',num='',sub='',ratio=null,done=false}){
 if(!el)return;
 const dots=Array.from({length:total},(_,i)=>`<i class="${done||i<step?'done':i===step?'cur':''}"></i>`).join('');
 const bar=ratio===null||done?'':`<span class="bar" style="width:${Math.round(Math.max(0,Math.min(1,ratio))*100)}%"></span>`;
 const html=`<span class="dots" aria-hidden="true">${dots}</span><b>${esc(name)}</b>${num?`<span class="num">${esc(num)}</span>`:''}${sub?`<span class="sub">${esc(sub)}</span>`:''}${bar}`;
 if(el.nowHtml===html)return;
 el.nowHtml=html;el.className='wp-now'+(done?' all':'');el.innerHTML=html;
}
export const won=n=>Math.round(n).toLocaleString('ko-KR')+'원';

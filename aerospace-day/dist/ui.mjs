// Small HTML pieces shared by every screen, so buttons and chips look the same everywhere.
export const button=(id,label)=>`<button class="wd-btn" id="${id}">${label}</button>`;
export const ghost=(id,label)=>`<button class="wd-btn ghost mini" id="${id}">${label}</button>`;
// 판단 보기: 번호 붙은 카드. 어느 보기도 주 버튼처럼 칠하지 않아요.
export const choice=(id,n,label,sub='')=>`<button class="choice" id="${id}"><span class="n">${n}</span><span>${label}${sub?`<small>${sub}</small>`:''}</span></button>`;
export const chip=(text,kind='')=>`<span class="chip ${kind}">${text}</span>`;
// 손 장면: 지금 할 일 이름과 진행(n / m 또는 %). 마치면 초록 체크.
export const todoNow=(name,progress,done=false)=>`<b>${done?'✓ ':''}${name}</b><small>${progress}</small>`;
export const delayChip=min=>min?`${min}분 밀림`:'';

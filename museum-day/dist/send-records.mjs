import {loadMine,currentSession} from './shared/workday.js';
import {encodeRecords} from './shared/collect.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Name/code exist only in this temporary dialog. No storage writes or requests.
export function openSendDialog(){
 const owner=currentSession().id,records=loadMine(),dialog=document.createElement('dialog');
 dialog.className='send-records';dialog.setAttribute('aria-labelledby','sendTitle');
 dialog.innerHTML=`<h2 id="sendTitle">선생님께 출근 기록 보내기</h2>${records.length?`
 <p>지금 출근하는 사람의 기록 ${records.length}개를 함께 보내요. 다른 일터에서 남긴 기록도 함께 들어가요.</p>
 <ul>${records.map(r=>`<li>${esc(r.job?.name)} · ${esc(r.date)}</li>`).join('')}</ul>
 <label for="sendName">번호나 이름</label><input id="sendName" maxlength="20" autocomplete="off" placeholder="예: 12번 또는 선생님이 정한 별명" required>
 <p>번호나 이름은 코드 안에만 들어가고, 이 기기에는 남기지 않아요. 코드를 만들거나 복사해도 저절로 보내지지 않아요.</p>
 <button id="makeCode">코드 만들기</button><div id="codeArea" hidden><label for="recordCode">내 출근 기록 코드</label><p class="only">이 코드는 선생님께만 보내요. 친구들이 보는 곳에는 올리지 않아요.</p><textarea id="recordCode" rows="4" readonly spellcheck="false"></textarea><button id="copyCode">복사하기</button><p>코드에는 번호나 이름, 직업, 날짜, 일당, 퇴근길 한 줄과 고른 순간·흥미 유형이 들어 있어요.</p></div>
 `:'<p>아직 남긴 출근 기록이 없어요. 하루를 마치고 출근 기록에 남긴 뒤 다시 열어 주세요.</p>'}
 <p id="sendStatus" role="status" aria-live="polite"></p><button id="closeSend">돌아가기</button>`;
 document.body.append(dialog);
 const find=id=>dialog.querySelector('#'+id),status=find('sendStatus');
 find('closeSend').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{dialog.replaceChildren();dialog.remove()},{once:true});
 if(records.length){
  const name=find('sendName'),code=find('recordCode'),area=find('codeArea');
  name.oninput=()=>{area.hidden=true;code.value='';status.textContent=''};
  find('makeCode').onclick=()=>{
   if(currentSession().id!==owner){area.hidden=true;code.value='';status.textContent='출근하는 사람이 바뀌었어요. 창을 닫고 다시 열어 주세요.';return}
   if(!name.value.trim()){status.textContent='번호나 이름을 먼저 적어 주세요.';name.focus();return}
   code.value=encodeRecords(loadMine(),name.value.trim());area.hidden=false;status.textContent='코드를 만들었어요. 복사해서 선생님께만 보내요.';area.scrollIntoView?.({block:'nearest'});
  };
  find('copyCode').onclick=async()=>{
   if(currentSession().id!==owner){code.value='';area.hidden=true;status.textContent='출근하는 사람이 바뀌었어요. 창을 다시 열어 주세요.';return}
   if(!code.value)return;
   try{await navigator.clipboard.writeText(code.value);status.textContent='복사했어요. 이 코드는 선생님께만 보내요.'}
   catch{code.focus();code.select();status.textContent='저절로 복사되지 않았어요. 고른 코드를 길게 눌러 직접 복사해 주세요.'}
  };
 }
 dialog.showModal();return dialog;
}

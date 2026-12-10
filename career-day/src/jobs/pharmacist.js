// 약사 — 병원 약제실의 하루. 등장인물과 기록은 모두 가상이다.
// 약 이름이나 복용법을 가르치지 않는다. 판단은 설명할 시간, 확인하는 방법, 팀과 나누는 일만 다룬다.
import { floorDay } from './_floor-day.js';

const job = {
  id: 'pharmacist', name: '약사', title: '병원 약제실의 하루', place: 'hospital', walk: true, floor: 'pharmacist', room: 'pharmacy',
  careernet: '23', color: '#89a9af', look: { coat: '#f7f7f1', hair: 1, outfit: 'white' }, uniform: '가운',
  pay: 'salary', shift: { start: '09:00', end: '18:00', breakMin: 60 },
  person: '오가온',
  intro: '처방을 검토하고 의료진과 확인하며, 환자가 약에 관한 설명을 이해할 수 있도록 돕는 하루예요.',
};

const day = {
  records: [['오늘의 일정', '처방 검토 · 조제 과정 확인 · 상담'], ['확인할 것', '의료진에게 물어볼 처방 1건'], ['가온 님의 요청', '설명을 다시 듣고 싶음 · 질문 수첩 있음']],
  first: {
    title: '첫 만남의 한마디', body: '상담실에 가온 님이 질문을 적은 수첩을 들고 왔어요. 검토할 처방도 쌓여 있어요.',
    speaker: '가상 인물 · 오가온', speech: '“받은 설명 중 헷갈리는 부분을 다시 여쭤보고 싶어요.”',
    options: [
      { label: '가온 님의 질문 수첩을 처음부터 하나씩 함께 짚기', fx: { care: 11, delay: 14, energy: -3 }, reply: '수첩의 물음표가 하나씩 지워졌어요. 그동안 검토할 처방이 더 쌓였어요.', moment: '질문 수첩을 함께 짚은 순간', type: 'S' },
      { label: '가장 헷갈리는 한 가지를 먼저 풀고, 나머지는 안내문으로 드리기', fx: { care: 6, delay: 5 }, flag: 'sheet', reply: '“이게 제일 궁금했어요.” 나머지는 집에서 볼 수 있는 안내문에 담았어요.', moment: '가장 급한 질문부터 푼 순간', type: 'C' },
      { label: '처방 검토를 먼저 마치고, 오후 상담 시간을 잡아 드리기', fx: { care: -1, team: 4 }, flag: 'promise', reply: '“3시에 다시 올게요.” 처방 검토가 제때 이어졌어요. 오후에 지킬 약속이 생겼어요.', moment: '상담 시간을 따로 잡은 순간', type: 'C' },
    ],
  },
  order: {
    title: '한 번 더 확인하는 아침', body: '바쁘게 들어오는 처방 사이에서도 확인 과정을 건너뛰지 않아요. 순서를 맞춰 봐요.',
    steps: ['처방을 접수하기', '대상자 정보와 처방 내용 대조하기', '확인이 필요한 부분은 담당 의료진에게 묻기', '확인된 처방의 조제와 복약 안내 준비하기'],
    why: '누구의 처방인지, 맞는 처방인지 확인한 뒤에 준비해야 해요.', moment: '처방 확인 순서를 맞춘 순간', type: 'C',
  },
  // 손으로 하는 일
  after: {
    order: [{
      kind: 'hands', game: 'rxcheck', closeup: true, atOff: 110, place: 'pharmacy', title: '나가기 전에 한 번 더',
      body: '가온 님에게 갈 약 봉투가 준비됐어요. 처방전과 한 줄씩 견주어 다른 곳이 없는지 확인해요. (약 이름은 모두 가상이에요)',
      moment: '처방전과 약 봉투를 대조한 순간', type: 'C',
      fact: '약이 환자에게 가기 전, 처방전과 준비된 약을 한 번 더 대조해요. 동료와 함께 확인하기도 해요.',
      rx: [{ name: '모아정', times: '하루 2번', days: '5일' }, { name: '다솜캡슐', times: '하루 1번', days: '5일' }, { name: '하늘시럽', times: '하루 3번', days: '5일' }, { name: '포근연고', times: '하루 2번', days: '바르는 약' }],
      bag: [{ name: '모아정', times: '하루 2번', days: '5일' }, { name: '다솜캡슐', times: '하루 2번', days: '5일' }, { name: '하늘시럽', times: '하루 3번', days: '7일' }, { name: '포근연고', times: '하루 2번', days: '바르는 약' }],
      grades: {
        sure: { fx: { care: 3, team: 2, delay: 4, energy: -2 }, text: '다른 곳을 정확히 짚었어요. 동료와 함께 바로잡아 봉투를 다시 준비했어요.' },
        recheck: { fx: { care: 1, delay: 7, energy: -3 }, moment: '헷갈리며 끝까지 대조한 순간', text: '같은 칸을 다르다고 짚기도 했지만, 끝까지 대조해서 다른 곳을 찾았어요. 시간이 조금 더 들었어요.' },
      },
    }],
  },
  team: {
    title: '혼자 하는 일이 아니니까', body: '확인이 필요한 처방이 하나 있어요.',
    speaker: '약제실 동료', speech: '“이 처방, 의료진에게 어떻게 물어볼까요?”',
    options: [
      { label: '담당 의료진에게 직접 전화해 바로 확인하기', fx: { team: 5, delay: 6, energy: -3 }, reply: '통화 한 번에 답을 받았어요. 다른 일은 잠깐 멈췄어요.', moment: '직접 전화해 확인한 순간', type: 'E' },
      { label: '메신저로 묻고, 답이 올 때까지 다른 처방을 먼저 보기', fx: { team: 2, delay: 2 }, flag: 'waiting', reply: '질문을 보내 두고 다음 처방을 봐요. 답은 아직이에요.', moment: '질문을 보내 두고 다른 일을 이어 간 순간', type: 'C' },
      { label: '질문을 모아 두었다가 오후 회의 때 한꺼번에 묻기', fx: { energy: 3, team: -2 }, flag: 'batched', reply: '오전이 조용히 지나갔어요. 그 처방은 아직 멈춰 있어요.', moment: '질문을 모아 두기로 한 순간', type: 'C' },
    ],
  },
  incident: {
    title: '오후 상담 순서 정하기', body: '누구부터 상담할까요?',
    speaker: '약제실 동료', speech: '“다섯 분이 기다려요.”',
    ripple: [
      { if: (s) => s.flags.batched, text: '오전에 미뤄 둔 질문의 답을 아직 못 받아, 처리할 처방까지 쌓였어요.', fx: { delay: 8, team: -3 } },
      { if: (s) => s.flags.waiting, text: '메신저 답이 와 있어요. 멈춰 있던 처방 하나가 풀렸어요.', fx: { delay: -4 } },
      { if: (s) => s.flags.promise, text: '가온 님과 잡아 둔 오후 상담 시간도 다가와요.', fx: { energy: -3 } },
    ],
    options: [
      { label: '기다린 순서대로 나눠 맡기', fx: { care: 6, team: 3, delay: 8, energy: -4 }, reply: '동료와 나눠 맡으니 줄이 줄어들기 시작해요.', moment: '동료와 상담을 나눈 순간', type: 'E' },
      { label: '한 분씩 충분히 설명하기', fx: { care: 10, team: -5, delay: 14, energy: -3 }, reply: '설명을 들은 분들은 고개를 끄덕여요. 기다리는 줄은 동료가 버텨 줬어요.', moment: '한 분씩 충분히 설명한 순간', type: 'S' },
      { label: '공통 질문은 안내문으로 드리기', fx: { care: 4, team: 2, delay: 6, energy: -2 }, reply: '같은 질문이 줄었어요. 안내문을 만드는 데 시간이 조금 들었어요.', moment: '안내문을 만들어 나눈 순간', type: 'A' },
    ],
  },
  pick: {
    id: 'handoff', title: '질문을 이어 주는 기록', body: '상담 기록에 꼭 남길 것 세 가지를 골라요.', need: 3, moment: '상담 기록을 고른 순간', type: 'C',
    items: [
      { label: '가온 님이 헷갈려한 부분', ok: true },
      { label: '오늘 다시 설명한 내용', ok: true },
      { label: '아직 답을 기다리는 질문', ok: true },
      { label: '가온 님 가족의 병에 대한 내 짐작', ok: false, why: '확인하지 않은 짐작은 기록에 남기지 않아요.' },
      { label: '“이 약은 안 먹어도 될 것 같다.”는 내 생각', ok: false, why: '처방을 바꾸는 판단은 담당 의료진과 함께 정해요.' },
      { label: '상담실 밖에서 들은 다른 환자 이야기', ok: false, why: '다른 사람의 이야기는 이 기록에 넣지 않아요.' },
    ],
  },
  thanks: [
    { if: (s) => s.flags.sheet, text: '“안내문에 적어 주신 건 집에서 다시 볼게요.”', fx: { care: 2 } },
    { text: '“질문 수첩을 하나씩 함께 읽으니 헷갈리던 부분을 찾았어요.”' },
  ],
};
day.incident.options.push({label:'약속대로 가온 님과 상담하기', when:s=>!!s.flags.promise, flag:'kept', fx:{care:7,delay:8}, reply:'가온 님이 수첩을 들고 상담실에 들어왔어요.',moment:'약속한 상담을 지킨 순간',type:'S'});
day.thanks.unshift({if:s=>s.flags.kept,text:'“세 시에 수첩을 함께 봐 주셔서 질문을 정리했어요.”'},{if:s=>s.flags.promise,text:'“오늘 상담 약속은 놓쳤어요. 다음에는 언제 만날까요?”'});
const afternoon = {
  moment: '상담 자료를 이어 준 순간', type: null, kind: 'hands', game: 'rxhandoff', closeup: true, atOff: 300, place: 'meeting',
  title: '가온 님 상담 준비', body: '약속한 세 시, 가온 님이 질문을 적은 수첩을 들고 오셨어요. 함께 펼쳐 보고, 약 봉투 라벨에서 답을 짚고, 확인이 필요한 질문은 의료진에게 넘겨요.',
  fact: '복약 상담에서는 약 봉투의 라벨을 함께 보며 설명해요. 확인하지 않은 질문은 짐작으로 답하지 않고 의료진에게 확인해요. (단순화한 체험이에요)',
  grades: {
    neat: { fx: { team: 2 }, text: '가온 님은 설명을 다시 들었고, 아직 답이 오지 않은 질문은 동료가 이어받았어요.' },
    redo: { fx: { delay: 3 }, text: '가온 님은 설명을 다시 들었고, 아직 답이 오지 않은 질문은 동료가 이어받았어요. 다시 짚고 고치느라 3분 더 걸렸어요.' },
  },
  skip: s => !s.flags.kept,
};
job.scenes = floorDay(job, {
  records:day.records, pick:day.pick, thanks:day.thanks, pickAt:360, pickPlace:'office', thanksPlace:'meeting',
  text:{locker:'약제실 탈의실에 왔어요. 조제실에는 벌써 처방이 들어오고 있어요.',dressed:'흰 가운에 명찰을 달고 조제실 동료와 인사했어요.',recordsTodo:'오늘 처방과 상담 확인',records:'오늘 검토할 처방과 상담 약속을 한 장씩 펼쳐 봐요.',breakSpeech:'“먼저 쉬고 와요. 조제실은 제가 볼게요.”',breakTalk:'“오전에 처방이 정말 많았죠.” 헷갈렸던 곳을 서로 나누니 오후에 확인할 것이 또렷해졌어요.',leave:'퇴근 시각이에요. 저녁 근무 약사가 조제실에 들어와요.',pickTodo:'답을 기다리는 질문 적기'},
  am:[
    { ...day.first, kind:'choice', atOff:25, place:'meeting', todo:{label:'가온 님 질문 듣기' }, notice:{via:'번호 호출',text:'가온 님 차례예요. 질문 수첩을 들고 오셨어요.'} },
    { ...day.order, kind:'order', atOff:70, place:'pharmacy', todo:{label:'처방 접수 순서 확인' }, notice:{via:'업무 알림',text:'새 처방 기록이 도착했어요.'} },
    { ...day.after.order[0], kind:'hands', atOff:110, place:'pharmacy', todo:{label:'봉투 대조 · 가온 님' }, notice:{via:'동료',text:'“봉투를 내보내기 전에 한 번 같이 봐 주세요.”'} },
    { ...day.team, kind:'choice', atOff:168, place:'office', todo:{label:'확인할 처방 묻기' }, notice:{via:'동료',text:'“확인이 필요한 처방이 하나 있어요.”'} }
  ],
  pm:[
    { ...day.incident, kind:'choice', atOff:290, place:'counter', todo:[{label:'상담 순서 정하기'},{label:'15:00 가온 님 상담',via:'약속',at:'15:00',known:s=>!!s.flags.promise,now:(s,i)=>s.i===i||(s.flags.kept&&s.i===i+1),done:(s,i)=>s.flags.kept&&s.i>i+1,missed:(s,i)=>s.i>i&&!s.flags.kept}], notice:{via:'동료',text:'“상담을 기다리는 분이 늘었어요.”'} },
    {...afternoon,todo:{label:afternoon.title},notice:{via:'약속',text:'세 시예요. 가온 님이 상담실에 오셨어요.'}},
  ],
});
export default job;

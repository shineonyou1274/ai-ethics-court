// 3D를 그릴 수 있으면 3D 카페를, 못 그리면 같은 자리에서 그림과 버튼으로 하는 화면을 연다.
// 주소 끝에 ?flat 을 붙이면 3D가 되는 기기에서도 그림과 버튼으로 한다.
function canDraw3D(){
 try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}
}
async function flat(){
 document.body.classList.add('flat');
 document.getElementById('flatStage').hidden=false;
 document.getElementById('flatPanel').hidden=false;
 const link=document.getElementById('modeLink');
 if(new URLSearchParams(location.search).has('flat')&&canDraw3D()){link.textContent='3D 카페로 하기';link.href='./'}else link.hidden=true;
 document.querySelector('#intro .how').textContent='3D 화면 대신 그림과 버튼으로 해요. 주문과 일당은 3D 카페와 같아요.';
 await import('./fallback.mjs');
}
if(new URLSearchParams(location.search).has('flat')||!canDraw3D())flat();
else{
 // 3D 간판 글씨에 쓰는 글꼴을 먼저 불러온다. 오래 걸리면 기다리지 않는다.
 await Promise.race([Promise.all([document.fonts?.load?.('74px Jua','한잔'),document.fonts?.load?.('40px "Gowun Dodum"','한잔')]).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
 import('./game.js').catch(error=>{console.warn('3D 화면을 열지 못했어요.',error);flat()});
}

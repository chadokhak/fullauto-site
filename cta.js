(function(){
var p=location.pathname.replace(/\/$/,'')||'/';
var css='.fa-bar{display:none}@media(max-width:820px){.fa-bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:50;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#0a0a0bf2;border-top:1px solid #2a2a2e}.fa-bar a{flex:1;display:flex;align-items:center;justify-content:center;height:46px;border-radius:10px;font-weight:800;font-size:15px;text-decoration:none;color:#fff;background:#1c1c20;border:1px solid #34343a}.fa-bar a.o{background:#ff7a1a;border-color:#ff7a1a;color:#0a0a0b}body{padding-bottom:70px}}'
+'.fa-box{margin:34px auto;max-width:760px;padding:22px 20px;border:1px solid #2a2a2e;border-radius:14px;background:#111114;text-align:center}.fa-box b{display:block;font-size:19px;color:#fff;margin-bottom:6px}.fa-box span{display:block;color:#aaa;font-size:14px;margin-bottom:14px;line-height:1.6}.fa-box .r{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.fa-box a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:10px;font-weight:800;font-size:14px;text-decoration:none;color:#fff;background:#1c1c20;border:1px solid #34343a}.fa-box a.o{background:#ff7a1a;border-color:#ff7a1a;color:#0a0a0b}'
+'.fa-nx{margin:34px auto;max-width:760px}.fa-nx h3{font-size:18px;color:#fff;margin:0 0 12px;text-align:left}.fa-nx .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.fa-nx .g a{display:block;padding:14px;border:1px solid #2a2a2e;border-radius:12px;background:#111114;text-decoration:none;color:#fff;font-weight:700;font-size:14px;line-height:1.5;text-align:left}.fa-nx .g a em{display:block;font-style:normal;color:#ff7a1a;font-size:12px;margin-bottom:4px}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var KK='https://open.kakao.com/o/stBO4tXi',TG='https://t.me/Chadok_Fullauto';
function box(t,s){var d=document.createElement('div');d.className='fa-box';d.innerHTML='<b>'+t+'</b><span>'+s+'</span><div class="r"><a class="o" href="'+TG+'" target="_blank" rel="noopener">텔레그램 1:1 문의</a><a href="'+KK+'" target="_blank" rel="noopener">카카오톡 1:1 문의</a><a href="/ask.html">가입 없이 비공개로 질문하기</a></div>';return d}
if(!/^\/(ask|download|404)(\.html)?$/.test(p)){
var b=document.createElement('div');b.className='fa-bar';b.innerHTML='<a class="o" href="'+TG+'" target="_blank" rel="noopener">텔레그램 1:1 문의</a><a href="'+KK+'" target="_blank" rel="noopener">카카오톡 1:1 문의</a>';document.body.appendChild(b)}
if(/^\/faq(\.html)?$/.test(p)){
var q=document.querySelectorAll('main .qa');
if(q.length){var tb=box('찾는 답이 없으신가요?','궁금한 점은 편하게 물어보세요.<br>승인부터 사용까지 1:1로 직접 안내합니다.');tb.style.marginTop='0';q[0].insertAdjacentElement('beforebegin',tb)}
if(q.length){q[q.length-1].insertAdjacentElement('afterend',box('더 궁금한 점이 있으신가요?','1:1로 물어보시면 바로 답변드립니다.<br>가입 없이 비공개로 질문하실 수도 있습니다.'))}}
var L=[['/lecture1.html','제 1장','지지선 · 저항선 긋는 법'],['/lecture3.html','제 3장','쌍바닥 잡는 법'],['/lecture5.html','제 5장','추세 매매 하는 법'],['/lecture6.html','제 6장','삼각수렴 매매법'],['/lecture-stoploss.html','실전매매','코인 손절 자리 잡는 법'],['/lecture-profit.html','실전매매','수익 중이다가 손절되던 이유'],['/lecture-prob.html','실전매매','오를 확률이 높은 이유 3가지'],['/lecture-zones.html','실전매매','하락장 꼭 확인해야 할 두 자리'],['/lecture-box.html','실전매매','박스 돌파 후 추세선이 막고 있다면']];
var cur=-1;L.forEach(function(x,i){if(p===x[0].replace('.html','')||p===x[0])cur=i});
if(/^\/lecture/.test(p)&&p!=='/lecture'&&p!=='/lecture.html'){
var ft=document.querySelector('footer');
var nx=document.createElement('div');nx.className='fa-nx';
var pick=[];for(var k=1;pick.length<3&&k<=L.length;k++){var it=L[((cur<0?0:cur)+k)%L.length];if(it[0]!==L[cur<0?-1:cur]&&pick.indexOf(it)<0)pick.push(it)}
nx.innerHTML='<h3>다음 영상</h3><div class="g">'+pick.map(function(x){return '<a href="'+x[0]+'"><em>'+x[1]+'</em>'+x[2]+'</a>'}).join('')+'</div>';
var bx=box('풀오토가 궁금하신가요?','차트로만 매매하는 코인 자동매매 프로그램입니다.<br>승인 즉시 무료로 사용할 수 있습니다.');
bx.querySelector('.r').insertAdjacentHTML('afterbegin','<a class="o" href="/approve.html" data-cta="lecture_start">무료로 시작하기</a>');
bx.querySelectorAll('.r a.o')[1]&&bx.querySelectorAll('.r a.o')[1].classList.remove('o');
var host=ft?ft.parentNode:document.body;var ref=ft||null;
host.insertBefore(nx,ref);host.insertBefore(bx,ref)}
})();

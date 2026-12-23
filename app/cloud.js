/* Sổ thật: anonymous community totals, ledger file save/open, feedback.
   No accounts. The ledger stays on the phone. Only a totals row, tied to a random code made on this phone, is sent after consent. */
(()=>{
const C=window.SOTHAT_CLOUD||{},BASE=C.url,KEY=C.key,VER=C.version||'';if(!BASE||!KEY)return;
const SK='sothat_cloud',LK='sothat_v1';
let cs={};try{cs=JSON.parse(localStorage.getItem(SK)||'{}')}catch(e){}
const save=()=>{try{localStorage.setItem(SK,JSON.stringify(cs))}catch(e){}};
const L=(vi,en)=>window.SoThatLang&&window.SoThatLang()==='en'?en:vi;
const U=()=>window.SoThatUI;
let busy=false,openSure=false;
const hex=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return[...a].map(b=>b.toString(16).padStart(2,'0')).join('')};
const uuid=()=>{const h=hex(16).split('');h[12]='4';h[16]='89ab'[parseInt(h[16],16)&3];const s=h.join('');return s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20)};
const device=()=>{if(!cs.dev){cs.dev={id:uuid(),secret:hex(32)};save()}return cs.dev};

async function call(path,body){
  const hd={apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'};if(!/\/rpc\//.test(path))hd.Prefer='return=minimal';
  const r=await fetch(BASE+path,{method:'POST',headers:hd,body:JSON.stringify(body)});
  const tx=await r.text();let js=null;try{js=tx?JSON.parse(tx):null}catch(e){}
  if(!r.ok){const er=new Error((js&&(js.message||js.msg))||('HTTP '+r.status));er.status=r.status;throw er}
  return js;
}
async function pushSummary(){
  if(!cs.consent||!window.SoThatSummary)return;const d=device();
  return call('/rest/v1/rpc/submit_summary',{p_device:d.id,p_secret:d.secret,p_data:window.SoThatSummary()});
}
async function withdraw(){const d=cs.dev;if(!d)return;await call('/rest/v1/rpc/withdraw_summary',{p_device:d.id,p_secret:d.secret})}
let timer=null;
const GAP=11*60e3;
async function syncNow(){if(!cs.consent)return;try{const r=await pushSummary();if(r==='too_soon'){clearTimeout(timer);timer=setTimeout(syncNow,GAP);return}cs.lastSync=Date.now();delete cs.syncError;save()}catch(e){cs.syncError=e instanceof TypeError?'offline':'error';save();if(e instanceof TypeError){clearTimeout(timer);timer=setTimeout(syncNow,GAP)}}}
/* send new totals a few seconds after a change; the server takes one update per phone every 10 minutes, so wait out that gap */
window.CLOUD_SYNC=()=>{if(!cs.consent)return;clearTimeout(timer);timer=setTimeout(syncNow,Math.max(8000,(cs.lastSync||0)+GAP-Date.now()))};
window.CLOUD_WIPE=async()=>{if(cs.consent){try{await withdraw()}catch(e){}}const k={usageSeen:cs.usageSeen,usage:cs.usage};cs=k;save()};

async function loadCommunity(){
  try{const r=await fetch(BASE+'/rest/v1/community_daily?select=day,n,data&is_sample=eq.false&order=day.desc&limit=1',{headers:{apikey:KEY,Authorization:'Bearer '+KEY}});if(!r.ok)throw new Error();const j=await r.json();
    window.COMMUNITY_ROLLUP=j&&j[0]?Object.assign({},j[0].data,{n:j[0].n,day:j[0].day}):{n_below_min:true,n:0}}
  catch(e){if(!window.COMMUNITY_ROLLUP)window.COMMUNITY_ROLLUP={n_below_min:true,n:0,offline:true};setTimeout(loadCommunity,60000)}
}
const rerender=()=>{if(document.querySelector('.sheet [data-cloud]')&&window.SoThatSettings)window.SoThatSettings()};
const errText=e=>e instanceof TypeError?L('Không có mạng. Sổ vẫn ghi trên máy, có mạng app sẽ gửi lại.','No connection. Your ledger is still saved on this phone.'):e.status===429||/busy/.test(e.message)?L('Máy chủ đang bận, thử lại sau ít phút.','The server is busy, try again in a few minutes.'):L('Chưa gửi được, thử lại sau.','Could not send, try again later.');

window.CLOUD_UI=()=>{
  const on=!!cs.consent;
  let h='<div class="card" data-cloud-card="1"><h3>'+L('Dữ liệu của bạn','Your data')+'</h3>';
  h+='<button class="wide'+(on?' pri':'')+'" data-cloud="consent" aria-pressed="'+on+'" style="text-align:left"><b>'+(on?'● ':'○ ')+L('Góp số tổng vào kết quả cộng đồng','Add my totals to the community results')+'</b><br><small>'+L('Không cần tên, email hay tài khoản. Chỉ gửi vài con số tổng (tiền cược, lời lỗ, điểm test, ngày bắt đầu) kèm một mã ngẫu nhiên của máy này. Không gửi từng buổi chơi hay ghi chú. Tắt là số của máy này bị xóa khỏi kho.','No name, email or account. Only a few totals (staked, net, test scores, start date) with a random code for this phone. No single sessions or notes. Turning it off deletes this phone’s totals.')+'</small></button>';
  const us=cs.usage!==false;
  h+='<button class="wide'+(us?' pri':'')+'" data-cloud="usage" aria-pressed="'+us+'" style="text-align:left;margin-top:8px"><b>'+(us?'● ':'○ ')+L('Đếm số người dùng','Count me as a user')+'</b><br><small>'+L('Mỗi ngày mở app, gửi một tín hiệu "hôm nay có dùng" kèm mã ngẫu nhiên riêng và số phiên bản. Không tên, không gì trong sổ, không nối với số tổng ở trên. Tắt là ngừng gửi và quên mã.','Once a day when you open the app: one “used today” signal with its own random code and the app version. No name, nothing from your ledger, not linked to the totals above. Turning it off stops it and forgets the code.')+'</small></button>';
  if(on&&cs.syncError==='offline')h+='<p class="mute"><small>'+L('Chưa gửi được vì không có mạng.','Not sent yet: no connection.')+'</small></p>';
  h+='<p class="mute" style="margin-top:10px">'+L('Sổ chỉ nằm trên máy này. Lưu sổ ra file để cất vào Drive, Zalo hay máy khác; đổi máy thì mở file đó lại.','Your ledger lives only on this phone. Save it to a file to keep in Drive or send to yourself; open it on a new phone.')+'</p>';
  h+='<div class="row" style="gap:8px;flex-wrap:wrap"><button data-cloud="export">'+L('Lưu sổ ra file','Save ledger to a file')+'</button><button data-cloud="import">'+(openSure?L('Bấm lần nữa: sổ trên máy sẽ bị thay bằng sổ trong file','Tap again: this phone’s ledger will be replaced'):L('Mở sổ từ file','Open ledger from a file'))+'</button></div>';
  h+='</div><button class="wide" data-cloud="fb" style="margin-bottom:8px">'+L('Góp ý, báo lỗi, đánh giá app','Feedback, bug report, rate the app')+'</button>';
  h+='<p class="mute"><small>'+L('Sổ thật dành cho người từ 18 tuổi. App không phải thiết bị y tế, không chẩn đoán hay điều trị. Cần tư vấn hoặc điều trị, hãy hỏi bác sĩ hoặc chuyên gia tâm lý.','For adults 18+. Not a medical device; it does not diagnose or treat. For advice or treatment, consult a doctor or psychologist.')+' <a class="link" href="privacy.html">'+L('Chính sách dữ liệu','Privacy policy')+'</a></small></p>';
  return h;
};

/* ledger file */
const fileName=()=>'so-that-'+new Date().toISOString().slice(0,10)+'.json';
async function exportLedger(){
  const raw=localStorage.getItem(LK)||'{}';const txt=JSON.stringify({app:'so-that',saved_at:new Date().toISOString(),ledger:JSON.parse(raw)},null,1);
  const Cap=window.Capacitor,P=Cap&&Cap.Plugins;
  if(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform()&&P&&P.Filesystem&&P.Share){
    const w=await P.Filesystem.writeFile({path:fileName(),data:txt,directory:'CACHE',encoding:'utf8'});
    try{await P.Share.share({title:L('Sổ thật: file sổ','Sổ thật ledger file'),files:[w.uri],dialogTitle:L('Lưu hoặc gửi file sổ','Save or send the ledger file')})}
    catch(e){if(!/cancel/i.test(String(e&&e.message)))throw e}
    return;
  }
  /* web (iPhone Safari, home-screen app, Android browser): share sheet first, so "Save to Files" works */
  try{const f=new File([txt],fileName(),{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:L('Sổ thật: file sổ','Sổ thật ledger file')})}catch(e){if(!e||e.name!=='AbortError')throw e}return}}catch(e){if(e&&e.name==='NotAllowedError'){}else if(e&&e.name!=='TypeError')throw e}
  const b=new Blob([txt],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fileName();document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function pickFile(){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept='.json,application/json,text/plain,*/*';i.style.display='none';i.onchange=()=>res(i.files&&i.files[0]);document.body.appendChild(i);i.click();setTimeout(()=>i.remove(),60000)})}
async function importLedger(){
  const f=await pickFile();if(!f)return;if(f.size>5e6)throw new Error('big');
  let j;try{j=JSON.parse(await f.text())}catch(e){U().toast(L('File này không phải file sổ.','This is not a ledger file.'));return}
  const led=j&&j.app==='so-that'?j.ledger:j;
  if(!led||typeof led!=='object'||!led.profile||!Array.isArray(led.bets)){U().toast(L('File này không phải file sổ.','This is not a ledger file.'));return}
  localStorage.setItem(LK,JSON.stringify(led));location.reload();
}

function fbSheet(kind){
  kind=kind||'gopy';const K=[['gopy',L('Góp ý','Suggestion')],['loi',L('Báo lỗi','Bug')],['danhgia',L('Đánh giá','Rating')]];
  let h='<button class="x" data-close="1" aria-label="close">×</button><h2>'+L('Góp ý, báo lỗi, đánh giá','Feedback, bugs, rating')+'</h2><div class="row" style="gap:6px">'+K.map(([k,t])=>'<button data-cloud="fbk" data-k="'+k+'"'+(k===kind?' class="pri"':'')+'>'+t+'</button>').join('')+'</div>';
  if(kind==='danhgia'&&C.playUrl){h+='<p>'+L('Đánh giá của bạn trên Google Play giúp người khác tìm thấy app. Khen hay chê đều được.','Your rating on Google Play helps others find the app, good or bad.')+'</p><button class="pri wide" data-cloud="play">'+L('Mở Google Play','Open Google Play')+'</button>';U().sheet(h);return}
  if(kind==='danhgia')h+='<p>'+L('App giúp bạn được bao nhiêu?','How much does the app help you?')+'</p><div class="row" style="gap:6px" id="fb-stars">'+[1,2,3,4,5].map(i=>'<button data-cloud="star" data-v="'+i+'" aria-label="'+i+'">☆</button>').join('')+'</div>';
  h+='<label for="fb-body">'+(kind==='loi'?L('Lỗi gì, ở màn nào, bạn bấm gì trước đó?','What went wrong, on which screen, what did you tap?'):L('Bạn muốn nói gì với người làm app?','What would you like to tell us?'))+'</label><textarea id="fb-body" rows="4" maxlength="2000"></textarea>';
  h+='<label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="fb-dev"> '+L('Gửi kèm phiên bản app và loại máy','Include app version and phone model')+'</label>';
  h+='<p class="mute"><small>'+L('Không gửi tên hay sổ của bạn. Muốn được trả lời thì ghi cách liên lạc vào nội dung.','We never send your name or ledger. If you want a reply, write how to reach you.')+'</small></p><button class="pri wide" data-cloud="fbsend" data-k="'+kind+'">'+L('Gửi','Send')+'</button>';
  U().sheet(h);
}
let stars=0;
const model=()=>{const m=navigator.userAgent.match(/Android [\d.]+;[^)]*/);return(m?m[0].replace(/; wv/,''):navigator.platform||'').slice(0,80)};

window.CLOUD_ACT=async(d,el)=>{
  const a=d.cloud,ui=U();if(busy)return;
  if(a!=='import')openSure=false;
  try{busy=true;
  if(a==='consent'){if(cs.consent){await withdraw();cs.consent=false;clearTimeout(timer);save();ui.toast(L('Đã tắt và xóa số của máy này','Turned off and deleted this phone’s totals'))}
    else{cs.consent=true;save();device();const r=await pushSummary();if(r==='too_soon')window.CLOUD_SYNC();else cs.lastSync=Date.now();save();ui.toast(r==='too_soon'?L('Đã bật. Số sẽ được gửi trong ngày.','On. Totals will be sent later today.'):L('Cảm ơn bạn. Số tổng đã gửi, không có tên.','Thank you. Totals sent, no name.'))}
    rerender();return}
  if(a==='usage-ok'||a==='usage-no'){cs.usageSeen=true;cs.usage=a==='usage-ok';if(!cs.usage){delete cs.uid;delete cs.pingDay}save();ui.close();if(cs.usage)pingUsage();return}
  if(a==='usage'){cs.usageSeen=true;cs.usage=cs.usage===false;if(!cs.usage){delete cs.uid;delete cs.pingDay}save();rerender();if(cs.usage)pingUsage();return}
  if(a==='export'){await exportLedger();return}
  if(a==='import'){let has=false;try{const o=JSON.parse(localStorage.getItem(LK)||'null');has=!!(o&&(o.bets&&o.bets.length||o.profile&&o.profile.onboarded))}catch(e){}if(has&&!openSure){openSure=true;rerender();return}openSure=false;await importLedger();return}
  if(a==='fb'){stars=0;fbSheet('gopy');return}
  if(a==='fbk'){stars=0;fbSheet(d.k);return}
  if(a==='play'){window.open(C.playUrl,'_blank');return}
  if(a==='star'){stars=+d.v;document.querySelectorAll('#fb-stars button').forEach((b,i)=>b.textContent=i<stars?'★':'☆');return}
  if(a==='fbsend'){const body=(document.getElementById('fb-body').value||'').trim();if(!body&&!stars){ui.toast(L('Bạn chưa viết gì','Nothing to send yet'));return}
    const withDev=document.getElementById('fb-dev').checked;
    await call('/rest/v1/feedback',{kind:d.k,rating:d.k==='danhgia'&&stars?stars:null,body:body||null,app_version:withDev?VER:null,device:withDev?model():null});
    ui.close();ui.toast(L('Đã gửi. Cảm ơn bạn!','Sent. Thank you!'));return}
  }catch(e){if(a==='consent'&&!cs.consent){} if(a==='consent'&&cs.consent&&e instanceof TypeError){cs.syncError='offline';save();rerender()}ui.toast(errText(e))}finally{busy=false}
};

/* daily "used today" signal: its own random code, the app version and nothing else; separate from the contribution code */
const vnDay=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
async function pingUsage(){
  if(cs.usage===false||!cs.usageSeen)return;if(cs.pingDay===vnDay())return;
  if(!cs.uid){cs.uid=uuid();save()}
  try{await call('/rest/v1/rpc/ping_usage',{p_device:cs.uid,p_version:VER});cs.pingDay=vnDay();save()}catch(e){}
}
function usageNotice(){
  if(cs.usageSeen||!U())return;if(document.querySelector('.sheet')){setTimeout(usageNotice,4000);return}
  U().sheet('<h2>'+L('Đếm số người dùng','Counting users')+'</h2><p>'+L('Mỗi ngày bạn mở app, app gửi một tín hiệu "hôm nay có dùng" kèm một mã ngẫu nhiên và số phiên bản app. Không gửi tên, không gửi gì trong sổ. Nhờ vậy người làm app biết có bao nhiêu người đang dùng để làm tiếp.','Each day you open the app, it sends one "used today" signal with a random code and the app version. No name and nothing from your ledger. It tells us how many people use the app.')+'</p><p class="mute">'+L('Đổi ý lúc nào cũng được trong Cài đặt.','You can change this any time in Settings.')+'</p><button class="pri wide" data-cloud="usage-ok">'+L('Đồng ý','OK')+'</button><button class="wide" style="margin-top:8px" data-cloud="usage-no">'+L('Không gửi','Don’t send')+'</button>');
}
loadCommunity();
if(cs.consent)window.CLOUD_SYNC();
setTimeout(()=>{usageNotice();pingUsage()},1500);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pingUsage()});
})();

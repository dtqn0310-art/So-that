/* Web build only (iPhone Safari / home-screen app). Loaded before cloud.js. Everything else is the same engine as the Android app. */
(function(){
var ua=navigator.userAgent||'',iOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
var C=window.SOTHAT_CLOUD;if(C){C.version=(C.version||'')+(iOS?'-ios':'-web');C.platform=iOS?'ios-web':'web'}
window.SOTHAT_WEB={iOS:iOS,standalone:standalone};
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
if(standalone&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
var vi=function(){try{var o=JSON.parse(localStorage.getItem('sothat_v1')||'null');return !(o&&o.profile&&o.profile.lang==='en')}catch(e){return true}};
function hint(){if(!iOS||standalone||localStorage.getItem('sothat_a2hs_hide'))return;var v=vi(),d=document.createElement('div');d.id='a2hs';
d.setAttribute('role','note');d.style.cssText='position:fixed;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));z-index:40;background:#f2c14e;color:#1b1606;border-radius:14px;padding:12px 40px 12px 14px;font:15px/1.45 "Be Vietnam Pro",system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
d.innerHTML=v?'<b>Thêm Sổ thật vào Màn hình chính trước khi ghi sổ.</b><br>Bấm nút Chia sẻ <span aria-hidden="true">⬆︎</span> ở thanh dưới Safari, chọn <b>Thêm vào MH chính</b>, rồi mở app từ biểu tượng mới. Sổ ghi trong Safari và sổ trong biểu tượng là hai sổ riêng.':'<b>Add Sổ thật to your Home Screen before you start your ledger.</b><br>Tap Share <span aria-hidden="true">⬆︎</span> in Safari, choose <b>Add to Home Screen</b>, then open the app from the new icon. A ledger kept in Safari and one in the icon are separate.';
var x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','close');x.style.cssText='position:absolute;top:4px;right:6px;background:none;border:0;font-size:24px;color:#1b1606;min-height:0;padding:4px 8px';x.onclick=function(){localStorage.setItem('sothat_a2hs_hide','1');d.remove()};d.appendChild(x);document.body.appendChild(d)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hint);else hint();
})();

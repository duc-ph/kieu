// Accounts, saved couplets and the shared reading position (Firebase).
// Loaded only when a reader signs in, so everyone else reads without it.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,deleteUser} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,deleteDoc,deleteField} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';

// This config is public by design; firestore.rules is what protects the data.
const app=initializeApp({apiKey:'AIzaSyBJV-1q169qHhuDj8cQ0R2U6O_zSm908ww',authDomain:'kieu-c9e39.firebaseapp.com',projectId:'kieu-c9e39',storageBucket:'kieu-c9e39.firebasestorage.app',messagingSenderId:'373411044646',appId:'1:373411044646:web:f029ddbca0c1b655f0f5e7'});
const auth=getAuth(app),db=getFirestore(app);auth.languageCode='vi';

export const saved=new Map(); // couplet line number -> note ('' when there is none)
let page,view='in',note='',busy=false,timer=0,place=null,signed=false;
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const ready=()=>signed;
const mine=()=>doc(db,'users',auth.currentUser.uid);
// The couplet the reader wanted to save before signing in. Kept in storage because
// confirming an email address may bring them back in a new tab.
const want={get(){try{const w=JSON.parse(localStorage.getItem('kieu.want'));return w&&Date.now()-w.t<864e5?w.n:0}catch{return 0}},set(n){localStorage.setItem('kieu.want',JSON.stringify({n,t:Date.now()}))},clear(){localStorage.removeItem('kieu.want')}};
const ERR={'auth/invalid-credential':'Email hoặc mật khẩu chưa đúng.','auth/wrong-password':'Email hoặc mật khẩu chưa đúng.','auth/user-not-found':'Email hoặc mật khẩu chưa đúng.','auth/invalid-email':'Email này chưa đúng.','auth/email-already-in-use':'Email này đã có tài khoản. Hãy đăng nhập.','auth/weak-password':'Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự.','auth/password-does-not-meet-requirements':'Mật khẩu quá yếu. Hãy dùng ít nhất 8 ký tự.','auth/too-many-requests':'Thử quá nhiều lần. Hãy đợi một lát.','auth/network-request-failed':'Không có kết nối mạng.','auth/popup-blocked':'Trình duyệt đã chặn cửa sổ Google. Hãy cho phép, hoặc dùng email.','auth/popup-closed-by-user':'','auth/cancelled-popup-request':''};

// p: {changed(), resume(line), back(line), local(): {at, t, t0: t when the page was opened}}
export async function start(p){
  page=p;await auth.authStateReady();
  let first;const loaded=new Promise(r=>first=r);
  onAuthStateChanged(auth,u=>arrive(u).finally(first));await loaded;
}
async function arrive(u){
  saved.clear();signed=false;
  if(u)localStorage.setItem('kieu.user','1');else localStorage.removeItem('kieu.user');
  if(u&&u.emailVerified){
    try{
      // a token issued before the email was confirmed still says "not confirmed"
      if(!(await u.getIdTokenResult()).claims.email_verified)await u.getIdToken(true);
      const d=(await getDoc(mine())).data()||{},l=page.local();
      for(const [n,t] of Object.entries(d.saved||{}))saved.set(+n,t);
      signed=true;note='';
      // a newer place from another device wins, even if this page has already moved a little
      if(d.at&&d.atTime>l.t0){if(d.at!=l.at)page.resume(d.at)}else if(l.at>1&&l.at!=d.at)moved(l.at,l.t);
      const n=want.get();if(n){if(!saved.has(n))await save(n,'');want.clear();$('acc').close();page.back(n)}
    }catch(e){note='Chưa kết nối được với những câu đã lưu. Hãy tải lại trang.'}
    view='me';
  }else view=u?'verify':'in';
  draw();page.changed();
}
export async function save(n,text){
  const had=saved.has(n),old=saved.get(n);saved.set(n,text);page.changed();
  try{await setDoc(mine(),{saved:{[n]:text}},{merge:true})}catch(e){had?saved.set(n,old):saved.delete(n);page.changed();throw e}
}
export async function remove(n){
  const old=saved.get(n);saved.delete(n);page.changed();
  try{await setDoc(mine(),{saved:{[n]:deleteField()}},{merge:true})}catch(e){saved.set(n,old);page.changed();throw e}
}
// The reading position is sent at most every 20 seconds, and when the page is left.
export function moved(at,t){place={at,atTime:t};timer||=setTimeout(send,20000)}
async function send(){clearTimeout(timer);timer=0;const p=place;place=null;if(p&&ready())try{await setDoc(mine(),p,{merge:true})}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')send()});

export function open(n){n?want.set(n):want.clear();note='';const u=auth.currentUser;view=!u?'in':u.emailVerified?'me':'verify';draw();if(!$('acc').open)$('acc').showModal()}
// closing the dialog drops the wish to save, unless an email is waiting to be confirmed
$('acc').addEventListener('close',()=>{if(!busy&&view!='verify')want.clear()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&view=='verify'&&auth.currentUser&&!busy)act(confirmed)});

function draw(){
  const u=auth.currentUser,b=(a,t,k='')=>`<button type="button" data-a="${a}" class="${k}">${t}</button>`;
  const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 20 20 4"/></svg>';
  const G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
  const form=(a,t,np)=>b('google',G+'Tiếp tục với Google','soft')+`<p class="or">hoặc</p><form data-f="${a}"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Mật khẩu<span class="pass"><input name="pass" type="password" autocomplete="${np?'new':'current'}-password" minlength="${np?8:1}" required><button type="button" data-a="eye" aria-pressed="false" aria-label="Hiện mật khẩu">${eye}</button></span></label>${np?'<p class="small">Ít nhất 8 ký tự.</p>':''}<p class="note" role="status">${esc(note)}</p><button class="main">${t}</button></form>`;
  const say=`<p class="note" role="status">${esc(note)}</p>`,privacy='<p class="links"><a class="small" href="rieng-tu.html">Quyền riêng tư</a></p>';
  const V={
    in:['Đăng nhập',()=>`${form('in','Đăng nhập')}<p class="links">${b('up','Tạo tài khoản')}${b('reset','Quên mật khẩu')}</p>${privacy}`],
    up:['Tạo tài khoản',()=>`${form('up','Tạo tài khoản',1)}<p class="links">${b('in','Đã có tài khoản')}</p>${privacy}`],
    verify:['Xác nhận email',()=>`<p>Hãy mở thư gửi tới <b>${esc(u?.email)}</b> và chạm vào đường dẫn.</p><p class="small">Không thấy? Hãy xem mục thư rác.</p>${say}${b('check','Tôi đã xác nhận','main')}<p class="links">${b('again','Gửi lại thư')}${b('out','Đăng xuất')}</p>`],
    wait:['Đăng nhập',()=>`<p>Đang tải…</p>${say}`],
    me:['Tài khoản',()=>`<p>${esc(u?.email)}</p>${say}<p><a href="./?da-luu">Những câu đã lưu (${saved.size})</a></p>${b('out','Đăng xuất','soft')}<p class="links">${b('del','Xóa tài khoản')}</p>${privacy}`],
    del:['Xóa tài khoản?',()=>`<p>Những câu đã lưu và ghi chú sẽ mất hẳn.</p>${say}${b('delyes','Xóa hẳn','main')}<p class="links">${b('me','Giữ lại')}</p>`]};
  const email=$('accIn').querySelector('[name=email]')?.value||'';
  $('accIn').innerHTML=`<h2 id="accT">${V[view][0]}</h2>`+V[view][1]();
  const e=$('accIn').querySelector('[name=email]');if(e)e.value=email;
}
const go=(v,n='')=>{view=v;note=n;draw()};
async function act(f){
  if(busy)return;busy=true;note='';$('accIn').querySelector('.note').textContent='Đang xử lý…';
  try{await f()}catch(e){note=ERR[e.code]??'Có lỗi, chưa thực hiện được. Hãy thử lại.'}
  busy=false;if($('acc').open)draw();
}
const entered=()=>{if(view=='in'||view=='up')view='wait'};
const confirmed=async()=>{const u=auth.currentUser;await u.reload();if(!u.emailVerified)return false;await arrive(u);return true};
const verifyMail=u=>sendEmailVerification(u,{url:location.origin+location.pathname+(want.get()?'#cau-'+want.get():'')});
const DO={
  eye:()=>{const e=$('accIn').querySelector('[data-a=eye]'),i=$('accIn').querySelector('[name=pass]'),on=i.type=='password';i.type=on?'text':'password';e.setAttribute('aria-pressed',on)},
  in:()=>go('in'),up:()=>go('up'),me:()=>go('me'),del:()=>go('del'),
  google:()=>act(async()=>{await signInWithPopup(auth,new GoogleAuthProvider());entered()}),
  reset:()=>{const e=$('accIn').querySelector('[name=email]').value.trim();if(!e){$('accIn').querySelector('.note').textContent='Hãy gõ email của bạn ở trên trước.';return}
    act(async()=>{await sendPasswordResetEmail(auth,e);note='Nếu email này có tài khoản, thư đặt lại mật khẩu đã được gửi.'})},
  again:()=>act(async()=>{await verifyMail(auth.currentUser);note='Đã gửi lại thư.'}),
  check:()=>act(async()=>{if(!await confirmed())note='Email chưa được xác nhận.'}),
  out:()=>act(async()=>{await send();await signOut(auth)}),
  delyes:()=>act(async()=>{
    // Firebase only deletes accounts that signed in recently, so check before removing any data.
    const u=auth.currentUser;if(Date.now()-Date.parse(u.metadata.lastSignInTime)>240000){await signOut(auth);note='Vì an toàn, hãy đăng nhập lại rồi xóa ngay sau đó.';return}
    clearTimeout(timer);timer=0;place=null;await deleteDoc(mine());await deleteUser(u);note='Đã xóa tài khoản.'})
};
$('accIn').addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a&&!busy)DO[a]()});
$('accIn').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,m=f.email.value.trim(),p=f.pass.value;
  act(async()=>{if(f.dataset.f=='in'){await signInWithEmailAndPassword(auth,m,p);entered()}else{const r=await createUserWithEmailAndPassword(auth,m,p);await verifyMail(r.user)}});
});

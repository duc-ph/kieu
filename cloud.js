// Accounts, saved couplets and the shared reading position (Firebase).
// Loaded only when a reader signs in, so everyone else reads without it.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithPopup,GoogleAuthProvider,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendEmailVerification,sendPasswordResetEmail,signOut,deleteUser} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,getDoc,setDoc,deleteDoc,deleteField} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';

// This config is public by design; firestore.rules is what protects the data.
const app=initializeApp({apiKey:'AIzaSyBJV-1q169qHhuDj8cQ0R2U6O_zSm908ww',authDomain:'kieu-c9e39.firebaseapp.com',projectId:'kieu-c9e39',storageBucket:'kieu-c9e39.firebasestorage.app',messagingSenderId:'373411044646',appId:'1:373411044646:web:f029ddbca0c1b655f0f5e7'});
const auth=getAuth(app),db=getFirestore(app);auth.languageCode='en';

export const saved=new Set(); // couplet line numbers
let page,view='in',note='',busy=false,timer=0,place=null,signed=false,started=false,deleting=false,run=0;
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const ready=()=>signed;
const mine=()=>doc(db,'users',auth.currentUser.uid);
// The couplet the reader wanted to save before signing in. Kept in storage because
// confirming an email address may bring them back in a new tab.
const SPIN='<div class="spin" role="status" aria-label="Loading"></div>';
const want={get(){try{const w=JSON.parse(localStorage.getItem('kieu.want'));return w&&Date.now()-w.t<864e5?w.n:0}catch{return 0}},set(n){localStorage.setItem('kieu.want',JSON.stringify({n,t:Date.now()}))},clear(){localStorage.removeItem('kieu.want')}};
const ERR={'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'Wrong email or password.','auth/invalid-email':'Invalid email.','auth/email-already-in-use':'That email already has an account.','auth/weak-password':'Password too weak.','auth/password-does-not-meet-requirements':'Password too weak.','auth/too-many-requests':'Too many tries. Wait a bit.','auth/network-request-failed':'No connection.','auth/popup-blocked':'Pop-up blocked. Allow it, or use email.','auth/popup-closed-by-user':'','auth/cancelled-popup-request':''};

// p: {changed(), resume(line), back(line), local(): {at, t, t0: t when the page was opened}}
export async function start(p){
  page=p;await auth.authStateReady();
  let first;const loaded=new Promise(r=>first=r);
  onAuthStateChanged(auth,u=>arrive(u).finally(first));await loaded;started=true;
}
async function arrive(u,stay){ // stay: the reader asked to see the account
  saved.clear();signed=false;let next='me';
  if(u)localStorage.setItem('kieu.user',u.emailVerified?'1':'2');else localStorage.removeItem('kieu.user');
  if(u&&u.emailVerified){
    try{
      // a token issued before the email was confirmed still says "not confirmed"
      if(!(await u.getIdTokenResult()).claims.email_verified)await u.getIdToken(true);
      const d=(await getDoc(mine())).data()||{},l=page.local();
      for(const n of Object.keys(d.saved||{}))saved.add(+n);
      signed=true;note='';
      // a newer place from another device wins, even if this page has already moved a little
      if(d.at&&d.atTime>l.t0){if(d.at!=l.at)page.resume(d.at)}else if(l.at>1&&l.at!=d.at)moved(l.at,l.t);
      const n=want.get();if(n){if(!saved.has(n))await save(n);want.clear();$('acc').close();page.back(n)}
      else if(deleting)next='del';
      else if(started&&!stay)$('acc').close(); // just signed in: back to reading
    }catch(e){note='Couldn’t load your saved lines.'}
    view=next;
  }else view=u?'verify':'in';
  draw();page.changed();
}
export async function save(n){
  saved.add(n);page.changed();
  try{await setDoc(mine(),{saved:{[n]:''}},{merge:true})}catch(e){saved.delete(n);page.changed();throw e}
}
export async function remove(n){
  saved.delete(n);page.changed();
  try{await setDoc(mine(),{saved:{[n]:deleteField()}},{merge:true})}catch(e){saved.add(n);page.changed();throw e}
}
// The reading position is sent at most every 20 seconds, and when the page is left.
export function moved(at,t){place={at,atTime:t};timer||=setTimeout(send,20000)}
async function send(){clearTimeout(timer);timer=0;const p=place;place=null;if(p&&ready())try{await setDoc(mine(),p,{merge:true})}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden')send()});

export function open(n){
  n?want.set(n):want.clear();note='';const u=auth.currentUser,retry=u?.emailVerified&&!signed; // retry: signed in, but the saved lines didn't load
  view=!u?'in':retry?'wait':u.emailVerified?'me':'verify';draw();if(!$('acc').open)$('acc').showModal();if(retry)arrive(u,!n);
}
// closing the dialog drops the wish to save, unless an email is waiting to be confirmed
$('acc').addEventListener('close',()=>{deleting=false;if(!busy&&view!='verify')want.clear()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='visible'&&view=='verify'&&auth.currentUser&&!busy)act(confirmed)});

function draw(){
  const u=auth.currentUser,b=(a,t,k='')=>`<button type="button" data-a="${a}" class="${k}">${t}</button>`;
  const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 20 20 4"/></svg>';
  const G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
  const form=(a,t,np)=>b('google',G+'Continue with Google','soft')+`<p class="or">or</p><form data-f="${a}"><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Password<span class="pass"><input name="pass" type="password" autocomplete="${np?'new':'current'}-password" minlength="${np?8:1}" required><button type="button" data-a="eye" aria-pressed="false" aria-label="Show password">${eye}</button></span></label>${np?'<p class="small">At least 8 characters.</p>':''}<p class="note" role="status">${esc(note)}</p><button class="main">${t}</button></form>`;
  const say=`<p class="note" role="status">${esc(note)}</p>`;
  const V={
    in:['Sign in',()=>`${form('in','Sign in')}<p class="links">${b('up','Create account')}${b('reset','Forgot password')}</p>`],
    up:['Create account',()=>`${form('up','Create account',1)}<p class="links">${b('in','I have an account')}</p>`],
    verify:['Confirm your email',()=>`<p>Open the link we sent to <b>${esc(u?.email)}</b>.</p><p class="small">Check spam too.</p>${say}${b('check','I’ve confirmed','main')}<p class="links">${b('again','Send again')}${b('out','Use another email')}</p>`],
    wait:['',()=>SPIN],
    me:[esc(u?.displayName||u?.email),()=>`${u.displayName?`<p class="small mail">${esc(u.email)}</p>`:''}${say}${b('out','Sign out','soft')}<p class="links">${b('del','Delete account','small')}</p>`],
    del:['Delete account?',()=>`<p><b>${esc(u?.email)}</b></p><p>This can’t be undone.</p>${say}${b('delyes','Delete','main')}<p class="links">${b('me','Keep it')}</p>`],
    gone:['Account deleted',()=>'']};
  const typed=['email','pass'].map(n=>[n,$('accIn').querySelector(`[name=${n}]`)?.value||'']);
  $('accIn').innerHTML=(V[view][0]&&`<h2 id="accT" class="v-${view}">${V[view][0]}</h2>`)+V[view][1]();
  for(const [n,v] of typed){const e=$('accIn').querySelector(`[name=${n}]`);if(e)e.value=v}
}
const go=(v,n='')=>{view=v;note=n;draw()};
// While Google's window is open the buttons keep working: Firebase takes seconds to notice that it was closed.
async function act(f,how='on'){
  if(busy&&busy!='google')return;busy=how;const id=++run;note='';$('accIn').querySelector('.note').innerHTML=SPIN;
  try{await f()}catch(e){note=ERR[e.code]??'Something went wrong.'}
  if(id!=run)return;
  busy=false;if($('acc').open)draw();
}
const entered=()=>{if(view=='in'||view=='up')view='wait'};
const confirmed=async()=>{const u=auth.currentUser;await u.reload();if(!u.emailVerified)return false;await arrive(u);return true};
const verifyMail=u=>sendEmailVerification(u,{url:location.origin+location.pathname+(want.get()?'#line-'+want.get():'')});
const DO={
  eye:()=>{const e=$('accIn').querySelector('[data-a=eye]'),i=$('accIn').querySelector('[name=pass]'),on=i.type=='password';i.type=on?'text':'password';e.setAttribute('aria-pressed',on)},
  in:()=>go('in'),up:()=>go('up'),me:()=>go('me'),del:()=>go('del'),
  google:()=>act(async()=>{await signInWithPopup(auth,new GoogleAuthProvider());entered()},'google'),
  reset:()=>{const e=$('accIn').querySelector('[name=email]').value.trim();if(!e){$('accIn').querySelector('.note').textContent='Enter your email first.';return}
    act(async()=>{await sendPasswordResetEmail(auth,e);note='If the account exists, a reset link was sent.'})},
  again:()=>act(async()=>{await verifyMail(auth.currentUser);note='Sent.'}),
  check:()=>act(async()=>{if(!await confirmed())note='Not confirmed yet.'}),
  out:()=>act(async()=>{const back=view=='me';await send();await signOut(auth);if(back)$('acc').close()}),
  delyes:()=>act(async()=>{
    // Firebase only deletes accounts that signed in recently, so check before removing any data.
    const u=auth.currentUser;if(Date.now()-Date.parse(u.metadata.lastSignInTime)>240000){await signOut(auth);deleting=true;note='Sign in again to delete.';return}
    clearTimeout(timer);timer=0;place=null;await deleteDoc(mine());await deleteUser(u);view='gone'})
};
$('accIn').addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a&&(!busy||busy=='google'))DO[a]()});
$('accIn').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,m=f.email.value.trim(),p=f.pass.value;
  act(async()=>{if(f.dataset.f=='in'){await signInWithEmailAndPassword(auth,m,p);entered()}else{const r=await createUserWithEmailAndPassword(auth,m,p);await verifyMail(r.user)}});
});

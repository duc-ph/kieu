// Accounts, saved couplets and database rules, against the local Firebase emulators (never the real project).
//   firebase emulators:start --project kieu-c9e39 --only auth,firestore   (auth on 9099, firestore on 8085)
//   node tests/account.test.js [folder for screenshots]
const {chromium,devices}=require('playwright'),fs=require('fs'),D=require('path').join(__dirname,'..'),shots=process.argv[2];
const A='http://127.0.0.1:9099',F='http://127.0.0.1:8085/v1/projects/kieu-c9e39/databases/(default)/documents',P='kieu-c9e39';
const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)process.exitCode=1};
const J=(u,b,h={},m='POST')=>fetch(u,{method:m,headers:{'content-type':'application/json',...h},body:b&&JSON.stringify(b)});
const id=Date.now().toString(36),pass='mat-khau-thu-1';
const codes=async e=>(await(await fetch(`${A}/emulator/v1/projects/${P}/oobCodes`)).json()).oobCodes.filter(c=>c.email==e);
const signUp=async e=>(await J(`${A}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`,{email:e,password:pass,returnSecureToken:true})).json();
const signIn=async e=>(await J(`${A}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`,{email:e,password:pass,returnSecureToken:true})).json();
const verify=u=>J(`${A}/identitytoolkit.googleapis.com/v1/accounts:update?key=x`,{localId:u.localId,emailVerified:true},{authorization:'Bearer owner'});
async function rules(){
  let a=await signUp(`a${id}@x.vn`),b=await signUp(`b${id}@x.vn`);
  const put=(uid,t,f)=>J(`${F}/users/${uid}`,{fields:f},t?{authorization:'Bearer '+t}:{},'PATCH').then(r=>r.status),get=(uid,t)=>fetch(`${F}/users/${uid}`,{headers:t?{authorization:'Bearer '+t}:{}}).then(r=>r.status);
  const good={saved:{mapValue:{fields:{1:{stringValue:'x'}}}},at:{integerValue:'33'},atTime:{integerValue:'5'}};
  ok('rules: unconfirmed email cannot write',await put(a.localId,a.idToken,good)==403);
  await verify(a);await verify(b);a=await signIn(`a${id}@x.vn`);b=await signIn(`b${id}@x.vn`);
  ok('rules: owner can write and read',await put(a.localId,a.idToken,good)==200&&await get(a.localId,a.idToken)==200);
  ok('rules: another reader cannot read',await get(a.localId,b.idToken)==403);ok('rules: another reader cannot write',await put(a.localId,b.idToken,good)==403);
  ok('rules: another reader cannot delete',(await J(`${F}/users/${a.localId}`,null,{authorization:'Bearer '+b.idToken},'DELETE')).status==403);
  ok('rules: signed out can do nothing',await get(a.localId)==403&&await put(a.localId,null,good)==403);
  ok('rules: nobody can list readers',(await fetch(`${F}/users`,{headers:{authorization:'Bearer '+a.idToken}})).status==403);
  ok('rules: other data is refused',await put(a.localId,a.idToken,{...good,x:{stringValue:'y'}})==403&&await put(a.localId,a.idToken,{at:{integerValue:'9999'}})==403&&await put(a.localId,a.idToken,{saved:{stringValue:'y'}})==403);
  ok('rules: other collections are closed',(await J(`${F}/other/${a.localId}`,{fields:good},{authorization:'Bearer '+a.idToken},'PATCH')).status==403);
}
const sdk={};async function context(b,o={}){
  const x=await b.newContext({viewport:{width:390,height:700},hasTouch:true,...o});
  await x.route(/^http:\/\/localhost:7777\//,r=>{let f=new URL(r.request().url()).pathname.slice(1)||'index.html',t;try{t=fs.readFileSync(D+'/'+f,'utf8')}catch{return r.fulfill({status:404,body:''})}
    if(f=='cloud.js')t=t.replace('import {initializeApp',"import{connectAuthEmulator as cA}from'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';import{connectFirestoreEmulator as cF}from'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore-lite.js';import{initializeApp").replace("auth.languageCode='en';","auth.languageCode='en';cA(auth,'http://127.0.0.1:9099',{disableWarnings:true});cF(db,'127.0.0.1',8085);");if(f=='cloud.js'&&!(t.includes('cA(auth')&&t.includes('as cA')))throw Error('not connected to the emulators');
    r.fulfill({contentType:{js:'text/javascript',json:'application/json',html:'text/html',svg:'image/svg+xml'}[f.split('.').pop()],body:t})});
  // the emulator's stand-in Google window waits for a widget library and fonts it can do without
  await x.route(/unpkg\.com/,r=>r.fulfill({body:''}));
  await x.route('https://apis.google.com/**',async r=>{const u=r.request().url();r.fulfill({contentType:'text/javascript',body:sdk[u]??=await(await fetch(u)).text()})});
  await x.route('https://www.gstatic.com/firebasejs/**',async r=>{const u=r.request().url();sdk[u]??=process.env.SDK?fs.readFileSync(process.env.SDK+'/'+u.split('/').pop(),'utf8'):await(await fetch(u)).text();r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:sdk[u]})});
  return x}
const H='http://localhost:7777/';
const page=async(x,u='')=>{const p=await x.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>ok('page error '+e.message,0));await p.goto(H+u);return p};
const shot=(p,n)=>shots&&p.screenshot({path:`${shots}/acc-${n}.png`});
const tap=(p,s)=>p.evaluate(s=>document.querySelector(s).click(),s);
async function email(b){
  const e=`c${id}@x.vn`,x=await context(b),p=await page(x);await p.waitForSelector('#c1');
  ok('no bookmark in the top bar when signed out',await p.isHidden('#bSaved'));ok('no Firebase before it is needed',await p.evaluate(()=>!performance.getEntriesByType('resource').some(r=>/firebase|cloud\.js/.test(r.name))));
  await p.evaluate(()=>document.querySelector('#c1033').scrollIntoView());await p.waitForTimeout(300);await tap(p,'#c1035');await shot(p,'panel');
  let open;const slow=new Promise(r=>open=r);await x.route('**/firebase-app.js',async r=>{await slow;r.fallback()});await p.click('[data-keep]');await p.waitForSelector('#accIn .spin');ok('only a spinner while loading',(await p.textContent('#accIn')).trim()=='');await shot(p,'spin');open();await p.waitForSelector('#accIn form');await shot(p,'signin');
  await p.fill('[name=pass]','abc');await p.click('[data-a=eye]');ok('eye shows the password',await p.getAttribute('[name=pass]','type')=='text');await p.click('[data-a=up]');await shot(p,'signup');await p.fill('[name=email]',e);await p.fill('[name=pass]',pass);await p.click('form .main');
  await p.waitForSelector('[data-a=check]');await shot(p,'verify');ok('asks to confirm the email',(await p.textContent('#accIn')).includes(e));
  await p.click('[data-a=check]');await p.waitForFunction(()=>/Not confirmed/.test(document.querySelector('.note[role=status]:not(:empty)')?.textContent));ok('waits until it is confirmed',true);
  const c=(await codes(e))[0];ok('the email leads back to the couplet',decodeURIComponent(c.oobLink).includes('#line-1035'));await fetch(c.oobLink,{redirect:'manual'});
  const y=await p.evaluate(()=>scrollY);await p.click('[data-a=check]');await p.waitForSelector('#c1035.kept');await p.waitForFunction(()=>!document.querySelector('#acc').open);
  ok('back at the same place, couplet saved',await p.evaluate(()=>scrollY)==y&&await p.locator('#c1035.on').count()==1&&await p.getAttribute('[data-keep]','aria-pressed')=='true');
  await shot(p,'kept');
  await tap(p,'[aria-label=Next]');await x.route('**/*:commit*',r=>r.abort());await p.click('[data-keep]');await p.waitForFunction(()=>/Couldn’t save/.test(document.querySelector('#say').textContent),null,{timeout:25000});ok('a failed save says so',await p.getAttribute('[data-keep]','aria-pressed')=='false');await x.unroute('**/*:commit*');await p.click('[data-keep]');await p.waitForSelector('#c1037.kept');ok('next save needs no sign-in',!await p.evaluate(()=>document.querySelector('#acc').open));
  await tap(p,'#bToc');await shot(p,'toc');await p.click('#toc [data-x]');await p.click('#bSaved');await p.waitForSelector('.item');await shot(p,'saved');
  ok('saved page lists both',await p.locator('.item').count()==2);
  ok('saved page: every icon has a name',await p.evaluate(()=>{const b=[...document.querySelectorAll('.item .ico,nav .ico')].filter(e=>e.offsetWidth);return b.length==9&&b.every(e=>e.getAttribute('aria-label')&&e.offsetHeight>=44&&!!e.querySelector('svg')||e.id=='bSet')}));await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>new Promise(()=>{})}});document.addEventListener('copy',e=>window.__c=e.clipboardData.getData('text/plain'))});await p.click('.item [data-copy]');ok('saved page: copies the verse',(await p.evaluate(()=>window.__c)).split('\n').length==2);
  ok('saved page fits the phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await x.route('**/*:commit*',r=>r.abort());await p.locator('.item [data-keep]').nth(1).click();await p.waitForFunction(()=>/Couldn’t save/.test(document.querySelectorAll('.item .say')[1]?.textContent),null,{timeout:25000});ok('a failed removal keeps the couplet and says so',await p.locator('.item').count()==2);await x.unroute('**/*:commit*');
  await p.locator('.item [data-keep]').nth(1).click();await p.waitForFunction(()=>document.querySelectorAll('.item').length==1);await p.waitForTimeout(400);ok('one tap removes',true);
  await p.click('#home');await p.waitForSelector('#c1035.kept');await p.click('#bSaved');await p.waitForSelector('.item');ok('bookmark in the top bar opens the saved page, and back',await p.isVisible('#home')&&await p.isHidden('#bSaved'));await p.click('.item .acts a');await p.waitForSelector('#c1035.kept');ok('link returns to the couplet',await p.evaluate(()=>{const r=document.querySelector('#c1035').getBoundingClientRect();return r.top>=0&&r.top<300}));
  // another device
  const x2=await context(b,{viewport:{width:1200,height:760},hasTouch:false}),q=await page(x2,'?da-luu');await q.waitForSelector('.empty button');ok('old address leads to the new one',q.url().endsWith('/?saved'));ok('saved page asks to sign in',true);
  await p.evaluate(()=>document.querySelector('#c1501').scrollIntoView());await p.waitForTimeout(400);const at=await p.evaluate(()=>JSON.parse(localStorage['kieu.at']));await p.evaluate(()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(500);
  await q.click('.empty button');await q.waitForSelector('#accIn form');await q.fill('[name=email]',e);await q.fill('[name=pass]','sai-mat-khau');await q.click('form .main');await q.waitForFunction(()=>/Wrong email/.test(document.querySelector('#accIn .note').textContent));ok('wrong password explained',true);
  await q.fill('[name=pass]',pass);await q.click('form .main');await q.waitForSelector('.item');ok('saved items on another device',(await q.textContent('.item')).includes('Bốn bề bát ngát'));await q.waitForFunction(()=>!document.querySelector('#acc').open);ok('signing in returns to the page, not the account',true);await q.click('#bAcc');await q.waitForSelector('[data-a=out]');await shot(q,'account-wide');await q.click('#acc [data-x]');await shot(q,'saved-wide');
  await q.goto(H);await q.waitForSelector('#c1035.kept');await q.waitForTimeout(1200);const near=n=>q.evaluate(n=>{const t=document.querySelector('#c'+n).getBoundingClientRect().top;return t>40&&t<200},n);ok('another device opens at the reading place',await near(at)&&await q.isHidden('#back'));
  // an older device: scrolling before the account has loaded must not lose the newer place
  await q.evaluate(()=>{localStorage['kieu.at']='101';localStorage['kieu.t']='5'});let go;const gate=new Promise(r=>go=r);await x2.route('**/*:batchGet*',async r=>{await gate;r.continue()});
  await q.goto('about:blank');await q.goto(H);await q.waitForSelector('#c1');await q.mouse.move(500,400);await q.mouse.wheel(0,500);await q.waitForTimeout(500);const moved=await q.evaluate(()=>+localStorage['kieu.at']);go();await q.waitForSelector('#back:not([hidden])');ok('newer place offered, not overwritten',moved>101&&(await q.textContent('#back'))==`Resume line ${at}`&&await q.evaluate(()=>+localStorage['kieu.at'])==at);
  await q.click('#bAcc');await q.click('[data-a=del]');await q.click('[data-a=delyes]');await q.waitForFunction(()=>/deleted/.test(document.querySelector('#accT').textContent));
  ok('account deleted, marks gone',await q.locator('.kept').count()==0&&!!(await signIn(e)).error);
}
async function google(b){
  // as an iPhone: there Firebase loads its helper frame before the button is pressed
  const x=await context(b,{userAgent:devices['iPhone 14'].userAgent}),p=await page(x);await p.waitForSelector('#c1');await tap(p,'#c3');await p.click('[data-keep]');await p.waitForSelector('[data-a=google]');
  // the stand-in window answers only once, so the frame must be ready
  await (async()=>{for(let i=0;i<60;i++){const f=p.frames().find(f=>f.url().includes('/auth/iframe'));if(f&&await f.evaluate(()=>{try{return !!parentContainer}catch{return false}}).catch(()=>false))return;await p.waitForTimeout(250)}throw Error('helper frame not ready')})();
  const [w]=await Promise.all([p.waitForEvent('popup'),p.click('[data-a=google]')]);await w.waitForLoadState('load');
  await w.evaluate(()=>document.querySelector('#add-account-button').click());await w.evaluate(m=>{const e=document.querySelector('#email-input');e.value=m;e.dispatchEvent(new Event('input',{bubbles:true}))},`g${id}@gmail.com`);await w.evaluate(()=>{document.querySelector('#display-name-input').value='Thúy <i>Kiều</i>';document.querySelector('#sign-in').click()});
  await p.waitForSelector('#c3.kept');await p.waitForFunction(()=>!document.querySelector('#acc').open);ok('Google: saved straight after signing in',await p.locator('#c3.on').count()==1);
  await p.reload();await p.waitForSelector('#c3.kept');ok('still signed in after a reload',await p.isVisible('#bSaved'));
  await p.click('#bAcc');await p.waitForSelector('#accIn .mail');ok('name first, email below',await p.textContent('#accT')=='Thúy <i>Kiều</i>'&&(await p.textContent('#accIn .mail'))==`g${id}@gmail.com`);await shot(p,'name');await p.click('[data-a=out]');await p.waitForFunction(()=>!document.querySelector('#acc').open);ok('sign out returns to the poem',true);ok('sign out clears the marks and the bookmark',await p.locator('.kept').count()==0&&await p.isHidden('#bSaved'));
  // signing in from the account icon, with nothing to save; then opening the account on a fresh page
  await p.click('#bAcc');await p.waitForSelector('#accIn form');
  const [w0]=await Promise.all([p.waitForEvent('popup'),p.click('[data-a=google]')]);await w0.close();await p.click('[data-a=up]');ok('buttons work right after closing the Google window',(await p.textContent('#accT'))=='Create account');await p.click('[data-a=in]');await p.waitForTimeout(300);
  const [v]=await Promise.all([p.waitForEvent('popup'),p.click('[data-a=google]')]);await v.waitForLoadState('load');await v.evaluate(m=>{const e=document.querySelector('#email-input');e.value=m;e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#sign-in').click()},`h${id}@gmail.com`);
  await p.waitForSelector('#bSaved');await p.waitForFunction(()=>!document.querySelector('#acc').open);await p.waitForTimeout(500);ok('Google from the account icon: back to reading',!await p.evaluate(()=>document.querySelector('#acc').open));
  await p.reload();await p.waitForSelector('#c1');await p.evaluate(()=>document.querySelector('#bAcc').click());await p.waitForSelector('[data-a=out]');await p.waitForTimeout(500);ok('account icon still opens the account',await p.isVisible('[data-a=out]'));
  // an old sign-in must be repeated before deleting; that leads back to the question, not away from it
  await p.click('#acc [data-x]');await p.evaluate(()=>{const o=Date.now;Date.now=()=>o()+(window.J||0);window.J=3e5});await p.click('#bAcc');await p.click('[data-a=del]');ok('deleting names the account',(await p.textContent('#accIn')).includes(`h${id}@gmail.com`));await p.click('[data-a=delyes]');await p.waitForSelector('#accIn form');await p.evaluate(()=>window.J=0);
  const [y]=await Promise.all([p.waitForEvent('popup'),p.click('[data-a=google]')]);await y.waitForLoadState('load');await y.evaluate(m=>{const e=document.querySelector('#email-input');e.value=m;e.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#sign-in').click()},`h${id}@gmail.com`);await p.waitForSelector('[data-a=delyes]');await p.waitForTimeout(500);ok('signing in again returns to deleting',await p.isVisible('[data-a=delyes]'));await p.click('[data-a=me]');
  // saved lines that failed to load are fetched again when needed, and the save still happens
  await p.click('#acc [data-x]');let fail=true;await x.route('**/*:batchGet*',r=>fail?r.abort():r.continue());await p.reload();await p.waitForSelector('#c1');await p.waitForTimeout(1500);fail=false;await p.evaluate(()=>scrollTo(0,0));await tap(p,'#c3');await p.click('[data-keep]');await p.waitForSelector('#c3.kept');await p.waitForFunction(()=>!document.querySelector('#acc').open);ok('save works after a failed load',true);await tap(p,'#c3');
  await p.click('#bAcc');await p.click('[data-a=out]');await p.waitForFunction(()=>!document.querySelector('#acc').open);
  // closing the dialog drops the wish to save
  await tap(p,'#c5');await p.click('[data-keep]');await p.waitForSelector('#accIn form');await p.click('#acc [data-x]');await p.waitForFunction(()=>!localStorage['kieu.want'],null,{timeout:2000}).catch(()=>{});ok('closing cancels the save',await p.evaluate(()=>!localStorage['kieu.want']));
}
(async()=>{const b=await chromium.launch({args:['--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests']});const r=await Promise.allSettled([rules(),email(b),google(b)]);for(const e of r)if(e.reason)ok('stopped: '+e.reason.message.slice(0,400),0);await b.close()})()

// Small things that should never surprise a reader: closing, going back, tapping early.
const {chromium}=require('playwright'),fs=require('fs'),D=require('path').join(__dirname,'..');(async()=>{const b=await chromium.launch();
await Promise.all([[390,700,true],[1200,700,false]].map(async([w,h,phone])=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:phone,isMobile:phone}),p=await c.newPage();
const ok=(n,v)=>{console.log(w,v?'ok  ':'FAIL',n);if(!v)process.exitCode=1};p.on('pageerror',e=>ok('error '+e.message,0));let down=false,slow=0;
await p.route('http://k/**',r=>{const j=r.request().url().endsWith('json');if(j&&down)return r.abort();r.fulfill({contentType:j?'application/json':'text/html',body:fs.readFileSync(D+(j?'/kieu.json':'/index.html'))})});
await p.route(/fonts\.gstatic/,async r=>{await new Promise(f=>setTimeout(f,slow));r.continue().catch(()=>{})});
const isOpen=i=>p.evaluate(i=>document.querySelector(i).open,i),load=async()=>{await p.goto('http://k/');await p.waitForSelector('#c1')},
// at the button's own place: Playwright's click() and tap() can scroll the page first
press=async s=>{await p.waitForSelector(s);const r=await p.locator(s).first().boundingBox(),q=[r.x+r.width/2,r.y+r.height/2];await (phone?p.touchscreen.tap(...q):p.mouse.click(...q))};
await load();await p.evaluate(()=>{localStorage['kieu.at']='1033';localStorage['kieu.t']='5'});
// a tap while the page is still opening
slow=500;await load();await press('#bFind');await press('#find [data-x]');await p.waitForTimeout(1500);ok('an early tap keeps the reading place',await p.evaluate(()=>{const t=document.querySelector('#c1033').getBoundingClientRect().top;return t>40&&t<200&&+localStorage['kieu.at']==1033})&&await p.isHidden('#back'));slow=0;
const top=await p.evaluate(()=>scrollY);
for(const [bt,d] of [['#bToc','#toc'],['#bFind','#find'],['#bSet','#set']]){await press(bt);await p.waitForTimeout(100);const o=await isOpen(d);await p.goBack();await p.waitForTimeout(150);ok('back closes '+d+' and stays here',o&&!await isOpen(d)&&p.url()=='http://k/'&&await p.evaluate(()=>scrollY)==top)}
const len=()=>p.evaluate(()=>history.length);await press('#bSet');await press('#set [data-x]');await p.waitForTimeout(200);const l=await len();for(let i=0;i<3;i++){await press('#bSet');await press('#set [data-x]');await p.waitForTimeout(200)}ok('closing leaves nothing behind in the history',await len()==l&&!await p.evaluate(()=>history.state?.dialog));
// the padding of a dialog is part of it
await press('#bSet');const g=await p.evaluate(()=>{const a=document.querySelector('.size').getBoundingClientRect(),z=document.querySelector('#looks').getBoundingClientRect();return[a.left+a.width/2,(a.bottom+z.top)/2]});await (phone?p.touchscreen.tap(...g):p.mouse.click(...g));await p.waitForTimeout(150);ok('a tap in a gap keeps the sheet open',await isOpen('#set'));
await (phone?p.touchscreen.tap(w/2,h/3):p.mouse.click(60,h-60));await p.waitForTimeout(200);ok('a tap outside closes it',!await isOpen('#set'));
await press('#bFind');await p.fill('#q','tinh');
if(!phone){const q=await p.locator('#q').boundingBox();await p.mouse.move(q.x+60,q.y+15);await p.mouse.down();await p.mouse.move(20,q.y+15,{steps:4});await p.mouse.up();ok('selecting the words keeps the search open',await isOpen('#find'))}
await p.press('#q','Enter');ok('Enter puts the phone keyboard away',await p.evaluate(()=>document.activeElement.id!='q')==phone);
const count=()=>p.locator('#res [data-j]').count(),n0=await count(),k=await p.locator('[data-all]').first().textContent();await p.locator('[data-all]').first().click();ok('"more" shows the rest',await count()==n0+parseInt(k));
await p.fill('#q','bốn bề bát ngát');await press('#res [data-j]');await p.waitForTimeout(400);ok('a result leads to its couplet',!await isOpen('#find')&&await p.evaluate(()=>{const t=document.querySelector('#c1035').getBoundingClientRect().top;return t>40&&t<200})&&!await p.evaluate(()=>history.state?.dialog));
down=true;await p.goto('http://k/');await p.waitForSelector('#load button');down=false;await press('#load button');await p.waitForSelector('#c1');ok('a failed load can be tried again',true);
}));await b.close()})()

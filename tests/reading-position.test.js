// Reading position and light/dark, at phone and desktop sizes.
const {chromium}=require('playwright'),fs=require('fs'),D=require('path').join(__dirname,'..');(async()=>{const b=await chromium.launch();
await Promise.all([[1200,800],[390,800],[360,740],[320,568]].map(async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},colorScheme:'dark'}),p=await c.newPage();
const ok=(n,v)=>{console.log(w,v?'ok  ':'FAIL',n);if(!v)process.exitCode=1};p.on('pageerror',e=>ok('error '+e.message,0));
await p.route('http://k/**',r=>{const j=r.request().url().endsWith('json');r.fulfill({contentType:j?'application/json':'text/html',body:fs.readFileSync(D+(j?'/kieu.json':'/index.html'))})});
const load=async()=>{await p.goto('about:blank');await p.goto('http://k/');await p.waitForSelector('#c1');await p.waitForTimeout(300)},at=()=>p.evaluate(()=>+localStorage.getItem('kieu.at'));
const to=async n=>{await p.evaluate(n=>document.querySelector('#c'+n).scrollIntoView(),n);await p.waitForTimeout(300)};
const shown=n=>p.evaluate(n=>{const t=document.querySelector('#c'+n).getBoundingClientRect().top;return t>40&&t<200},n);
const bg=()=>p.evaluate(()=>getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number).slice(0,3)),light=async()=>(await bg()).every(x=>x>200||x>0&&x<=1&&x>.8);
// A plain mouse click: Playwright's own click() can scroll the page first.
const tap=async s=>{const r=await p.locator(s).boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2)};
await load();ok('light on a dark device',await light());
ok('moon icon shown',await p.isVisible('.moon')&&await p.isHidden('.sun'));
ok('first visit: nothing to resume',await p.isHidden('#back'));ok('switch sits at the right end',await p.evaluate(()=>{const n=document.querySelector('nav div').getBoundingClientRect(),l=document.querySelector('#look').getBoundingClientRect();return n.right-l.right<8}));
await to(1033);ok('saved',await at()==1033);
await load();ok('opens at the last place, no button',await shown(1033)&&await p.isHidden('#back'));for(let i=0;i<3;i++){await load();await p.waitForTimeout(500)}ok('place does not drift when reopened',await at()==1033&&await shown(1033));
await p.goto('about:blank');await p.goto('http://k/#cau-15');await p.waitForSelector('#c1');await p.waitForTimeout(300);ok('link to a couplet: resume offered',await shown(15)&&(await p.textContent('#back')).includes('Resume line 1033'));ok('menu fits on one line',await p.evaluate(()=>document.querySelector('nav').offsetHeight<56&&document.documentElement.scrollWidth<=innerWidth));await to(15);ok('small scroll keeps place',await at()==1033);
await p.click('#back');await p.waitForTimeout(300);ok('resume returns',await shown(1033)&&await p.isHidden('#back'));
await tap('#bFind');await p.fill('#q','3241');await p.click('#res [data-j]');await p.waitForTimeout(300);ok('lookup offers way back',await p.isVisible('#back')&&await at()==1033);
await p.click('#back');await p.waitForTimeout(300);ok('back returns',await shown(1033)&&await at()==1033);
await to(1101);ok('reading on moves the place',await at()==1101);
await p.click('#look');ok('switch to dark, sun shown',!(await light())&&await p.isVisible('.sun')&&await p.isHidden('.moon'));await load();ok('dark remembered',!(await light()));await p.click('#look');ok('back to light',await light());
await p.click('#bSet');await p.click('#looks [data-look=sage]');await p.click('#set [data-x]');await tap('#look');await tap('#look');ok('switch returns to the chosen theme',await p.getAttribute('html','data-look')=='sage');await load();ok('theme remembered',await p.getAttribute('html','data-look')=='sage');
await p.waitForTimeout(900);await to(1101);const y0=await p.evaluate(()=>document.querySelector('#c1101').getBoundingClientRect().top);await p.evaluate(()=>{for(let i=0;i<4;i++)document.querySelector('#plus').click()});await p.waitForTimeout(300);ok('resizing keeps the place',Math.abs(await p.evaluate(()=>document.querySelector('#c1101').getBoundingClientRect().top)-y0)<2&&await at()==1101);
await load();ok('size remembered',await p.textContent('#pct')=='140%'&&await shown(1101));await p.evaluate(()=>localStorage.setItem('kieu.size','23'));await load();ok('old size kept',await p.textContent('#pct')=='120%');await p.evaluate(()=>{localStorage.setItem('kieu.size','1');localStorage.setItem('kieu.look','"light"')});await load();
await p.evaluate(()=>{const o=Date.now;Date.now=()=>o()+(window.J||0)});await to(2001);await p.evaluate(()=>window.J=31000);await to(2003);ok('settling elsewhere becomes the place',await at()==2003);
await to(1033);await p.evaluate(()=>{localStorage.setItem('kieu.at','1033')});await load();
await p.evaluate(()=>{document.querySelector('#bFind').click();const q=document.querySelector('#q');q.value='3241';q.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#res [data-j]').click()});await p.waitForTimeout(300);ok('quick lookup keeps the place',await p.isVisible('#back')&&await at()==1033);
ok('no side scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}));await b.close()})()

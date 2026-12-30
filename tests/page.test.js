const {chromium}=require('playwright'),http=require('http'),fs=require('fs');
(async()=>{const S=require('path').join(__dirname,'..');const srv=http.createServer((q,r)=>{const f=S+(q.url=='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('json')?'application/json':'text/html'});r.end(fs.readFileSync(f))}).listen(8123);
const b=await chromium.launch();
await Promise.all([['m',390,800,'light'],['w',1200,850,'dark']].map(async([k,w,h,t])=>{
 const p=await b.newPage({viewport:{width:w,height:h},colorScheme:t});const er=[];p.on('pageerror',e=>er.push(e.message));
 await p.addInitScript(()=>{window.claude={use:async()=>async(q,o)=>{o.onText({text:'partial'});return{text:'ANSWER '+q.length}}}});
 await p.goto('http://localhost:8123/');await p.waitForSelector('#c1');const ok=(n,v)=>{console.log(k,v?'ok  ':'FAIL',n);if(!v)process.exitCode=1};
 ok('nothing open on load',await p.isHidden('#panel'));
 ok('1627 couplets',await p.locator('.c').count()==1627);
 ok('verse centred',await p.evaluate(()=>{const q=document.querySelector('#poem').getBoundingClientRect(),m=q.left+q.width/2,g=document.createRange();return[...document.querySelectorAll('.c span')].every(e=>{g.selectNodeContents(e);return[...g.getClientRects()].every(x=>Math.abs(x.left+x.width/2-m)<3)})}));
 await p.click('#c1');ok('tap opens',await p.isVisible('#panel'));ok('fade shows only when there is more',await p.evaluate(async()=>{const e=document.querySelector('#panel'),over=()=>e.scrollHeight-e.scrollTop-e.clientHeight>28,has=()=>e.classList.contains('more');const a=has()==over();e.scrollTop=1e5;await new Promise(r=>setTimeout(r,200));return a&&!has()}));await p.click('#c1');ok('tap again closes',await p.isHidden('#panel'));
 await p.click('#bFind');await p.fill('#q','lau ngung bich');await p.locator('[data-j]').first().click();ok('search jumps, panel closed',await p.isHidden('#panel')&&!(await p.isVisible('#find')));
 ok('jump landed',await p.evaluate(()=>{const t=document.querySelector('#c1033').getBoundingClientRect().top;return t>50&&t<300}));
 await p.click('#c1033');await p.waitForTimeout(700);
 ok('couplet not covered',await p.evaluate(()=>{const c=document.querySelector('#c1033').getBoundingClientRect(),q=document.querySelector('#panel').getBoundingClientRect();return innerWidth>960?c.right<=q.left+12:c.bottom<=q.top&&c.top>50}));
 await p.click('[aria-label=Sau]');ok('next',await p.locator('#c1035.on').count()==1);await p.click('[data-shut]');
 await p.click('#bToc');ok('contents open',await p.isVisible('#toc'));await p.waitForTimeout(200);await p.click('#toc [data-x]');
 await p.click('#bSet');await p.click('#sSize [data-v="23"]');await p.click('#sSize [data-v="0"]');await p.click('#set [data-x]');ok('only verse on the page',await p.evaluate(()=>[...document.querySelector('#poem').children].every(e=>e.matches('.c'))));
 await p.evaluate(()=>document.querySelector('#c5').click());await p.waitForTimeout(500);await p.evaluate(()=>[...document.querySelectorAll('#panel [data-go]')].pop().click());await p.waitForTimeout(500);
 ok('summary covers its passage',await p.locator('.c.on').count()==4&&(await p.textContent('#panel')).includes('Tóm tắt câu 1–8')&&await p.locator('#panel > p').count()==1);
 await p.click('[aria-label=Sau]');await p.waitForTimeout(500);ok('next summary, its passage in view',(await p.textContent('#panel b')).startsWith('Tóm tắt câu 9')&&await p.evaluate(()=>{const t=document.querySelector('.c.on').getBoundingClientRect().top;return t>40&&t<innerHeight*.6}));
 await p.keyboard.press('ArrowLeft');ok('arrow key goes back',(await p.textContent('#panel b')).includes('1–8'));await p.click('[data-shut]');ok('closing keeps the highlight',await p.isHidden('#panel')&&await p.locator('.c.on').count()==4);await p.evaluate(()=>document.querySelector('#c5').click());ok('tapping it again reopens',await p.isVisible('#panel')&&await p.locator('.c.on').count()==1);await p.click('[data-shut]');
 await p.click('#bToc');ok('contents lists every scene',await p.locator('#tocIn details').count()==15&&await p.locator('#tocIn .r').count()==209&&await p.locator('#tocIn details[open]').count()==1);await p.evaluate(()=>document.querySelector('#tocIn [data-j=c575]').click());await p.waitForTimeout(300);ok('contents jump lands',await p.evaluate(()=>{const t=document.querySelector('#c575').getBoundingClientRect().top;return t>40&&t<200}));
 if(k=='m'){await p.evaluate(()=>document.querySelector('#c3253').click());await p.waitForTimeout(1500);const m=()=>p.evaluate(()=>{const q=document.querySelector('#panel').getBoundingClientRect(),c=document.querySelector('.c.on').getBoundingClientRect();return[q.height/innerHeight,c.top>40&&c.bottom<=q.top]});
  const s=await m();await p.evaluate(()=>{document.querySelector('#panel').scrollTop=30});await p.waitForTimeout(500);const t=await m();ok('box grows from 38% to at most 50%, couplet stays visible '+JSON.stringify([s,t]),s[0]<=.385&&t[0]>s[0]&&t[0]<=.505&&s[1]&&t[1]);await p.click('[data-shut]')}
 ok('no side scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.goto('http://localhost:8123/#cau-3253');await p.reload();await p.waitForSelector('#c1');await p.waitForTimeout(400);ok('link scrolls, nothing opens',await p.isHidden('#panel')&&await p.evaluate(()=>document.querySelector('#c3253').getBoundingClientRect().top<innerHeight));
 ok('no page errors '+er,!er.length)}));
await b.close();srv.close()})();

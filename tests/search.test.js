// Search must work with all, some or none of the Vietnamese marks typed.
const {chromium}=require('playwright'),fs=require('fs'),D=require('path').join(__dirname,'..');
(async()=>{const b=await chromium.launch(),p=await b.newPage();const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)process.exitCode=1};p.on('pageerror',e=>ok('error '+e.message,0));
await p.route('http://k/**',r=>{const j=r.request().url().endsWith('json');r.fulfill({contentType:j?'application/json':'text/html',body:fs.readFileSync(D+(j?'/kieu.json':'/index.html'))})});
await p.goto('http://k/');await p.waitForSelector('#c1');await p.click('#bFind');
const find=async q=>{await p.fill('#q',q);return p.evaluate(()=>{const o={verse:[],notes:[]};let k='verse';for(const e of document.querySelector('#res').children){if(e.textContent.startsWith('In the explanations'))k='notes';else if(e.dataset.j)o[k].push(+e.dataset.j.slice(1))}o.n=+(document.querySelector('#res b')?.textContent.match(/\d+/)||[0])[0];return o})};
for(const q of ['Trăm năm trong cõi','tram nam trong coi','trăm nam trong cõi','TRAM NAM TRONG COI','trăm năm trong cõi'.normalize('NFD')])ok(`verse: ${q}`,(await find(q)).verse.includes(1));
for(const q of ['lầu ngưng bích','lau ngung bich','lâu ngưng bich'])ok(`verse: ${q}`,(await find(q)).verse.includes(1033));
ok('đ typed as d',(await find('dau don long')).verse.includes(3));
ok('across the line break',(await find('nguoi ta chu tai')).verse.includes(1));
for(const q of ['tài năng và số phận','tai nang va so phan','tai năng va số phan'])ok(`explanation: ${q}`,(await find(q)).notes.includes(1));
ok('old and new tone placement agree',(await find('Thuý Kiều')).n>0&&(await find('Thuý Kiều')).n==(await find('Thúy Kiều')).n);
const no=(await find('hoa')).n,yes=(await find('hòa')).n;ok(`typed marks narrow the results (${no} > ${yes})`,no>yes&&yes>0);
const top=q=>p.evaluate(q=>{const e=document.querySelector('#q');e.value=q;e.dispatchEvent(new Event('input'));return document.querySelector('#res [data-j] span').innerText.toLowerCase()},q);
ok('the word as typed comes first',/(^|\s)ma(?=[\s,.!?]|$)/.test(await top('ma')));ok('then the word with other marks',/(^|\s)[mM][ệêẹếềe][nṇ]h/.test(await top('menh')));
await p.fill('#q','lầu');const seen=await p.isVisible('#clear');await p.click('#clear');ok('× clears the search and keeps typing',seen&&await p.inputValue('#q')==''&&await p.isHidden('#clear')&&await p.evaluate(()=>document.activeElement.id=='q'&&!document.querySelector('#res [data-j]')));
ok('line number',(await find('1033')).verse.concat((await find('1033')).notes).includes(1033)||await p.locator('#res [data-j=c1033]').count()==1);
for(const q of ['.','(','a*b','[','zzzz'])await find(q);ok('odd input is harmless',true);
const t=await p.evaluate(()=>{const q=document.querySelector('#q'),s=performance.now();for(const x of ['a','tram nam','nguoi']){q.value=x;q.dispatchEvent(new Event('input'))}return(performance.now()-s)/3});ok(`fast enough (${t.toFixed(1)} ms)`,t<150);await b.close()})()

// On a touch screen, tapping another verse closes the box without highlighting that verse.
const {chromium}=require('playwright'),fs=require('fs'),D=require('path').join(__dirname,'..');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:402,height:680},isMobile:true,hasTouch:true});
await p.route('http://k/**',r=>{const j=r.request().url().endsWith('json');r.fulfill({contentType:j?'application/json':'text/html',body:j?fs.readFileSync(D+'/kieu.json'):fs.readFileSync(D+'/index.html')})});await p.goto('http://k/');await p.waitForSelector('#c1');
const tap=async id=>{const r=await p.locator(id).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(500)};
const lit=()=>p.evaluate(()=>[...document.querySelectorAll('.c')].filter(e=>getComputedStyle(e).backgroundColor!='rgba(0, 0, 0, 0)').map(e=>e.id).join());
await tap('#c1');const a=await lit();await tap('#c5');const z=await lit(),shut=await p.isHidden('#panel');console.log(a=='c1'&&z=='c1'&&shut?'ok  ':'FAIL','open:',a,'| after tapping c5:',z,'| closed',shut);if(!(a=='c1'&&z=='c1'&&shut))process.exitCode=1;await b.close()})()

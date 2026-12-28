// v18 layout: boxes clear the save bar on real iPhone sizes, one-line call, briefing sheet, quiet Save, Progress headline, drift alert.
// Needs the repo served on :8765.
const { chromium } = require('playwright');
const PH={max:[440,956,62,34],pro:[393,852,59,34],p13:[390,844,47,34],mini:[375,812,50,34],se:[375,667,0,0]};
let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));};
async function open(b,ph,days,rec=62){ const [w,h,t,bt]=PH[ph];
  const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});
  await ctx.route(/supabase\.co|whoop|openfoodfacts|usda|jsdelivr/,r=>r.abort());
  const p=await ctx.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('dialog',d=>d.accept());
  const c=await ctx.newCDPSession(p); await c.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:t,topMax:t,bottom:bt,bottomMax:bt}});
  await p.clock.install({time:new Date('2026-12-30T12:19:00')});   // a Wednesday
  await p.goto('http://localhost:8765/index.html');
  await p.evaluate(({days,rec})=>{ const ex=(name,cat,sets)=>({name,cat,sets,min:8,max:12});
    auth={uid:'u',email:'sample@example.com',exp:9e12}; profile={is_coach:true,program_id:'builtin'}; localOnly=true; pushLog=async()=>{};
    document.getElementById('tab-coach').style.display='';
    applyProgram({inc:5,deloadEvery:0,weekTarget:3,schedule:{1:'A',2:null,3:'B',4:null,5:'A',6:null,0:null},workouts:{A:{label:'Day 1',exercises:[ex('Leg Press','quads',4),ex('Machine Chest Press','chest_press',3)]},B:{label:'Day 2',exercises:[ex('Lat Pulldown','lat',2),ex('Leg Curl','hams',3)]}}});
    sessions=days.map(([d,k])=>{ const t=new Date(Date.now()+d*864e5), en={}; WORKOUTS[k].exercises.forEach(e=>{ en[e.id]=Array.from({length:e.sets},()=>({w:100,r:12})); }); return {id:+t,date:t.toISOString(),workout:k,entries:en}; });
    bumpSessions(); whoopRec={recovery_score:rec,hrv:39,sleep_hours:6.5,updated_at:new Date().toISOString(),day:dayKey()};
    workoutId='A'; clearEntered(true); tab='train'; render(); },{days,rec});
  await p.addStyleTag({content:'html{scroll-behavior:auto!important}'});
  await p.waitForFunction(()=>document.querySelectorAll('#sbody path').length>50); await p.clock.runFor(900); return p; }
const fit=p=>p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return {boxes:q('.sedit').bottom,bar:q('.savein').top,sw:document.documentElement.scrollWidth,w:innerWidth};});
(async()=>{const b=await chromium.launch();
await Promise.all(Object.keys(PH).map(async ph=>{ const p=await open(b,ph,[[-16,'A'],[-14,'B']]);   // time off = the longest call line
  let f=await fit(p); ok(ph+': weight and reps boxes clear the save bar',f.boxes<=f.bar&&f.sw<=f.w,f);
  const top=await p.evaluate(()=>document.querySelector('.brand').getBoundingClientRect().top); ok(ph+': logo starts below the strip iOS blurs',!PH[ph][2]||top>=PH[ph][2]+42,top);
  const off=await p.evaluate(()=>{const c=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2;},s=document.querySelector('.notebtn svg');return Math.abs(c(s)-c(s.parentNode));}); ok(ph+': plates icon is centered',off<1,off);
  await p.locator('.spill').nth(0).tap(); await p.clock.runFor(700); f=await fit(p); ok(ph+': still clear while resting',f.boxes<=f.bar&&f.sw<=f.w,f);
  await p.evaluate(()=>{openLift('machine-chest-press');scrollTo(0,0);}); await p.clock.runFor(700); f=await fit(p); ok(ph+': still clear on the next lift',f.boxes<=f.bar,f);
  ok(ph+': no page errors',!p.errs.length,p.errs); await p.context().close(); }));

let p=await open(b,'max',[[-16,'A'],[-14,'B']]); const T=s=>p.locator(s).first().textContent();
ok('call line: time off, recovery, one instruction',(await T('.scall'))==='14 days off, so repeat your last weights. Recovery 62%. Stop a rep shy of failure.Why \u203A',await T('.scall'));
ok('the plan repeats the weight, and the card does not say it again',await p.inputValue('#edit_w')==='100'&&await p.locator('.cardwhy').count()===0,await p.inputValue('#edit_w'));
await p.evaluate(()=>{sessions[0].entries['leg-press'][0].w=80;bumpSessions();render();});
ok('a ramped set repeats its own weight, not shown as a drop',await p.inputValue('#edit_w')==='80'&&(await T('#lvtoday'))==='80 lb',await T('#lvtoday'));
await p.locator('.scall').tap(); await p.clock.runFor(600); ok('tap opens the briefing',/HRV 39/.test(await T('.sheet'))); await p.evaluate(()=>toggleBrief()); ok('and it closes',await p.locator('.sheet').count()===0);
const cls=()=>p.getAttribute('.savebtn','class');
await p.locator('.spill').nth(0).tap(); ok('Save stays quiet mid-workout',!/ready|idle/.test(await cls()),await cls());
await p.evaluate(()=>{WORKOUTS.A.exercises.forEach(e=>{values[e.id]=Array.from({length:e.sets},()=>({w:'100',r:'12'}));});render();}); ok('Save lights up when every set is done',/ready/.test(await cls()),await cls());
await p.context().close();

p=await open(b,'max',[[-9,'A'],[-7,'B']]); await p.evaluate(()=>setTab('progress'));
ok('Progress headline names what was missed',(await T('.phead'))==='0 of 19 sets done this week. Quads are furthest behind, by 4 sets.',await T('.phead'));
await p.evaluate(()=>{ sessions.push({id:1,date:new Date(Date.now()-2*864e5).toISOString(),workout:'A',entries:{'leg-press':Array(4).fill({w:100,r:12}),'machine-chest-press':Array(3).fill({w:100,r:12})}}); bumpSessions(); render(); });
ok('and says nothing is behind once it is covered',(await T('.phead'))==='7 of 19 sets done this week. Nothing is behind.',await T('.phead'));
ok('weigh-in sits below the week',await p.evaluate(()=>{const s=[...document.querySelectorAll('h2.sect')].map(x=>x.textContent);return s.indexOf('Body')>s.indexOf('This week by muscle');}));
// chest is in A only: B-only fortnights look like chest was dropped
const old=[[-40,'A'],[-37,'B'],[-33,'A'],[-30,'B'],[-26,'A'],[-23,'B']], drift=()=>p.evaluate(()=>sessions.length&&computeInsights().some(x=>/volume share/.test(x.text)));
ok('no page errors',!p.errs.length,p.errs); await p.context().close();
p=await open(b,'max',[...old,[-2,'B']]); ok('one workout in two weeks never raises the drift alert',await drift()===false); await p.context().close();
p=await open(b,'max',[...old,[-12,'B'],[-7,'B'],[-2,'B']]); ok('a full week of workouts without chest does',await drift()===true); await p.context().close();
await b.close();console.log(fail?fail+' FAILED':'layout: all passed');process.exit(fail?1:0);})();

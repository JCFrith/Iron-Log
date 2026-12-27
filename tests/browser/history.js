// Clear workout and undo, finish screen, muscle history, coach "under plan" flag. Needs :8765. SHOTS=<dir> also saves pictures.
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));};
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:process.env.SHOTS?2:1});
await ctx.route(/supabase\.co|whoop|openfoodfacts|usda|jsdelivr/, r=>r.abort());
const p=await ctx.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
const shot=async n=>{ if(process.env.SHOTS){ await p.clock.runFor(1500); await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}); } };
await p.clock.install({time:new Date('2026-11-12T08:00:00')});   // a Thursday
await p.goto('http://localhost:8765/index.html');
await p.evaluate(()=>{localStorage.setItem('iron-log-local-ok','1');localOnly=true;
  const ex=(name,cat,sets)=>({name,cat,sets,min:8,max:12});
  window.P={inc:5,deloadEvery:0,weekTarget:3,schedule:{1:'A',4:'A',5:'B'},workouts:{A:{label:'Quad Lead',exercises:[ex('Leg Press','quads',4),ex('Chest Press','chest',3)]},B:{label:'Fri · Pull',exercises:[ex('Seated Row','back',4),ex('Leg Curl','hams',4)]}}};
  applyProgram(P);
  window.st=(n,w,r=10)=>Array.from({length:n},()=>({w,r}));
  window.S=(iso,workout,entries,o)=>Object.assign({id:new Date(iso).getTime(),date:new Date(iso).toISOString(),workout,entries},o);
  sessions=[S('2026-10-08T09:00','A',{'leg-press':st(4,300),'chest-press':st(3,150)}),S('2026-10-22T09:00','A',{'leg-press':st(4,320),'chest-press':st(3,150)}),
    S('2026-11-02T09:00','A',{'leg-press':st(4,200)},{deload:true}),S('2026-11-05T09:00','A',{'leg-press':st(4,340),'chest-press':st(3,140)})];
  bumpSessions(); workoutId='A'; clearEntered(true);});
await p.waitForFunction(()=>document.querySelectorAll('#sbody path').length>50);
const pill=n=>p.locator('.spill').nth(n), vals=()=>p.evaluate(()=>JSON.stringify(values));
// --- clear
ok('no clear button until something is entered', !(await p.isVisible('#sclear')));
await pill(0).tap(); await pill(1).tap(); await p.locator('.sessnote').fill('knee felt off'); await p.locator('.sessnote').blur();
const before=await vals(); await p.locator('#sclear').tap();
ok('asks first, and says how much goes', /^2 logged sets/.test(await p.locator('.prtext').textContent())&&await p.locator('.prsec').count()===1); await shot('h-clear');
await p.getByText('Cancel').tap(); ok('cancel keeps everything', await vals()===before);
await p.locator('#sclear').tap(); await p.locator('.prclose').tap();
ok('clear empties the screen, the note and the draft', await p.evaluate(()=>!hasEntered(values)&&!sessionNote&&!localStorage.getItem('iron-log-draft')&&!wkStart));
await p.locator('.toast button').tap(); ok('undo brings it all back', await vals()===before&&await p.inputValue('.sessnote')==='knee felt off');
// --- finish
await pill(2).tap(); await p.locator('.savebtn').tap();
let f=await p.locator('.prcard').innerText();
ok('finish screen: sets, what beat last time, next workout', /3 sets/.test(f)&&/Leg Press\s+Best ever/i.test(f)&&/340 × 10/.test(f)&&/Pull/.test(f)&&!/Fri ·/.test(f)&&/Tomorrow/.test(f)&&await p.locator('.fbody path').count()>50, f); await shot('h-finish');
ok('a lift with nothing logged is not listed as beaten', !/Chest Press/.test(f));
await p.locator('.prclose').tap();
// --- clear after saving
const n0=await p.evaluate(()=>sessions.length);
await p.locator('#sclear').tap(); ok('a saved workout gets both choices', await p.locator('.prsec').count()===2); await shot('h-clear-saved');
await p.locator('.prsec').first().tap(); ok('keep: the saved copy stays', await p.evaluate(()=>sessions.length)===n0&&await vals()==='{}');
await p.locator('.toast button').tap(); await p.locator('#sclear').tap(); await p.locator('.prclose').tap();
let d=await p.evaluate(()=>({n:sessions.length,del:deletedIds.length,stored:JSON.parse(localStorage.getItem(KEY)).sessions.length}));
ok('delete: it leaves history and is marked for other devices', d.n===n0-1&&d.del===1&&d.stored===n0-1, d);
await p.locator('.toast button').tap();
d=await p.evaluate(()=>{const s=sessions[sessions.length-1];return {n:sessions.length,clash:deletedIds.includes(s.id),linked:savedSid===s.id,sets:s.entries['leg-press'].length};});
ok('undo restores it under an id no device will drop', d.n===n0&&!d.clash&&d.linked&&d.sets===3, d);
await p.locator('#sclear').tap(); await p.locator('.prsec').first().tap(); await pill(0).tap(); const fresh=await vals();
await p.locator('.toast button').tap(); ok('undo never overwrites a workout you have since started', await vals()===fresh);
// --- muscle history
await p.evaluate(()=>{setTab('progress');}); await p.locator('.wsrow',{hasText:'Quads'}).tap();
let m=await p.evaluate(()=>({bars:[...document.querySelectorAll('.mcol b')].map(x=>x.textContent).join(),lifts:document.querySelector('.mlift').innerText,line:!!document.querySelector('.mline')}));
ok('8 weeks of sets, now last', m.bars==='0,0,4,0,4,0,8,3'&&m.line, m);
ok('lift trend skips the deload', /300 × 10 → 3\d\d × \d+/.test(m.lifts)&&/Up/.test(m.lifts), m.lifts); await shot('h-muscle');
await p.locator('.mlift').first().tap(); ok('a lift opens its chart', !(await p.locator('.sheet').count())&&/Leg Press/.test(await p.locator('#liftdetail').textContent()));
await p.locator('.wsrow',{hasText:'Chest'}).tap(); ok('a drop reads as down', /150 × 10 → 140 × 10\s+Down/.test(await p.locator('.mlift').first().innerText()));
await p.setViewportSize({width:320,height:700}); let o=await p.evaluate(()=>[document.querySelector('.sheet').scrollWidth,document.querySelector('.sheet').clientWidth]); ok('history fits 320 wide', o[0]<=o[1], o);
await p.keyboard.press('Escape'); ok('escape closes it', !(await p.locator('.sheet').count())); await p.setViewportSize({width:390,height:844});
// --- coach flag
const flag=ss=>p.evaluate(ss=>{coachData={programs:[{id:'p1',name:'x',path:'',data:P}],athletes:[]};return athleteFlags({uid:'u',program_id:'p1',last:new Date().toISOString(),days:[],sessions:eval(ss)}).map(f=>f.t).filter(t=>/under plan/.test(t));},ss);
const wk=(d,x,o='{}')=>`S('2026-${d}T09:00','A',{'leg-press':st(8,300),'chest-press':st(6,100),'seated-row':st(4,90)${x}},${o})`;
ok('flags a muscle missed 3 full weeks running', (await flag(`[${wk('10-19','')},${wk('10-26','')},${wk('11-02','')}]`)).join()==='Hamstrings under plan 3 wks', await flag(`[${wk('10-19','')},${wk('10-26','')},${wk('11-02','')}]`));
ok('one good week clears it', !(await flag(`[${wk('10-19','')},${wk('10-26',",'leg-curl':st(3,50)")},${wk('11-02','')}]`)).length);
ok('a week off is not a missed muscle', !(await flag(`[${wk('10-19','')},${wk('11-02','')}]`)).length);
ok('a program change is not a missed muscle', !(await flag(`[${wk('10-19','',"{prog:'old'}")},${wk('10-26','')},${wk('11-02','')}]`)).length);
ok('no page errors', !errs.length, errs);
await b.close();console.log(fail?fail+' FAILED':'history: all passed');process.exit(fail?1:0);})();

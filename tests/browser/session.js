// Session screen: tap-to-log, edits, undo, warm-ups, extra sets, saving. Needs the repo served on :8765.
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));};
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await ctx.route(/supabase\.co|whoop|openfoodfacts|usda|jsdelivr/, r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
await p.clock.install({time:new Date('2026-11-13T08:00:00')});
await p.goto('http://localhost:8765/index.html');
await p.evaluate(()=>{localStorage.setItem('iron-log-local-ok','1');localOnly=true;
  const ex=(name,cat,sets,min,max,o)=>Object.assign({name,cat,sets,min,max},o);
  applyProgram({inc:5,deloadEvery:0,schedule:{1:'A',2:'A',3:'A',4:'A',5:'A',6:null,0:null},workouts:{A:{label:'Quad Lead',exercises:[
    ex('Leg Press','quads',4,8,12),ex('Chest Press','chest_press',2,8,12),ex('Push Up','chest_press',2,10,15,{bw:true}),ex('New Lift','biceps',2,8,12)]}}});
  const d=new Date('2026-11-06T09:00:00');
  sessions=[{id:d.getTime(),date:d.toISOString(),workout:'A',entries:{'leg-press':[1,2,3,4].map(()=>({w:410,r:12})),'chest-press':[{w:170,r:9},{w:170,r:8}],'push-up':[{w:0,r:12},{w:0,r:10}]}}];
  bumpSessions(); workoutId='A'; clearEntered(true);});
await p.waitForFunction(()=>document.querySelectorAll('#sbody path').length>50);
await p.addStyleTag({content:'html{scroll-behavior:auto!important}'});   // a tap during a smooth scroll can miss its button
const T=s=>p.locator(s).textContent(), pill=n=>p.locator('.spill').nth(n), v=id=>p.evaluate(id=>values[id],id);
ok('opens on the plan', await T('#setsleft')==='10 sets left.' && await p.inputValue('#edit_w')==='415' && await p.inputValue('#edit_r')==='8', [await T('#setsleft'),await p.inputValue('#edit_w')]);
await pill(0).tap(); let r=await v('leg-press');
ok('one tap logs plan weight and reps and starts rest', r[0].w==='415'&&r[0].r==='8'&&!r[1].r&&await T('#setsleft')==='9 sets left.'&&await p.isVisible('#restchip'), r);
ok('heavier than ever shows as a new best at once', (await T('#lvbest'))==='New best: 415 × 8', await T('#lvbest'));
await p.clock.runFor(1000);
const col=()=>p.evaluate(()=>document.getElementById('sb'+Object.keys(GROUP_SLUGS).indexOf('Quads')).children[0].style.stopColor); const c1=await col();
await pill(0).tap(); r=await v('leg-press');
ok('tapping a logged set turns it off and stops its rest', !r[0].r&&r[0].w==='415'&&await T('#setsleft')==='10 sets left.'&&!(await p.isVisible('#restchip'))&&await pill(0).getAttribute('aria-pressed')==='false', r);
await pill(0).tap(); r=await v('leg-press');
ok('and tapping it again turns it back on', r[0].r==='8'&&await T('#setsleft')==='9 sets left.'&&await p.isVisible('#restchip')&&await pill(0).getAttribute('aria-pressed')==='true', r);
await p.locator('[aria-label="decrease reps"]').tap(); r=await v('leg-press');
ok('minus corrects the logged reps', r[0].r==='7'&&!r[1].r, r);
// type a new weight, then tap the next set straight away: both must land
await p.fill('#edit_w','405'); await pill(1).tap(); r=await v('leg-press');
ok('typed weight then an immediate tap logs with it, and carries forward', r[0].w==='405'&&r[1].w==='405'&&r[1].r==='8'&&r[2].w==='405'&&!r[2].r, r);
await p.clock.runFor(1000); ok('muscle gets brighter as sets are done', c1!==await col(), c1);
await p.fill('#edit_w',''); await p.locator('#edit_w').blur(); ok('clearing the box never blanks a logged weight', (await v('leg-press'))[1].w==='405'&&await p.inputValue('#edit_w')==='405');
await p.fill('#edit_w','402,5'); await p.locator('#edit_w').blur(); ok('comma decimals work', (await v('leg-press'))[1].w==='402.5', await v('leg-press'));
// an earlier set toggles too: its corrected reps come back, and the running rest is left alone
const rest=()=>p.evaluate(()=>restEnd); const end=await rest();
await pill(0).tap(); r=await v('leg-press'); ok('any set can be turned off, not only the last', !r[0].r&&r[1].r==='8'&&await T('#repslbl')==='Reps, set 1'&&await rest()===end, r);
await p.clock.runFor(1000); await pill(0).tap(); r=await v('leg-press'); ok('turning it back on keeps its corrected reps and the running rest', r[0].r==='7'&&r[0].w==='405'&&await rest()===end, r);
await pill(1).tap(); ok('turning off the latest set stops its rest', !(await v('leg-press'))[1].r&&await T('#setsleft')==='9 sets left.'&&!(await p.isVisible('#restchip')));
await pill(1).tap(); await p.locator('#sadj').tap(); await p.fill('#edit_w','395'); await p.locator('#edit_w').blur(); r=await v('leg-press');
ok('next set can be changed before logging it', r[1].w==='402.5'&&r[2].w==='395'&&!r[2].r, r);
await pill(2).tap(); await pill(3).tap();
ok('finished lift offers the next one', (await T('#snext'))==='Next: Chest Press'&&await p.locator('#liftcard.full').count()===1);
// reload restores the draft
await p.clock.runFor(500); await p.evaluate(()=>{ if(_draftTimer){clearTimeout(_draftTimer);_flushDraft();} });
ok('draft holds the taps', await p.evaluate(()=>JSON.parse(localStorage.getItem('iron-log-draft')).values['leg-press'].filter(x=>x.r>0).length)===4);
await p.locator('#snext').tap(); ok('next opens the lift with +1 rep targets', (await T('#liftcard .exname')).startsWith('Chest Press')&&(await pill(0).textContent()).startsWith('10'), await pill(0).textContent());
await p.locator('#stype').tap(); await pill(0).tap(); ok('a warm-up never logs a guessed weight', !(await v('chest-press'))[0].r, await v('chest-press'));
await p.fill('#edit_w','95'); await pill(0).tap(); r=await v('chest-press'); ok('warm-up logs with its own weight', r[0].w==='95'&&r[0].t==='w'&&r[0].r>0&&r[1].w!=='95', r);
await p.getByText('+ Add set').tap(); ok('add set', await p.locator('.spill').count()===3);
await pill(2).tap(); await p.locator('#srm').tap(); ok('remove extra set', await p.locator('.spill').count()===2);
await p.locator('#sl_2').tap(); await pill(0).tap(); r=await v('push-up'); ok('bodyweight lift logs reps only', r[0].r==='13'&&!Number(r[0].w), r);
await p.locator('#sl_3').tap(); await pill(0).tap(); ok('first-time lift asks for a weight', !((await v('new-lift'))||[{}])[0].r&&/Enter the weight/.test(await T('.toast')));
await p.fill('#edit_w','30'); await pill(0).tap(); r=await v('new-lift'); ok('then logs it', r[0].w==='30'&&r[0].r==='8'&&r[1].w==='30', r);
for (const w of [390,360,320]){ await p.setViewportSize({width:w,height:740}); const o=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.getElementById('setsleft').scrollWidth,document.getElementById('setsleft').clientWidth]); ok('no sideways scroll at '+w, o[0]<=o[1]&&o[2]<=o[3]+1, o); }
await p.setViewportSize({width:390,height:844});
await p.locator('.savebtn').tap(); r=await p.evaluate(()=>sessions[sessions.length-1].entries);
ok('save stores exactly what was tapped', JSON.stringify(r['leg-press'])==='[{"w":405,"r":7},{"w":402.5,"r":8},{"w":395,"r":8},{"w":395,"r":8}]'&&r['chest-press'].length===1&&r['chest-press'][0].t==='w'&&r['push-up'][0].w===0&&r['new-lift'][0].w===30, r);
await p.evaluate(()=>dismissPR());
ok('after saving, best still compares with earlier sessions', await p.evaluate(()=>{openLift('leg-press');return document.getElementById('lvbest').textContent;})==='Best: 410 × 12');
ok('no page errors', !errs.length, errs);
await b.close();console.log(fail?fail+' FAILED':'session: all passed');process.exit(fail?1:0);})();

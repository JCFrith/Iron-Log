// Weekly muscle map, year grid and coach roster bodies. Needs the repo served on :8765. SHOTS=<dir> also saves pictures.
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));};
const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:process.env.SHOTS?2:1});
await ctx.route(/supabase\.co|whoop|openfoodfacts|usda|jsdelivr/, r=>r.abort());
const p=await ctx.newPage();p.setDefaultTimeout(6000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-11-12T08:00:00')});   // a Thursday
await p.goto('http://localhost:8765/index.html');
await p.evaluate(()=>{localStorage.setItem('iron-log-local-ok','1');localOnly=true;
  const ex=(name,cat,sets)=>({name,cat,sets,min:8,max:12});
  window.P={inc:5,deloadEvery:0,weekTarget:3,schedule:{0:null,1:'A',2:'B',3:null,4:'B',5:['A','B'],6:null},workouts:{
    A:{label:'Quad Lead',exercises:[ex('Leg Press','quads',4),ex('Chest Press','chest',2)]},
    B:{label:'Pull',exercises:[ex('Seated Row','back',3),ex('Sprint',null,2),ex('Leg Curl','hams',3)]}}};
  applyProgram(P);
  window.S=(iso,workout,entries,o)=>Object.assign({id:new Date(iso).getTime(),date:new Date(iso).toISOString(),workout,entries},o);
  const st=(n,w,t)=>Array.from({length:n},()=>Object.assign({w,r:10},t?{t}:{})); window.st=st;
  sessions=[S('2025-11-20T09:00:00','A',{'leg-press':st(4,100)}), S('2026-03-08T09:00:00','A',{'leg-press':st(4,200)}),
    S('2026-06-10T09:00:00','A',{}, {activity:{name:'Hike',mins:60}}),
    S('2026-11-06T09:00:00','A',{'leg-press':st(4,400)}),
    S('2026-11-09T09:00:00','A',{'leg-press':[...st(1,100,'w'),...st(3,400),...st(1,200,'d')],'chest-press':st(3,100),'hammer-curl':st(2,30)})];
  bumpSessions(); tab='progress'; render();});
await p.waitForFunction(()=>document.querySelectorAll('.wbody path').length>50);
let w=await p.evaluate(()=>{const x=myWeek();return {m:x.muscle,o:x.open.map(o=>o.dow+o.k),t:weekTotals(x.muscle)};});
ok('done counts working sets only, against the program', w.m.Quads.d===3&&w.m.Quads.n===4&&w.m.Back.d===0&&w.m.Back.n===9, w);
ok('alternating Friday plans the workout that is due', w.o.join()==='2B,4B,5B', w.o);
ok('extra sets never cover another muscle', w.t.d===5&&w.t.n===30, w.t);
ok('a swapped-in lift counts for its own muscle', w.m.Biceps.d===2&&w.m.Biceps.n===0, w.m);
const left=await p.locator('.wkday').allTextContents();
ok('left list marks the missed day and today', /^Tue.*not logged/.test(left[0])&&/^Today/.test(left[1])&&/^Fri/.test(left[2]), left);
await p.locator('.wbody [data-g="0"] path').first().tap({force:true,timeout:4000}); ok('tapping a muscle opens its history', (await p.locator('.sheettitle').textContent())==='Quads'); await p.evaluate(()=>openMuscle(null));
w=await p.evaluate(()=>{const x=weekStatus([S('2026-11-13T09:00:00','B',{}),S('2026-11-09T09:00:00','B',{},{prog:'other'})],WORKOUTS,{...SCHEDULE,5:'B'},curProg(),null,3);return x.open.map(o=>o.dow+o.k);});
ok('a session closes its own weekday; another program closes nothing', w.join()==='1A,2B,4B', w);
w=await p.evaluate(()=>weekStatus(sessions,WORKOUTS,SCHEDULE,curProg(),['A','B'],3).open.map(o=>o.k)); ok('rotation plans the next workouts in order', w.join()==='B,B', w);
const g=await p.evaluate(()=>({n:document.querySelectorAll('.year i[data-t]').length,rows:document.querySelectorAll('.ym').length,first:document.querySelector('.ym').textContent,days:document.querySelectorAll('.year i[class]').length,act:document.querySelectorAll('.year .ya').length,say:document.getElementById('yrsay').textContent}));
ok('year grid: 12 months, a square per day so far, only days inside it', g.rows===12&&g.first==='Dec'&&g.n===4&&g.days===347&&g.act===1&&/^4 training days/.test(g.say), g);
await p.locator('.year .ya').tap(); ok('tapping a day names it', (await p.locator('#yrsay').textContent())==='Wed, Jun 10 · Hike', await p.locator('#yrsay').textContent());
const size=()=>p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
for (const x of [390,320]){ await p.setViewportSize({width:x,height:844}); const o=await size(); ok('progress: no sideways scroll at '+x,o[0]<=o[1],o); }
await p.setViewportSize({width:390,height:844});
const shot=async(n,sel)=>{ if(process.env.SHOTS){ await p.clock.runFor(1500); await p.locator(sel).first().evaluate(e=>e.scrollIntoView({block:'start'})); await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'}); } };
await shot('week','.volhead:has-text("planned sets")'); await shot('year','.year');
// roster: each athlete against their own program
await p.evaluate(()=>{ const five={...P,weekTarget:5,schedule:{1:'A',2:'A',3:'A',4:'A',5:'A'}};
  const A=(uid,name,program_id,ss)=>({uid,name,program_id,total:ss.length,wkN:ss.length,wkVol:12000,last:ss.length?ss[0].date:null,lastNote:null,sessions:ss,notes:[],rec:null,days:[]});
  profile={is_coach:true}; coachFeedback=[]; coachView=null;
  coachData={programs:[{id:'p1',name:'Three day',path:'female_x',data:P},{id:'p2',name:'Five day',path:'male_x',data:five},{id:'p3',name:'Broken',path:'',data:null}],
    athletes:[A('u1','Athlete One','p1',[S('2026-11-10T09:00:00','B',{'seated-row':st(3,100),'leg-curl':st(3,60)})]),A('u2','Athlete Two','p2',[S('2026-11-09T09:00:00','A',{'leg-press':st(4,300)})]),A('u3','Athlete Three','p3',[])]};
  tab='coach'; render(); });
const cards=await p.locator('.coachcard').evaluateAll(els=>els.map(e=>[e.querySelector('.disp').textContent,e.querySelector('.cbn').textContent,e.querySelector('.delta').textContent,e.querySelectorAll('.sbody path').length>20]));
const card=n=>cards.find(c=>c[0]===n);
ok('roster uses each athlete\'s own plan and weekly target', card('Athlete One')[1].startsWith('6 of 28')&&card('Athlete One')[2]==='1/3 this wk'&&card('Athlete Two')[1].startsWith('4 of 30')&&card('Athlete Two')[2]==='1/5 this wk', cards);
ok('every card draws a body, even with an unreadable program', cards.length===3&&cards.every(c=>c[3]), cards);
const ids=await p.evaluate(()=>{const a=[...document.querySelectorAll('linearGradient')].map(x=>x.id);return a.length===new Set(a).size;}); ok('gradient ids never collide', ids);
for (const x of [390,320]){ await p.setViewportSize({width:x,height:844}); const o=await size(); ok('roster: no sideways scroll at '+x,o[0]<=o[1],o); }
await p.setViewportSize({width:390,height:844}); await shot('coach','.coachcard');
// opening the coach tab first must still draw the bodies once the map arrives
await p.evaluate(()=>{BODY=null; render();}); await p.waitForFunction(()=>document.querySelectorAll('.coachcard .sbody path').length>60); ok('bodies appear when the map loads late', true);
ok('no page errors', !errs.length, errs);
await b.close();console.log(fail?fail+' FAILED':'maps: all passed');process.exit(fail?1:0);})();

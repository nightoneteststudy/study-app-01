// Browser DOM / localStorage smoke test. External CDN is stubbed; this is not a visual acceptance test.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const name='夜１学習アプリ０１.html',key='four_subjects_1mon1to_history_v1';
const readJS=file=>JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 let config=readJS('exam_ranges.js');
 const initial=JSON.parse(JSON.stringify(config));
 const nutrition=readJS('nutrition.js');
 const first=nutrition.lessons[0].confirmQuestions[0], firstReview=nutrition.lessons[0].reviewQuestions.find(q=>q.sourceQuestionId===first.id);
 const other=nutrition.lessons[1].confirmQuestions[0],otherReview=nutrition.lessons[1].reviewQuestions.find(q=>q.sourceQuestionId===other.id);
 await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='cdn.tailwindcss.com')return route.fulfill({contentType:'application/javascript',body:"window.tailwind={};const s=document.createElement('style');s.textContent='.hidden{display:none!important}';document.head.append(s);"});
   if(u.hostname!=='study.local')return route.abort();
   const rel=decodeURIComponent(u.pathname).replace(/^\//,'');
   if(rel==='data/exam_ranges.js')return route.fulfill({contentType:'application/javascript',body:'window.STUDY_EXAM_RANGES='+JSON.stringify(config)+';'});
   if(rel!==name&&!/^data\/[a-z_0-9]+\.js$/.test(rel))return route.fulfill({status:404,body:''});
   const file=path.join(root,rel);
   return route.fulfill({contentType:rel.endsWith('.js')?'application/javascript':'text/html; charset=utf-8',body:fs.readFileSync(file)});
 });
 const open=async()=>{await page.goto('http://study.local/'+encodeURIComponent(name));await page.locator('#app').waitFor({state:'visible'});};
 const storage=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
 const click=sel=>page.locator(sel).first().evaluate(el=>el.click());
 const choose=(sel,value)=>page.locator(sel).selectOption(value);
 await open();
 assert.match(await page.locator('#mainContent').textContent(),/対象：466問/);
 await choose('#studyRange','past');
 assert.match(await page.locator('#mainContent').textContent(),/対象：0問/);
 assert.ok(await page.locator('[data-action="start-selected"]').isDisabled());
 await choose('#studyRange','current');
 // review questions are all choice; answer and ensure it persists before next.
 await click('#confirmMode');
 await click('[data-action="start-selected"]');
 await click('.choice-btn');
 const old=await storage();assert.equal(Object.keys(old.records).length,1);assert.equal(old.records[firstReview.id].attempts,1);
 await open();
 await click('[data-action="start-selected"]');
 assert.ok((await storage()).sessions[Object.keys(old.sessions)[0]].currentIndex===1);
 await click('[data-nav="home"]');
 await choose('#studyRange','all');
 await click('[data-action="start-selected"]');
 const mixed=await storage();assert.equal(Object.keys(mixed.sessions).length,2);
 // Change current pointer with a partial range; preserve old session & records.
 config={...initial,currentRangeId:'exam_002',ranges:[...initial.ranges,{id:'exam_002',name:'検証用次回',questionIds:[other.id,otherReview.id]}]};
 await open();
 await choose('#studyRange','current');
 assert.match(await page.locator('#mainContent').textContent(),/対象：2問/);
 await choose('#studyRange','exam_001');
 assert.match(await page.locator('#mainContent').textContent(),/対象：466問/);
 await click('[data-action="start-selected"]');
 assert.equal((await storage()).sessions[Object.keys(old.sessions)[0]].currentIndex,1);
 await click('[data-nav="home"]');
 await choose('#studyRange','current');
 await click('[data-action="exam-open"]');
 await choose('#examRange','exam_001');await choose('#examScope','all');
 assert.match(await page.locator('#examMax').textContent(),/233問/);
 await page.locator('#examCount').fill('1');await click('#examStartBtn');
 const started=await storage();assert.equal(started.exam.rangeId,'exam_001');assert.equal(started.exam.poolIds.length,233);
 await open();
 assert.ok(await page.locator('#examFixedBar').isVisible());
 assert.deepEqual((await storage()).exam,started.exam);
 await click('#examFixedBar button');
 await page.locator('[data-action="exam-history"]').waitFor({state:'attached'});
 const done=await storage();assert.equal(done.exam,null);assert.equal(done.examResults.length,1);assert.equal(done.examResults[0].rangeId,'exam_001');
 assert.equal(done.records[firstReview.id].attempts,1);
 await click('[data-action="exam-history"]');
 await choose('#examHistoryRange','exam_001');
 assert.equal(await page.locator('[data-action^="exam-detail-"]').count(),1);
 assert.deepEqual(errors,[]);
 console.log('PASS browser: study range controls, empty range, answer persistence, range-specific resume, updated current pointer, exam range/max, reload, grading and history filter. CDN stubbed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

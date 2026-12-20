const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const dir=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(dir,'夜１学習アプリ０１.html'),'utf8');
const code=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
const script=code.replace("    document.getElementById('app').hidden = false;",`    globalThis.testAPI={state, SUBJECTS_DATA, ALL_QUESTIONS, examFillChoices, getScopeStats, getWeakQuestionIds, getLessonStats, getFilteredQuestions, startQuizSession, recordAnswer, persistSession, switchSubject, render, openSubjectModal, openPointsModal, examPool, examCorrect, examAction, finishExam, resetSelectedHistory, saveSnapshot, restoreSnapshot, getDefaultHistory, sessionKey, saveHistory};
    document.getElementById('app').hidden = false;`);
const key='four_subjects_1mon1to_history_v1', snapshotKey=key+'_snapshot_v1';
const clone=x=>JSON.parse(JSON.stringify(x));
const loadData=p=>JSON.parse(fs.readFileSync(p,'utf8').split('=').slice(1).join('=').trim().replace(/;$/,''));
const rangeConfig=loadData(path.join(dir,'data/exam_ranges.js'));
const catalog=loadData(path.join(dir,'data/subjects.js'));
const origData=Object.fromEntries(catalog.map(e=>[e.file,loadData(path.join(dir,'data',e.file))]));
const first=origData['nutrition.js'].lessons[0].confirmQuestions[0];
function makeFixture() {
  const base=clone(origData['food_science_1.js']);
  const sid='test_subject',lid='21',cfid=sid+'-'+lid+'-confirm-0',rvid=sid+'-'+lid+'-review-0';
  const l=clone(base.lessons[0]);l.id=lid;l.label='第21回';l.title='検証用授業';l.points=['検証用の要点'];l.confirmQuestions=[{...l.confirmQuestions[0],id:cfid,num:'問1',type:'fill',prompt:'検証用（　）',options:[],answer:'甲、乙',explanation:'検証専用',examFillChoices:[['丙','甲'],['乙','丁']],subjectId:sid,subjectName:'検証科目',lessonId:lid,lessonLabel:l.label,lessonTitle:l.title}];
  l.reviewQuestions=[{...l.reviewQuestions[0],id:rvid,num:'問1',sourceQuestionId:cfid,subjectId:sid,subjectName:'検証科目',lessonId:lid,lessonLabel:l.label,lessonTitle:l.title}];
  return {entry:{id:sid,file:sid+'.js',global:'TEST_SUBJECT_DATA'},data:{id:sid,name:'検証科目',rangeLabel:l.label,accentClass:'bg-violet-600',lessons:[l]},cfid,rvid};
}
const fix=makeFixture();
async function boot({entries=catalog, data=origData, saved={}, failFiles=[], ranges=rangeConfig}={}) {
 let ctx;const storage=new Map(Object.entries(saved).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)])), writes=[], errors=[];
 class El {
  constructor(id){this.id=id;this.hidden=['app','studyHelp','dataRetry'].includes(id);this.events={};this.attrs={};this.dataset={};this.style={};this.classList={add(){},remove(){}};this.innerHTML='';this.textContent='';this.checked=false;this.value='';}
  addEventListener(k,f){this.events[k]=f}
  querySelectorAll(){return []}
  querySelector(){return null}
  remove(){}
  insertAdjacentHTML(_,h){this.innerHTML+=h}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  hasAttribute(k){return k in this.attrs}
  focus(){}
  getBoundingClientRect(){return {top:0}}
 }
 const els=new Map();
 const el=id=>{if(!els.has(id))els.set(id,new El(id));return els.get(id)};
 // Track HTML content and DOM events; simulated UI, not a layout engine.
 const doc={
  getElementById:el,querySelectorAll:()=>[],querySelector:s=>el(s),body:el('body'),head:{appendChild(tag){const file=tag.src.split('/').pop();queueMicrotask(()=>{if(failFiles.includes(file)||!data[file]){tag.onerror();return;}const e=entries.find(e=>e.file===file);ctx[e.global]=clone(data[file]);tag.onload();});}},createElement:id=>new El(id),addEventListener(){},title:'夜１学習アプリ'
 };
 ctx=vm.createContext({document:doc,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>{storage.set(k,v);writes.push([k,v])}},console:{error:e=>errors.push(String(e))},setTimeout:(f)=>0,clearTimeout(){},setInterval(){},confirm:()=>true,location:{reload(){}},STUDY_SUBJECTS:clone(entries),STUDY_EXAM_RANGES:clone(ranges)});
 ctx.window=ctx;
 vm.runInContext(script,ctx);
 // Wait through Promise.all and startup continuation.
 await new Promise(resolve=>setImmediate(resolve));
 return {a:ctx.testAPI,el,writes,errors,storage};
}
(async()=>{
 const initial=await boot();assert.ok(initial.a,initial.errors.join(';'));assert.ok(!initial.el('app').hidden);assert.equal(initial.a.SUBJECTS_DATA.length,4);assert.equal(initial.a.ALL_QUESTIONS.length,466);
 assert.equal(initial.a.examPool('all').length,233);assert.equal(Object.keys(initial.a.examFillChoices).length,5);
 assert.equal(initial.writes.length,0);
 const a=initial.a;
 a.state.history.selectedRange="all";
 // Generate a representative genuine old-layout history (same schema/key), including an answered item and in-progress session.
 a.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm',shuffle:false});
 assert.equal(a.state.activeQueue[0].id,first.id);a.recordAnswer(first.id,false);a.state.sessionAnswered=1;a.state.sessionWrongIds=[first.id];a.state.lastJudge='wrong';a.persistSession();
 const oldHistory=clone(a.state.history);
 a.saveSnapshot();const oldSnapshot=JSON.parse(initial.storage.get(snapshotKey));
 assert.ok(oldSnapshot.sessions);
 const extended=await boot({entries:[...catalog,fix.entry],data:{...origData,[fix.entry.file]:fix.data},saved:{[key]:oldHistory,[snapshotKey]:oldSnapshot}});
 assert.ok(extended.a,extended.errors.join(';'));assert.equal(extended.a.SUBJECTS_DATA.length,5);assert.equal(extended.a.ALL_QUESTIONS.length,468);assert.equal(extended.a.getScopeStats(null).totalQuestions,468);assert.equal(extended.a.getScopeStats(null).answeredCount,1);assert.equal(extended.a.getWeakQuestionIds().length,1);
 assert.equal(extended.writes.length,0);assert.deepEqual(clone(extended.a.state.history.records),oldHistory.records);
 assert.match(extended.el('mainContent').innerHTML,/検証科目/);assert.match(extended.el('mainContent').innerHTML,/全5科目合計/);assert.match(extended.el('mainContent').innerHTML,/value="test_subject"/);
 const b=extended.a;
 b.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm',shuffle:true});
 assert.equal(b.state.sessionAnswered,1);assert.equal(b.state.activeQueue.length,78);assert.equal(b.state.activeQueue[0].id,first.id);assert.notEqual(b.state.activeQueue[b.state.currentIndex].id,first.id);
 b.state.view='home';b.switchSubject(fix.entry.id);assert.equal(b.state.history.selectedLessonId,'all');assert.match(extended.el('mainContent').innerHTML,/第21回/);
 b.openSubjectModal();assert.match(extended.el('subjectModalBody').innerHTML,/検証科目/);
 b.openPointsModal(fix.entry.id,'21');assert.match(extended.el('modalPointsBody').innerHTML,/検証用の要点/);
 b.state.history.selectedMix=true;b.state.view='home';b.render();assert.match(extended.el('mainContent').innerHTML,/全5科目 学習ダッシュボード/);
 b.state.view='points';b.render();assert.match(extended.el('mainContent').innerHTML,/検証用の要点/);
 b.state.view='review';b.render();assert.match(extended.el('mainContent').innerHTML,/全5科目/);
 b.startQuizSession({subjectId:fix.entry.id,lessonId:'21',mode:'both',shuffle:false});assert.equal(b.state.activeQueue.length,2);
 assert.equal(b.state.activeQueue[0].id,fix.cfid);
 b.recordAnswer(fix.cfid,false);assert.equal(b.getWeakQuestionIds(fix.entry.id).length,1);
 const reset=b.resetSelectedHistory(b.state.history,[fix.entry.id]);assert.equal(reset.records[fix.cfid],undefined);assert.ok(reset.records[first.id]);
 b.restoreSnapshot();assert.deepEqual(clone(b.state.history.records),oldSnapshot.records);
 b.switchSubject(fix.entry.id);b.state.view='exam';b.render();assert.match(extended.el('mainContent').innerHTML,/value="test_subject"/);assert.equal(b.examPool(fix.entry.id).length,1);
 extended.el('examScope').value=fix.entry.id;extended.el('examCount').value='1';extended.el('examMinutes').value='50';b.examAction('exam-start');
 assert.match(extended.el('mainContent').innerHTML,/data-exam-slot="0"/);assert.match(extended.el('mainContent').innerHTML,/data-exam-slot="1"/);
 const e=b.state.history.exam;assert.equal(e.ids[0],fix.cfid);
 assert.equal(b.examCorrect(b.examPool(fix.entry.id)[0],['甲','乙']),true);
 extended.el('mainContent').events.input({target:{dataset:{examId:fix.cfid,examSlot:'0'},value:'甲'}});
 extended.el('mainContent').events.input({target:{dataset:{examId:fix.cfid,examSlot:'1'},value:'乙'}});
 assert.match(extended.el('examProgress').textContent,/1 \/ 1/);
 b.finishExam();assert.equal(b.state.history.examResults.at(-1).correct,1);assert.equal(b.getScopeStats(fix.entry.id).totalAttempts,0);
 // Data append to a mid-session mix, with existing progress kept; only additions append.
 const mixOld=await boot();const ma=mixOld.a;ma.state.history.selectedRange="all";ma.startQuizSession({allSubjectsMix:true,lessonId:'all',mode:'confirm',shuffle:false});
 ma.recordAnswer(first.id,true);ma.state.sessionAnswered=1;ma.state.sessionCorrect=1;ma.state.lastJudge='correct';ma.persistSession();
 const previousMix=clone(ma.state.history);
 const mixNew=await boot({entries:[...catalog,fix.entry],data:{...origData,[fix.entry.file]:fix.data},saved:{[key]:previousMix}});assert.ok(mixNew.a,mixNew.errors.join(';'));
 mixNew.a.startQuizSession({allSubjectsMix:true,lessonId:'all',mode:'confirm',shuffle:false});
 assert.equal(mixNew.a.state.activeQueue.length,234);assert.equal(mixNew.a.state.activeQueue.at(-1).id,fix.cfid);assert.equal(mixNew.a.state.sessionAnswered,1);assert.equal(mixNew.a.state.currentIndex,1);
 // Add a new lesson to an existing subject without changing catalogue or HTML.
 const appended=clone(origData['nutrition.js']);
 const oldLesson=appended.lessons[0];
 const lesson=clone(oldLesson);lesson.id='10';lesson.label='第10回';lesson.title='検証用追加授業';
 const newQ={...clone(oldLesson.confirmQuestions.find(q=>q.type==='choice')),id:'nutrition-10-confirm-0',lessonId:'10',lessonLabel:lesson.label,lessonTitle:lesson.title};
 const newR={...clone(oldLesson.reviewQuestions[0]),id:'nutrition-10-review-0',sourceQuestionId:newQ.id,lessonId:'10',lessonLabel:lesson.label,lessonTitle:lesson.title};
 lesson.confirmQuestions=[newQ];lesson.reviewQuestions=[newR];appended.lessons.push(lesson);appended.rangeLabel='第01回〜第10回';
 const more=await boot({data:{...origData,'nutrition.js':appended},saved:{[key]:oldHistory}});
 assert.ok(more.a,more.errors.join(';'));assert.equal(more.a.SUBJECTS_DATA.length,4);assert.equal(more.a.ALL_QUESTIONS.length,468);
 assert.match(more.el('mainContent').innerHTML,/検証用追加授業/);
 more.a.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm',shuffle:false});assert.equal(more.a.state.activeQueue.length,79);assert.equal(more.a.state.activeQueue.at(-1).id,newQ.id);assert.equal(more.a.state.sessionAnswered,1);
 // In-flight exam never grows on data update.
 const active=clone(oldHistory);active.exam={scope:'all',ids:[first.id],answers:{},started:Date.now(),deadline:Date.now()+3600000};
 const during=await boot({entries:[...catalog,fix.entry],data:{...origData,[fix.entry.file]:fix.data},saved:{[key]:active}});assert.ok(during.a,during.errors.join(';'));assert.equal(during.a.state.history.exam.ids.length,1);assert.equal(during.a.state.view,'exam');
 // Reorder catalog/remove old default for a new browser: no hardcoded nutrition.
 const only=await boot({entries:[fix.entry],data:{[fix.entry.file]:fix.data},ranges:{version:1,currentRangeId:"new",legacyRangeId:"new",ranges:[{id:"new",name:"新規",questionIds:[fix.cfid,fix.rvid]}]}});assert.ok(only.a,only.errors.join(';'));assert.equal(only.a.state.history.activeSubjectId,fix.entry.id);
 for(const args of [
  {entries:[]},{entries:[...catalog,catalog[0]]},{failFiles:['nutrition.js']},
  {entries:[...catalog,fix.entry],data:{...origData,[fix.entry.file]:{...fix.data,id:'wrong_id'}}},
  {entries:[...catalog,fix.entry],data:{...origData,[fix.entry.file]:{...fix.data,lessons:[{...fix.data.lessons[0],confirmQuestions:[{...fix.data.lessons[0].confirmQuestions[0],examFillChoices:undefined}]}]}}}
 ]){const fail=await boot({...args,saved:{[key]:oldHistory}});assert.ok(!fail.a);assert.ok(fail.el('app').hidden);assert.ok(!fail.el('dataRetry').hidden);assert.equal(fail.writes.length,0);assert.deepEqual(JSON.parse(fail.storage.get(key)),oldHistory);assert.ok(fail.errors.length);}
 const missingExam=await boot({saved:{[key]:{...active,exam:{...active.exam,ids:['missing-id']}}}});assert.ok(!missingExam.a);assert.ok(missingExam.el('app').hidden);assert.equal(missingExam.writes.length,0);

 // STEP2: legacy sessions migrate to fixed first exam range without modifying the stored bytes during boot.
 const legacy=clone(oldHistory);
 delete legacy.selectedRange;
 legacy.sessions=Object.fromEntries(Object.values(legacy.sessions).map(e=>{
   delete e.options.rangeId;
   return [JSON.stringify(['nutrition','all','confirm',false,null]),e];
 }));
 const legacyBefore=await boot({saved:{[key]:legacy}});
 assert.ok(legacyBefore.a,legacyBefore.errors.join(';'));
 assert.equal(legacyBefore.writes.length,0);
 legacyBefore.a.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm'});
 assert.equal(legacyBefore.a.state.sessionAnswered,1);
 assert.equal(legacyBefore.a.state.currentIndex,1);
 assert.equal(legacyBefore.a.state.activeQueue.length,78);
 assert.equal(legacyBefore.a.state.sessionStartOptions.rangeId,rangeConfig.legacyRangeId);
 // Add one subject without assigning its question to an exam: current stays fixed, all includes it.
 const extendedData={...origData,[fix.entry.file]:fix.data}, extendedEntries=[...catalog,fix.entry];
 const unassigned=await boot({entries:extendedEntries,data:extendedData,saved:{[key]:legacy}});
 assert.ok(unassigned.a,unassigned.errors.join(';'));
 assert.equal(unassigned.a.getScopeStats().totalQuestions,466);
 assert.equal(unassigned.a.examPool('all').length,233);
 assert.equal(unassigned.a.getFilteredQuestions(fix.entry.id,'all','both').length,0);
 unassigned.el('studyRange').events.change({target:{value:'all'}});
 assert.equal(unassigned.a.getScopeStats().totalQuestions,468);
 unassigned.el('studyRange').events.change({target:{value:'past'}});
 assert.equal(unassigned.a.getScopeStats().totalQuestions,0);
 assert.equal(unassigned.a.examPool('all').length,0);
 assert.match(unassigned.el('mainContent').innerHTML,/対象問題がありません/);
 // Move the current pointer, not the immutable first range. One new subject and one overlapping pair.
 const firstReview=origData['nutrition.js'].lessons[0].reviewQuestions.find(q=>q.sourceQuestionId===first.id);
 assert.ok(firstReview);
 const nextRanges=clone(rangeConfig);
 nextRanges.currentRangeId='exam_002';
 nextRanges.ranges.push({id:'exam_002',name:'第2回試験範囲',questionIds:[fix.cfid,fix.rvid,first.id,firstReview.id]});
 const next=await boot({entries:extendedEntries,data:extendedData,ranges:nextRanges,saved:{[key]:legacy,[snapshotKey]:oldSnapshot}});
 const c=next.a;assert.ok(c,next.errors.join(';'));
 assert.equal(c.getScopeStats().totalQuestions,4);
 assert.equal(c.getScopeStats().answeredCount,1);
 assert.equal(c.getWeakQuestionIds().length,1);
 c.recordAnswer(fix.cfid,false);
 assert.equal(c.getWeakQuestionIds().length,2);
 c.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm'});
 assert.equal(c.state.activeQueue.length,1);
 assert.equal(c.state.sessionAnswered,0); // no old queue mixed into current
 c.state.view='home';c.render();
 next.el('studyRange').events.change({target:{value:'exam_001'}});
 assert.equal(c.getScopeStats().totalQuestions,466);
 assert.equal(c.getWeakQuestionIds().length,1);
 c.startQuizSession({subjectId:'nutrition',lessonId:'all',mode:'confirm',shuffle:true});
 assert.equal(c.state.activeQueue.length,78);
 assert.equal(c.state.sessionAnswered,1);
 assert.equal(c.state.currentIndex,1);
 c.state.view='home';c.render();
 next.el('studyRange').events.change({target:{value:'past'}});
 assert.equal(c.getScopeStats().totalQuestions,466);
 next.el('studyRange').events.change({target:{value:'all'}});
 assert.equal(c.getScopeStats().totalQuestions,468);
 assert.equal(c.getWeakQuestionIds().length,2);
 next.el('studyRange').events.change({target:{value:'current'}});
 c.state.history.selectedMix=true;c.state.view='points';c.render();
 assert.match(next.el('mainContent').innerHTML,/検証用の要点/);
 assert.match(next.el('mainContent').innerHTML,/全2回/);
 c.startQuizSession({allSubjectsMix:true,lessonId:'all',mode:'review'});
 assert.equal(c.state.activeQueue.length,2);
 assert.ok(c.state.activeQueue.some(q=>q.id===fix.rvid));
 // Exam range can differ from study scope; frozen pool/results include range ID and label.
 c.state.view='exam';c.render();
 next.el('examRange').value='exam_001';next.el('examScope').value='all';
 next.el('examCount').value='1';next.el('examMinutes').value='50';
 c.examAction('exam-start');
 assert.equal(c.state.history.exam.rangeId,'exam_001');
 assert.equal(c.state.history.exam.poolIds.length,233);
 assert.ok(!c.state.history.exam.poolIds.includes(fix.cfid));
 const activeExam=clone(c.state.history);
 const reentered=await boot({entries:extendedEntries,data:extendedData,ranges:nextRanges,saved:{[key]:activeExam}});
 assert.ok(reentered.a,reentered.errors.join(';'));
 assert.deepEqual(clone(reentered.a.state.history.exam),activeExam.exam);
 const ordinaryBefore=clone(reentered.a.state.history.records);
 reentered.a.finishExam();
 const archived=reentered.a.state.history.examResults.at(-1);
 assert.equal(archived.rangeId,'exam_001');
 assert.equal(archived.poolIds.length,233);
 assert.equal(archived.rangeLabel,'初回試験範囲');
 const affected=archived.results[0].id;
 assert.equal(reentered.a.state.history.records[affected].attempts,ordinaryBefore[affected]?.attempts||0);
 assert.equal(reentered.a.state.history.records[affected].correct,ordinaryBefore[affected]?.correct||0);
 assert.equal(reentered.a.state.history.records[affected].weakLevel,(ordinaryBefore[affected]?.weakLevel||0)+1);
 reentered.a.examAction('exam-history');
 assert.match(reentered.el('mainContent').innerHTML,/初回試験範囲/);
 // Old exam has no reliable historical pool, and stays separately labelled.
 const oldExam=clone(activeExam);delete oldExam.exam.rangeId;delete oldExam.exam.rangeLabel;delete oldExam.exam.poolIds;
 const legacyExam=await boot({entries:extendedEntries,data:extendedData,ranges:nextRanges,saved:{[key]:oldExam}});
 legacyExam.a.finishExam();
 assert.equal(legacyExam.a.state.history.examResults.at(-1).rangeId,'legacy');
 assert.match(legacyExam.el('mainContent').innerHTML,/旧版（範囲未記録）/);
 // Snapshot remains all-subject: current scope does not erase past records; old reset behavior remains.
 c.restoreSnapshot();
 assert.deepEqual(clone(c.state.history.records),oldSnapshot.records);
 // Invalid/missing range config must block startup and preserve history.
 for(const invalid of [null,{...nextRanges,currentRangeId:'missing'},
    {...nextRanges,ranges:[...nextRanges.ranges,{id:'bad',name:'bad',questionIds:['absent']}]},
    {...nextRanges,ranges:[...nextRanges.ranges,{id:'bad',name:'bad',questionIds:[first.id]}]}]){
   const bad=await boot({entries:extendedEntries,data:extendedData,ranges:invalid,saved:{[key]:legacy}});
   assert.ok(!bad.a);assert.equal(bad.writes.length,0);assert.deepEqual(JSON.parse(bad.storage.get(key)),legacy);
 }
 console.log('PASS STEP2: fixed initial/current/past/all, overlap deduplication, untouched legacy storage, legacy queue migration, range-specific sessions, scope-aware weak/stats/points, fixed mock pool, legacy mock label, prior snapshot, invalid range fail-closed.');
 console.log('PASS: current 4 subjects/466 questions, 5th subject/468 questions, dynamic subject/list/points/dashboard/weak/reset/mock controls, fill question grading, unchanged old records/snapshot, order switch, appended mix queue, old in-progress mock preserved, failure blocks writes, no fixed default subject.');
})().catch(e=>{console.error(e);process.exitCode=1});

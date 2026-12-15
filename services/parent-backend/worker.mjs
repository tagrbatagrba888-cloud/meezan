// Stage private result/homework projections and jobs. Never sends by itself.
import {createHash} from 'node:crypto';
import {reportSettings,settingsDocument} from './settings.mjs';
import {stageResult} from './reports.mjs';
import {homeworkEvents,stageHomeworkNotice} from './homework.mjs';
import {homeworkWindowOpen} from './homework-window.mjs';
import {chunksOf} from './batch-writes.mjs';
import {codesFingerprint,shouldRewriteCodes} from './code-sync.mjs';
export async function projectLegacyData(db,{now=Date.now()}={}){
 const metaRef=db.doc('parent_reports_meta/functional-state');
 const baseline=!(await metaRef.get()).exists;
 const settings=reportSettings((await db.doc(settingsDocument).get()).data());
 const controlRef=db.doc('parent_reports_meta/settings-state');
 const {enabledAt:activationCutover,...scopeSettings}=settings;
 const fingerprint=createHash('sha256').update(JSON.stringify(scopeSettings)).digest('hex');
 const control=(await controlRef.get()).data()||{};
 const controlsChanged=control.fingerprint!==fingerprint;
 const suppress=baseline||controlsChanged;
 const users=(await db.doc('users/all').get()).data()?.items||[];
 let results=0,notices=0,codesWritten=0,homeworkEvaluated=0,homeworkSkipped=0;
 const codeOwner=new Map();
 for(const u of users){
  const norm=String(u?.code||'').trim().toUpperCase();
  if(!u?.id||!norm||norm.length>64||norm.includes('/'))continue;
  if(codeOwner.has(norm)&&codeOwner.get(norm)!==String(u.id))codeOwner.set(norm,null);
  else if(!codeOwner.has(norm))codeOwner.set(norm,String(u.id));
 }
 const codeWrites=[];
 for(const [norm,sid] of codeOwner){
  if(!sid)continue;
  codeWrites.push([norm,sid]);
 }
 // الكتابة كانت بتحصل كل دورة لكل الأكواد: 107 × 288 دورة = 30,816 كتابة يوميًا،
 // أكتر من الحد المجاني لوحده. البصمة تغطي الكود والطالب معًا.
 const codesPrint=codesFingerprint(codeWrites);
 const codePlan=shouldRewriteCodes({control,fingerprint:codesPrint,now});
 if(codePlan.rewrite){
  for(const part of chunksOf(codeWrites)){
   const b=db.batch();
   for(const [norm,sid] of part)b.set('student_codes/'+norm,{studentId:sid});
   await b.commit();
  }
  codesWritten=codeWrites.length;
 }
 for(const c of [{coll:'exam_subs',kind:'exam',id:'examId',name:'examName'},{coll:'homework_subs',kind:'homework',id:'homeworkId',name:'homeworkName'}]){
  const items=(await db.doc(c.coll+'/all').get()).data()?.items||[];
  for(const s of items){
   if(s?.corrected!==true||!s.userId||!s[c.id]||!Number.isFinite(s.score)||!Number.isFinite(s.totalScore)||s.totalScore<=0)continue;
   await stageResult(db,{studentId:String(s.userId),resultId:c.kind+'-'+String(s[c.id]),revision:String(s.correctedAt||s.score)+'/'+s.totalScore,name:s[c.name]||'',studentName:s.userName||'الطالب',score:s.score,totalScore:s.totalScore,kind:c.kind,correctedAt:s.correctedAt||null},suppress,{enabled:settings.enabled&&settings.types[c.kind+'_result'],channels:settings.channels});results++;
  }
 }
 const homework=(await db.doc('homeworks/all').get()).data()?.items||[];
 const submissions=(await db.doc('homework_subs/all').get()).data()?.items||[];
 for(const h of homework){
  if(!h?.id||!/^[A-Za-z0-9_-]{1,128}$/.test(String(h.id)))continue;
  const ref=db.doc('parent_homework_state/'+h.id),old=(await ref.get()).data();
  let state=old;
  if(!state||h.status!==state.status){
   state={status:h.status||'draft',observedAt:now,revision:(old?.revision||0)+1,baselineExisting:baseline&&h.status==='published'};
   await ref.set(state);
  }
  if(h.status!=='published'||state.baselineExisting||state.observedAt<settings.enabledAt)continue;
  if(!homeworkWindowOpen(state,now)){homeworkSkipped++;continue;}
  // The old site has no reliable publishedAt. Start the 48h clock at first
  // observed publication, rather than using an old draft-created timestamp.
  homeworkEvaluated++;
  for(const u of users){
   if(!u?.id||u.isDisabled===true)continue;
   const events=homeworkEvents({homework:{...h,publishedAt:new Date(state.observedAt).toISOString(),publicationRevision:String(state.revision)},student:{id:String(u.id),grade:u.grade,fullName:u.fullName,username:u.username,status:'approved'},submissions,now,reminderDelayDays:2,baseline});
   for(const e of events){const type=e.type==='homework-published'?'homework_published':'homework_unsolved';const staged=await stageHomeworkNotice(db,e,{enabled:!suppress&&settings.enabled&&settings.types[type],channels:settings.channels});notices+=staged.notices;}
  }
 }
 await controlRef.set({fingerprint,observedAt:now,codesFingerprint:codesPrint,codesRewrittenAt:codePlan.rewrite?now:control.codesRewrittenAt,forceCodes:false});
 await metaRef.set({baselineDone:true,updatedAt:now},{merge:true});
 return {baseline,results,notices,codesWritten,homeworkEvaluated,homeworkSkipped};
}


(function(){
'use strict';
const B=window.BOOK, P=window.PRACTICE, KEY=B.courseId==='huna1'?'arabic-book-huna1-v2':B.courseId==='bayna'?'arabic-book-bayna-v2':'arabic-book-v2';
const fresh=()=>({version:2,courseId:B.courseId||'huna',lessons:{},cards:{},tests:[],mistakes:{},daily:{},notes:{},writing:{},prefs:{theme:'light',motion:true,strict:false},exerciseAnswers:{},activeExam:null});
let state=fresh(),storageError=false,storageMessage='',blockedSave=false,rawSaved=null;
const norm=(s,strict=false)=>String(s||'').normalize('NFKC').replace(/ـ/g,'').replace(strict?/[\u0610-\u061a\u06d6-\u06ed]/g:/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/[.,!?،؛:؟«»"“”()﴿﴾]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const dayKey=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function save(){if(blockedSave)return false;try{localStorage.setItem(KEY,JSON.stringify(state));storageError=false;storageMessage='';return true;}catch(e){storageError=true;storageMessage='Не удалось сохранить изменения в браузере. Скачай резервную копию в настройках.';return false;}}
function activity(type,n=1){const day=dayKey();state.daily[day]||={read:0,cards:0,answers:0};state.daily[day][type]=(state.daily[day][type]||0)+n;save();}
const wordsByLesson=new Map();
for(const w of B.words){if(!wordsByLesson.has(w.lesson))wordsByLesson.set(w.lesson,[]);wordsByLesson.get(w.lesson).push(w);}
function poolOptions(answer,word,field){
 const a=[answer],used=new Set([norm(answer)]);
 for(const pool of [wordsByLesson.get(word.lesson)||[],B.words]){
  const offset=Math.floor(Math.random()*pool.length);
  for(let i=0;i<pool.length&&a.length<4;i++){
   const candidate=pool[(offset+i)%pool.length],v=candidate[field];
   if(candidate.id===word.id||candidate.excludeDrill||!v)continue;
   const key=norm(v);if(!used.has(key)){a.push(v);used.add(key);}
  }
  if(a.length===4)break;
 }
 return a;
}
const bank=[],byId=new Map(),wordById=new Map(B.words.map(w=>[w.id,w]));let bankBuilt=false;
function word(id){
 const entry=wordById.get(id);
 if(entry)return entry;
 const saved=state.readerCards?.[id];
 if(!saved)return undefined;
 return {id,head:saved.head,ru:saved.ru,lesson:saved.lesson,chapter:saved.chapter,example:saved.example,ar:saved.head,kind:'Из текста',examples:saved.example?[saved.example]:[]};
}
function savedReaderWords(){
 return Object.keys(state.readerCards||{}).filter(id=>state.favorites?.[id]).map(word);
}
function ensureBank(){if(bankBuilt)return;
for(const g of P)bank.push(...g.questions);
for(const paper of B.papers||[])bank.push(...paper.questions);
for(const l of B.lessons)for(const ex of l.exercises||[]){
 const grammar=ex.id.startsWith('by-grammar-'), lexical=ex.id.startsWith('by-lexical-');
 if(!grammar&&!lexical&&!ex.id.startsWith('by-comprehension-'))continue;
 for(const [i,key] of ex.answerKeys.entries())bank.push({
   id:(grammar?'by-rule-page-':lexical?'by-lex-page-':'by-read-page-')+l.id+'-'+key.sourceNumber,lesson:l.id,chapter:l.chapter,
   category:grammar?'Грамматика':lexical?'Лексика':'Понимание текста',
   prompt:(key.caption||ex.title.split(' · ')[0])+(ex.examHint?'\n'+ex.examHint:'')+'\n'+(key.prompt||ex.items[i]),
   type:'choice',options:key.options,answer:key.answer,explanation:key.explanation,source:ex.page,
   pdfPage:ex.pdfPage,sourceExercise:ex.id
 });
}
for(const w of B.words){
 if(w.excludeDrill)continue;
 const base={lesson:w.lesson,chapter:w.chapter,source:w.page,wordId:w.id};
 bank.push({...base,id:`m-${w.id}`,type:'choice',category:'Значение слова',prompt:`Выбери перевод:\n${w.head}`,answer:w.ru,options:poolOptions(w.ru,w,'ru'),explanation:`${w.ar} — ${w.ru}.`});
 if(!/[+\\/()…]|\.\.\./.test(w.head))bank.push({...base,id:`t-${w.id}`,type:'input',category:'Арабское написание',prompt:`Напиши по-арабски: «${w.ru}».${w.kind==='Глагол'?(B.courseId!=='huna'&&w.forms?.present&&!w.forms.past?' Нужна форма настоящего времени из карточки.':' Нужна первая глагольная форма из карточки (обычно прошедшее время).'):''}`,answer:w.kind==='Глагол'?w.head.split(/[–-]/)[0].trim():w.head,explanation:`Словарная запись: ${w.ar}.`,alternatives:w.id==='w30'?['ذُو']:[]});
 else bank.push({...base,id:`t-${w.id}`,type:'choice',category:'Арабское выражение',prompt:`Выбери арабскую запись: «${w.ru}».`,answer:w.head,options:poolOptions(w.head,w,'head'),explanation:`Словарная запись: ${w.ar}.`});
 if(w.plural){
  bank.push({...base,id:`p-${w.id}`,type:'input',category:'Множественное число',prompt:`Напиши множественное число:\n${w.head}`,answer:w.plural,explanation:`${w.head} → ${w.plural}. ${w.pluralSource}.`});
  bank.push({...base,id:`s-${w.id}`,type:'input',category:'Единственное число',prompt:`Восстанови единственное число по карточке:\n${w.plural}`,answer:w.head,explanation:`${w.plural} ← ${w.head}.`});
 }
 if(w.kind==='Глагол'){
  const forms=B.courseId!=='huna'&&w.forms?[w.forms.past,w.forms.present,w.forms.imperative]:w.head.split(/[–-]/).map(s=>s.trim()).filter(Boolean);
  for(let i=1;i<Math.min(3,forms.length);i++)if(forms[0]&&forms[i])bank.push({...base,id:`v${i}-${w.id}`,type:'input',category:'Формы глагола',prompt:`${i===1?'Настоящее время (هُوَ)':'Повелительное наклонение (أَنْتَ)'} для:\n${forms[0]}`,answer:forms[i],explanation:`Три формы из словаря: ${w.head}.`});
 }
}
for(const l of B.lessons){
 const tokens=l.text.split(/\s+/), dictionary=new Map(),used=new Set();let count=0;
 for(const w of wordsByLesson.get(l.id)||[]){const key=norm(w.head);if(!w.id.startsWith('sup-')&&!dictionary.has(key))dictionary.set(key,w);}
 for(let i=3;i<tokens.length-3&&count<7;i++){
  const token=tokens[i],n=norm(token),w=dictionary.get(n);
  if(!w||used.has(n)||n.length<3)continue;used.add(n);
  const before=tokens.slice(Math.max(0,i-6),i).join(' '),after=tokens.slice(i+1,i+7).join(' ');
  bank.push({id:`cl-${l.id}-${count++}`,lesson:l.id,chapter:l.chapter,type:'input',category:'Текст с пропуском',prompt:'Восстанови пропущенное слово из исходного текста.',context:`${before} _____ ${after}`,answer:token,wordId:w.id,source:l.page,explanation:`Исходный фрагмент: ${before} ${token} ${after}`});
 }
}
// Supplement drills keep all legacy question IDs stable.
for(const w of B.words){
 if(w.excludeDrill)continue;
 const base={lesson:w.lesson,chapter:w.chapter,source:w.page,wordId:w.id};
 if(w.antonyms?.length){const answer=w.antonyms[0];bank.push({...base,id:`ant-${w.id}`,type:'input',category:'Противопоставление',prompt:`Вспомни противопоставление по таблице:\n${w.head}`,answer,alternatives:answer.split(/[–\-/،]/).map(s=>s.trim()).filter(Boolean),explanation:`${w.head} ↔ ${answer}.`});}
 if(w.definitions?.length&&w.definitions[0].length>8&&!/مُذَكَّر|مُؤَنَّث|الطاَّلِب|المُعَلِّم/.test(w.definitions[0]))bank.push({...base,id:`def-${w.id}`,type:'choice',category:'Объяснение на арабском',prompt:'Какое слово соответствует арабскому объяснению?',context:w.definitions[0],answer:w.head,options:poolOptions(w.head,w,'head'),explanation:`${w.head} — ${w.ru}.`});
 if(w.forms?.masdar)bank.push({...base,id:`mas-${w.id}`,type:'input',category:'Масдар',prompt:`Вспомни масдар из таблицы:\n${w.forms.past}`,answer:w.forms.masdar,alternatives:w.forms.masdar.split(/[–\-/]/).map(s=>s.trim()),explanation:`${w.forms.past} → ${w.forms.masdar}.`});
}
for(const q of bank)if(q.wordId&&['Множественное число'].includes(q.category)){const w=wordById.get(q.wordId);q.alternatives=[...(w.plurals||[]),q.answer].flatMap(a=>a.split(/[–\-/]/).map(s=>s.trim())).filter(Boolean);}
for(const q of bank)byId.set(q.id,q);bankBuilt=true;
}
function select(pool,n){
 const chosen=[],ids=new Set();
 const take=(a,number)=>{for(const q of shuffle(a)){if(!ids.has(q.id)){chosen.push(q);ids.add(q.id);if(--number===0)break;}}};
 take(pool.filter(q=>q.id.startsWith('c-')||q.id.startsWith('demo-')||q.id.startsWith('by-rule-')||q.id.startsWith('by-read-')||q.id.startsWith('by-lex-')),Math.min(5,Math.round(n*.3)));
 take(pool.filter(q=>['Множественное число','Единственное число'].includes(q.category)),Math.round(n*.2));
 take(pool.filter(q=>['Противопоставление','Объяснение на арабском','Масдар'].includes(q.category)),Math.max(1,Math.round(n*.15)));
 take(pool.filter(q=>q.category==='Формы глагола'),Math.round(n*.15));
 take(pool.filter(q=>q.category==='Текст с пропуском'),Math.round(n*.15));
 take(pool.filter(q=>q.type==='input'),Math.max(1,Math.round(n*.15)));
 if(chosen.length<n)take(pool,n-chosen.length);
 return shuffle(chosen.slice(0,n));
}
const lessonReview=B.courseId==='bayna'?window.BAYNA_LESSON_REVIEW:null;
function makeExam(kind,id){
 ensureBank();
 const reviewed=kind==='lesson'&&id===lessonReview?.lesson;
 let questions=[],title='';
 if(kind==='lesson'){const l=B.lessons.find(l=>l.id===id);if(!l)throw Error('Неизвестный урок');questions=reviewed?lessonReview.test.map(key=>byId.get(key)):select(bank.filter(q=>q.lesson===id),24);title=reviewed?l.title:`Глава ${l.chapter} · урок ${l.number}`;}
 else if(kind==='chapter'){const c=B.chapters.find(c=>c.id===+id);if(!c)throw Error('Неизвестная глава');questions=c.lessons.length?c.lessons.flatMap(l=>select(bank.filter(q=>q.lesson===l),15)):select(bank.filter(q=>q.chapter===c.id),45);questions=shuffle(questions);title=`Глава ${id}: итоговый тест`;}
 else if(kind==='book'){questions=B.chapters.flatMap(c=>{const qs=c.lessons.length?c.lessons.flatMap(l=>select(bank.filter(q=>q.lesson===l),4)):select(bank.filter(q=>q.chapter===c.id),4);return qs;});title='Общий тренировочный тест · '+B.courseTitle;}
 else if(kind==='source'){
  const group=String(id||'');
  const paper=B.papers?.find(p=>p.id===group);
  questions=bank.filter(q=>q.sourceExam&&(q.sourceGroup||'')===group);
  title=paper?.title||B.checkpoint?.title||'Контрольный тест учебника';
 }
 else if(kind==='extra'){questions=select(bank.filter(q=>q.chapter===0),35);title='Дополнительные слова';}
 else if(kind==='mistakes'){questions=shuffle(Object.keys(state.mistakes).filter(k=>!state.mistakes[k].resolved).map(k=>byId.get(k)).filter(Boolean)).slice(0,40);title='Работа над ошибками';}
 if(!questions.length)throw Error('Нет заданий для этого режима');
 const attempt={kind,id:String(id||''),title,created:Date.now(),questions:questions.map(q=>q.id),options:{},answers:[],index:0,finished:false,strict:state.prefs.strict};
 for(const q of questions)if(q.type==='choice')attempt.options[q.id]=shuffle(q.options);
 if(reviewed || (kind==='mistakes' && lessonReview)){
  attempt.lessonReview=true;
  for(const q of questions){
   const distractors=lessonReview.questions[q.id]?.distractors;
   if(distractors)attempt.options[q.id]=shuffle([q.answer,...distractors]);
  }
 }
 state.activeExam=attempt;save();return attempt;
}
function grade(answer,exact=false){
 ensureBank();
 const e=state.activeExam;if(!e||e.finished||e.answers[e.index])return null;
 const q=byId.get(e.questions[e.index]);
 const correct=exact?window.AnswerKit.isCorrect(q,answer):q.type==='choice'?answer===q.answer:[q.answer,...(q.alternatives||[])].some(a=>norm(a,e.strict||q.strict)===norm(answer,e.strict||q.strict));
 const result={id:q.id,answer,correct,time:Date.now()};e.answers[e.index]=result;
 if(!correct){state.mistakes[q.id]={wrong:answer,count:(state.mistakes[q.id]?.count||0)+1,last:Date.now(),resolved:false};}
 else if(state.mistakes[q.id])state.mistakes[q.id].resolved=true;
 activity('answers');save();return result;
}
function finish(){const e=state.activeExam;if(!e||e.finished)return e;const total=e.questions.length,right=e.answers.filter(x=>x.correct).length;e.finished=true;e.score=Math.round(right/total*100);e.correct=right;e.completed=Date.now();state.tests.push(JSON.parse(JSON.stringify(e)));if(e.kind==='lesson'){const l=state.lessons[e.id]||{};l.best=Math.max(l.best||0,e.score);l.last=e.score;state.lessons[e.id]=l;}save();return e;}
function markRead(id){state.lessons[id]||={};if(!state.lessons[id].read){state.lessons[id].read=Date.now();activity('read');}state.lastLesson=id;save();}
function lessonProgress(id){const l=state.lessons[id]||{};return Math.round((l.read?35:0)+Math.min(l.best||0,100)*.65);}
function chapterProgress(id){const c=B.chapters.find(c=>c.id===+id);return c?.lessons.length?Math.round(c.lessons.reduce((s,l)=>s+lessonProgress(l),0)/c.lessons.length):0;}
const overall=()=>Math.round(B.lessons.reduce((s,l)=>s+lessonProgress(l.id),0)/B.lessons.length);
function cardGrade(id,mode,grade){const key=`${id}:${mode}`,old=state.cards[key]||{reps:0,interval:0};const mult=[0,1.3,2,3][grade];const interval=grade===0?0:Math.max([0,1,2,4][grade],Math.round((old.interval||1)*mult));state.cards[key]={...old,reps:grade===0?0:old.reps+1,interval,due:Date.now()+(grade===0?600000:interval*86400000),last:Date.now(),hard:grade<2};activity('cards');save();}
function wordStatus(id){const cards=Object.entries(state.cards).filter(([k])=>k.startsWith(`${id}:`)).map(([,v])=>v);return {known:cards.some(c=>c.reps>=3),seen:cards.length>0,hard:cards.some(c=>c.hard),due:!cards.length||cards.some(c=>c.due<=Date.now())};}
function validateBackup(data){
 const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
 const fail=section=>{throw Error('Повреждён раздел «'+section+'». Текущие данные не заменены.');};
 const strings=value=>Array.isArray(value)&&value.every(x=>typeof x==='string');
 const finite=value=>Number.isFinite(value)&&value>=0;
 const maps=['lessons','cards','daily','notes','writing','mistakes'];
 if(data?.courseId&&data.courseId!==(B.courseId||'huna'))throw Error('Эта резервная копия относится к другому учебнику. Сначала выбери соответствующий курс.');
 if(!object(data)||data.version!==2||!Array.isArray(data.tests)||!object(data.prefs))throw Error('Это не резервная копия сайта версии 2.');
 const pending=[{value:data,depth:0}];let visited=0;
 while(pending.length){const {value,depth}=pending.pop();if(++visited>200000||depth>30)fail('структура копии');if(value&&typeof value==='object')for(const [key,child]of Object.entries(value)){if(['__proto__','prototype','constructor'].includes(key))fail('структура копии');if(child&&typeof child==='object')pending.push({value:child,depth:depth+1});}}
 for(const prop of maps)if(!object(data[prop]))fail(prop);
 for(const prop of ['exerciseAnswers','exerciseDone','favorites','studySteps','writingChecks','exerciseChecks','readerCards'])if(data[prop]!==undefined&&!object(data[prop]))fail(prop);
 const lessonIndex=new Map(B.lessons.map(l=>[l.id,l]));
 for(const [id,card] of Object.entries(data.readerCards||{})){
  if(!/^reading-[\d-]+$/.test(id)||!object(card)||lessonIndex.get(card.lesson)?.chapter!==card.chapter||
    !Number.isInteger(card.chapter)||typeof card.head!=='string'||!card.head.trim()||card.head.length>250||
    typeof card.ru!=='string'||!card.ru.trim()||card.ru.length>500||
    typeof card.example!=='string'||card.example.length>3000)fail('слова из текста');
 }
 for(const prop of ['notes','writing','exerciseAnswers'])if(data[prop]&&Object.values(data[prop]).some(value=>typeof value!=='string'))fail(prop);
 if(Object.values(data.lessons).some(value=>!object(value)))fail('уроки');
 if(Object.values(data.mistakes).some(value=>!object(value)))fail('ошибки');
 if(Object.values(data.daily).some(value=>!object(value)||Object.values(value).some(n=>!finite(n))))fail('активность');
 for(const prop of ['theme'])if(data.prefs[prop]!==undefined&&!['light','dark'].includes(data.prefs[prop]))fail('настройки');
 for(const prop of ['motion','strict','intro'])if(data.prefs[prop]!==undefined&&typeof data.prefs[prop]!=='boolean')fail('настройки');
 if(data.prefs.textScale!==undefined&&(!Number.isFinite(data.prefs.textScale)||data.prefs.textScale<85||data.prefs.textScale>160))fail('масштаб текста');
 if(data.prefs.wordPractice!==undefined&&!object(data.prefs.wordPractice))fail('настройки повторения');
 if(data.studySteps&&Object.values(data.studySteps).some(value=>!object(value)))fail('шаги урока');
 for(const prop of ['favorites','exerciseDone','writingChecks'])if(data[prop]&&Object.values(data[prop]).some(value=>typeof value!=='boolean'))fail(prop);
 if(data.tests.some(t=>!t||typeof t.title!=='string'||!Number.isFinite(t.score)||!Array.isArray(t.questions)))throw Error('Повреждена история тестов.');
 if(Object.keys(data.lessons).some(id=>!B.lessons.some(l=>l.id===id)))throw Error('В копии есть неизвестные уроки.');
 for(const c of Object.values(data.cards))if(!c||!Number.isFinite(c.due)||!Number.isFinite(c.reps))throw Error('Повреждено расписание карточек.');
 if(data.activeExam){
   ensureBank();
   const e=data.activeExam;
   if(!object(e)||!['lesson','chapter','book','extra','source','mistakes'].includes(e.kind)
      || (e.id!=null&&!/^(?:[0-9]+(?:-[0-9]+)?|mid)?$/.test(String(e.id)))
      || (e.finished!=null&&typeof e.finished!=='boolean'))fail('текущий тест');
   if(e.finished && (!Number.isInteger(e.score)||e.score<0||e.score>100||!Number.isInteger(e.correct)
      ||!Array.isArray(e.answers)||!Array.isArray(e.questions)||e.answers.length!==e.questions.length
      ||e.answers.some(a=>!object(a))||e.correct!==e.answers.filter(a=>a.correct).length))fail('результат теста');
 }
 if(data.activeExam&&(!Array.isArray(data.activeExam.questions)||data.activeExam.questions.some(id=>!byId.has(id))||!Array.isArray(data.activeExam.answers)||!Number.isInteger(data.activeExam.index)||data.activeExam.index<0||data.activeExam.index>=data.activeExam.questions.length))throw Error('Повреждён текущий экзамен.');
 if(data.activeExam){const e=data.activeExam;if(!object(e)||typeof e.title!=='string')fail('текущий тест');if(e.options!==undefined&&(!object(e.options)||Object.values(e.options).some(value=>!strings(value))))fail('варианты теста');for(const [id,values]of Object.entries(e.options||{})){const q=byId.get(id);if(!q||!e.questions.includes(id)||values.length<2)fail('варианты теста');const accepted=[q.answer,...(q.type==='choice'?[]:q.alternatives||[])].map(v=>norm(v,true));if(values.filter(v=>accepted.includes(norm(v,true))).length!==1)fail('варианты теста');}if(e.selectedAnswers!==undefined&&(!object(e.selectedAnswers)||Object.values(e.selectedAnswers).some(value=>typeof value!=='string')))fail('выбранные ответы');if(e.answers.some((answer,i)=>answer!==null&&(!object(answer)||answer.id!==e.questions[i]||typeof answer.answer!=='string'||typeof answer.correct!=='boolean')))fail('ответы теста');}
 if(data.wordPractice){const s=data.wordPractice,wordIds=new Set([...wordById.keys(),...Object.keys(data.readerCards||{})]);if(!object(s)||s.version!==1||!strings(s.ids)||!s.ids.length||s.ids.some(id=>!wordIds.has(id))||!strings(s.initialIds)||!s.initialIds.length||s.initialIds.some(id=>!s.ids.includes(id))||!Number.isInteger(s.index)||s.index<0||s.index>s.ids.length||!['ru-ar','ar-ru','plural','singular','definition','antonym','masdar','phrase'].includes(s.mode)||!['choices','recall'].includes(s.format)||!Array.isArray(s.answers)||s.answers.some(a=>!object(a)||!wordIds.has(a.id)||typeof a.correct!=='boolean')||s.options!==undefined&&!strings(s.options)||s.current&&(!object(s.current)||typeof s.current.answer!=='string'||typeof s.current.correct!=='boolean'))fail('повторение слов');if(s.retries!==undefined&&(!object(s.retries)||Object.values(s.retries).some(v=>typeof v!=='boolean')))fail('очередь повторения');}
 for(const s of Object.values(data.exerciseChecks||{})){if(!object(s)||!Array.isArray(s.selected)||s.selected.some(n=>!Number.isInteger(n)||n<0)||new Set(s.selected).size!==s.selected.length||!Array.isArray(s.options)||s.options.some(v=>typeof v!=='string'&&(!Number.isInteger(v)||v<0))||s.answer!==undefined&&typeof s.answer!=='string'||s.correct!==undefined&&typeof s.correct!=='boolean')fail('проверка упражнений');}
 return data;
}
try{rawSaved=localStorage.getItem(KEY)??null;if(rawSaved!==null){const parsed=validateBackup(JSON.parse(rawSaved));state={...fresh(),...parsed,prefs:{...fresh().prefs,...parsed.prefs}};}}catch(error){storageError=true;blockedSave=rawSaved!==null;storageMessage=blockedSave?'Сохранение повреждено. Исходные данные оставлены в браузере без изменений. Скачай их и восстанови рабочую копию в настройках.':'Браузер не разрешил доступ к сохранениям. Скачай резервную копию перед закрытием сайта.';}
function replace(data){const checked=validateBackup(data),next=JSON.parse(JSON.stringify({...fresh(),...checked,prefs:{...fresh().prefs,...checked.prefs}})),text=JSON.stringify(next);try{localStorage.setItem(KEY,text);}catch{storageError=true;storageMessage='Не удалось записать копию в браузер. Прежние данные не заменены.';throw Error(storageMessage);}state=next;rawSaved=text;blockedSave=false;storageError=false;storageMessage='';}
window.Engine={storageKey:KEY,get state(){return state;},get storageError(){return storageError;},get storageMessage(){return storageMessage;},exportJSON(){return blockedSave?rawSaved:JSON.stringify(state,null,2);},get bank(){ensureBank();return bank;},get byId(){ensureBank();return byId;},norm,shuffle,dayKey,save,activity,makeExam,grade,finish,markRead,lessonProgress,chapterProgress,overall,cardGrade,wordStatus,word,savedReaderWords,validateBackup,replace,fresh};
})();

/* Answer presentation is separate from the source question bank and dictionary. */
(function () {
  'use strict';
  const B = window.BOOK, E = window.Engine;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const exact = value => E.norm(value, true);
  const arabic = value => /[\u0621-\u064a]/.test(value) && !/[А-Яа-яЁё]/.test(value.replace(/(^|\s)[хХ](?=\s|$)/g, ' '));
  function promptHtml(value) {
    return String(value || '').split('\n').map(line => arabic(line)
      ? '<span class="prompt-ar ar" lang="ar" dir="rtl">'+escape(line)+'</span>'
      : '<span class="prompt-copy" dir="ltr">'+line.split(/([\u0621-\u065f\u0670]+(?:[ \t]+[\u0621-\u065f\u0670]+)*)/).map(part=>/[\u0621-\u064a]/.test(part)?'<bdi class="ar" lang="ar" dir="rtl">'+escape(part)+'</bdi>':escape(part)).join('')+'</span>').join('');
  }
  const wordById = id => E.word(id);
  const lessonReview = B.courseId === 'bayna' ? window.BAYNA_LESSON_REVIEW : null;
  const reviewedQuestion = q => lessonReview?.questions[q.id.replace(/^exercise-/, '')];
  const reviewedOptions = q => {
    const distractors = reviewedQuestion(q)?.distractors;
    return distractors ? E.shuffle([q.answer, ...distractors]) : null;
  };
  const accepted = q => [q.answer, ...(q.type === 'choice' ? [] : q.alternatives || [])].filter(Boolean);
  const isCorrect = (q, answer) => accepted(q).some(value => exact(value) === exact(answer));
  const marks = {'َ':'фатха','ُ':'дамма','ِ':'касра','ْ':'сукун','ّ':'шадда','ً':'фатхатан','ٌ':'дамматан','ٍ':'касратан','ٰ':'малый алиф'};

  function vowelVariants(answer) {
    const chars = Array.from(answer), variants = [];
    // Change one existing vowel only. The supplied correct answer is never vocalized here.
    chars.forEach((char, index) => {
      const family = /[َُِ]/.test(char) ? ['َ','ُ','ِ'] : /[ًٌٍ]/.test(char) ? ['ً','ٌ','ٍ'] : [];
      for (const mark of family) if (mark !== char) {
        const copy = [...chars]; copy[index] = mark; variants.push(copy.join(''));
      }
    });
    return E.shuffle(variants);
  }
  function letterVariants(answer) {
    const chars = Array.from(answer), variants = [];
    const families = ['بتثن','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','أإا','هة','وي'];
    chars.forEach((char, index) => {
      const family = families.find(group => group.includes(char));
      if (!family) return;
      for (const replacement of family) if (replacement !== char) {
        const copy = [...chars]; copy[index] = replacement; variants.push(copy.join(''));
      }
    });
    return E.shuffle(variants);
  }
  function distance(a, b) {
    a = Array.from(E.norm(a)); b = Array.from(E.norm(b));
    const row = Array.from({length:b.length + 1}, (_,i) => i);
    for (let i=1;i<=a.length;i++) {
      let prev = row[0]; row[0] = i;
      for (let j=1;j<=b.length;j++) {
        const old = row[j]; row[j] = Math.min(row[j]+1, row[j-1]+1, prev + (a[i-1] === b[j-1] ? 0 : 1)); prev = old;
      }
    }
    return row[b.length];
  }
  function candidates(q) {
    const w = wordById(q.wordId), field = q.category === 'Множественное число' ? 'plural' : q.category === 'Масдар' ? 'masdar' : 'head';
    const pool = B.words.filter(other => other.id !== w?.id).map(other => ({
      value:!arabic(q.answer) ? other.ru : field === 'masdar' ? other.forms?.masdar : other[field], local:other.lesson === q.lesson
    })).filter(item => item.value && arabic(item.value) === arabic(q.answer));
    return E.shuffle(pool).sort((a,b) => distance(a.value,q.answer)-distance(b.value,q.answer) || Number(b.local)-Number(a.local)).map(item => item.value);
  }
  function options(q) {
    if(q.id.startsWith('exercise-')){
      const reviewed=reviewedOptions(q);
      if(reviewed)return reviewed;
    }
    if (q.type === 'choice' && q.options?.length > 1) return E.shuffle([...new Set(q.options)]);
    const list = [q.answer];
    const pilotVocabulary=q.id.startsWith('practice-') && q.lesson===lessonReview?.lesson && q.category==='Арабское написание';
    const withoutArticle=value=>E.norm(value).replace(/^(?:ال|ٱل)/,'');
    const add = value => {
      if(pilotVocabulary && withoutArticle(value)===withoutArticle(q.answer))return;
      if (value && !isCorrect(q,value) && !list.some(other => exact(other) === exact(value))) list.push(value);
    };
    // Plurals differ by letters; writing and cloze tasks distinguish existing harakat.
    if (arabic(q.answer) && !pilotVocabulary) {
      const mutations = q.category === 'Множественное число' ? letterVariants(q.answer) : vowelVariants(q.answer);
      for (const value of mutations) { add(value); if (list.length === 4) break; }
    }
    if (list.length < 4) for (const value of candidates(q)) { add(value); if (list.length === 4) break; }
    return E.shuffle(list);
  }
  function ensureOptions(attempt, q) {
    attempt.options ||= {};
    if (!attempt.options[q.id]?.length) {
      attempt.options[q.id] = (attempt.lessonReview && reviewedOptions(q)) || options(q);
      E.save();
    }
    return attempt.options[q.id];
  }
  function difference(q, answer) {
    if (!answer || isCorrect(q, answer)) return '';
    if(q.type==='build'){
      const selected=answer.split(/\s+/), expected=q.answer.split(/\s+/);
      const index=expected.findIndex((word,i)=>exact(word)!==exact(selected[i]));
      if(index>=0)return 'В исходной фразе слово № '+(index+1)+' — <bdi class="ar" lang="ar" dir="rtl">'+escape(expected[index])+'</bdi>. '+(selected[index]?'В ответе на этом месте: <bdi class="ar" lang="ar" dir="rtl">'+escape(selected[index])+'</bdi>.':'Добавь недостающие слова из набора.');
    }
    if (arabic(answer) && arabic(q.answer)) {
      if (E.norm(answer) === E.norm(q.answer)) {
        const chosen = Array.from(answer), right = Array.from(q.answer);
        const index = right.findIndex((char,i) => char !== chosen[i]);
        const before = right.slice(0,index).reverse().find(char => /[\u0621-\u064a]/.test(char));
        if (marks[right[index]] && marks[chosen[index]]) return 'У буквы <bdi lang="ar" dir="rtl">' + escape(before) + '</bdi> в материале стоит ' + marks[right[index]] + ', а в выбранном варианте — ' + marks[chosen[index]] + '.';
        return 'Буквы совпали, но огласовки отличаются от записи в материале. ';
      }
      const a = Array.from(E.norm(answer)), b = Array.from(E.norm(q.answer));
      if (a.length === b.length && a.filter((char,i) => char !== b[i]).length === 1) {
        const index = b.findIndex((char,i) => char !== a[i]);
        return 'В выбранной записи заменена буква: <bdi lang="ar" dir="rtl">' + escape(a[index]) + '</bdi> вместо <bdi lang="ar" dir="rtl">' + escape(b[index]) + '</bdi>. ';
      }
    }
    if (q.category === 'Множественное число') return 'Сверь форму множественного числа со словарной парой.';
    if (q.category === 'Единственное число') return 'Нужно восстановить исходное слово из пары «единственное — множественное», приведённой в материале.';
    if (q.category === 'Выражение') return 'Это продолжение не совпадает с выражением из словарной карточки. Запомни сочетание целиком.';
    if (q.category === 'Значение слова') return 'Для этой записи подходит другой перевод.';
    if (q.category === 'Формы глагола' || q.category === 'Масдар') return 'Для этого задания нужна указанная в вопросе форма глагола из таблицы. Сравни её с выбранной записью.';
    return 'Сравни выбранный вариант с ответом из материала.';
  }
  // The result and the action share the same row in every study mode.
  function sign(ok) {
    return '<svg class="verdict-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="'+(ok?'m7.5 12 3 3 6-6':'m9 9 6 6m0-6-6 6')+'"/></svg>';
  }
  function reviewItem(q) {
    if(!lessonReview || q?.lesson!==lessonReview.lesson)return null;
    const item=reviewedQuestion(q);
    if(item)return item;
    if(q.type==='build'){
      const sentence=window.READING[q.lesson]?.findIndex(line=>line.text===q.answer);
      if(sentence>=0)return {sentence};
    }
    return null;
  }
  function reviewContext(q,item){
    if(!item?.missing)return item?.context||q.context;
    const word=item.missing.replace(/[.!؟،؛]+$/,'');
    return window.READING[q.lesson][item.sentence].text.replace(word,'___');
  }
  function reviewLink(q, item, returnTo) {
    if(!item)return '';
    const params=new URLSearchParams();
    if(item.rule)params.set('tab','rule');
    else if(Number.isInteger(item.sentence))params.set('sentence',item.sentence+1);
    else return '';
    if(returnTo)params.set('from',returnTo);
    return '<a class="text-link" href="#lesson/'+escape(q.lesson)+'?'+escape(params.toString())+'">'+
      (item.rule?'К правилу о предлогах':'К реплике в диалоге')+'</a>';
  }
  function feedback(q, answer, correct, action='', exercise=false, returnTo='') {
    const text = value => '<bdi class="'+(arabic(value)?'ar':'ru')+'" dir="'+(arabic(value)?'rtl':'ltr')+'" lang="'+(arabic(value)?'ar':'ru')+'">'+escape(value)+'</bdi>';
    const word = wordById(q.wordId);
    const item=reviewItem(q);
    const explanation=(item?.explanation||q.explanation||'').replace(/undefined\.?/g,'').replace(/\.\.$/,'.').trim();
    const labels={past:'Прошедшее',present:'Настоящее',imperative:'Повелительное',masdar:'Масдар'};
    const keys=['Формы глагола','Масдар'].includes(q.category)?Object.keys(labels).filter(k=>word?.forms?.[k]):[];
    const forms=keys.length?'<dl class="feedback-forms">'+keys.map(k=>'<div><dt>'+labels[k]+'</dt><dd>'+text(word.forms[k])+'</dd></div>').join('')+'</dl>':'';
    const comparison=!correct && (!action||q.type==='build')?
      '<dl class="answer-comparison"><div><dt>Твой ответ</dt><dd>'+text(answer||'—')+'</dd></div><div><dt>Правильный ответ</dt><dd>'+text(q.answer)+'</dd></div></dl>':'';
    const label=correct?'Верно':'Неверно';
    const detail=correct || (item?.explanation && q.type!=='build')?'':difference(q,answer);
    const showSource=explanation && !(q.adaptation && q.type==='build' && !correct);
    const source=showSource?'<div class="answer-source">'+promptHtml(explanation)+'</div>':'';
    const material=reviewLink(q,item,returnTo);
    const card=word&&(!exercise||item)?'<button type="button" class="text-link" data-action="word-detail" data-id="'+escape(q.wordId)+'">Открыть карточку слова</button>':'';
    const body=(detail?'<p class="reason">'+detail+'</p>':'')+comparison+source+forms+
      (material||card?'<div class="answer-resources">'+material+card+'</div>':'');
    return '<div class="answer-feedback '+(correct?'is-correct':'is-wrong')+'"><div class="question-actions checked"><strong class="verdict">'+sign(correct)+label+'</strong>'+action+'</div>'+
      (body?'<div class="answer-explanation">'+body+'</div>':'')+'</div>';
  }
  function presentResult(root) {
    const result=root.querySelector('.answer-feedback');
    if(!result)return;
    const row=result.querySelector('.question-actions');
    const target=row.querySelector('button,a');
    const live=document.getElementById('answerNotice');
    const reason=result.querySelector('.reason,.answer-source')?.textContent;
    const correct=root.querySelector('.option-correct .answer-content')?.textContent;
    if(live)live.textContent=result.querySelector('.verdict').textContent+'. '+(reason||'')+(reason&&correct?' Правильный ответ — '+correct:'')+(E.storageError?' '+E.storageMessage:'');
    if(target)target.focus({preventScroll:true});
    const box=row.getBoundingClientRect();
    const header=document.querySelector('.site-header')?.getBoundingClientRect().bottom||0;
    if(box.bottom>innerHeight-12||box.top<header) row.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function clearStatus() {
    const live=document.getElementById('answerNotice');
    if(live)live.textContent='';
  }
  function tiles(q, values, selected, answer, action) {
    const exercise=action==='exercise';
    const length=Math.max(...values.map(v=>v.trim().length));
    const density=length>22?' long-answers':length>14?' medium-answers':'';
    return '<div class="answer-options answer-grid'+(exercise?' exercise-options':'')+density+'" role="group" aria-label="Варианты ответа">'+values.map((value,i)=>{
      const chosen=selected===value;
      const right=answer&&isCorrect(q,value), wrong=answer&&!answer.correct&&answer.answer===value;
      const state=right?' option-correct':wrong?' option-wrong':'';
      const attrs=exercise?'data-exercise-option="'+i+'"':'data-action="'+action+'" data-index="'+i+'"';
      return '<button type="button" class="answer-option'+(chosen?' selected':'')+state+'" '+attrs+' aria-pressed="'+chosen+'" '+(answer&&!exercise?'disabled':'')+'>'+
        '<span class="option-mark" aria-hidden="true">'+(right||wrong?sign(right):String(i+1))+'</span>'+
        '<bdi class="answer-content '+(arabic(value)?'ar':'ru')+'" lang="'+(arabic(value)?'ar':'ru')+'" dir="'+(arabic(value)?'rtl':'ltr')+'">'+escape(value)+'</bdi>'+
        (right||wrong?'<span class="sr-only">'+(right?'Правильный ответ':'Твой ответ, неверно')+'</span>':'')+'</button>';
    }).join('')+'</div>';
  }
  function checkRow(button,shortcut=true){
    return '<div class="question-actions pending">'+(shortcut?'<span class="key-guide"><kbd>1–4</kbd> выбор &nbsp; <kbd>Enter</kbd> проверка</span>':'')+button+'</div>';
  }
  window.AnswerKit = {options, ensureOptions, isCorrect, feedback, tiles, difference, promptHtml, presentResult, clearStatus, checkRow, reviewItem, reviewLink, reviewContext, reviewedOptions};

  window.createPractice = function ({esc, bar, pageHead, btn, toast, go}) {
    const $ = selector => document.querySelector(selector);
    const scrollMode = () => E.state.prefs.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';
    const modes = [['ru-ar','Русский → арабский'],['ar-ru','Арабский → русский'],['plural','Множественное число'],['singular','Единственное число'],['definition','Арабское объяснение'],['antonym','Противопоставление'],['masdar','Глагол → масдар'],['phrase','Собрать выражение']];
    let activeRoute;
    const vocabularyLessons = [...B.lessons,...(B.vocabularyLessons || [])];
    const session = () => {
      const s = E.state.wordPractice;
      return s?.version === 1 && s.ids?.length && s.ids.every(wordById) && Number.isInteger(s.index) && s.index >= 0 && s.index <= s.ids.length && modes.some(([mode]) => mode === s.mode) ? s : null;
    };
    function setup() {
      const p = E.state.prefs.wordPractice || {}, r = activeRoute?.params;
      const saved = r?.get('favorite')==='1';
      const lesson = r?.get('lesson') || (saved || r?.has('chapter') ? 'all' : p.lesson) || 'all';
      const found = vocabularyLessons.find(l => l.id === lesson);
      const previous={size:'10',mode:'ru-ar',format:'choices',due:true,favorite:false,...p};
      const chapter=r?.get('chapter') || (found ? String(found.chapter) : saved ? 'all' : p.chapter || 'all');
      return {...previous,chapter,lesson,...(saved?{favorite:true,due:false,mode:'ar-ru',format:'recall'}:{})};
    }
    function eligible(word, mode) {
      return mode === 'plural' || mode === 'singular' ? !!word.plural : mode === 'definition' ? !!word.definitions?.length : mode === 'antonym' ? !!word.antonyms?.length : mode === 'masdar' ? !!word.forms?.masdar : mode === 'phrase' ? word.kind !== 'Глагол' && !/[|/()+…–—-]/.test(word.head) && word.head.trim().split(/\s+/).length >= 2 : true;
    }
    function pool(p) {
      const words=p.favorite?[...B.words,...E.savedReaderWords()]:B.words;
      return words.filter(w => !w.excludeDrill && (p.chapter === 'all' || w.chapter === +p.chapter) && (p.lesson === 'all' || w.lesson === p.lesson) && eligible(w,p.mode) && (!p.favorite || E.state.favorites?.[w.id]) && (!p.due || !E.state.cards[w.id+':'+p.mode] || E.state.cards[w.id+':'+p.mode].due <= Date.now()));
    }
    function readSetup() {
      return {chapter:$('#trainChapter').value,lesson:$('#trainLesson').value,mode:$('#trainMode').value,format:$('#trainFormat').value,size:$('#trainSize').value,due:$('#trainDue').checked,favorite:$('#trainFavorite').checked};
    }
    function updateCount() {
      const p = readSetup(), count = pool(p).length;
      $('#trainAvailable').textContent = availableLabel(p,count);
      $('#trainScope').textContent = scopeLabel(p);
      $('#trainStart').disabled = !count;
      E.state.prefs.wordPractice = p; E.save();
    }
    function availableLabel(p,count){
      if(!count)return 'Карточек нет. Измени фильтры занятия.';
      return (p.due?'Новые и к повторению · ':'Доступно · ')+count;
    }
    function scopeLabel(p){
      const lesson=vocabularyLessons.find(item=>item.id===p.lesson);
      const chapter=B.chapters.find(item=>item.id===+p.chapter);
      const scope=lesson?.title||chapter?.title||(p.chapter==='0'?'Дополнительные слова':'Вся книга');
      const mode=modes.find(([id])=>id===p.mode)?.[1];
      return mode?scope+' · '+mode:scope;
    }
    function training(route) {
      activeRoute = route;
      const p = setup(), s = session(), active = s && s.index < s.ids.length;
      const requestedScope = ['chapter','lesson','favorite'].some(key=>route.params.has(key));
      const differentScope = active && requestedScope && (s.initialIds || s.ids).some(id => {
        const w=wordById(id);
        return (p.chapter!=='all' && w.chapter!==+p.chapter) ||
          (p.lesson!=='all' && w.lesson!==p.lesson) || (p.favorite && !E.state.favorites?.[id]);
      });
      const lessons = vocabularyLessons.filter(l => p.chapter === 'all' || l.chapter === +p.chapter);
      const count=pool(p).length;
      const savedList='<a class="text-link train-saved-list" href="#words?favorite=1">Сохранённые слова</a>';
      return '<div class="train-heading">'+pageHead('', 'Повторение слов', '')+savedList+'</div>' +
        '<div class="practice-layout"><section class="practice-config panel" aria-label="Занятие"><div class="practice-launch">'+
        '<div class="practice-scope"><p id="trainAvailable" role="status">'+availableLabel(p,count)+'</p><p id="trainScope">'+esc(scopeLabel(p))+'</p></div>'+
        '<button type="button" class="primary" id="trainStart" data-action="start-train"'+(!count?' disabled':'')+'>'+(active?'Начать новое занятие':'Начать занятие')+'</button></div>'+
        '<details class="practice-setup" id="trainSetup"' + (differentScope || !count ? ' open' : '') + '><summary>Настроить занятие</summary>' + (differentScope ? '<p class="small muted">Сохранено занятие по другой теме. Чтобы сменить тему, начни новое.</p>' : '') + '<div class="practice-fields">' +
        '<label for="trainChapter">Глава<select id="trainChapter"><option value="all">Вся книга</option>' + B.chapters.map(c=>'<option value="'+c.id+'"'+(String(c.id)===String(p.chapter)?' selected':'')+'>'+c.id+'. '+esc(c.title)+'</option>').join('') + (B.words.some(w=>w.chapter===0)?'<option value="0"'+(p.chapter==='0'?' selected':'')+'>Дополнительные слова</option>':'') + '</select></label>' +
        '<label for="trainLesson">Урок<select id="trainLesson"><option value="all">Все уроки</option>' + lessons.map(l=>'<option value="'+l.id+'"'+(l.id===p.lesson?' selected':'')+'>'+esc(l.id+' · '+l.title)+'</option>').join('') + '</select></label>' +
        '<label for="trainMode">Что повторять<select id="trainMode">'+modes.map(([id,label])=>'<option value="'+id+'"'+(id===p.mode?' selected':'')+'>'+label+'</option>').join('')+'</select></label>' +
        '<label for="trainFormat">Формат<select id="trainFormat"><option value="choices"'+(p.format==='choices'?' selected':'')+'>Выбор с проверкой</option><option value="recall"'+(p.format==='recall'?' selected':'')+'>Карточки: вспомнить самому</option></select></label>' +
        '<label for="trainSize">Размер занятия<select id="trainSize">'+[10,20,30].map(n=>'<option value="'+n+'"'+(String(n)===String(p.size)?' selected':'')+'>'+n+' карточек</option>').join('')+'</select></label>' +
        '<label class="practice-check"><input type="checkbox" id="trainDue"'+(p.due?' checked':'')+'>Новые и пора повторить</label><label class="practice-check"><input type="checkbox" id="trainFavorite"'+(p.favorite?' checked':'')+'>Только сохранённые</label></div></details></section>' +
        '<div id="trainerContent">'+(s ? card() : '<section class="practice-welcome"><img src="assets/deck.svg" alt="" width="360" height="220"><h2>Слова, формы и выражения</h2><p>Карточки с ошибками вернутся в конце занятия. При самооценке ты сам решаешь, как скоро повторить слово.</p></section>')+'</div></div>';
    }
    function begin(ids, mode = 'ru-ar', format = 'choices') {
      E.state.wordPractice = {version:1,ids:[...ids],initialIds:[...ids],index:0,mode,format,created:Date.now(),answers:[],retries:{},selected:'',flipped:false,options:[]};
      prepare(); E.save();
    }
    function start() {
      const p = readSetup(); E.state.prefs.wordPractice = p;
      const all = pool(p);
      if (!all.length) { toast('Для этих фильтров нет карточек. Измени выборку.'); return; }
      const ids = E.shuffle(all).sort((a,b)=>(E.state.cards[a.id+':'+p.mode]?.due||0)-(E.state.cards[b.id+':'+p.mode]?.due||0)).slice(0,+p.size).map(w=>w.id);
      begin(ids,p.mode,p.format);
      $('#trainStart').textContent='Начать новое занятие';
      $('#trainSetup').open=false;
      updateCount();
      repaint(true);
    }
    function question(w, mode) {
      const head = w.head, front = mode==='ru-ar'?w.ru:mode==='definition'?w.definitions[0]:mode==='singular'?w.plural:head;
      const answer = mode==='ar-ru'?w.ru:mode==='plural'?w.plural:mode==='antonym'?w.antonyms[0]:mode==='masdar'?w.forms.masdar:head;
      const categories = {'ar-ru':'Значение слова',plural:'Множественное число',singular:'Единственное число',antonym:'Противопоставление',masdar:'Масдар',phrase:'Выражение'};
      const labels = {'ru-ar':'Выбери арабскую запись','ar-ru':'Выбери перевод',plural:'Выбери множественное число',singular:'Выбери единственное число',definition:'Узнай слово по объяснению',antonym:'Выбери противопоставление из таблицы',masdar:'Выбери масдар',phrase:'Закончи выражение из карточки'};
      const pieces = head.trim().split(/\s+/);
      return {id:'practice-'+w.id,wordId:w.id,lesson:w.lesson,type:'input',category:categories[mode]||'Арабское написание',prompt:labels[mode],front:mode==='phrase'?pieces[0]:front,answer:mode==='phrase'?pieces.slice(1).join(' '):answer,
        explanation:mode==='phrase'?head+' — '+w.ru:mode==='ar-ru'?head+' — '+w.ru:mode==='plural'?head+' → '+w.plural:mode==='singular'?w.plural+' ← '+head:head+' — '+w.ru, alternatives:[]};
    }
    function prepare() {
      const s=session(); if(!s || s.index>=s.ids.length) return;
      s.options=s.format==='choices'?options(question(wordById(s.ids[s.index]),s.mode)):[];
      s.selected='';s.current=null;s.flipped=false;
    }
    function repaint(scroll=false) {
      clearStatus(); $('#trainerContent').innerHTML=card();
      $('#trainerContent').classList.toggle('entering-task',scroll);
      if(scroll){
        const heading=$('#trainerContent h2');
        if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
        $('#trainerContent').scrollIntoView({block:'start',behavior:'instant'});
      }
    }
    function card() {
      const s=session(); if(!s) return '';
      if(s.index>=s.ids.length) {
        const first=s.answers.filter(a=>!a.retry), wrong=[...new Set(first.filter(a=>!a.correct).map(a=>a.id))];
        return '<section class="panel practice-result"><img src="assets/deck.svg" alt="" width="180" height="110"><h2>Занятие завершено</h2><p class="practice-score">'+first.filter(a=>a.correct).length+' <span>из '+s.initialIds.length+' с первого раза</span></p><p>'+(E.storageError?'':'Расписание сохранено. ')+(wrong.length?'Сложных карточек — '+wrong.length+'.':'Все карточки прошли без ошибок.')+'</p><div class="row wrap">'+(wrong.length?btn('Повторить сложные','retry-practice'):'')+btn('Новое занятие','setup-practice','',wrong.length?'secondary':'primary')+'</div></section>';
      }
      const w=wordById(s.ids[s.index]),q=question(w,s.mode),a=s.current;
      if(s.format==='choices'&&!s.options?.length){s.options=options(q);E.save();}
      const frontArabic=arabic(q.front);
      const front='<div class="practice-prompt'+(s.mode==='phrase'?' phrase-anchor':'')+'"><bdi class="'+(frontArabic?'ar':'ru')+'" dir="'+(frontArabic?'rtl':'ltr')+'" lang="'+(frontArabic?'ar':'ru')+'">'+esc(q.front)+'</bdi>'+(s.mode==='phrase'?'<span class="phrase-slot" aria-label="Пропущенное продолжение">'+(a?'<bdi class="ar" lang="ar" dir="rtl">'+esc(q.answer)+'</bdi>':'…')+'</span>':'')+'</div>';
      const controls = s.format==='recall' ? (s.flipped?'<div class="recall-answer" lang="'+(arabic(q.answer)?'ar':'ru')+'" dir="'+(arabic(q.answer)?'rtl':'ltr')+'">'+esc(q.answer)+'</div><div class="review-grades">'+[['Не вспомнил',0],['Сложно',1],['Вспомнил',2],['Легко',3]].map(([label,grade])=>btn(label,'practice-grade','data-grade="'+grade+'"','secondary')).join('')+'</div>':btn('Показать ответ','practice-flip')) :
        tiles(q,s.options,s.selected,a,'practice-select')+(a?
          feedback(q,a.answer,a.correct,btn(s.index===s.ids.length-1?'Завершить':'Дальше','practice-next')):
          checkRow(btn('Проверить','practice-check',!s.selected?'disabled':'')));
      return '<section class="panel practice-card" data-step="'+s.index+'"><div class="practice-position"><span>'+(s.index<s.initialIds.length?'Карточка '+(s.index+1)+' из '+s.initialIds.length:'Возвращаемся к ошибкам')+'</span><span>'+s.answers.filter(a=>a.correct).length+' верно</span></div>'+bar(Math.round(s.index/s.ids.length*100))+
        (w.lesson&&B.lessons.some(l=>l.id===w.lesson)?'<a class="practice-origin" href="#lesson/'+esc(w.lesson)+'?tab=analysis">'+esc(B.lessons.find(l=>l.id===w.lesson).title)+'</a>':'')+'<h2 class="practice-task">'+esc(q.prompt)+'</h2>'+front+controls+
        (s.format==='recall'?'<p class="small muted recall-help">Пробел открывает ответ. Клавиши 1–4 выбирают оценку.</p>':'')+'</section>';
    }
    function check() {
      const s=session();if(!s||s.current||!s.selected)return;
      const q=question(wordById(s.ids[s.index]),s.mode),correct=isCorrect(q,s.selected),retry=s.index>=s.initialIds.length;
      s.current={id:s.ids[s.index],answer:s.selected,correct,retry};s.answers.push(s.current);
      E.cardGrade(s.ids[s.index],s.mode,correct?(retry?1:2):0);
      if(!correct&&!s.retries[s.ids[s.index]]){s.retries[s.ids[s.index]]=true;s.ids.push(s.ids[s.index]);}
      E.save();repaint();presentResult($('#trainerContent'));
    }
    function next() {const s=session();if(!s)return;s.index++;prepare();E.save();repaint(true);}
    function handleAction(t) {
      const action=t.dataset.action,s=session();
      if(action==='start-train'){start();return true;}
      if(action==='practice-select' && s && !s.current){s.selected=s.options[+t.dataset.index];E.save();repaint();$('#trainerContent [data-index="'+t.dataset.index+'"]')?.focus({preventScroll:true});return true;}
      if(action==='practice-check'){check();return true;}
      if(action==='practice-next'&&s?.current){next();return true;}
      if(action==='practice-flip'&&s){s.flipped=true;E.save();repaint();const answer=$('.recall-answer');answer.tabIndex=-1;answer.focus();return true;}
      if(action==='practice-grade'&&s?.flipped){const grade=+t.dataset.grade,id=s.ids[s.index];s.answers.push({id,correct:grade>0,retry:s.index>=s.initialIds.length,grade});E.cardGrade(id,s.mode,grade);if(!grade&&!s.retries[id]){s.retries[id]=true;s.ids.push(id);}next();return true;}
      if(action==='retry-practice'&&s){const ids=[...new Set(s.answers.filter(a=>!a.correct).map(a=>a.id))];begin(ids,s.mode,s.format);repaint(true);return true;}
      if(action==='setup-practice'){$('#trainSetup').open=true;$('#trainSetup').scrollIntoView({block:'start'});$('#trainChapter').focus();return true;}
      return false;
    }
    function change(target) {
      if(target.id==='trainChapter')$('#trainLesson').innerHTML='<option value="all">Все уроки</option>'+vocabularyLessons.filter(l=>target.value==='all'||l.chapter===+target.value).map(l=>'<option value="'+l.id+'">'+esc(l.id+' · '+l.title)+'</option>').join('');
      if(['trainChapter','trainLesson'].includes(target.id) && activeRoute){activeRoute.params.delete('chapter');activeRoute.params.delete('lesson');history.replaceState(null,'','#train');}
      if(['trainChapter','trainLesson','trainMode','trainFormat','trainSize','trainDue','trainFavorite'].includes(target.id)){updateCount();return true;}
      return false;
    }
    function fromWords(ws){begin(E.shuffle(ws).slice(0,20).map(w=>w.id));go('#train');}
    function exam(renderResult) {
      const e=E.state.activeExam;
      if(!e)return pageHead('','Тест пока не начат','Выбери урок, главу или общий экзамен.')+'<a class="primary" href="#exams">Открыть тесты</a>';
      if(e.finished)return renderResult(e);
      const q=E.byId.get(e.questions[e.index]),a=e.answers[e.index],values=ensureOptions(e,q),selected=a?.answer||e.selectedAnswers?.[q.id]||'';
      const review=e.lessonReview?reviewItem(q):null;
      const prompt=review?.prompt || (review?.missing?'Вставь слово из исходной реплики.':
        q.prompt.replace(/^Напиши по-арабски/,'Выбери арабскую запись').replace(/^Напиши множественное число/,'Выбери множественное число').replace(/^Восстанови/,'Выбери').replace(/^Вспомни/,'Выбери'));
      const context=reviewContext(q,review);
      const previous=e.index?E.byId.get(e.questions[e.index-1]):null;
      const repeated=q.passage!=null && previous?.sourceGroup===q.sourceGroup && previous?.passage===q.passage;
      const passage=context?'<div class="question-context ar" lang="ar" dir="rtl">'+esc(context)+'</div>':'';
      const reading=q.contextRu?'<details class="paper-reading"'+(repeated||a?'':' open')+'><summary>Текст задания</summary>'+passage+
        '<details class="paper-translation"><summary>Перевод отрывка</summary><p lang="ru" dir="ltr">'+esc(q.contextRu)+'</p></details></details>':passage;
      return '<div class="exam-shell"><div class="exam-exit"><a class="text-link" href="#exams">Сохранить и выйти</a></div>'+pageHead('',e.title,'')+
        '<div class="practice-position"><span>Вопрос '+(e.index+1)+' из '+e.questions.length+'</span><span>Верно: '+e.answers.filter(a=>a.correct).length+'</span></div>'+bar(Math.round(e.index/e.questions.length*100))+
        '<section class="panel question-panel" data-question-id="'+esc(q.id)+'"><div class="question-head"><span>'+esc(q.category)+'</span><span>'+esc(q.sourceExam?'Учебник · стр. '+q.source:q.chapter===0?'Дополнительные слова':B.lessons.find(l=>l.id===q.lesson)?.title||'')+'</span></div><h2 class="question-prompt '+(arabic(prompt)?'ar':'')+'" dir="'+(arabic(prompt)?'rtl':'ltr')+'" lang="'+(arabic(prompt)?'ar':'ru')+'">'+promptHtml(prompt)+'</h2>'+
        reading+
        '<form id="answerForm">'+tiles(q,values,selected,a,'select-answer')+'<input type="hidden" id="selectedAnswer" value="'+esc(selected)+'">'+
        (a?feedback(q,a.answer,a.correct,btn(e.index===e.questions.length-1?'Результат':'Дальше','next-question'),false,'exam'):
          checkRow('<button class="primary" type="submit" id="checkAnswer"'+(!selected?' disabled':'')+'>Проверить</button>'))+'</form></section></div>';
    }
    function keyboard(event, route) {
      if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.repeat||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)||$('#modal').open)return;
      if(event.target.closest?.('header,summary,details.practice-setup'))return;
      if(event.key==='Enter'&&event.target.matches?.('.answer-option[aria-pressed="false"]'))return;
      if(route.name==='exam'){
        const e=E.state.activeExam;if(!e||e.finished)return;
        if(!e.answers[e.index] && /^[1-9]$/.test(event.key)){const target=$('[data-action="select-answer"][data-index="'+(+event.key-1)+'"]');if(target){event.preventDefault();target.focus({preventScroll:true});target.click();}}
        if(event.key==='Enter'&&(!['BUTTON','A'].includes(document.activeElement.tagName)||document.activeElement.matches('.answer-option'))){event.preventDefault();const button=$('[data-action="next-question"]')||$('#checkAnswer');if(button&&!button.disabled)button.click();}
      }
      if(route.name==='train'){
        const s=session();if(!s||s.index>=s.ids.length)return;
        if(s.format==='choices'&&/^[1-4]$/.test(event.key)&&!s.current){event.preventDefault();$('[data-action="practice-select"][data-index="'+(+event.key-1)+'"]')?.click();}
        else if(s.format==='recall'&&s.flipped&&/^[1-4]$/.test(event.key)){event.preventDefault();$('[data-action="practice-grade"][data-grade="'+(+event.key-1)+'"]')?.click();}
        else if(s.format==='recall'&&event.code==='Space'&&!s.flipped){event.preventDefault();$('[data-action="practice-flip"]')?.click();}
        else if(s.format==='choices'&&event.key==='Enter'&&(!['BUTTON','A'].includes(document.activeElement.tagName)||document.activeElement.matches('.answer-option'))){event.preventDefault();s.current?next():check();}
      }
    }
    return {training,exam,handleAction,change,fromWords,keyboard};
  };
})();

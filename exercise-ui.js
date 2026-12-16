/* Checkable adaptations use only existing answers and literal textbook sentences. */
window.createExercises = function ({B, E, esc}) {
  const cache = new Map();
  function tasks(lesson) {
    if (cache.has(lesson.id)) return cache.get(lesson.id);
    const fixed = (lesson.exercises || []).filter(x=>!/^by-(comprehension|grammar|lexical)-/.test(x.id)).flatMap(x => (x.answerKeys || []).map((key,i) => ({
      id:x.id+'-key-'+i, prompt:x.items[i], answer:key.answer, alternatives:key.alternatives || [],
      explanation:key.explanation, type:'choice', options:key.options
    })));
    const pool = E.bank.filter(q => q.lesson === lesson.id && ['Множественное число','Формы глагола','Масдар','Значение слова'].includes(q.category));
    const chosen = [];
    for (const category of ['Множественное число','Формы глагола','Масдар','Значение слова']) {
      chosen.push(...pool.filter(q => q.category === category).slice(0,2));
    }
    const result = [...fixed,...chosen.slice(0,6).map(q => ({...q,id:'exercise-'+q.id,adaptation:true}))];
    const lines = (window.READING[lesson.id] || []).filter(s => s.ru && s.text.split(/\s+/).length >= 3 && s.text.split(/\s+/).length <= 16);
    for (const [i,line] of lines.slice(0,3).entries()) result.push({
      id:'sentence-'+lesson.id+'-'+i, type:'build', adaptation:true,
      prompt:'Собери фразу из текста: «'+line.ru+'»', answer:line.text,
      tokens:line.text.split(/\s+/), explanation:'Восстанавливаем конкретную фразу из диалога, сохраняя порядок слов и огласовки.'
    });
    result.forEach(q=>q.lesson=lesson.id);
    cache.set(lesson.id,result); return result;
  }
  function state(q) {
    E.state.exerciseChecks ||= {};
    const old=E.state.exerciseChecks[q.id];
    if(old){
      const valid=q.type==='build' ? old.options.length===q.tokens.length&&new Set(old.options).size===q.tokens.length&&old.options.every(n=>Number.isInteger(n)&&n>=0&&n<q.tokens.length)&&old.selected.every(n=>old.options.includes(n)) : old.options.every(v=>typeof v==='string')&&old.options.filter(v=>window.AnswerKit.isCorrect(q,v)).length===1;
      if(!valid){E.state.exerciseRecovery||={};E.state.exerciseRecovery[q.id]=old;delete E.state.exerciseChecks[q.id];}
      else if(!old.reviewedOptions && old.correct===undefined && !old.answer && !old.selected.length){
        const options=kit.reviewedOptions(q);
        if(options){old.options=options;old.reviewedOptions=true;}
      }
    }
    if(E.state.exerciseChecks[q.id])return E.state.exerciseChecks[q.id];
    const options=kit.reviewedOptions(q);
    return E.state.exerciseChecks[q.id]={selected:[],reviewedOptions:!!options,
      options:options||(q.type==='build'?E.shuffle(q.tokens.map((_,i)=>i)):kit.options(q))};
  }
  const kit=window.AnswerKit;
  function stage(lesson,list,i) {
    const right=list.filter(q=>state(q).correct).length;
    const steps=list.map((q,n)=>{
      const result=state(q).correct;
      const label=result===undefined?'':result?', верно':', неверно';
      return '<button type="button" class="step-number'+(result===undefined?'':result?' done':' missed')+'" data-jump="'+n+'" aria-label="Задание '+(n+1)+label+'" '+(n===i?'aria-current="step"':'')+'>'+(n+1)+(result===undefined?'':'<span aria-hidden="true">'+(result?'✓':'×')+'</span>')+'</button>';
    }).join('');
    const q=list[i],s=state(q),checked=s.correct!==undefined;
    const built=(s.selected || []).map(index=>q.tokens?.[index]).join(' ');
    const answer=q.type==='build'?built:s.answer;
    const prompt=kit.reviewItem(q)?.prompt || q.prompt.replace(/^Напиши множественное число/,'Выбери множественное число').replace(/^Восстанови/,'Выбери').replace(/^Вспомни/,'Выбери');
    const pending=list.findIndex(t=>!state(t).correct);
    const next=i<list.length-1?i+1:pending;
    const action=!s.correct?'<button class="primary" data-retry type="button">Ещё раз</button>':
      next<0?'<a class="primary" href="#lesson/'+esc(lesson.id)+'?tab=test">К тесту</a>':
      '<button class="primary" type="button" data-jump="'+next+'">'+(next>i?'Дальше':'К заданию '+(next+1))+'</button>';
    return '<div class="exercise-top"><span>Задание '+(i+1)+' из '+list.length+'</span><span data-exercise-progress>Верно '+right+' из '+list.length+'</span></div>'+
      '<nav class="exercise-steps" aria-label="Задания урока">'+steps+'</nav>'+
      '<section class="exercise-auto" data-exercise-card="'+esc(q.id)+'"><h2 class="exercise-task" tabindex="-1" dir="auto">'+kit.promptHtml(prompt)+'</h2>'+
      (q.context?'<p class="ar" lang="ar" dir="rtl">'+esc(q.context)+'</p>':'')+
      (q.type==='build'?'<p class="small muted">Выбери слова по порядку. Нажми на слово в ответе, чтобы вернуть его.</p><div class="sentence-answer'+(checked?(s.correct?' option-correct':' option-wrong'):'')+'" lang="ar" dir="rtl" aria-label="Собранный ответ">'+(s.selected.length?s.selected.map((n,j)=>'<button class="ar" type="button" data-exercise-remove="'+j+'">'+esc(q.tokens[n])+'</button>').join(''):'<span class="small muted">Здесь появится фраза</span>')+'</div><div class="sentence-bank" lang="ar" dir="rtl">'+s.options.map(n=>'<button type="button" class="ar" data-exercise-token="'+n+'" '+(s.selected.includes(n)?'disabled':'')+'>'+esc(q.tokens[n])+'</button>').join('')+'</div>':

      kit.tiles(q,s.options,s.answer,checked?s:null,'exercise'))+
      (checked?kit.feedback(q,answer,s.correct,action,true,'task-'+(i+1)):
        kit.checkRow('<button type="button" class="primary" data-exercise-check '+(!answer?'disabled':'')+'>Проверить</button>',false))+'</section>';
  }
  function render(lesson) {
    const list=tasks(lesson);
    const requested=Number(new URLSearchParams(location.hash.split('?')[1]||'').get('task'))-1;
    const pending=list.findIndex(q=>state(q).correct!==true);
    const i=list[requested]?requested:pending>=0?pending:list.length-1;
    const content=list.length?stage(lesson,list,i):'';
    E.save();
    return list.length?'<div class="exercise-stage" data-lesson="'+esc(lesson.id)+'">'+content+'</div>':'';
  }

  function handleClick(event){
    const control=event.target.closest('.exercise-stage :is([data-jump],[data-retry],[data-exercise-option],[data-exercise-token],[data-exercise-remove],[data-exercise-check])');
    if(!control||control.disabled)return;
    const root=control.closest('.exercise-stage');
    const lesson=B.lessons.find(t=>t.id===root.dataset.lesson),list=tasks(lesson);
    const i=list.findIndex(t=>t.id===root.querySelector('[data-exercise-card]').dataset.exerciseCard);
    const q=list[i],s=state(q);
    if(control.hasAttribute('data-jump')){
      const n=Number(control.dataset.jump);
      kit.clearStatus();
      history.replaceState(null,'','#lesson/'+lesson.id+'?tab=practice&task='+(n+1));
      rememberTask(lesson,n);
      E.save();
      root.innerHTML=stage(lesson,list,n);
      root.querySelector('.exercise-auto')?.classList.add('entering-task');
      root.querySelector('.exercise-task').focus({preventScroll:true});
      if(root.getBoundingClientRect().top<document.querySelector('.site-header').getBoundingClientRect().bottom)
        root.scrollIntoView({block:'start',behavior:'instant'});
      return;
    }
    if(control.hasAttribute('data-retry')){
      s.selected=[];delete s.answer;delete s.correct;
    }
    if(control.hasAttribute('data-exercise-option')){const value=s.options[Number(control.dataset.exerciseOption)];if(s.answer===value)return;s.answer=value;delete s.correct;}
    if(control.hasAttribute('data-exercise-token')){s.selected.push(Number(control.dataset.exerciseToken));delete s.correct;}
    if(control.hasAttribute('data-exercise-remove')){s.selected.splice(Number(control.dataset.exerciseRemove),1);delete s.correct;}
    rememberTask(lesson,i);
    if(control.hasAttribute('data-exercise-check')){
      if(s.correct!==undefined||!(q.type==='build'?s.selected.length:s.answer))return;
      // Reload the exact checked question, including when practice opened without a step number.
      history.replaceState(null,'','#lesson/'+lesson.id+'?tab=practice&task='+(i+1));
      const answer=q.type==='build'?s.selected.map(n=>q.tokens[n]).join(' '):s.answer;
      s.correct=window.AnswerKit.isCorrect(q,answer);s.checked=Date.now();E.activity('answers');
    }

      if(lesson&&tasks(lesson).every(t=>state(t).correct)){
        E.state.studySteps||={};E.state.studySteps[lesson.id]||={};E.state.studySteps[lesson.id].practice ||= Date.now();
      }else if(lesson&&E.state.studySteps?.[lesson.id])delete E.state.studySteps[lesson.id].practice;
    E.save();
    root.innerHTML=stage(lesson,list,i);
    kit.clearStatus();
    if(control.hasAttribute('data-exercise-check')){kit.presentResult(root);return;}
    const focus=q.type==='build'?'[data-exercise-token]:not(:disabled)':s.answer?'[aria-pressed="true"]':'[data-exercise-option]';
    (root.querySelector(focus)||root.querySelector('[data-exercise-check]'))?.focus({preventScroll:true});
  }
  function rememberTask(lesson,index){
    E.state.lastLesson=lesson.id;
    E.state.resumeStudy={id:lesson.id,phase:'practice',task:index+1};
  }
  return {render,tasks,handleClick};
};

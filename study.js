window.createStudy = function ({B, E, esc, nativeTable, saveNotice, go, icon, lookup, openReadingCard}) {
  const reader = window.READING;
  const lexicon = window.createReadingLexicon({B,E,glosses:window.READING_GLOSSES});
  const scale = () => {
    const value = Number(E.state.prefs.textScale);
    return Number.isFinite(value) && value >= 85 && value <= 160 ? value : 100;
  };

  function applyScale(value = scale()) {
    document.documentElement.style.setProperty('--study-scale', value / 100);
    document.querySelectorAll('[data-study-scale]').forEach(control => { control.value = value;
      control.setAttribute('aria-valuetext', value + '%');
      control.style.setProperty('--fill', (value-85)/75*100 + '%'); });
    document.querySelectorAll('[data-scale-step]').forEach(key=>{
      const delta=Number(key.dataset.scaleStep);
      key.disabled=delta<0 ? value<=85 : delta>0 ? value>=160 : value===100;
    });
    document.querySelectorAll('[data-study-scale-value]').forEach(label => { label.textContent = value + '%'; });
  }

  function scaleControls(full=false) {
    const value=scale();
    return `<div class="scale-control${full?' full-scale':''}">
      <label for="readingSize">${full?'Размер учебного текста':'Размер'}</label>
      <button type="button" class="scale-key" aria-label="Уменьшить текст" data-scale-step="-5">−</button>
      <input id="readingSize" type="range" min="85" max="160" step="5" data-study-scale value="${value}" aria-valuetext="${value}%">
      <button type="button" class="scale-key" aria-label="Увеличить текст" data-scale-step="5">+</button>
      <output for="readingSize" data-study-scale-value>${value}%</output>
      ${full?'<button type="button" class="scale-reset text-link" data-scale-step="0">Сбросить</button>':''}
    </div>`;
  }

  function preview(){
    const id=B.lessons.find(l=>l.id===E.state.lastLesson)?.id || B.lessons[0]?.id;
    const lines=reader[id]||[];
    const n=lines.findIndex(s=>s.text.length>=20 && s.text.length<=65 && s.ru && s.ru.length<=90);
    const i=n<0?0:n, sample=lines[i];
    if(!sample)return '';
    return `<div class="scale-example" aria-label="Пример из урока"><p lang="ar" dir="rtl" class="ar">${esc(sample.text)}</p>
      <p dir="ltr" lang="ru">${esc(lexicon.translation(id,sample,i))}</p></div>`;
  }

  function reading(lesson, showAll = false, focusSentence = -1) {
    const content = reader[lesson.id].map((sentence, number) => {
      const showTranslation = showAll || number === focusSentence;
      const lead = sentence.speaker ? '<bdi class="reader-speaker" dir="rtl" lang="ar">' + esc(sentence.speaker) + '</bdi>' : '';
      let text = '', offset = 0;
      for (const [index, unit] of lexicon.units(lesson.id, sentence).entries()) {
        text += esc(sentence.text.slice(offset, unit.start));
        text += '<span role="button" class="reader-unit' + (unit.phrase ? ' reader-phrase' : '') +
          '" tabindex="' + (index ? '-1' : '0') + '" data-unit="' + index +
          '" aria-haspopup="dialog">' + esc(unit.surface) + '</span>';
        offset = unit.end;
      }
      text += esc(sentence.text.slice(offset));
      return '<section class="reader-line' + (number===focusSentence?' review-target':'') + '" data-sentence="' + number + '">' + lead +
        '<p class="reader-ar ar" dir="rtl" lang="ar">' + text + '</p>' +
        '<button type="button" class="line-translation" aria-label="Перевод предложения ' + (number+1) + '" aria-expanded="' + showTranslation + '" aria-controls="sentence-ru-' + number + '">' +
        (showTranslation ? 'Скрыть перевод' : 'Перевод') + '</button>' +
        '<p class="reader-ru" lang="ru" dir="ltr" id="sentence-ru-' + number + '"' + (showTranslation ? '' : ' hidden') + '>' +
        esc(lexicon.translation(lesson.id,sentence,number)) + '</p></section>';
    }).join('');

    return '<div class="reader-toolbar"><button type="button" class="secondary" data-translate-all aria-expanded="' + showAll + '">' +
      (showAll ? 'Скрыть переводы' : 'Весь перевод') + '</button>' +
      '<label class="harakat-control"><input type="checkbox" id="hideHarakat"> Без огласовок</label>' +
      scaleControls() + '</div><p class="reader-tip">Нажми на слово или выражение, чтобы открыть карточку.</p>' +
      (lesson.sourceNote ? '<p class="inline-note">' + esc(lesson.sourceNote) + '</p>' : '') +
      '<article class="interactive-reader" data-reading-lesson="' + lesson.id + '">' + content + '</article>';
  }

  function showSentence(section, visible) {
    section.querySelector('.reader-ru').hidden = !visible;
    const button = section.querySelector('.line-translation');
    button.setAttribute('aria-expanded', String(visible));
    button.textContent = visible ? 'Скрыть перевод' : 'Перевод';
  }

  function syncTranslationButton() {
    const button = document.querySelector('[data-translate-all]');
    if (!button) return;
    const all = !document.querySelector('.reader-ru[hidden]');
    button.setAttribute('aria-expanded', String(all));
    button.textContent = all ? 'Скрыть переводы' : 'Весь перевод';
  }

  let tooltipWord, tooltipTimer;
  function closeTooltip() {
    clearTimeout(tooltipTimer);
    const panel = document.getElementById('readerTooltip');
    if (panel) panel.hidden = true;
    tooltipWord?.classList.remove('focused-word');
    tooltipWord?.removeAttribute('aria-describedby');
    tooltipWord = null;
  }

  function wordContext(word) {
    const line=word.closest('.reader-line');
    const id=line.closest('[data-reading-lesson]').dataset.readingLesson;
    const number=Number(line.dataset.sentence);
    const sentence=reader[id][number];
    const unit=lexicon.units(id,sentence)[Number(word.dataset.unit)];
    return {lesson:id, number, unit, text:sentence.text, ru:lexicon.translation(id,sentence,number), anchor:word};
  }

  function openCard(word) {
    const context=wordContext(word);
    const row=word.closest('.reader-ar');
    row.querySelector('.reader-unit[tabindex="0"]')?.setAttribute('tabindex','-1');
    word.tabIndex=0;
    word.focus({preventScroll:true});
    closeTooltip();
    openReadingCard(context);
  }

  function showTooltip(word, point) {
    if (document.querySelector('#modal[open]')) return;
    const panel = document.getElementById('readerTooltip');
    const {unit}=wordContext(word);
    if (!panel || !unit?.gloss) return;
    clearTimeout(tooltipTimer);
    if (tooltipWord !== word) closeTooltip();
    const label={context:'В этом месте', translation:'В переводе реплики', lesson:'Значение из урока', dictionary:'Словарное значение'};
    const touch=point?.pointerType==='touch';
    const title=document.createElement('span'),meaning=document.createElement('p'),hint=document.createElement('span');
    title.className='tooltip-label';
    title.textContent=label[unit.gloss.source] || 'Перевод';
    meaning.id='readerTooltipMeaning';
    meaning.textContent=unit.gloss.value;
    hint.className='tooltip-hint';
    hint.textContent=touch?'Ещё раз по слову — карточка':unit.phrase?'Нажми для разбора по словам':'Нажми для карточки';
    panel.replaceChildren(title,meaning,hint);
    panel.classList.toggle('touch-tip',touch);
    panel.hidden = false;
    word.classList.add('focused-word');
    word.setAttribute('aria-describedby','readerTooltipMeaning');
    tooltipWord = word;
    placeTooltip(word,panel,point,touch);
  }
  function placeTooltip(word,panel,point,touch=false){
    const rects = Array.from(word.getClientRects());
    const box = rects.find(rect=>point && point.clientY>=rect.top && point.clientY<=rect.bottom &&
      point.clientX>=rect.left && point.clientX<=rect.right) || rects[0] || word.getBoundingClientRect();
    const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
    const gutter = 12;
    const width = Math.min(document.documentElement.clientWidth,document.body.clientWidth);
    panel.style.maxWidth=Math.min(touch?270:330,width-2*gutter)+'px';
    const lineBox=word.getBoundingClientRect();
    // Centre horizontally on the pointed line but keep the bubble above or
    // below the entire expression when it wraps, including with a mouse.
    const edge=lineBox.height<innerHeight*.48?lineBox:box;
    const below = edge.bottom + 8;
    const availableTop=Math.max(0,edge.top-header-2*gutter);
    const availableBottom=Math.max(0,innerHeight-gutter-below);
    panel.style.maxHeight=Math.max(54,Math.min(innerHeight*.32,Math.max(availableTop,availableBottom)))+'px';
    const tip = {width:panel.offsetWidth,height:panel.offsetHeight};
    panel.style.left = Math.max(gutter, Math.min(width - tip.width - gutter, box.left + (box.width - tip.width) / 2)) + 'px';
    panel.style.top = Math.max(header + 8, Math.min(innerHeight-gutter-tip.height,
      availableBottom>=tip.height ? below : edge.top-tip.height-8)) + 'px';
  }

  const phases = [
    ['text', 'Прочитай текст', 'С переводом слов и фраз', 'book'],
    ['rule', 'Изучи правило', 'Объяснение и примеры', 'flag'],
    ['analysis', 'Разбери лексику', 'Слова и формы', 'cards'],
    ['practice', 'Выполни упражнения', 'Выбор ответа и сборка фраз', 'pen'],
    ['test', 'Проверь себя', 'Тест по уроку', 'exam'],
  ];
  const lessonPhases = lesson => phases.filter(([key]) => {
    if (key === 'rule') return Boolean(B.sourceRules?.[lesson.id]?.length);
    return true;
  });
  const checked = (lesson, phase) => {
    if (phase === 'text') return Boolean(E.state.lessons[lesson.id]?.read);
    if (phase === 'practice') return Boolean(E.state.studySteps?.[lesson.id]?.practice);
    if (phase === 'test') return Number.isFinite(E.state.lessons[lesson.id]?.best);
    return Boolean(E.state.studySteps?.[lesson.id]?.[phase]);
  };
  const testResult = (kind, id) => E.state.tests.find(t => t.kind === kind && String(t.id || '') === String(id || ''));
  const phaseLink = (lesson, phase) => phase === 'rule' ? '#lesson/' + lesson.id + '?tab=rule' :
    phase === 'test' ? '#lesson/' + lesson.id + '?tab=test' :
    '#lesson/' + lesson.id + (phase === 'text' ? '' : '?tab=' + phase);

  function nextInChapter(chapter) {
    for (const id of chapter.lessons) {
      const lesson = B.lessons.find(l => l.id === id);
      const phase = lessonPhases(lesson).find(([part]) => !checked(lesson, part));
      if (phase) return {lesson, phase};
    }
    return null;
  }

  function recommendation() {
    for (const chapter of B.chapters) {
      if(chapter.vocabularyOnly)continue;
      const current = nextInChapter(chapter);
      if (current) return {
        label: current.phase[1],
        href: phaseLink(current.lesson, current.phase[0]), chapter, lesson: current.lesson
      };
      if (!testResult('chapter', chapter.id)) return {label: 'Итоговый тест главы', href: '#chapter/' + chapter.id + '?exam=1', chapter};
    }
    return {label: 'Итоговый экзамен по книге', href: '#exams'};
  }

  function resumePoint() {
    const saved = E.state.resumeStudy;
    const lesson = B.lessons.find(item => item.id === (saved?.id || E.state.lastLesson));
    if (!lesson) return null;
    const available = lessonPhases(lesson);
    const phase = available.find(([part]) => part === (saved?.phase === 'homework' ? 'practice' : saved?.phase));
    const unfinished = available.find(([part]) => !checked(lesson, part));
    const selected = phase || unfinished || phases[0];
    const chapter = B.chapters.find(item => item.id === lesson.chapter);
    const exam=E.state.activeExam;
    if(selected[0]==='test' && exam?.kind==='lesson' && exam.id===lesson.id && !exam.finished){
      return {href:'#exam',chapter,lesson,label:'Тест · вопрос '+(exam.index+1)+' из '+exam.questions.length};
    }
    if(selected[0]==='practice' && Number.isInteger(saved?.task) && saved.task>0){
      return {href:phaseLink(lesson,'practice')+'&task='+saved.task,chapter,lesson,label:'Практика · задание '+saved.task};
    }
    return {href:phaseLink(lesson, selected[0]),chapter,lesson,
      label:{text:'Текст',rule:'Правило',analysis:'Лексика',practice:'Практика',test:'Тест'}[selected[0]]};
  }

  function checkpointLink(chapter) {
    if(!B.checkpoint)return '';
    const paper=B.papers?.find(p=>p.chapter===chapter);
    if(chapter && chapter!==2 && !paper)return '';
    const href='#checkpoint'+(paper?'/'+paper.id:'');
    return '<section class="checkpoint-callout"><div><h2>Контрольные из учебника</h2><p>'+
      (chapter ? esc(paper?.title||'Темы 1–2') : 'По две темы и промежуточный экзамен за первую часть')+
      '</p></div><a class="secondary" href="'+href+'">'+(chapter?'Открыть работу':'Выбрать работу')+'</a></section>';
  }
  function hub() {
    const point = resumePoint();
    const next = point || recommendation();
    const nextLabel = point ? 'Продолжить обучение' : 'Начать курс';
    const action = '<a class="primary lesson-cta" href="' + next.href + '">' + nextLabel + '</a>';
    const currentText = esc(next.lesson?.title || next.chapter?.title || next.label);
    const links = B.chapters.map(chapter => {
      const lessons = chapter.lessons.map(id => B.lessons.find(lesson => lesson.id === id));
      const current = nextInChapter(chapter);
      const done = !current && Boolean(testResult('chapter', chapter.id));
      const cardCount=chapter.vocabularyOnly ? B.words.filter(w=>w.chapter===chapter.id).length : 0;
      const status = done ? '<span class="chapter-complete">Глава пройдена</span>' : '';
      return '<li><a class="chapter-road-link" href="#chapter/' + chapter.id + '"' +
        (next.chapter?.id === chapter.id ? ' aria-current="true"' : '') + '>' +
        '<span class="chapter-marker" aria-label="Глава ' + chapter.id + '">' + String(chapter.id).padStart(2,'0') + '</span>' +
        '<span class="road-title'+(chapter.vocabularyOnly?' vocabulary':'')+'"><strong>' + esc(chapter.title) + '</strong><small>' +
        (chapter.vocabularyOnly ? 'Словарь · '+cardCount : lessons.length + (lessons.length===1?' урок':lessons.length<5?' урока':' уроков')) + '</small>' + status + '</span>' +
        '<bdi class="road-ar ar" dir="rtl" lang="ar">' + esc(chapter.ar) + '</bdi><svg class="chapter-arrow icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></a></li>';
    }).join('');
    return '<header class="desk-intro"><div class="desk-intro-copy">' +
      '<div class="volume-line">' + icon('book') + ' Том ' + (B.volume || 2) + '<span></span>' + B.lessons.length + (B.lessons.length===32||B.lessons.length===24?' урока':' уроков')+'</div>' +
      '<h1>' + esc(B.courseName) + '</h1>' +
      '<p class="desk-description">' + (next.chapter ? 'Глава ' + next.chapter.id + (next.lesson?' · Урок '+next.lesson.number:'')+'<br>' : '') + currentText +
      (point ? '<span class="resume-stage">' + esc(point.label) + '</span>' : '') + '</p>' +
      '<div class="desk-action">' + action + '</div></div>' +
      '<figure class="desk-illustration"><img src="assets/terrace.svg" alt="" width="1560" height="878" fetchpriority="high"></figure></header>' +
      '<div class="route-heading"><h2 id="chapterListTitle">Главы учебника <span class="chapter-total">('+B.chapters.length+')</span></h2>' + lookup.markup() + '</div>' +
      '<ol class="chapter-road chapter-shelf">' + links + '</ol>' + checkpointLink();
  }

  function chapter(chapter, focusExam) {
    if(chapter.vocabularyOnly){
      const parts=B.vocabularyLessons.filter(item=>item.chapter===chapter.id);
      const intro='<a class="text-link" href="#home?chapters=1">← Все темы</a><header class="book-index-heading course-cover"><div><h1>'+esc(chapter.title)+'</h1><p class="ar" lang="ar" dir="rtl">'+esc(chapter.ar)+'</p></div></header>';
      const links=parts.map(part=>{
        const words=B.words.filter(w=>w.lesson===part.id);
        const pages=words.map(w=>w.page);
        if(!words.length)return '';
        return '<a href="#lesson/'+esc(part.id)+'?tab=analysis"><strong>'+esc(part.title)+'</strong><span>Стр. '+Math.min(...pages)+'–'+Math.max(...pages)+' · карточек '+words.length+'</span>'+icon('arrow')+'</a>';
      }).join('');
      return intro+'<section class="panel vocabulary-chapter"><h2>Словарь главы '+chapter.id+'</h2><p>Доступны слова, примеры и формы из словаря. Тексты и правила этой главы находятся во второй части учебника.</p>'+
        '<div class="row wrap"><a class="primary" href="#words?chapter='+chapter.id+'">Изучить слова</a><a class="secondary" href="#train?chapter='+chapter.id+'">Повторить слова</a><button type="button" class="secondary" data-action="start-exam" data-kind="chapter" data-id="'+chapter.id+'">Тест по словарю</button></div>'+
        '<nav class="vocab-links" aria-label="Словарь по текстам">'+links+'</nav></section>';
    }

    const next = nextInChapter(chapter);
    const outcome = testResult('chapter', chapter.id);
    return '<a class="text-link" href="#home?chapters=1">← Все темы</a><header class="academy-chapter topic-' + (chapter.id % 4) + '"><div>' +
      '<p class="chapter-context">Глава ' + chapter.id + '</p><h1>' + esc(chapter.title) + '</h1>' +
      '</div><div class="ar academy-chapter-ar" lang="ar" dir="rtl">' +
      esc(chapter.ar) + '</div></header>' +
      (next ? '<a class="primary next-path" href="' + phaseLink(next.lesson, next.phase[0]) + '">' + (next.phase[0]==='text'?'Начать урок ':'Продолжить урок ') + next.lesson.number + '</a>' : '') +
      '<ol class="lesson-road">' + chapter.lessons.map(id => {
        const lesson = B.lessons.find(l => l.id === id);
        const available = lessonPhases(lesson);
        const required = available;
        const done = required.filter(([phase]) => checked(lesson, phase)).length;
        return '<li><details class="lesson-group"' + (next?.lesson.id === id || (focusExam && !next) ? ' open' : '') +
          '><summary><span class="lesson-number">' + lesson.number + '</span><span><small class="sr-only">Урок ' +
          lesson.number + '</small><strong>' + esc(lesson.title) + '</strong></span><span class="lesson-done">' + done +
          ' из ' + required.length + '</span></summary><ol class="phase-road">' + available.map(([phase, label, description, glyph]) => {
            const completed = checked(lesson, phase);
            const current = next?.lesson.id === lesson.id && next.phase[0] === phase;
            return '<li><a class="phase-link' + (current ? ' current' : '') + '" href="' + phaseLink(lesson, phase) +
              '"><span class="phase-icon">' + icon(completed?'check':glyph) + '</span><span><strong>' +
              esc(label) + '</strong><small>' + esc(description) +
              '</small></span><span class="phase-state">' + (completed ? 'Пройдено' : current ? 'Далее' : '') +
              '</span></a></li>';
          }).join('') + '</ol></details></li>';
      }).join('') + '</ol><section class="panel chapter-final" id="chapterFinal"><h2>Итоговый тест главы</h2><p>' +
      (outcome ? 'Последний результат: ' + E.state.tests.filter(t => t.kind === 'chapter' && String(t.id) === String(chapter.id)).at(-1).score + '%' :
        String(chapter.lessons.length * 15) + ' вопросов по всем текстам этой темы.') + '</p><button class="primary" type="button" data-action="start-exam" data-kind="chapter" data-id="' +
      chapter.id + '">Начать итоговый тест</button>' +
      (outcome && !next && B.chapters.some(c => c.id > chapter.id) ? '<a class="secondary" href="#chapter/' + (chapter.id + 1) + '">Следующая глава</a>' : '') + '</section>' + checkpointLink(chapter.id);
  }

  function ruleClock({clock,caption}) {
    const hours=clock.map((label,i)=>{
      const angle=(i+1)*Math.PI/6;
      const x=(50+37*Math.sin(angle)).toFixed(2), y=(50-41*Math.cos(angle)).toFixed(2);
      return `<li style="--clock-x:${x}%;--clock-y:${y}%"><span class="sr-only">${i+1}. </span>${esc(label)}</li>`;
    }).join('');
    return `<figure class="rule-clock" lang="ar" dir="rtl"><figcaption>${esc(caption)}</figcaption>
      <div class="clock-layout"><div class="clock-face" aria-hidden="true"><span>12</span><span>3</span><span>6</span><span>9</span><i></i></div><ol>${hours}</ol></div></figure>`;
  }

  function rule(lesson) {
    const source = B.sourceRules[lesson.id];
    const isArabic = text => /\p{Script=Arabic}/u.test(text) && !/\p{Script=Cyrillic}/u.test(text);
    const attributes = text => isArabic(text) ? 'lang="ar" dir="rtl"' : 'dir="auto"';
    return source.map((block, index) => `<section class="panel rule-panel source-rule">
      <header class="source-rule-head">
        <h2${index === 0 ? ' class="embedded-rule-title"' : ''} ${attributes(block.title)}>${esc(block.title)}</h2>
        <span class="muted small" dir="ltr">Стр. ${esc(block.page)}</span>
      </header>
      ${block.parts.map(part => {
        if(Array.isArray(part))return nativeTable(part,'rtl');
        if(part.clock)return ruleClock(part);
        return `<p class="grammar-copy" ${attributes(part)}>${isArabic(part) ? esc(part) : window.AnswerKit.promptHtml(part)}</p>`;
      }).join('')}
    </section>`).join('');
  }

  function stepFooter(lesson, phase) {
    const available = lessonPhases(lesson);
    const index = available.findIndex(([key]) => key === phase);
    if (index < 0) return '';
    const next = available[index + 1];
    if (phase === 'practice') {
      return '<div class="study-footer"><a class="secondary" href="' + phaseLink(lesson, next[0]) + '">' +
        'Перейти к тесту' + '</a><a class="text-link" href="#chapter/' + lesson.chapter + '">К маршруту главы</a></div>';
    }
    if (!next) return '';
    return '<div class="study-footer"><button type="button" class="primary" data-complete-step="' + phase +
      '" data-lesson="' + lesson.id + '" data-next="' + phaseLink(lesson, next[0]) + '">' +
      (checked(lesson, phase) ? 'Дальше · ' : 'Отметить и перейти · ') + esc(next[1].toLowerCase()) +
      '</button><a class="text-link" href="#chapter/' + lesson.chapter + '">К маршруту главы</a></div>';
  }

  function bindScale(on) {
    applyScale();
    on(document,'input', event => {
      if (!event.target.matches('[data-study-scale]')) return;
      E.state.prefs.textScale = Number(event.target.value);
      applyScale();
      closeTooltip();
    });
    on(document,'change', event => {
      if (event.target.matches('[data-study-scale]')) saveNotice();
    });
    on(document,'click', event => {
      const step = event.target.closest('[data-scale-step]');
      if(step){
        const delta=Number(step.dataset.scaleStep);
        E.state.prefs.textScale=delta?Math.min(160, Math.max(85,scale()+delta)):100;
        applyScale();
        saveNotice();
        closeTooltip();
        if(step.disabled)document.getElementById('readingSize')?.focus({preventScroll:true});
        return;
      }
    });
  }

  function bindLesson(on) {
    const completion=document.querySelector('[data-complete-step]');
    if(completion) on(completion,'click',()=>{
      const {lesson,completeStep,next}=completion.dataset;
      if(completeStep==='text') E.markRead(lesson);
      else {
        E.state.studySteps ||= {};
        E.state.studySteps[lesson] ||= {};
        E.state.studySteps[lesson][completeStep]=true;
        saveNotice();
      }
      go(next);
    });
    if(!document.querySelector('.interactive-reader'))return;
    bindScale(on);
    on(document,'click', event => {
      if(event.target.closest('[data-scale-step]'))return;
      const word = event.target.closest('.reader-unit');
      if (word) {
        if(event.pointerType==='touch' && word!==tooltipWord) {
          showTooltip(word,event);
          return;
        }
        openCard(word);
        return;
      }
      closeTooltip();
      const line = event.target.closest('.line-translation');
      if (line) {
        showSentence(line.closest('.reader-line'), line.getAttribute('aria-expanded') === 'false');
        syncTranslationButton();
      }
      const all = event.target.closest('[data-translate-all]');
      if (all) {
        const visible = all.getAttribute('aria-expanded') === 'false';
        document.querySelectorAll('.reader-line').forEach(section => showSentence(section, visible));
        syncTranslationButton();
      }
    });
    // A scroll caused by arrow-key navigation can move a different word under
    // a stationary mouse. Only real pointer movement should reclaim the tip.
    let keyboardTip=false;
    on(document,'pointermove',event=>{
      if(!keyboardTip || event.pointerType==='touch' || !(event.movementX || event.movementY)) return;
      keyboardTip=false;
      const word=event.target.closest('.reader-unit');
      if(word)showTooltip(word,event);
      else if(!event.target.closest('#readerTooltip'))closeTooltip();
    });
    on(document,'pointerover', event => {
      if(keyboardTip)return;
      if(event.target.closest('#readerTooltip')){clearTimeout(tooltipTimer);return;}
      const word = event.target.closest('.reader-unit');
      if(word && event.pointerType!=='touch'){
        clearTimeout(tooltipTimer);
        if(word!==tooltipWord)showTooltip(word,event);
      }
    });
    on(document,'pointerout', event => {
      if(keyboardTip||event.pointerType==='touch')return;
      const active=event.target.closest('.reader-unit,#readerTooltip');
      if(!active || (active!==tooltipWord && active.id!=='readerTooltip') ||
        active.contains(event.relatedTarget) || event.relatedTarget?.closest?.('#readerTooltip') ||
        tooltipWord?.contains(event.relatedTarget))return;
      clearTimeout(tooltipTimer);
      tooltipTimer=setTimeout(closeTooltip,150);
    });
    on(document,'focusin', event => {
      const word = event.target.closest('.reader-unit');
      if (word?.matches(':focus-visible')) {keyboardTip=true;showTooltip(word);}
    });
    on(document,'focusout', event => {
      if(event.target.matches('.reader-unit'))keyboardTip=false;
      if (event.target===tooltipWord) closeTooltip();
    });
    on(document,'keydown', event => {
      if (event.key === 'Escape') {keyboardTip=false;closeTooltip();}
      const word = event.target.closest('.reader-unit');
      if (!word) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openCard(word);
        return;
      }
      const delta = event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowRight' ? -1 : 0;
      if (!delta) return;
      const words = [...word.closest('.reader-ar').querySelectorAll('.reader-unit')];
      const target = words[words.indexOf(word) + delta];
      if (target) {
        event.preventDefault();
        closeTooltip();
        word.tabIndex = -1;
        target.tabIndex = 0;
        target.focus();
      }
    });
    on(window,'resize', closeTooltip);
    on(window,'scroll', () => {
      // Focusing a word with the keyboard can scroll it into view after focusin.
      // Keep that tip anchored without recreating its accessible description.
      const word=tooltipWord;
      if(!word)return;
      if(word.matches(':focus-visible') && document.activeElement===word){
        const rect=word.getBoundingClientRect();
        const top=document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0;
        if(rect.bottom>top && rect.top<innerHeight){
          placeTooltip(word,document.getElementById('readerTooltip'));
          return;
        }
      }
      closeTooltip();
    }, {passive: true});

  }

  return {bindScale, bindLesson, hub, chapter, rule, reading, stepFooter, scaleControls, preview, applyScale, closeTooltip, showSentence, syncTranslationButton};
};

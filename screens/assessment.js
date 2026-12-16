'use strict';
window.createAssessmentPages = function ({
  B,
  E,
  $,
  $$,
  esc,
  btn,
  pageHead,
  notFound,
  empty,
  modal,
  toast,
  go,
  scrollMode,
  animate,
  practice,
}) {
  function checkpoint(route) {
    const test = B.checkpoint;
    if (!test) return notFound();
    const active=E.state.activeExam;
    const options=[{id:'',title:'Темы 1–2',pages:'44–47',questions:test.questions},...(B.papers||[])];
    const index='<nav class="paper-index" aria-label="Контрольные работы">'+options.map(item=>
      '<a class="pill'+(route.id===item.id?' active':'')+'" '+(route.id===item.id?'aria-current="page"':'')+' href="#checkpoint'+(item.id?'/'+esc(item.id):'')+'">'+esc(item.id==='mid'?'Темы 1–8':item.title)+'</a>').join('')+'</nav>';
    function discussion(q){
      const arabic=s=>s?'<p class="ar" lang="ar" dir="rtl">'+esc(s)+'</p>':'';
      const title=q.reviewType==='order'?'Расставь слова':q.reviewType==='table'?'Составь предложение':'Вопрос';
      const sample=q.reviewType==='order'?arabic(q.options[0]):'';
      const terms=q.reviewType==='table'?q.options.map(arabic).join(''):sample?'':arabic(q.options.join(' / '));
      const explanation=sample+'<p dir="ltr">'+window.AnswerKit.promptHtml(q.note)+'</p>';
      return '<details class="paper-discussion"><summary>Стр. '+esc(q.source)+' · '+title+' '+esc(q.number)+'</summary>'+
        arabic(q.context)+arabic(q.prompt)+terms+(q.reviewType?'<details><summary>Посмотреть разбор</summary>'+explanation+'</details>':explanation)+'</details>';
    }
    if(route.id){
      const paper=options.find(item=>item.id===route.id);
      if(!paper)return notFound();
      const resume=active&&!active.finished&&active.kind==='source'&&active.id===paper.id;
      return pageHead('','Контрольные из учебника','')+index+
        '<section class="panel checkpoint-intro"><h2>'+esc(paper.title)+'</h2><p>Стр. '+esc(paper.pages)+' · '+paper.questions.length+' с проверкой · '+paper.selfReview.length+' для разбора</p>'+
        '<p>Подборка заданий из печатной работы. Оцениваются только вопросы с однозначным ответом.</p>'+
        (resume?'<a class="primary" href="#exam">Продолжить работу</a>':btn('Начать работу','start-exam','data-kind="source" data-id="'+esc(paper.id)+'"'))+
        '</section><section class="panel checkpoint-review"><h2>Разбор без оценки</h2>'+paper.selfReview.map(discussion).join('')+'</section>';
    }
    return (
      pageHead('', 'Контрольные из учебника', '') + index +
      '<h2>'+esc(test.title)+'</h2>'+
      '<section class="panel checkpoint-intro"><p>' +
      esc(test.note) +
      '</p><p>Чтение, грамматика, словарь и письмо. ' +
      test.questions.length +
      ' вопросов с проверкой. Ответы и незавершённая попытка сохраняются.</p>' +
      (active&&!active.finished&&active.kind==='source'&&!active.id?'<a class="primary" href="#exam">Продолжить работу</a>':'<button class="primary" data-action="start-exam" data-kind="source">Начать контрольный тест</button>')+'</section>' +
      '<section class="panel checkpoint-review"><h2>Самостоятельный разбор</h2><p>Один вопрос в оригинале допускает неоднозначное толкование места действия. Он сохранён отдельно от оценки.</p>' +
      test.selfReview
        .map(
          (q) =>
            '<details><summary>' +
            esc(q.prompt) +
            '</summary><div class="ar" dir="rtl" lang="ar">' +
            esc(q.context) +
            '</div><p>' +
            esc(q.note) +
            '</p></details>'
        )
        .join('') +
      '<a class="secondary" href="#home?chapters=1">К темам учебника</a></section>'
    );
  }
  function exams() {
    const active = E.state.activeExam;
    return (
      pageHead('', 'Тесты и экзамены', '') +
      (active && !active.finished
        ? `<div class="panel row between wrap" style="margin-bottom:22px"><div><h3>Есть незавершённый тест</h3><p>${esc(active.title)} · вопрос ${active.index + 1} из ${active.questions.length}</p></div><a class="primary" href="#exam">Продолжить</a></div>`
        : '') +
      `<div class="mode-grid"><section class="panel mode-card"><h2>Общий тренировочный экзамен</h2><p>${B.chapters.reduce((sum, c) => sum + (c.lessons.length || 1) * 4, 0)} заданий по текстам, грамматике и словарю выбранного курса.</p>${btn('Начать экзамен', 'start-exam', 'data-kind="book"')}</section>` +
      (B.checkpoint
        ? '<section class="panel mode-card"><h2>Задания из учебника</h2><p>Контрольные по парам тем и промежуточный экзамен за темы 1–8.</p><a class="secondary" href="#checkpoint">Выбрать работу</a></section>'
        : `<section class="panel mode-card"><h2>Тематический словарь</h2><p>Заданий по дополнительным словам — ${Math.min(35, E.bank.filter((q) => q.chapter === 0).length)}.</p>${btn('Начать тест', 'start-exam', 'data-kind="extra"', 'secondary')}</section>`) +
      `</div><div class="section-title"><h2>Тесты по главам</h2></div><div class="chapter-grid">${B.chapters.map((c) => `<article class="chapter-card"><p class="chapter-context">Глава ${c.id}</p><h3>${esc(c.title)}</h3><p>${c.vocabularyOnly ? 45 : c.lessons.length * 15} вопросов ${c.vocabularyOnly ? 'по словарю главы' : 'по материалам уроков'}.</p>${btn(c.vocabularyOnly ? 'Тест по словарю' : 'Начать', 'start-exam', `data-kind="chapter" data-id="${c.id}"`, 'secondary')}</article>`).join('')}</div><section class="panel lesson-exam-link"><h2>Тест по уроку</h2><p>Вопросы по тексту, словарю и правилу выбранного урока.</p><a class="secondary" href="#home?chapters=1">Выбрать урок</a></section>`
    );
  }

  function renderExam() {
    return practice.exam(result);
  }

  function result(e) {
    const passed = e.score >= 85,
      wrong = e.answers.filter((answer) => !answer.correct);
    const hasChapter = e.kind === 'lesson' || e.kind === 'chapter';
    const review = e.kind === 'mistakes';
    const more =
      review && Object.entries(E.state.mistakes).some(([id, item]) => !item.resolved && E.byId.has(id));
    const minutes = Math.max(1, Math.round((e.completed - e.created) / 60000));
    const onward = hasChapter ? '#chapter/' + String(e.id).split('-')[0].replace(/\D/g,'') : '#exams';
    const i=e.kind==='lesson'?B.lessons.findIndex(l=>l.id===e.id):-1;
    const following=i>=0&&B.lessons[i+1]?.chapter===B.lessons[i].chapter?B.lessons[i+1]:null;
    const action =
      wrong.length || more
        ? btn(wrong.length ? 'Повторить ошибки' : 'Продолжить разбор', 'start-exam', 'data-kind="mistakes"')
        : following ? `<a class="primary" href="#lesson/${esc(following.id)}">Следующий урок →</a>` : `<a class="primary" href="${onward}">${hasChapter ? 'К главе' : 'К тестам'}</a>`;
    const again = review
      ? ''
      : btn(
          'Пройти заново',
          'start-exam',
          `data-kind="${esc(e.kind)}" data-id="${esc(e.id)}"`,
          'secondary'
        );
    const back = wrong.length && hasChapter ? `<a class="text-link" href="${onward}">К главе</a>` : '';
    return (
      `<div class="exam-shell">` +
      pageHead('', e.title, '') +
      `
      <section class="panel result ${passed ? 'passed' : 'needs-review'}">
        <div class="result-ring" style="--p:${e.score}"><strong>${e.score}%</strong></div>
        <h2>${passed ? 'Тест пройден' : 'Есть ошибки'}</h2>
        <p>Проходной балл — 85%.${E.storageError ? '' : ' Результат сохранён.'}</p>
        <dl class="result-details">
          <div><dt>Верно</dt><dd>${e.correct} из ${e.questions.length}</dd></div>
          <div><dt>Ошибки</dt><dd>${wrong.length}</dd></div>
          <div><dt>Время</dt><dd>${minutes} мин</dd></div>
        </dl>
        <div class="row wrap result-actions">${action}${again}${back}</div>
      </section>
      ${reviewTopics(e, wrong)}
      ${wrong.length ? `<div class="section-title"><h2>Разбор ошибок</h2></div><div class="stack">${wrong.map((a) => mistakeHtml(E.byId.get(a.id), a.answer, 'exam', e.lessonReview)).join('')}</div>` : ''}
    </div>`
    );
  }

  function reviewTopics(exam, errors) {
    if (!exam.lessonReview || !errors.length) return '';
    const kit = window.AnswerKit;
    const topics = new Map();
    for (const entry of errors) {
      const question = E.byId.get(entry.id);
      const item = kit.reviewItem(question);
      if (!item) continue;
      const topic = item.rule ? 'Предлоги и падеж' : item.missing ? 'Понимание диалога' : 'Формы слов';
      if (!topics.has(topic)) topics.set(topic, { question, item, count: 0 });
      topics.get(topic).count++;
    }
    if (!topics.size) return '';
    return `<section class="panel test-review"><h2>Что повторить</h2><ul>${[...topics]
      .map(
        ([topic, { question, item, count }]) =>
          `<li><strong>${topic}</strong><span>Ошибки · ${count}</span>${
            kit.reviewLink(question, item, 'exam') ||
            `<a class="text-link" href="#lesson/${esc(question.lesson)}?tab=analysis&from=exam">К формам слов</a>`
          }</li>`
      )
      .join('')}</ul></section>`;
  }
  function mistakeHtml(q, answer, returnTo = '', reviewed = false) {
    const item = reviewed ? window.AnswerKit.reviewItem(q) : null;
    const shownPrompt = item?.prompt || (item?.missing ? 'Вставь слово из исходной реплики.' : q.prompt);
    const context = window.AnswerKit.reviewContext(q, item);
    return `<article class="panel mistake-card"><div class="row between"><span class="small muted">${esc(q.category)}</span><a class="text-link" href="${q.sourceExam ? '#checkpoint'+(q.sourceGroup?'/'+esc(q.sourceGroup):'') : q.chapter === 0 ? '#words?chapter=0' : '#words?lesson=' + esc(q.lesson)}">${q.sourceExam?'К контрольной':'Слова урока'}</a></div><p class="question-prompt ${/[А-Яа-я]/.test(q.prompt) ? '' : 'ar'}" dir="${/[А-Яа-я]/.test(q.prompt) ? 'ltr' : 'rtl'}">${window.AnswerKit.promptHtml(shownPrompt)}</p>${context ? `<div class="ar" lang="ar" dir="rtl">${esc(context)}</div>` : ''}${window.AnswerKit.feedback(q, answer, false, '', false, returnTo)}</article>`;
  }

  function mistakes() {
    const ms = Object.entries(E.state.mistakes).filter(([id, m]) => !m.resolved && E.byId.has(id));
    return (
      pageHead(
        'Твой личный план повторения',
        'Мои ошибки',
        ms.length
          ? 'Осталось повторить ' + ms.length + '. После верного ответа задание исчезнет из списка.'
          : ''
      ) +
      (ms.length
        ? `<div style="margin-bottom:23px">${btn('Тренировать ошибки', 'start-exam', 'data-kind="mistakes"')}</div><div class="stack">${ms
            .sort((a, b) => b[1].last - a[1].last)
            .slice(0, 50)
            .map(([id, m]) => mistakeHtml(E.byId.get(id), m.wrong))
            .join(
              ''
            )}</div>${ms.length > 50 ? '<p class="inline-note">Показаны 50 последних ошибок. Тренировка выбирает до 40 из всего списка.</p>' : ''}`
        : empty(
            'Ошибок пока нет',
            'Пройди тест: задания, в которых ошибёшься, появятся здесь.',
            '<a class="primary" href="#exams">Открыть тесты</a>'
          ))
    );
  }

  function startExam(kind, id, force = false) {
    if (E.state.activeExam && !E.state.activeExam.finished && !force) {
      modal(
        `<h2>Текущий тест сохранён</h2><p class="small">Можно продолжить его или начать новый. При начале нового незавершённая попытка будет заменена; уже записанные ошибки и активность сохранятся.</p><div class="row wrap"><a class="primary" href="#exam" data-action="close-modal">Продолжить текущий</a>${btn('Начать новый', 'force-exam', `data-kind="${esc(kind)}" data-id="${esc(id || '')}"`, 'secondary')}</div>`
      );
      return;
    }
    try {
      E.makeExam(kind, id);
      go('#exam');
    } catch (e) {
      toast(e.message);
    }
  }

  function selectAnswer(button) {
    const exam = E.state.activeExam;
    if (!exam || exam.finished || exam.answers[exam.index]) return;
    const id = exam.questions[exam.index];
    const answer = exam.options[id]?.[Number(button.dataset.index)];
    if (answer === undefined) return;
    $('#selectedAnswer').value = answer;
    exam.selectedAnswers ||= {};
    exam.selectedAnswers[id] = answer;
    E.save();
    $$('#answerForm .answer-option').forEach((el) => {
      el.classList.toggle('selected', el === button);
      el.setAttribute('aria-pressed', String(el === button));
    });
    $('#checkAnswer').disabled = false;
  }

  function nextQuestion(button, route, refresh) {
    const exam = E.state.activeExam;
    if (!exam || exam.finished || !exam.answers[exam.index]) return;
    if (exam.index === exam.questions.length - 1) E.finish();
    else {
      exam.index++;
      E.save();
    }
    refresh();
    const question = $('.question-prompt,.result h2');
    if (question) {
      question.tabIndex = -1;
      question.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: scrollMode() });
    animate('.question-panel,.result');
  }

  function mountExam({ root, on, route, refresh }) {
    on(document, 'keydown', (event) => practice.keyboard(event, route));
    on(root, 'submit', (event) => {
      if (event.target.id !== 'answerForm') return;
      event.preventDefault();
      const exam = E.state.activeExam;
      if (!exam || exam.finished || exam.answers[exam.index]) return;
      const answer = $('#typedAnswer')?.value || $('#selectedAnswer')?.value;
      if (!answer?.trim()) return toast('Сначала введи или выбери ответ');
      E.grade(answer, true);
      refresh();
      window.AnswerKit.presentResult(root);
    });
  }

  function mountTraining({ root, on, route }) {
    on(document, 'keydown', (event) => practice.keyboard(event, route));
    on(root, 'change', (event) => practice.change(event.target));
    on(root, 'click', (event) => {
      const button = event.target.closest('[data-action]');
      if (button && !button.disabled) practice.handleAction(button);
    });
  }

  return {
    startExam,
    pages: {
      train: { title: 'Повторение', view: practice.training, mount: mountTraining },
      exams: { title: 'Тесты', view: exams },
      checkpoint: { title: 'Контрольный тест', section: 'exams', view: checkpoint },
      mistakes: { title: 'Мои ошибки', view: mistakes },
      exam: {
        title: 'Тест',
        section: 'exams',
        view: renderExam,
        mount: mountExam,
        actions: { 'select-answer': selectAnswer, 'next-question': nextQuestion },
      },
    },
  };
};

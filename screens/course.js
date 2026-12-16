'use strict';
window.createCoursePages = function ({
  B,
  E,
  $,
  $$,
  esc,
  icon,
  btn,
  pageHead,
  notFound,
  saveNotice,
  toast,
  study,
  lookup,
  lessonVocabulary,
  exercises,
}) {
  function chapter(route) {
    const c = B.chapters.find((c) => c.id === Number(route.id));
    return c ? study.chapter(c, route.params.has('exam')) : notFound();
  }
  function rememberLesson(lesson, phase) {
    const saved = E.state.resumeStudy;
    if (
      saved?.id === lesson.id &&
      saved.phase === phase &&
      E.state.lastLesson === lesson.id
    )
      return;
    E.state.lastLesson = lesson.id;
    E.state.resumeStudy = { id: lesson.id, phase };
    E.save();
  }

  function reviewReturn(lesson, route) {
    const from = route.params.get('from');
    if (from === 'exam' && E.state.activeExam)
      return '<a class="text-link review-return" href="#exam">← К тесту</a>';
    if (/^task-[1-9]\d*$/.test(from || '')) {
      return `<a class="text-link review-return" href="#lesson/${esc(lesson.id)}?tab=practice&task=${from.slice(5)}">← К заданию</a>`;
    }
    return '';
  }
  function lesson(route) {
    const l = B.lessons.find((l) => l.id === route.id);
    if (!l) {
      const part=B.vocabularyLessons?.find(item=>item.id===route.id && item.chapter>0);
      if(!part)return notFound();
      const chapter=B.chapters.find(c=>c.id===part.chapter);
      return '<a class="text-link" href="#chapter/'+part.chapter+'">← Глава '+part.chapter+' · '+esc(chapter.title)+'</a>'+
        pageHead('',part.title,'')+
        '<div class="row wrap"><a class="primary" href="#train?lesson='+esc(part.id)+'">Повторить слова</a>'+
        '<a class="secondary" href="#words?chapter='+part.chapter+'&lesson='+esc(part.id)+'">Открыть в словаре</a></div>'+
        lessonVocabulary(part);
    }

    const requested = route.params.get('tab') || 'text';
    const hasRule = Boolean(B.sourceRules?.[l.id]?.length);
    const links = [
      ['text', 'Текст', 'text'],
      ...(hasRule ? [['rule', 'Правило', 'book']] : []),
      ['analysis', 'Лексика', 'words'],
      ['practice', 'Практика', 'pen'],
      ['test', 'Тест', 'exam'],
    ];
    const section = requested === 'grammar' ? 'rule' :
      requested === 'homework' ? 'practice' : requested;
    const tab = links.some(([key]) => key === section) ? section : 'text';
    const c = B.chapters.find((c) => c.id === l.chapter);
    const returnLink = reviewReturn(l, route);
    const bookmarkedSentence = Number(route.params.get('sentence')) - 1;
    const sentence = Number.isInteger(bookmarkedSentence) ? bookmarkedSentence : -1;
    const reviewed = B.courseId === 'bayna' && l.id === window.BAYNA_LESSON_REVIEW?.lesson;
    if (!returnLink) rememberLesson(l, tab);
    let inner = '';
    if (tab === 'text') inner = study.reading(l, requested === 'translation', sentence);
    else if (tab === 'rule') inner = study.rule(l);
    else if (tab === 'analysis') inner = lessonVocabulary(l);
    else if (tab === 'test') {
      const exam = E.state.activeExam;
      const active = exam?.kind === 'lesson' && exam.id === l.id && !exam.finished;
      inner = `<section class="panel lesson-test"><h2>Тест по уроку</h2><p>${active ? `Вопрос ${exam.index + 1} из ${exam.questions.length}` : reviewed ? `${window.BAYNA_LESSON_REVIEW.test.length} заданий по диалогу, предлогам и формам слов. По четыре на каждую тему.` : '24 задания по тексту, словам и грамматике.'}</p>${active ? '<a class="primary" href="#exam">Продолжить тест</a>' : btn('Начать тест', 'start-exam', `data-kind="lesson" data-id="${l.id}"`)}</section>`;
    } else inner = exercises.render(l);
    return (
      `<div class="lesson-view"><nav class="lesson-path" aria-label="Навигация по уроку"><a class="text-link" href="#chapter/${c.id}">← Глава ${c.id} · ${esc(c.title)}</a><span>Урок ${l.number} из ${c.lessons.length}</span>${c.lessons[l.number]? `<a class="text-link next-lesson" href="#lesson/${esc(c.lessons[l.number])}">Следующий урок →</a>` : `<a class="text-link next-lesson" href="#chapter/${c.id}?exam">Итоговый тест →</a>`}</nav>` +
      pageHead(
        '',
        l.title,
        B.courseId === 'bayna' ? 'Стр. ' + l.page + (l.sourceLesson?' · Урок ' + l.sourceLesson + ' в учебнике':'') : ''
      ) +
      `<nav class="tabs learning-tabs" aria-label="Шаги урока" data-tab-count="${links.length}">${links.map(([key, title, image]) => `<a class="pill ${tab === key ? 'active' : ''}" href="#lesson/${esc(l.id)}${key === 'text' ? '' : '?tab=' + key}" ${tab === key ? 'aria-current="page"' : ''}>${icon(image)}<span>${title}</span></a>`).join('')}</nav>
  <div class="reading-pane${tab === 'text' ? ' lesson-reader' : ''}">${returnLink}${inner}${study.stepFooter(l, tab)}</div></div>`
    );
  }

  function rememberView(route) {
    const lines = $$('.reader-line');
    if (!lines.length) return null;
    const top = $('.site-header').getBoundingClientRect().bottom;
    const first = lines.findIndex((line) => line.getBoundingClientRect().bottom > top);
    return {
      lesson: route.id,
      translated: lines.map((line) => !$('.reader-ru', line).hidden),
      unmarked: $('#hideHarakat').checked,
      first,
      offset: first >= 0 ? lines[first].getBoundingClientRect().top : 0,
      scroll: scrollY,
    };
  }
  function restoreView(place, route) {
    if (!place || route.id !== place.lesson || !$('.interactive-reader')) return;
    const lines = $$('.reader-line');
    lines.forEach((line, i) => {
      if (place.translated[i] !== !$('.reader-ru', line).hidden)
        study.showSentence(line, place.translated[i]);
    });
    study.syncTranslationButton();
    if (place.unmarked) $('#hideHarakat').click();
    if (place.scroll > 0) {
      const line = lines[place.first];
      window.scrollTo({
        top: line ? line.getBoundingClientRect().top + scrollY - place.offset : place.scroll,
        behavior: 'instant',
      });
      if (line) line.querySelector('.line-translation')?.focus({ preventScroll: true });
    }
  }
  function positionReview(route) {
    const inContext =
      $('.reader-line.review-target') ||
      ($('.review-return') && $('.embedded-rule-title'));
    if (!inContext) return;
    requestAnimationFrame(() => {
      if (!inContext.isConnected) return;
      const back = $('.review-return');
      if (back && inContext.matches('.reader-line')) inContext.prepend(back);
      const target = back || inContext;
      if (!back) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      inContext.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
  }

  function mountLesson({ root, on, signal }) {
    study.bindLesson(on);
    signal.addEventListener('abort', study.closeTooltip, { once: true });
    if ($('#hideHarakat')) {
      on($('#hideHarakat'), 'change', ({ target }) => {
        for (const row of $$('.reader-ar, .reader-speaker')) {
          const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            node.originalArabic ??= node.data;
            node.data = target.checked
              ? node.originalArabic.replace(/[\u064b-\u065f\u0670]/g, '')
              : node.originalArabic;
          }
        }
        study.closeTooltip();
      });
    }
    if ($('.exercise-stage')) on(root, 'click', exercises.handleClick);

  }

  const lessonPage = {
    title: (route) => B.vocabularyLessons?.find(l=>l.id===route.id)?.title || 'Урок ' + route.id,
    section: 'home',
    view: lesson,
    mount: mountLesson,
    transition: '.reading-pane',
    focus: '.learning-tabs [aria-current="page"]',
    capture: rememberView,
    restore: restoreView,
    position: positionReview,
    actions: {
      'mark-read': (t) => {
        E.markRead(t.dataset.id);
        t.textContent = 'Урок прочитан ✓';
        toast('Урок и сегодняшняя активность сохранены');
      },
    },
  };
  return {
    home: {
      title: 'Учебник',
      view: study.hub,
      mount({ signal }) {
        lookup.setup();
        signal.addEventListener('abort', lookup.dispose, { once: true });
      },
      position(route) {
        if (!route.params.has('chapters')) return;
        const title = $('#chapterListTitle');
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'start', behavior: 'instant' });
      },
    },
    chapter: {
      title: (route) => 'Глава ' + route.id,
      section: 'home',
      view: chapter,
      position(route) {
        if (!route.params.has('exam')) return;
        const final = $('#chapterFinal');
        if (final)
          requestAnimationFrame(() => {
            if (final.isConnected) final.scrollIntoView({ block: 'start' });
          });
      },
    },
    lesson: lessonPage,
    rule: {
      ...lessonPage,
      title: (route) => 'Правило ' + route.id,
      view(route) {
        route.params.set('tab', 'rule');
        return lesson(route);
      },
    },
    writing: { title: route => 'Глава ' + route.id, section: 'home', view: chapter },
  };
};

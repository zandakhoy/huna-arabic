(function () {
  'use strict';
  const requested = new URLSearchParams(location.search).get('course');
  const selected = ['bayna','huna1'].includes(requested) ? requested : 'huna';
  const catalog = [
    {id: 'huna1', title: 'Хуна Арабия · том 1', description: 'Все 8 глав · 27 диалогов', ar: 'هنا العربية'},
    {id: 'huna', title: 'Хуна Арабия · том 2', description: 'Главы 9–16', ar: 'هنا العربية'},
    {id: 'bayna', title: 'Байна ядайк · том 2', description: 'Темы 1–8 с текстами · словарь 1–16', ar: 'العربية بين يديك'},
  ];
  function href(id) {
    const url = new URL(location.href);
    if (id !== 'huna') url.searchParams.set('course', id);
    else url.searchParams.delete('course');
    url.hash = 'home';
    return url.href;
  }
  window.Courses = {selected, catalog, href};
  if (window.BAYNA_EXTENSION) {
    const course = window.BAYNA_COURSE, extra = window.BAYNA_EXTENSION;
    course.book.chapters.push(...extra.chapters);
    course.book.lessons.push(...extra.lessons);
    course.book.words.push(...extra.words);
    course.book.vocabularyLessons = extra.vocabularyLessons;
    course.book.volume = 2;
    const source = window.BAYNA_SOURCE;
    if(source){
      course.book.sourceRules=source.rules;
      for (const lesson of course.book.lessons) {
        lesson.sourcePdfPage ??= lesson.page + 28;
        const exercise=source.exercises[lesson.id];
        if(exercise) lesson.exercises.unshift(exercise);
        const lexical=source.lexical?.[lesson.id];
        if(lexical) {
          const firstLater=exercise?1:lesson.exercises.findIndex(x=>x.page>lexical.page);
          lesson.exercises.splice(firstLater<0?lesson.exercises.length:firstLater,0,lexical);
        }
        const grammar=source.grammar?.[lesson.id];
        if(grammar) lesson.exercises.push(grammar);
      }
      course.book.papers=source.papers;
      for(const paper of source.papers){
        for(const q of [...paper.questions,...paper.selfReview]){
          if(q.passage!=null)[q.context,q.contextRu]=source.passages[q.passage];
        }
      }
    }
    course.book.scopeDescription = course.book.lessons.length+' урока с текстами и правилами · темы 1–8. Словарь тем 1–16 и дополнительных текстов';
    course.book.subtitle = course.book.scopeDescription;
    course.practice.push(...extra.practice);
    Object.assign(course.reading, extra.reading);
    Object.assign(course.glosses.lessons, extra.glosses);
  }
  if (selected !== 'huna') {
    const course = selected === 'huna1' ? window.HUNA1_COURSE : window.BAYNA_COURSE;
    if (!course) throw new Error('Не удалось загрузить материалы «Байна ядайк».');
    window.BOOK = course.book;
    window.PRACTICE = course.practice;
    window.READING = course.reading;
    window.READING_GLOSSES = course.glosses;
  } else {
    Object.assign(window.BOOK, {
      courseId: 'huna', courseName: 'Хуна Арабия', courseTitle: 'Хуна Арабия · том 2',
      scopeDescription: 'Главы с 9 по 16',
    });
  }
  for (const chapter of window.BOOK.chapters) {
    chapter.ar = chapter.ar.normalize('NFC').replace(/[\u0610-\u061a\u064b-\u0652\u0656-\u065f\u0670]/g, '');
  }
  const choice = document.getElementById('courseSelect');
  if (choice) {
    for (const item of catalog) {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = item.title;
      option.selected = item.id === selected;
      choice.append(option);
    }
    choice.addEventListener('change', () => {
      window.Engine?.save();
      location.assign(href(choice.value));
    });
  }
})();

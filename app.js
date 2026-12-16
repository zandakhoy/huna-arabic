(function () {
  'use strict';

  const B = window.BOOK,
    E = window.Engine,
    main = document.querySelector('main');
  const $ = (s, r = document) => r.querySelector(s),
    $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );

  const paths = {
    home: 'M3 10 12 3l9 7M5 9v12h14V9M9 21v-8h6v8',
    book: 'M12 5c-3-3-7-3-10-2v16c4-1 7 0 10 2m0-16c3-3 7-3 10-2v16c-4-1-7 0-10 2V5',
    words: 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h4',
    cards: 'M4 7h14v14H4zM8 3h14v14',
    exam: 'M8 4h8v4H8zM6 6H4v16h16V6h-2M8 12h8M8 16h5',
    errors: 'm12 3 10 18H2L12 3zm0 6v5m0 3v.1',
    chart: 'M4 20V4m0 16h17M8 16v-4m5 4V8m5 8v-7',
    settings:
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0-6v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0-6v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    heart: 'M12 21S2 14 2 7a5 5 0 0 1 10-1A5 5 0 0 1 22 7c0 7-10 14-10 14',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v5l4 2',
    leaf: 'M20 3C10 2 3 6 3 13a7 7 0 0 0 7 7c7 0 9-7 10-17M4 21l11-12',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6',
    refresh: 'M20 7v5h-5M4 17v-5h5m-4-4a8 8 0 0 1 14-2l1 6M4 12l1 6a8 8 0 0 0 14-2',
    check: 'm5 12 4 4L19 6',
    download: 'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',
    moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11',
    smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 14c2 3 6 3 8 0M8 9v.1m8-.1v.1',
    flag: 'M5 22V3m0 1c5-3 9 3 15 0v10c-6 3-10-3-15 0',
    pen: 'm4 16 12-12 4 4L8 20l-5 1 1-5m10-10 4 4',
    bookmark: 'M6 4h12v17l-6-4-6 4V4',
    close: 'm6 6 12 12M18 6 6 18',
    chevron: 'm9 6 6 6-6 6',
  };

  Object.assign(paths, {
    home: 'M3 10.2 12 3l9 7.2V19a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
    cards: 'M6 7h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM7 3h10M8 12h8m-8 4h4',
    words: 'M6 3H20v18H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-3 15a3 3 0 0 1 3-3h14M9 7h6m-6 4h4',
    errors: 'M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6M12 8v5m0 3v.2',
    book: 'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
    flag: 'M4 20V4h5a3 3 0 0 1 3 3v13M20 20V4h-5a3 3 0 0 0-3 3v13M2 20h20',
    upload: 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5',
    adjust:
      'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    text: 'M4 5h16M4 10h16M4 15h16M10 20h10',
    box: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  });
  const icon = (n) =>
    `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n] || paths.book}"/></svg>`;

  let toastTimer, modalOrigin;
  function toast(s) {
    $('#toast').textContent = s;
    $('#toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3500);
  }

  function saveNotice() {
    const saved = E.save(),
      notice = $('#preferenceStatus');
    if (!saved)
      toast(E.storageMessage || 'Не удалось сохранить изменения. Скачай резервную копию в настройках.');
    if (notice) {
      notice.classList.toggle('failed', !saved);
      notice.innerHTML = saved ? icon('check') + 'Сохранено в этом браузере' : 'Настройки не сохранены';
    }
    return saved;
  }
  function scrollMode() {
    return E.state.prefs.motion && !reducedMotion.matches ? 'smooth' : 'auto';
  }
  function bar(value) {
    return `<div class="bar" role="progressbar" aria-label="Прогресс" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100"><span style="width:${value}%"></span></div>`;
  }

  function pageHead(_kicker, title, desc) {
    return `<div class="page-head"><h1>${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}</div>`;
  }

  function empty(title, body, action = '') {
    return `<div class="empty"><h3>${title}</h3><p class="small">${body}</p>${action}</div>`;
  }

  function btn(label, action, attrs = '', cls = 'primary') {
    return `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
  }
  function nativeTable(rows, direction = 'ltr') {
    const cell = text => /\p{Script=Arabic}/u.test(text) && !/\p{Script=Cyrillic}/u.test(text)
      ? 'class="ar" lang="ar" dir="rtl"' : 'dir="auto"';
    return `<div class="table-wrap" role="region" aria-label="Таблица правила" tabindex="0"><table class="native-table" dir="${direction}"><thead><tr>${rows[0].map((t) => `<th scope="col" ${cell(t)}>${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows
      .slice(1)
      .map(
        (row) =>
          `<tr>${row.map((t) => `<td ${cell(t)}>${esc(t)}</td>`).join('')}</tr>`
      )
      .join('')}</tbody></table></div>`;
  }
  function notFound() {
    return empty(
      'Страница не найдена',
      'Вернись к книге и выбери урок.',
      '<a class="primary" href="#home">На главную</a>'
    );
  }

  function markArabic(root) {
    root.querySelectorAll('.ar,[dir="rtl"]').forEach((el) => {
      if (
        !el.hasAttribute('lang') &&
        /[\u0621-\u064a]/.test(el.textContent) &&
        !/[А-Яа-яЁё]/.test(el.textContent)
      )
        el.lang = 'ar';
    });
  }
  function download(name, text, type = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], { type })),
      a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function modal(html, variant = '', origin = document.activeElement) {
    const dialog = $('#modal'),
      content = $('#modalContent');
    modalOrigin = origin;
    dialog.classList.toggle('word-card-modal', variant === 'word');
    $('#closeModal').innerHTML = variant === 'word' ? icon('close') : 'Закрыть';
    content.innerHTML = html;
    let title = content.querySelector('h1,h2,h3');
    if (!title) {
      title = document.createElement('h2');
      title.className = 'sr-only';
      title.textContent = 'Подробности';
      content.prepend(title);
    }
    title.id = 'modalTitle';
    markArabic(content);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    content.scrollTop = 0;
    if (variant === 'word') {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
  }

  const menu = [
    ['home', 'book', 'Учебник'],
    ['words', 'words', 'Словарь'],
    ['train', 'cards', 'Повторение'],
    ['exams', 'exam', 'Тесты'],
    ['mistakes', 'errors', 'Ошибки'],
  ];
  $('#navigation').innerHTML = menu
    .map(([key, image, label]) => `<a href="#${key}">${icon(image)}<span>${label}</span></a>`)
    .join('');

  function nav(section) {
    const links = [$('#settingsLink'), ...$$('#navigation a')];
    for (const link of links) {
      const active = link.hash === '#' + section;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const link = $('#navigation [href="#mistakes"]');
    const errors = Object.values(E.state.mistakes).filter((item) => !item.resolved).length;
    let badge = $('.count', link);
    if (!errors) {
      badge?.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'count';
      link.append(badge);
    }
    badge.textContent = errors;
  }

  function warning() {
    return E.storageError
      ? '<div class="warning" role="alert">' +
          esc(E.storageMessage) +
          ' <a href="#settings">Открыть настройки и резервные копии</a></div>'
      : '';
  }
  function shell(section) {
    window.AnswerKit.clearStatus();
    if ($('#modal').open) $('#modal').close();
    nav(section);
    toggleMenu(false);
    closePicker();
  }
  function go(hash) {
    router.go(hash);
  }
  const common = {
    B,
    E,
    $,
    $$,
    esc,
    icon,
    btn,
    pageHead,
    notFound,
    empty,
    modal,
    toast,
    go,
    scrollMode,
    saveNotice,
    download,
  };
  const practice = window.createPractice({ esc, bar, pageHead, btn, toast, go });
  const vocabulary = window.createVocabulary({ ...common, practice });
  const { lookup, lessonVocabulary, openReadingCard } = vocabulary;
  const study = window.createStudy({
    B,
    E,
    esc,
    nativeTable,
    saveNotice,
    go,
    icon,
    lookup,
    openReadingCard,
  });
  const exercises = window.createExercises({ B, E, esc });
  const lessons = window.createCoursePages({
    ...common,
    study,
    lookup,
    lessonVocabulary,
    exercises,
  });
  const assessment = window.createAssessmentPages({ ...common, practice, animate: animatePage });
  const settings = window.createSettingsPage({ ...common, study });
  const router = window.createPageRouter({
    root: main,
    courseTitle: B.courseTitle,
    shell,
    warning,
    markArabic,
    animate: animatePage,
    transition: transitionStudyPage,
    aliases: { course: '#home?chapters=1', book: '#home?chapters=1', progress: '#home?chapters=1' },
    pages: { ...lessons, ...assessment.pages, words: vocabulary.dictionary, settings: settings.page },
    fallback: { title: 'Страница не найдена', view: notFound },
  });

  // Shared commands are reachable in multiple sections or in the dialog.
  const shared = {
    'word-detail': (button) => vocabulary.wordDetail(button.dataset.id),
    'save-reader-word': vocabulary.toggleSavedWord,
    'phrase-word': vocabulary.openPhraseWord,
    'phrase-back': vocabulary.returnToPhrase,
    'start-exam': (button) => assessment.startExam(button.dataset.kind, button.dataset.id),
    'force-exam': (button) => {
      $('#modal').close();
      assessment.startExam(button.dataset.kind, button.dataset.id, true);
    },
    'close-modal': () => $('#modal').close(),
  };
  document.addEventListener('click', (event) => {
    if (event.target.closest('a.skip')) {
      event.preventDefault();
      main.focus();
      main.scrollIntoView();
      return;
    }
    const button = event.target.closest('[data-action]');
    if (button && !button.disabled && Object.hasOwn(shared, button.dataset.action)) {
      shared[button.dataset.action](button);
    }
  });

  function toggleMenu(open) {
    if (open) coursePicker.open = false;
    $('#sidebar').classList.toggle('open', open);
    $('#menuShade').hidden = !open;
    $('#menuToggle').setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
    $('#menuToggle').setAttribute('aria-expanded', String(open));
    if (open) ($('#navigation [aria-current]') || $('#navigation a'))?.focus({ preventScroll: true });
  }
  // Use native selection on narrow screens. Larger screens also have room for
  // the scope of each book, which differs between reading and vocabulary.
  const coursePicker = document.createElement('details');
  coursePicker.className = 'course-picker';
  coursePicker.innerHTML = `<summary aria-label="Выбрать учебник. Сейчас ${esc(B.courseTitle)}">${esc(B.courseTitle)}</summary>
  <div class="book-list">${window.Courses.catalog
    .map(
      (item, n) => `
    <a href="${esc(window.Courses.href(item.id))}" ${item.id === B.courseId ? 'aria-current="true"' : ''}>
      <span class="book-spine">${icon('book')}</span>
      <span><strong>${esc(item.title)}</strong><small>${esc(item.description)}</small></span>
      ${item.id === B.courseId ? icon('check') : ''}
    </a>`
    )
    .join('')}</div>`;
  $('.course-choice').after(coursePicker);
  const closePicker = () => {
    coursePicker.open = false;
  };
  coursePicker.addEventListener('toggle', () => {
    if (coursePicker.open) toggleMenu(false);
  });
  coursePicker.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      if (event.target.closest('[aria-current]')) event.preventDefault();
      closePicker();
      coursePicker.querySelector('summary').focus({ preventScroll: true });
    }
  });
  coursePicker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closePicker();
      coursePicker.querySelector('summary').focus({ preventScroll: true });
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      coursePicker.open = true;
      const links = $$('a', coursePicker),
        index = links.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? links.length - 1 : index - 1;
      links[(next + links.length) % links.length].focus({ preventScroll: true });
    }
  });
  for (const name of ['focusin', 'pointerdown'])
    document.addEventListener(name, (event) => {
      if (coursePicker.open && !coursePicker.contains(event.target)) closePicker();
    });
  matchMedia('(max-width:760px)').addEventListener('change', closePicker);
  matchMedia('(max-width:1110px)').addEventListener('change', () => toggleMenu(false));
  $('#navigation').addEventListener('click', (e) => {
    if (e.target.closest('a') && $('#sidebar').classList.contains('open')) {
      toggleMenu(false);
      $('#menuToggle').focus({ preventScroll: true });
    }
  });
  document.addEventListener('focusin', (event) => {
    if ($('#sidebar').classList.contains('open') && !event.target.closest('#sidebar,#menuToggle'))
      toggleMenu(false);
  });
  $('#menuToggle').addEventListener('click', () => toggleMenu(!$('#sidebar').classList.contains('open')));
  document.addEventListener('keydown', (event) => {
    const dialog = $('#modal');
    if (event.key === 'Tab' && dialog.open) {
      const controls = [
        ...dialog.querySelectorAll(
          'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]'
        ),
      ].filter((el) => el.getClientRects().length);
      const first = controls[0],
        last = controls[controls.length - 1];
      if (
        first &&
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        first &&
        !event.shiftKey &&
        (document.activeElement === last || document.activeElement === dialog)
      ) {
        event.preventDefault();
        first.focus();
      }
    }
    if (event.key === 'Escape' && $('#sidebar').classList.contains('open')) {
      toggleMenu(false);
      $('#menuToggle').focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if ($('#sidebar').classList.contains('open') && !event.target.closest('#sidebar, #menuToggle'))
      toggleMenu(false);
  });

  $('#themeToggle').addEventListener('click', settings.toggleTheme);
  $('#closeModal').addEventListener('click', () => $('#modal').close());
  $('#modal').addEventListener('close', () => {
    if ($('#modal').open) return;
    vocabulary.closeCard();
    const active = document.activeElement;
    if (
      modalOrigin?.isConnected &&
      (active === document.body || active === $('#modal') || $('#modal').contains(active))
    )
      modalOrigin.focus({ preventScroll: true });
  });

  $('#modal').addEventListener('click', (ev) => {
    if (ev.target === $('#modal')) {
      const r = $('#modal').getBoundingClientRect();
      if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom)
        $('#modal').close();
    }
  });

  window.addEventListener('storage', (ev) => {
    if (ev.key === E.storageKey)
      toast('Прогресс изменился в другой вкладке. Обнови эту вкладку перед продолжением.');
  });

  let pageMotions = [];
  let pageSwap;
  const studyRoute = /^(home|chapter|lesson)$/;
  function transitionStudyPage(render, previousRoute) {
    const url = location.href;
    pageSwap?.skipTransition();
    const next = (location.hash.slice(1).split(/[/?]/,1)[0] || 'home');
    if (!document.startViewTransition || document.hidden || !studyRoute.test(next) ||
        !studyRoute.test(previousRoute?.name) || previousRoute.name === next ||
        E.state.prefs.motion === false || reducedMotion.matches) {
      render();
      return;
    }

    stopPageMotion();
    main.classList.add('route-snapshot');
    const swap = document.startViewTransition(() => {
      if (location.href === url) render();
    });
    pageSwap = swap;
    swap.ready.catch(() => {});
    function finish() {
      if (pageSwap !== swap) return;
      pageSwap = undefined;
      main.classList.remove('route-snapshot');
    }
    swap.finished.then(finish, finish);
  }
  function stopPageMotion() {
    pageMotions.forEach(animation => animation.cancel());
    pageMotions = [];
  }
  function animatePage(selector) {
    stopPageMotion();
    if (pageSwap || E.state.prefs.motion === false || reducedMotion.matches) return;
    const panel = selector && main.querySelector(selector);
    const view = panel || main;
    if (!view.animate) return;

    const easing = 'cubic-bezier(.22,.66,.29,1)';
    pageMotions.push(view.animate(
      [
        { opacity: panel ? 0.8 : 0.55, transform: panel ? 'translateY(4px)' : 'translateY(9px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: panel ? 170 : 260, easing }
    ));
    const art = main.querySelector('.desk-illustration img');
    if (art && !location.hash.includes('chapters=1')) {
      pageMotions.push(art.animate(
        [{ clipPath:'inset(0 0 0 5%)', transform:'scale(1.04)' }, { clipPath:'inset(0)', transform:'scale(1)' }],
        {duration:420,easing}
      ));
    }
  }
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      pageSwap?.skipTransition();
      stopPageMotion();
    }
  });

  new ResizeObserver((entries) =>
    document.documentElement.style.setProperty(
      '--header-height',
      Math.ceil(entries[0].target.getBoundingClientRect().height) + 'px'
    )
  ).observe(document.querySelector('.site-header'));
  settings.applyPrefs();
  router.start();
})();

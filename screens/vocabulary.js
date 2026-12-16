'use strict';
window.createVocabulary = function ({
  B,
  E,
  $,
  $$,
  esc,
  icon,
  btn,
  pageHead,
  empty,
  modal,
  toast,
  go,
  download,
  scrollMode,
  saveNotice,
  practice,
}) {
  const vocabularyLessons = [...B.lessons, ...(B.vocabularyLessons || [])];
  let currentWordCard;
  let wordPage = 0;
  let prefixMode = false;
  const lookup = window.createLookup({ B, E, esc, openDetail: showWord, go });
  const verbFields = [
    ['past', 'Прошедшее'],
    ['present', 'Настоящее'],
    ['imperative', 'Повелительное'],
    ['masdar', 'Масдар'],
    ['preposition', 'Управление'],
  ];
  function verbForms(word) {
    if (B.courseId !== 'huna' && word.forms) return { ...word.forms };
    if (word.kind !== 'Глагол' && !word.forms) return null;
    const [main = '', masdar] = (word.ar || word.head || '').split('|').map((value) => value.trim());
    const [past, present, imperative] = main.split(/\s*[–—-]\s*/).filter(Boolean);
    return { ...{ past, present, imperative, masdar }, ...word.forms };
  }
  function pluralForms(word) {
    const values = [word.plural, ...(word.plurals || [])]
      .filter(Boolean)
      .flatMap((value) => value.split(/\s*[/،]\s*/))
      .filter(Boolean);
    return values.filter((value, i) => values.findIndex((other) => E.norm(value) === E.norm(other)) === i);
  }
  function formsHtml(forms) {
    if (!forms) return '';
    const cells = verbFields
      .filter(([key]) => forms[key])
      .map(
        ([key, title]) =>
          '<div><dt>' + title + '</dt><dd><bdi lang="ar" dir="rtl">' + esc(forms[key]) + '</bdi></dd></div>'
      );
    return '<dl class="dictionary-forms">' + cells.join('') + '</dl>';
  }
  function lessonVocabulary(lesson) {
    const sources = new Map();
    for (const row of lesson.analysis || []) {
      if (!sources.has(row.wordId)) sources.set(row.wordId, []);
      sources.get(row.wordId).push(row);
    }
    const nouns = [],
      verbs = [],
      phrases = [];
    for (const word of B.words.filter((item) => item.lesson === lesson.id)) {
      const rows = sources.get(word.id) || [];
      const provided = rows.find((row) => row.forms)?.forms;
      const forms = { ...word.forms, ...provided };
      if (word.kind === 'Глагол' || Object.keys(forms).length) {
        if (!Object.keys(forms).filter((key) => key !== 'preposition').length) {
          const [main, masdar] = word.ar.split('|').map((v) => v.trim());
          const [past, present, imperative] = main.split(/\s*[–—-]\s*/).filter(Boolean);
          Object.assign(forms, { past, present, imperative, masdar });
        }
        verbs.push({ word, forms });
        continue;
      }
      const variant = pluralForms({
        ...word,
        plurals: [...(word.plurals || []), ...rows.map((r) => r.plural)],
      });
      const item = { word, head: rows[0]?.head || word.head, plural: variant.join(' / ') };
      if (!item.plural && /\s/.test(item.head.trim())) phrases.push(item);
      else nouns.push(item);
    }

    function cell(value) {
      return '<td><bdi lang="ar" dir="rtl">' + esc(value || '—') + '</bdi></td>';
    }
    function entry(word, value) {
      return (
        '<td><button class="word-open ar" lang="ar" dir="rtl" data-action="word-detail" data-id="' +
        esc(word.id) +
        '" type="button">' +
        esc(value || word.head) +
        '</button></td>'
      );
    }
    function table(title, cols, rows, cssClass) {
      if (!rows.length) return '';
      return (
        '<section class="lesson-vocab-group"><h3>' +
        title +
        '</h3><div class="table-wrap lesson-vocab-scroll" tabindex="0" role="region" aria-label="' +
        title +
        '"><table class="lesson-vocab-table ' +
        cssClass +
        '"><thead><tr>' +
        cols.map((col) => '<th scope="col">' + col + '</th>').join('') +
        '</tr></thead><tbody>' +
        rows.map((row) => '<tr>' + row + '</tr>').join('') +
        '</tbody></table></div></section>'
      );
    }
    const translation = (word) => '<td class="lesson-vocab-meaning">' + esc(word.ru) + '</td>';
    return (
      '<h2 class="sr-only">Лексика текста</h2><div class="lesson-vocab">' +
      table(
        'Слова',
        ['Ед. число', 'Мн. число', 'Перевод'],
        nouns.map((item) => entry(item.word, item.head) + cell(item.plural) + translation(item.word)),
        'noun-table'
      ) +
      table(
        'Глаголы',
        ['Прошедшее', 'Настоящее', 'Повелительное', 'Масдар', 'Перевод'],
        verbs.map(
          ({ word, forms }) =>
            (forms.past ? entry(word, forms.past) : cell('')) +
            (!forms.past && forms.present ? entry(word, forms.present) : cell(forms.present)) +
            cell(forms.imperative) +
            cell(forms.masdar) +
            translation(word)
        ),
        'verb-table'
      ) +
      table(
        'Выражения',
        ['Арабский', 'Перевод'],
        phrases.map((item) => entry(item.word, item.head) + translation(item.word)),
        'phrase-table'
      ) +
      (lesson.expressions?.length
        ? '<details class="dialogue-expressions"><summary>Выражения из приложений</summary>' +
          lesson.expressions
            .map(
              (t) => '<p class="ar" dir="rtl" lang="ar">' + esc(typeof t === 'string' ? t : t.ar) + '</p>'
            )
            .join('') +
          '</details>'
        : '') +
      '</div>'
    );
  }

  function wordFilters(route) {
    const ch = route.params.get('chapter') || 'all',
      lid = route.params.get('lesson') || 'all';
    return `<div class="lexicon-tools"><input id="wordSearch" aria-label="Поиск по словарю" dir="auto" placeholder="Слово или перевод…" value="${esc(route.params.get('q') || '')}"><select id="wordChapter" aria-label="Глава словаря"><option value="all">Вся книга</option>${B.chapters.map((c) => `<option value="${c.id}" ${ch === String(c.id) ? 'selected' : ''}>${esc(c.id)}. ${esc(c.title)}</option>`).join('')}${B.words.some((w) => w.chapter === 0) ? `<option value="0" ${ch === '0' ? 'selected' : ''}>Дополнительные слова</option>` : ''}</select><select id="wordLesson" aria-label="Урок словаря"><option value="all">Все уроки главы</option>${vocabularyLessons
      .filter((l) => ch === 'all' || l.chapter === +ch)
      .map((l) => `<option value="${esc(l.id)}" ${lid === l.id ? 'selected' : ''}>${esc(l.id)} · ${esc(l.title)}</option>`)
      .join('')}</select><select id="wordSort" aria-label="Сортировка слов">${[
      ['book', 'По порядку книги'],
      ['ar', 'По арабскому алфавиту'],
      ['ru', 'По переводу'],
      ['plural', 'Сначала с множественным'],
      ['new', 'Сначала незакреплённые'],
    ]
      .map(
        ([v, t]) => `<option value="${v}" ${route.params.get('sort') === v ? 'selected' : ''}>${t}</option>`
      )
      .join('')}</select></div><div class="filter-toggles">${[
      ['onlyPlural', 'plural', 'Множественное'],
      ['onlyFavorite', 'favorite', 'Избранное'],
      ['onlyEnriched', 'enriched', 'С арабским разбором'],
    ]
      .map(
        ([id, param, t]) =>
          `<label><input id="${id}" type="checkbox" ${route.params.has(param) ? 'checked' : ''}>${t}</label>`
      )
      .join(
        ''
      )}<select id="wordKind" aria-label="Тип слова"><option value="all">Все типы</option><option value="verb" ${route.params.get('kind') === 'verb' ? 'selected' : ''}>Глаголы</option><option value="noun" ${route.params.get('kind') === 'noun' ? 'selected' : ''}>Слова и выражения</option></select></div>`;
  }
  function words(route) {
    prefixMode = route.params.has('prefix');
    wordPage = 0;
    return (
      pageHead('', 'Словарь', '') +
      `
      <section class="dictionary-filter panel" aria-label="Фильтры словаря">${wordFilters(route)}</section>
      <div class="row between wrap word-summary"><span class="small muted" id="wordCount"></span><div class="row">${btn('Повторить выборку', 'train-filtered')}${btn('Экспорт TSV', 'export-words', '', 'secondary')}</div></div>
      <div id="wordTable"></div>`
    );
  }
  const searchKeys = new WeakMap();
  const fold = value => window.readingKey(E,value).replace(/ё/g,'е');
  function searchText(w) {
    if(!searchKeys.has(w))searchKeys.set(w,fold([w.ar,w.head,w.plural,...(w.plurals||[]),
      ...Object.values(w.forms||{}),w.ru,...(w.definitions||[]),...(w.antonyms||[]),...(w.examples||[])].join(' ')));
    return searchKeys.get(w);
  }
  function filteredWords() {
    const q = fold($('#wordSearch')?.value || ''),
      ch = $('#wordChapter')?.value || 'all',
      lid = $('#wordLesson')?.value || 'all',
      pl = $('#onlyPlural')?.checked,
      fav = $('#onlyFavorite')?.checked,
      en = $('#onlyEnriched')?.checked,
      kind = $('#wordKind')?.value;
    const prefixResults = prefixMode && q ? lookup.prefixSearch(q) : null;
    const prefix = prefixResults ? new Set(prefixResults.map((w) => w.id)) : null;
    const entries = fav ? [...B.words, ...E.savedReaderWords()] : B.words;
    let ws = entries.filter(
      (w) =>
        (lid === 'all' || w.lesson === lid) &&
        (ch === 'all' || w.chapter === +ch) &&
        (!pl || w.plural) &&
        (!fav || E.state.favorites?.[w.id]) &&
        (!en || w.definitions?.length || w.examples?.length || w.forms) &&
        (!kind || kind === 'all' || (kind === 'verb' ? w.kind === 'Глагол' : w.kind !== 'Глагол')) &&
        (!q ||
          (prefix && w.kind !== 'Из текста'
            ? prefix.has(w.id)
            : searchText(w).includes(q)))
    );
    const sort = $('#wordSort')?.value;
    if (prefix && (!sort || sort === 'book')) {
      const order = new Map(prefixResults.map((word, i) => [word.id, i]));
      return ws.sort((a, b) => order.get(a.id) - order.get(b.id));
    }
    if (!sort || sort === 'book')
      ws.sort(
        (a, b) =>
          (a.chapter || 99) - (b.chapter || 99) ||
          String(a.lesson).localeCompare(String(b.lesson), 'en', { numeric: true })
      );
    if (sort === 'ar') ws.sort((a, b) => E.norm(a.head).localeCompare(E.norm(b.head), 'ar'));
    if (sort === 'ru') ws.sort((a, b) => a.ru.localeCompare(b.ru, 'ru'));
    if (sort === 'plural') ws.sort((a, b) => Number(!!b.plural) - Number(!!a.plural));
    if (sort === 'new')
      ws.sort((a, b) => Number(E.wordStatus(a.id).known) - Number(E.wordStatus(b.id).known));
    return ws;
  }
  function updateWordQuery() {
    const p = new URLSearchParams();
    for (const [id, k] of [
      ['wordChapter', 'chapter'],
      ['wordLesson', 'lesson'],
      ['wordSort', 'sort'],
      ['wordKind', 'kind'],
    ]) {
      const v = $('#' + id)?.value;
      if (v && v !== 'all' && v !== 'book') p.set(k, v);
    }
    const q = $('#wordSearch')?.value;
    if (q) p.set('q', q);
    if (prefixMode) p.set('prefix', '1');
    for (const [id, k] of [
      ['onlyPlural', 'plural'],
      ['onlyFavorite', 'favorite'],
      ['onlyEnriched', 'enriched'],
    ])
      if ($('#' + id)?.checked) p.set(k, '1');
    history.replaceState(null, '', '#words' + (p.size ? '?' + p : ''));
  }
  function renderWordTable() {
    const words = filteredWords(),
      size = 30,
      total = Math.ceil(words.length / size);
    wordPage = Math.min(wordPage, Math.max(0, total - 1));
    $('#wordCount').textContent =
      'Найдено ' + words.length + (total ? '. Страница ' + (wordPage + 1) + ' из ' + total : '');
    if (!words.length) {
      $('#wordTable').innerHTML = empty('Слов не найдено', 'Попробуй изменить запрос или фильтр.');
      return;
    }
    const rows = words
      .slice(wordPage * size, (wordPage + 1) * size)
      .map((word) => {
        const forms = verbForms(word);
        const star = !!E.state.favorites?.[word.id];
        const label = star ? 'Удалить из избранного' : 'Добавить в избранное';
        const plurals = pluralForms(word);
        const location = word.chapter
          ? 'Глава ' + word.chapter + ', урок ' + word.lesson.split('-')[1]
          : word.topic || 'Дополнительные слова';
        const meta = E.wordStatus(word.id).known ? ' <span class="badge mint">Закреплено</span>' : '';
        return (
          '<tr><td><button class="word-open ar" type="button" lang="ar" dir="rtl" data-action="word-detail" data-id="' +
          esc(word.id) +
          '">' +
          esc(forms?.past || word.head) +
          '</button><div class="word-location">' +
          esc(location) +
          '</div></td>' +
          '<td><strong class="word-ru">' +
          esc(word.ru) +
          '</strong>' +
          meta +
          (word.definitions?.length
            ? '<div class="word-mini ar" lang="ar" dir="rtl">' + esc(word.definitions[0]) + '</div>'
            : '') +
          '</td>' +
          '<td class="study-dictionary-forms' +
          (!forms && !plurals.length ? ' no-forms' : '') +
          '">' +
          (forms
            ? formsHtml(forms)
            : plurals.length
              ? '<bdi lang="ar" dir="rtl">' + esc(plurals.join(' / ')) + '</bdi>'
              : '—') +
          '</td>' +
          '<td><button type="button" class="star" data-action="favorite" data-id="' +
          esc(word.id) +
          '" aria-label="' +
          label +
          '" aria-pressed="' +
          star +
          '">' +
          (star ? '★' : '☆') +
          '</button></td></tr>'
        );
      })
      .join('');
    $('#wordTable').innerHTML =
      '<div class="table-wrap study-dictionary-wrap" tabindex="0" role="region" aria-label="Таблица словаря">' +
      '<table class="study-dictionary"><thead><tr><th scope="col">Слово</th><th scope="col">Перевод</th>' +
      '<th scope="col">Множественное число и формы</th><th scope="col">Избранное</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div><div class="pagination">' +
      btn('Назад', 'words-prev', wordPage === 0 ? 'disabled' : '', 'secondary') +
      '<span class="small muted">' +
      (wordPage + 1) +
      ' / ' +
      total +
      '</span>' +
      btn('Дальше', 'words-next', wordPage >= total - 1 ? 'disabled' : '', 'secondary') +
      '</div>';
    // Keep the table relationships when rows turn into a vertical list on phones.
    const table = $('.study-dictionary');
    for (const [selector, role] of [
      ['table', 'table'],
      ['thead,tbody', 'rowgroup'],
      ['tr', 'row'],
      ['th', 'columnheader'],
      ['td', 'cell'],
    ]) {
      if (selector === 'table') table.setAttribute('role', role);
      else table.querySelectorAll(selector).forEach((el) => el.setAttribute('role', role));
    }
  }

  const arabicMarkup = (value, css = 'ar') => `<bdi class="${css}" lang="ar" dir="rtl">${esc(value)}</bdi>`;

  function wordDetail(id) {
    const word = E.word(id);
    if (word) showWord(word);
  }
  function openReadingCard(context, parent = null) {
    const gloss = context.unit.gloss;
    const lesson = B.lessons.find((item) => item.id === context.lesson);
    if (!lesson || !gloss) return;
    const head = context.unit.surface;
    const position = 'reading-' + lesson.id + '-' + context.number + '-' + context.unit.start;
    const savedCards = Object.keys(E.state.readerCards || {}).map(id => E.word(id));
    const sameForm = word => word.lesson === lesson.id && E.norm(word.head, true) === E.norm(head, true);
    const savedHere = savedCards.find(word => sameForm(word) && (word.id === position || word.id.startsWith(position + '-')));
    const similar = savedHere || savedCards.find(word => sameForm(word) && E.norm(word.ru) === E.norm(gloss.value));
    const known = gloss.word && !gloss.word.excludeDrill ? gloss.word : null;
    // The author may refine a gloss or join adjacent words at this offset.
    // An older saved card with its own review history must remain intact.
    let id = position,
      suffix = 0;
    while (E.state.readerCards?.[id]) id = position + '-' + ++suffix;
    const record = {
      head,
      ru: gloss.value,
      lesson: lesson.id,
      chapter: lesson.chapter,
      example: context.text,
    };
    const word = savedHere || known || similar || { id, ...record, ar: head, kind: 'Из текста' };
    showWord(word, context, known || similar ? null : record, parent);
  }

  function openPhraseWord(button) {
    const phrase = currentWordCard?.context;
    const index = Number(button.dataset.part);
    const part = Number.isInteger(index) && phrase?.unit.parts?.[index];
    if (!part?.gloss) return;
    openReadingCard({ ...phrase, unit: part }, { phrase, index });
  }

  function returnToPhrase() {
    const parent = currentWordCard?.parent;
    if (!parent) return;
    openReadingCard(parent.phrase);
    $('#modal .phrase-word[data-part="' + parent.index + '"]')?.focus();
  }

  function showWord(word, context = null, record = null, parent = null) {
    currentWordCard = { word, record, context, parent };
    const saved = Boolean(E.state.favorites?.[word.id]);
    const term = word.head || word.ar;
    const title = word.kind === 'Глагол' && /[|–—]/.test(term) ? verbForms(word)?.past || term : term;
    const forms = formsHtml(verbForms(word));
    const pairs = [
      ['Множественное число', pluralForms(word)],
      ['Противопоставление', word.antonyms || []],
    ]
      .filter(([, values]) => values.length)
      .map(([label, values]) => `<div><dt>${label}</dt><dd>${arabicMarkup(values.join(' / '))}</dd></div>`)
      .join('');
    const contextGloss = context?.unit.gloss;
    const components = context?.unit.parts || [];
    const breakdown = components.length ? `<section class="word-card-section">
      <h3>Слова в выражении</h3><ul class="phrase-parts">${components.map((part, index) => {
        if (!part.gloss?.value) return '';
        return `<li><button type="button" class="phrase-word" data-action="phrase-word" data-part="${index}">
          ${arabicMarkup(part.surface)}<span lang="ru" dir="ltr">${esc(part.gloss.value)}</span>${icon('chevron')}
        </button></li>`;
      }).join('')}</ul></section>` : '';
    const lexical = context ? window.readingGlossCase(word.ru) : word.ru;
    const different = contextGloss && E.norm(contextGloss.value) !== E.norm(lexical);
    const back = parent ? `<div class="word-card-parent">
      <button class="text-link" type="button" data-action="phrase-back">← К выражению</button>
      ${arabicMarkup(parent.phrase.unit.surface)}
    </div>` : '';
    const differentSurface = context && E.norm(context.unit.surface, true) !== E.norm(title, true);
    const passage = context
      ? `<section class="word-card-section word-card-context"><h3>В тексте</h3>
      <p class="ar word-card-line" dir="rtl" lang="ar">${esc(context.text.slice(0, context.unit.start))}<mark>${esc(context.unit.surface)}</mark>${esc(context.text.slice(context.unit.end))}</p>
      <p class="word-card-ru" dir="ltr">${esc(context.ru)}</p></section>`
      : '';
    const definitions = word.definitions || [];
    const primaryExample = word.example || '';
    const sameExample = (value) => context && E.norm(value) === E.norm(context.text);
    const examples = [
      ...new Set([primaryExample, ...(word.examples || [])].filter((line) => line && !sameExample(line))),
    ];
    const exampleMarkup = (example) =>
      `<p lang="ar" class="ar word-card-line" dir="rtl">${esc(example)}</p>`;
    const extendedExamples =
      examples.length > 2
        ? `<details><summary>Ещё примеры (${examples.length - 2})</summary>${examples.slice(2).map(exampleMarkup).join('')}</details>`
        : '';
    const crossLink = B.lessons.some((l) => l.id === word.lesson)
      ? '#lesson/' + word.lesson + '?tab=analysis'
      : word.lesson
        ? '#words?chapter=' + word.chapter + '&lesson=' + word.lesson
        : '';
    const saveButton = word.excludeDrill
      ? ''
      : `<button class="primary save-word" type="button" aria-pressed="${saved}" data-action="save-reader-word">${icon(saved ? 'check' : 'bookmark')}<span>${saved ? 'В списке' : 'Запомнить'}</span></button>`;
    modal(
      `<article class="word-card">
      ${back}<header class="word-card-head">
        ${word.kind && word.kind !== 'Из текста' ? `<span class="word-card-kind">${esc(word.kind)}</span>` : ''}
        <h2 class="ar" dir="rtl" lang="ar">${esc(title)}</h2>
        <p class="word-card-meaning" dir="ltr">${esc(contextGloss?.value || word.ru)}</p>
        ${differentSurface ? `<p class="word-card-surface">Форма в тексте ${arabicMarkup(context.unit.surface)}</p>` : ''}
        ${different ? `<p class="word-card-lexical">Словарное значение · ${esc(lexical)}</p>` : ''}
      </header>
      <div class="word-card-content">
        ${breakdown}
        ${passage}
        ${pairs || forms ? `<section class="word-card-section"><h3>Формы и связи</h3>${pairs ? `<dl class="word-card-facts">${pairs}</dl>` : ''}${forms}</section>` : ''}
        ${definitions.length ? `<section class="word-card-section"><h3>Объяснение на арабском</h3>${definitions.map(exampleMarkup).join('')}</section>` : ''}
        ${examples.length ? `<section class="word-card-section"><h3>Примеры</h3>${examples.slice(0, 2).map(exampleMarkup).join('')}${extendedExamples}</section>` : ''}
        ${
          word.context || word.note || word.sourcePlural
            ? `<div class="word-card-notes">
          ${word.context ? `<p>${esc(word.context)}</p>` : ''}
          ${word.note ? `<p>${esc(word.note)}</p>` : ''}
          ${word.sourcePlural ? `<p>Запись множественного в источнике ${arabicMarkup(word.sourcePlural)}</p>` : ''}
        </div>`
            : ''
        }
      </div>
      <footer class="word-card-actions">
        ${saveButton}
        <a class="secondary" id="wordReviewLink" href="#train?favorite=1" data-action="close-modal" ${saved ? '' : 'hidden'}>Повторить сохранённое</a>
        ${crossLink ? `<a class="text-link word-source-link" href="${esc(crossLink)}" data-action="close-modal">Слова урока</a>` : ''}
        <span class="sr-only" id="wordSavedNotice" role="status"></span>
      </footer>
    </article>`,
      'word',
      context?.anchor
    );
  }

  function toggleSavedWord(button) {
    if (!currentWordCard) return;
    const { word, record } = currentWordCard;
    const previous = E.state.favorites?.[word.id];
    const saving = !previous;
    E.state.favorites ||= {};
    const originalRecord = E.state.readerCards?.[word.id];
    if (saving && record) {
      E.state.readerCards ||= {};
      E.state.readerCards[word.id] = record;
    }
    E.state.favorites[word.id] = saving;
    if (!E.save()) {
      if (previous === undefined) delete E.state.favorites[word.id];
      else E.state.favorites[word.id] = previous;
      if (saving && record) {
        if (originalRecord) E.state.readerCards[word.id] = originalRecord;
        else delete E.state.readerCards[word.id];
      }
      $('#wordSavedNotice').classList.remove('sr-only');
      $('#wordSavedNotice').textContent = E.storageMessage;
      return;
    }
    button.setAttribute('aria-pressed', String(saving));
    button.innerHTML =
      icon(saving ? 'check' : 'bookmark') + '<span>' + (saving ? 'В списке' : 'Запомнить') + '</span>';
    $('#wordReviewLink').hidden = !saving;
    $('#wordSavedNotice').classList.add('sr-only');
    $('#wordSavedNotice').textContent = saving
      ? 'Добавлено в сохранённые слова'
      : 'Удалено из сохранённых слов';
    if ($('#wordTable')) {
      // A favorite can disappear from the filtered list. Refresh after closing,
      // preserving the button for the browser's native focus restoration.
      if (!currentWordCard.refresh) {
        currentWordCard.refresh = true;
        $('#modal').addEventListener('close', () => refreshWordsAfterCard(word.id), { once: true });
      }
    }
  }

  function refreshWordsAfterCard(id) {
    if (!$('#wordTable')) return;
    renderWordTable();
    const opener = $$('.word-open').find((button) => button.dataset.id === id) || $('#wordSearch');
    opener?.focus({ preventScroll: true });
  }

  function filtersChanged() {
    wordPage = 0;
    updateWordQuery();
    renderWordTable();
  }
  function mount({ root, on }) {
    renderWordTable();
    on($('#wordSearch'), 'input', filtersChanged);
    on(root, 'change', ({ target }) => {
      if (target.id === 'wordChapter') {
        $('#wordLesson').innerHTML =
          '<option value="all">Все уроки главы</option>' +
          vocabularyLessons
            .filter((l) => target.value === 'all' || l.chapter === +target.value)
            .map(
              (l) => '<option value="' + esc(l.id) + '">' + esc(l.id) + ' · ' + esc(l.title) + '</option>'
            )
            .join('');
      }
      if (target.closest('.dictionary-filter')) filtersChanged();
    });
  }

  function toggleFavorite(button) {
    const { id } = button.dataset,
      state = E.state;
    state.favorites ||= {};
    const before = state.favorites[id];
    state.favorites[id] = !before;
    if (!saveNotice()) {
      if (before === undefined) delete state.favorites[id];
      else state.favorites[id] = before;
      return;
    }
    renderWordTable();
    const next = $$('[data-action="favorite"]').find((el) => el.dataset.id === id);
    (next || $('#wordSearch'))?.focus({ preventScroll: true });
  }
  function changePage(delta) {
    wordPage += delta;
    renderWordTable();
    $('#wordTable').scrollIntoView({ block: 'start', behavior: scrollMode() });
    $('.study-dictionary-wrap')?.focus({ preventScroll: true });
  }
  function repeatSelection() {
    const entries = filteredWords();
    if (!entries.length) return toast('В выборке нет слов');
    practice.fromWords(entries);
  }
  function exportSelection() {
    download(
      'arabic-vocabulary.tsv',
      '\uFEFFАрабский\tПеревод\tМножественное\tОбъяснение\tАнтоним\tПримеры\tУрок\n' +
        filteredWords()
          .map((w) =>
            [
              w.ar,
              w.ru,
              w.plural,
              (w.definitions || []).join(' / '),
              (w.antonyms || []).join(' / '),
              (w.examples || []).join(' / '),
              w.lesson,
            ]
              .map((v) => String(v || '').replace(/[\t\r\n]/g, ' '))
              .join('\t')
          )
          .join('\n'),
      'text/tab-separated-values;charset=utf-8'
    );
  }
  const dictionary = {
    title: 'Словарь',
    view: words,
    mount,
    actions: {
      favorite: toggleFavorite,
      'words-prev': () => changePage(-1),
      'words-next': () => changePage(1),
      'train-filtered': repeatSelection,
      'export-words': exportSelection,
    },
  };
  function closeCard() {
    currentWordCard = null;
  }
  return { dictionary, lookup, lessonVocabulary, openReadingCard, wordDetail, toggleSavedWord, openPhraseWord, returnToPhrase, closeCard };
};

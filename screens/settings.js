'use strict';
window.createSettingsPage = function ({
  B,
  E,
  $,
  esc,
  icon,
  pageHead,
  btn,
  toast,
  saveNotice,
  modal,
  download,
  scrollMode,
  study,
}) {
  let pendingImport = null;
  function applyPrefs() {
    study.applyScale();
    const p = E.state.prefs;
    window.readerTheme.apply(p.theme);
    document.body.classList.toggle('no-motion', !p.motion);
    document.documentElement.style.scrollBehavior = scrollMode();
    const theme = $('#themeToggle');
    theme.innerHTML = icon(p.theme === 'dark' ? 'sun' : 'moon');
    theme.title = p.theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
    theme.setAttribute('aria-label', 'Включить ' + (p.theme === 'dark' ? 'светлую' : 'тёмную') + ' тему');
    if ($('#prefTheme')) $('#prefTheme').checked = p.theme === 'dark';
  }
  function settings(route) {
    const p = E.state.prefs;
    return `<a class="text-link back-setting" href="${esc(route.returnTo)}">← Вернуться</a>
      <div class="settings-title">${pageHead('', 'Настройки и сохранение', '')}
        <p id="preferenceStatus" role="status">${E.storageError ? 'Хранилище недоступно' : 'Изменения сохраняются автоматически'}</p></div>
      <div class="preferences">
        <section class="panel typography-panel"><h2>${icon('adjust')} Чтение</h2>
          ${study.scaleControls(true)}${study.preview()}
          <p class="preference-note">Масштаб действует в текстах, переводах, правилах, словаре и заданиях этой книги.</p>
          <label class="pref-row" for="prefTheme"><span>${icon('moon')} Тёмная тема</span>
            <input type="checkbox" class="toggle" role="switch" id="prefTheme" ${p.theme === 'dark' ? 'checked' : ''}></label>
          <label class="pref-row" for="prefMotion"><span>${icon('refresh')} Плавные переходы</span>
            <input type="checkbox" class="toggle" role="switch" id="prefMotion" ${p.motion ? 'checked' : ''}></label>
          ${window.readingIntro?.controls(p) || ''}
          ${matchMedia('(prefers-reduced-motion: reduce)').matches ? '<p class="preference-note">Движение ограничено в настройках устройства.</p>' : ''}
        </section>
        <div class="data-column"><section class="panel backup-sheet">
          <h2>${icon('box')} Резервная копия</h2><p class="backup-book">${esc(B.courseTitle)}</p>
          <p>В копию входят настройки, ответы, избранное, расписание повторений и черновики только этой книги.</p>
          <div class="backup-actions">${btn(icon('download') + 'Скачать копию', 'export-progress')}${btn(icon('upload') + 'Восстановить', 'import-progress', '', 'secondary')}</div>
          <input type="file" id="importFile" accept="application/json,.json" hidden>
          <p class="preference-note">Перед сменой браузера или очисткой его данных скачай копию каждого курса.</p>
          ${btn('Что сохранено в браузере', 'data-info', '', 'text-link')}
        </section>
        <details class="panel course-info"><summary>Об учебнике и хранении данных</summary>
          <p>${esc(B.scopeDescription)}. Текстов с переводом — ${B.lessons.length}, словарных записей — ${B.words.length}, из них с множественным числом — ${B.words.filter((w) => w.plural).length}.</p>
          <p>В тестах с вариантами проверяется запись с огласовками. Свободные ответы остаются в электронной тетради. Задания с картинками адаптированы в текстовые ситуации.</p>
          <p>Материалы и шрифты доступны без интернета. Запускай «Открыть сайт.cmd» в том же браузере. При открытии index.html напрямую сохранения могут отличаться.</p>
          <a class="text-link" href="#home?chapters=1">Содержание книги</a>
        </details></div>
      </div>`;
  }

  function setTheme(dark) {
    E.state.prefs.theme = dark ? 'dark' : 'light';
    saveNotice();
    applyPrefs();
  }

  async function prepareImport(input, signal) {
    const file = input.files[0];
    if (!file) return;
    pendingImport = null;
    try {
      if (file.size > 15e6) throw Error('Файл слишком большой для резервной копии.');
      const text = await file.text();
      if (signal.aborted) return;
      const data = E.validateBackup(JSON.parse(text));
      pendingImport = data;
      modal(
        `<h2>Восстановить сохранённый прогресс?</h2><p class="small">${esc(B.courseTitle)}. Завершённых тестов — ${data.tests.length}, дней занятий — ${Object.keys(data.daily).length}. Она заменит текущий прогресс в этом браузере. Перед восстановлением можно скачать текущую копию.</p><div class="row wrap">${btn('Скачать текущую копию', 'export-progress', '', 'secondary')}${btn('Восстановить эту копию', 'confirm-import')}</div>`
      );
    } catch (error) {
      if (!signal.aborted) toast('Копия не загружена: ' + error.message);
    } finally {
      input.value = '';
    }
  }

  function confirmImport(button, route, refresh) {
    if (!pendingImport) return;
    try {
      E.replace(pendingImport);
      pendingImport = null;
      $('#modal').close();
      applyPrefs();
      refresh();
      toast('Прогресс восстановлен');
    } catch (error) {
      toast(error.message);
    }
  }
  function mount({ on, signal }) {
    study.bindScale(on);
    window.readingIntro?.bind(on, E.state.prefs, saveNotice);
    on($('#prefTheme'), 'change', ({ target }) => setTheme(target.checked));
    on($('#prefMotion'), 'change', ({ target }) => {
      E.state.prefs.motion = target.checked;
      saveNotice();
      applyPrefs();
    });
    on($('#importFile'), 'change', ({ target }) => prepareImport(target, signal));
    const clear = () => {
      pendingImport = null;
    };
    on($('#modal'), 'close', clear);
    signal.addEventListener('abort', clear, { once: true });
  }

  const page = {
    title: 'Настройки',
    view: settings,
    allowReturn: true,
    mount,
    actions: {
      'export-progress'() {
        download(`arabic-progress-${B.courseId}-${E.dayKey()}.json`, E.exportJSON(), 'application/json');
        toast('Резервная копия подготовлена');
      },
      'import-progress'() {
        $('#importFile').click();
      },
      'confirm-import': confirmImport,
      'data-info'() {
        const s = E.state;
        modal(
          `<h2>Данные в этом браузере</h2><div class="checklist"><div>Прочитано уроков: ${Object.values(s.lessons).filter((l) => l.read).length}</div><div>Завершено тестов: ${s.tests.length}</div><div>Карточек по направлениям: ${Object.keys(s.cards).length}</div><div>Активных дней: ${Object.keys(s.daily).length}</div><div>Сочинений: ${Object.values(s.writing).filter(Boolean).length}</div></div><p class="inline-note">Место хранения: localStorage браузера, ключ ${esc(E.storageKey)}.</p>`
        );
      },
    },
  };
  return { page, applyPrefs, toggleTheme: () => setTheme(E.state.prefs.theme !== 'dark') };
};

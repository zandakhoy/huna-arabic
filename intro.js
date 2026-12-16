/* Optional frontispiece. It runs once at document entry, outside the page router.
   Source: حافظ إبراهيم، اللغة العربية تنعى حظها بين أهلها، ديوان حافظ إبراهيم، ص 253–255.
   https://mc.dlib.nyu.edu/files/books/aub_aco004545/aub_aco004545_lo.pdf#page=69 */
window.readingIntro = (function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 4800;
  let active;

  function controls(prefs) {
    return `<div class="opening-choice">
      <label class="pref-row" for="prefIntro">
        <span><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 9 5 3-5 3Z"/></svg>Заставка при входе</span>
        <input type="checkbox" class="toggle" role="switch" id="prefIntro" ${prefs.intro === false ? '' : 'checked'} aria-describedby="introHelp">
      </label>
      <div class="opening-preview">
        <span id="introHelp">Один раз в новой вкладке</span>
        <button type="button" class="text-link" id="previewIntro" aria-haspopup="dialog">Посмотреть</button>
      </div>
    </div>`;
  }

  function bind(on, prefs, save) {
    const toggle = document.getElementById('prefIntro');
    const preview = document.getElementById('previewIntro');
    on(toggle, 'change', () => {
      prefs.intro = toggle.checked;
      save();
    });
    on(preview, 'click', () => show(prefs, true));
    function help() {
      const still = prefs.motion === false || reduce.matches;
      document.getElementById('introHelp').textContent = still
        ? 'Автопоказ отключён вместе с анимацией'
        : 'Один раз в новой вкладке';
    }
    on(document.getElementById('prefMotion'), 'change', () => queueMicrotask(help));
    on(reduce, 'change', help);
    help();
  }

  // The text stays selectable, including joined Arabic letters and all vowel marks.
  function markup(still) {
    return `<div class="opening-stage">
      <div class="opening-bar">
        <span class="opening-brand"><img width="42" height="42" src="assets/folio.svg" alt=""><span>Huna Arabic</span></span>
        <div class="opening-actions">
          <button type="button" class="opening-skip">
            ${still ? 'Закрыть' : 'Пропустить'}
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
          </button>
          ${still ? '' : `<button type="button" class="opening-pause" title="Пауза" aria-label="Пауза">
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <circle cx="20" cy="20" r="17" opacity=".22"/>
              <circle class="opening-clock" cx="20" cy="20" r="17" pathLength="100" transform="rotate(-90 20 20)"/>
              <path class="opening-hold" d="M17 15v10m6-10v10"/>
              <path class="opening-play" d="m17 14 9 6-9 6Z"/>
            </svg>
          </button>`}
        </div>
      </div>
      <figure class="opening-verse">
        <p class="opening-title" id="openingTitle">От лица арабского языка</p>
        <blockquote id="openingWords">
          <p lang="ar" dir="rtl" class="opening-ar"><span>أَنَا الْبَحْرُ فِي أَحْشَائِهِ</span> <span><em>الدُّرُّ</em> كَامِنٌ</span></p>
          <p lang="ru" dir="ltr" class="opening-ru">Я — море, в чьих глубинах таится жемчуг.</p>
        </blockquote>
        <figcaption id="openingPoet">Хафиз Ибрагим</figcaption>
      </figure>
      <div class="opening-sea" aria-hidden="true">
        <div class="opening-pearl"></div>
        <img class="opening-harbour" src="assets/intro-harbour.svg" alt="">
        <div class="opening-water"></div>
        <svg class="opening-ripples" viewBox="0 0 360 112" fill="none" preserveAspectRatio="none">
          <path d="M110 2h138m-161 6h124m15 0h44M138 14h91M77 21h82m18 0h98M121 29h113M84 37h123m16 0h35M152 45h56M96 53h103m14 0h47M66 64h84m18 0h110M119 76h126M87 90h95m15 0h83m-165 14h92"/>
        </svg>
        <img class="opening-sail" src="assets/intro-sail.svg" alt="">
        <svg class="opening-wave far" viewBox="0 0 1600 180" preserveAspectRatio="none">
          <path d="M0 26 Q180 10 384 62 T850 92 C1127 46 1225 8 1600 39 V190H0Z"/>
          <path d="M0 45 Q220 31 405 78 T870 103 Q1090 51 1420 56T1610 56" fill="none"/>
        </svg>
        <svg class="opening-wave near" viewBox="0 0 1600 180" preserveAspectRatio="none">
          <path d="M0 130 C380 12 627 143 889 111 S1339 47 1600 108 V190H0Z"/>
          <path d="M0 144 C380 26 625 163 891 127 S1339 63 1600 120" fill="none"/>
        </svg>
      </div>
    </div>`;
  }

  function show(prefs, preview = false) {
    const still = reduce.matches || prefs.motion === false;
    if (active || (!preview && (still || prefs.intro === false))) return;
    const dialog = document.createElement('dialog');
    if (!dialog.showModal) return;
    dialog.id = 'readingIntro';
    dialog.autofocus = true;
    dialog.setAttribute('aria-labelledby', 'openingTitle');
    dialog.setAttribute('aria-describedby', 'openingWords openingPoet');
    dialog.className = still ? 'still' : 'running';
    dialog.style.setProperty('--intro-time', duration + 'ms');
    dialog.innerHTML = markup(still);
    document.body.append(dialog);
    if (!getComputedStyle(dialog).getPropertyValue('--intro-ready')) {
      dialog.remove();
      return;
    }
    active = dialog;
    const events = new AbortController();
    const opts = {signal:events.signal};
    let timer;
    function finish() {
      if (active !== dialog) return;
      clearTimeout(timer);
      events.abort();
      active = null;
      dialog.close();
      dialog.remove();
    }
    const pause = dialog.querySelector('.opening-pause');
    function toggle() {
      if (!pause) return;
      const paused = dialog.classList.toggle('paused');
      if (paused) {
        // A late pause should keep the whole quotation legible.
        const exit = dialog.getAnimations().find(a => a.animationName === 'opening-exit');
        if (exit?.currentTime > duration * .85) exit.currentTime = duration * .85;
      }
      const label = paused ? 'Продолжить' : 'Пауза';
      pause.setAttribute('aria-label', label);
      pause.title = label;
      clearTimeout(timer);
      if (!paused) timer = setTimeout(finish, duration + 300);
    }
    function skip() {
      if (still || reduce.matches || !dialog.animate) return finish();
      clearTimeout(timer);
      const fade = dialog.animate([{opacity: getComputedStyle(dialog).opacity},{opacity:0}], {
        duration:150, fill:'forwards', easing:'ease-out'
      });
      fade.onfinish = finish;
      timer = setTimeout(finish, 220);
    }
    dialog.querySelector('.opening-skip').addEventListener('click', skip, opts);
    pause?.addEventListener('click', toggle, opts);
    dialog.addEventListener('keydown', event => {
      if (event.target === dialog && event.key === 'Enter') {
        event.preventDefault();
        skip();
      }
    }, opts);
    dialog.addEventListener('cancel', event => { event.preventDefault(); skip(); }, opts);
    dialog.addEventListener('animationend', event => {
      if (event.target === dialog && event.animationName === 'opening-exit') finish();
    }, opts);
    window.addEventListener('hashchange', finish, opts);
    window.addEventListener('pagehide', finish, opts);
    reduce.addEventListener('change', finish, opts);
    if (!still) timer = setTimeout(finish, duration + 300);
    dialog.showModal();
    dialog.focus({preventScroll:true});
  }

  // A single tab may switch between three books. Only an explicit preview
  // replays the quote. Opening a bookmarked lesson always goes directly to it.
  function start() {
    const url = new URL(location.href);
    const preview = url.searchParams.get('intro') === '1';
    if (preview) {
      url.searchParams.delete('intro');
      try { history.replaceState(history.state, '', url.href); }
      catch { /* Some local file readers prohibit history changes. */ }
    }
    let fresh = false;
    try {
      const key = 'arabic-book.opening.seen';
      fresh = !sessionStorage.getItem(key);
      if (fresh) sessionStorage.setItem(key, '1');
    } catch { /* The book can still open and preview the quote. */ }
    if (url.hash && url.hash !== '#home') return;
    if (preview || fresh) show(window.readerTheme?.startup || {}, preview);
  }
  start();
  return {controls,bind};
})();


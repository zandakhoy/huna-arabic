/* Run before the header is painted. The engine validates the complete save later.
   Never write to storage here, including when reading an old save fails. */
window.readerTheme = (function () {
  'use strict';
  let timer;
  function apply(theme) {
    const dark = theme === 'dark';
    const changed = document.body.classList.contains('dark') !== dark;
    if (changed && document.querySelector('main:not([aria-busy])')) {
      document.body.classList.add('theme-changing');
      clearTimeout(timer);
      timer = setTimeout(() => document.body.classList.remove('theme-changing'), 240);
    }
    document.body.classList.toggle('dark', dark);
    document.querySelector('meta[name=theme-color]').content =
      getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  }

  const course = new URLSearchParams(location.search).get('course');
  const key =
    course === 'bayna'
      ? 'arabic-book-bayna-v2'
      : course === 'huna1'
        ? 'arabic-book-huna1-v2'
        : 'arabic-book-v2';
  let startup = {};
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const { prefs } = JSON.parse(saved);
      apply(prefs?.theme);
      startup = {motion:prefs?.motion, intro:prefs?.intro};
    }
  } catch {
    startup = {intro:false};
    /* Leave error reporting to the course engine. */
  }

  return { apply, startup };
})();

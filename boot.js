/* Ordered local scripts, selected course only; also supports direct file opening. */
(function () {
  'use strict';
  // On file: the stylesheet can load local fonts, but a CORS preload fails in Chrome.
  if (location.protocol !== 'file:') {
    for (const name of ['Geologica', 'NotoNaskhArabic']) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'font';
      link.type = 'font/woff2';
      link.crossOrigin = 'anonymous';
      link.href = 'assets/fonts/' + name + '.woff2';
      document.head.append(link);
    }
  }
  const requested = new URLSearchParams(location.search).get('course');
  const data = requested === 'bayna' ? ['bayna-data.js', 'bayna-extension.js', 'bayna-lesson-review.js', 'bayna-source.js'] :
    requested === 'huna1' ? ['huna1-data.js'] :
      ['book-data.js', 'practice-data.js', 'native-lessons.js', 'reading-data.js', 'reading-glosses.js'];
  const files = [...data, 'course-loader.js', 'engine.js', 'reading-review.js', 'reading-terms.js', 'reader-lexicon.js',
    'practice-ui.js', 'lookup.js', 'study.js', 'exercise-ui.js',
    'view-router.js', 'screens/course.js', 'screens/vocabulary.js', 'screens/assessment.js',
    'screens/settings.js', 'app.js'];
  const main = document.querySelector('main');
  for (const file of files) {
    const link = document.createElement('link');
    link.rel = 'preload'; link.as = 'script'; link.href = file;
    document.head.append(link);
  }
  async function start() {
    for (const file of files) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = file; script.onload = resolve;
      script.onerror = () => reject(new Error(file));
      document.body.append(script);
    });
    main.removeAttribute('aria-busy');
  }
  start().catch(() => {
    const title = document.createElement('h1'), copy = document.createElement('p'), retry = document.createElement('button');
    title.textContent = 'Не удалось открыть учебник';
    copy.textContent = 'Проверь, что файлы сайта находятся в одной папке, и попробуй снова.';
    retry.type = 'button'; retry.className = 'primary'; retry.textContent = 'Попробовать снова';
    retry.addEventListener('click', () => location.reload());
    main.replaceChildren(title, copy, retry); main.removeAttribute('aria-busy');
  });
})();

'use strict';
/* Classic scripts also work when the book is opened from a local folder.
   A page supplies title, view(route), and optionally mount({root,route,on,signal}).
   Listeners registered through on() belong only to that instance of the page. */
window.createPageRouter = function ({
  root,
  pages,
  fallback,
  courseTitle,
  shell,
  warning,
  markArabic,
  animate,
  transition,
  aliases = {},
}) {
  const registry = new Map(Object.entries(pages));
  let current;
  let lifetime;

  function readRoute() {
    const requested = location.hash.slice(1);
    if (Object.hasOwn(aliases, requested)) history.replaceState(history.state, '', aliases[requested]);
    const [path, query] = (location.hash.slice(1) || 'home').split('?');
    const [name, id = ''] = path.split('/');
    return { name, id, params: new URLSearchParams(query) };
  }

  function go(hash) {
    if (location.hash === hash) refresh();
    else location.hash = hash;
  }

  // Only this function replaces the contents of main. Rechecking an answer
  // uses the same path as navigation, without resetting focus or scroll.
  function refresh() {
    lifetime?.abort();
    lifetime = new AbortController();
    const { signal } = lifetime;
    const on = (target, type, listener, options) =>
      target.addEventListener(type, listener, { ...options, signal });
    const { page, route } = current;
    root.dataset.view = route.name;
    const body = page.view(route);
    root.innerHTML = warning() + body;
    shell(page.section || route.name);
    document.title =
      (typeof page.title === 'function' ? page.title(route) : page.title) + ' · ' + courseTitle + ' | Huna Arabic';
    if (page.actions) {
      // Some actions, such as confirming an import, live in the shared dialog.
      on(document, 'click', (event) => {
        const button = event.target.closest('[data-action]');
        if (!button || button.disabled || !Object.hasOwn(page.actions, button.dataset.action)) return;
        page.actions[button.dataset.action](button, route, refresh);
      });
    }
    page.mount?.({ root, route, on, signal, refresh });
    markArabic(root);
  }

  function navigate(event) {
    const previous = current;
    const route = readRoute();
    const page = registry.get(route.name) || fallback;
    // The URL may have been replaced in place by a filter or exercise.
    const from = event ? new URL(event.oldURL).hash || '#home' : '#home';
    if (page.allowReturn) {
      route.returnTo = previous?.page === page ? previous.route.returnTo : from;
      route.snapshot =
        previous?.page === page ? previous.route.snapshot : previous?.page.capture?.(previous.route);
    }
    const returning = previous?.route.returnTo === (location.hash || '#home');
    const same = previous?.page === page && previous.route.id === route.id;
    current = { page, route };
    refresh();

    if (event) {
      const target =
        (same && page.focus && root.querySelector(page.focus)) || root.querySelector('h1') || root;
      if (target.tagName !== 'A') target.tabIndex = -1;
      target.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (returning && previous.route.snapshot && page.restore) {
      page.restore(previous.route.snapshot, route);
    } else {
      page.position?.(route);
    }
    animate(same && page.transition);
  }

  function start() {
    window.addEventListener('hashchange', event => {
      if (transition) transition(() => navigate(event), current?.route);
      else navigate(event);
    });
    navigate();
  }
  return { start, go, refresh };
};

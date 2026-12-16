window.createLookup = function ({B, E, esc, openDetail, go}) {
  const fold = value => (window.readingKey ? window.readingKey(E,value) : E.norm(value)).replace(/ё/g, 'е').trim();
  const index = B.words.map(word => {
    const arabic = [word.head, word.plural, ...(word.plurals||[]), ...Object.values(word.forms || {})].filter(Boolean)
      .flatMap(term => term.split(/\s*[|/–—-]\s*/)).map(fold);
    const russian = word.ru.split(/\s*[;/,]\s*/).map(fold);
    const unmarked = arabic.filter(term => term.startsWith('ال') && term.length > 3).map(term => term.slice(2));
    const primary = [fold(word.ru), arabic[0]].filter(Boolean);
    return {word, primary, terms:[...new Set([...primary,...russian,...arabic,...unmarked].filter(Boolean))]};
  });

  function prefixSearch(raw) {
    const query = fold(raw);
    if (!query) return [];
    const seen = new Set();
    return index.flatMap(entry => {
      const match = entry.terms.find(term => term.startsWith(query));
      if (!match) return [];
      const score = entry.terms.includes(query) ? 0 : entry.primary.some(term => term.startsWith(query)) ? 1 : 2;
      return [{word:entry.word, score}];
    }).sort((a,b) => a.score - b.score || a.word.ru.localeCompare(b.word.ru, 'ru'))
      .map(item => item.word).filter(word => {
        const key = fold(word.ru)+'|'+fold(word.head);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  function markup() {
    return '<div class="home-lookup"><form id="homeLookup" role="search">' +
      '<label class="sr-only" for="homeLookupInput">Поиск по словарю</label><div class="lookup-controls">' +
      '<input id="homeLookupInput" placeholder="Поиск по словарю" autocomplete="off" dir="auto" ' +
      'role="combobox" aria-controls="lookupResults" aria-autocomplete="list" aria-expanded="false">' +
      '<button class="search-submit" type="submit" aria-label="Найти"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg></button></div>' +
      '<div class="lookup-popup" hidden><div id="lookupResults" role="listbox" aria-label="Найденные слова"></div>' +
      '<p class="lookup-status" aria-live="polite"></p></div></form></div>';
  }

  let lookupListeners = new AbortController();
  function dispose() {
    lookupListeners.abort();
    lookupListeners = new AbortController();
  }

  function setup() {
    const form = document.querySelector('#homeLookup');
    if (!form) return;
    const input = form.querySelector('input');
    const popup = form.querySelector('.lookup-popup');
    const options = form.querySelector('[role=listbox]');
    const status = form.querySelector('.lookup-status');
    let shown = [];
    let selected = -1;

    function select(index) {
      selected = index;
      for (const [i, element] of [...options.children].entries()) element.setAttribute('aria-selected', String(i === index));
      if (index >= 0) {
        input.setAttribute('aria-activedescendant', 'lookup-option-' + index);
        options.children[index].scrollIntoView({block:'nearest'});
      } else input.removeAttribute('aria-activedescendant');
    }
    function close() {
      popup.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      select(-1);
    }
    function update() {
      if (!input.value.trim()) return close();
      const matches = prefixSearch(input.value);
      shown = matches.slice(0, 10);
      options.replaceChildren(...shown.map((w, index) => {
        const row=document.createElement('div'), label=document.createElement('span'), ar=document.createElement('bdi');
        row.className='lookup-option'; row.id='lookup-option-'+index; row.dataset.lookupIndex=index;
        row.setAttribute('role','option'); row.setAttribute('aria-selected','false');
        label.dir='ltr'; label.textContent=w.ru;
        ar.lang='ar'; ar.dir='rtl'; ar.textContent=w.head;
        row.append(label,ar);
        return row;
      }));
      status.textContent = matches.length > 10 ? 'Показано 10 из ' + matches.length : matches.length ? '' : 'Совпадений по началу слова нет';
      status.hidden = !status.textContent;
      popup.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      select(-1);
    }
    function open(index) {
      const word = shown[index];
      if (!word) return;
      close();
      openDetail(word);
    }
    input.addEventListener('input', event => { if (!event.isComposing) update(); });
    input.addEventListener('compositionend', update);
    input.addEventListener('focus', update);
    form.addEventListener('focusout', event => {
      if (event.relatedTarget && !form.contains(event.relatedTarget)) close();
    });
    options.addEventListener('mousedown', event => {
      if (event.target.closest('[data-lookup-index]')) event.preventDefault();
    });
    document.addEventListener('pointerdown', event => {
      if (!form.contains(event.target)) close();
    }, {signal: lookupListeners.signal});
    options.addEventListener('click', event => {
      const option = event.target.closest('[data-lookup-index]');
      if (option) open(Number(option.dataset.lookupIndex));
    });
    input.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') { event.preventDefault(); close(); return; }
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      if (popup.hidden) update();
      if (!shown.length) return;
      event.preventDefault();
      select(selected < 0 ? (event.key === 'ArrowDown' ? 0 : shown.length - 1) :
        (selected + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!input.value.trim()) return input.focus();
      if (selected >= 0) return open(selected);
      if (shown.length === 1) return open(0);
      if (!shown.length) return update();
      go('#words?prefix=1&q=' + encodeURIComponent(input.value.trim()));
    });
  }

  return {markup, setup, dispose, prefixSearch};
};

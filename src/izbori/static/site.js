/* Filters for the tables and the list of stations to check. The pages work without it. */
(() => {
  const CYR = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l',
    љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h',
    ц: 'c', ч: 'c', џ: 'dz', ш: 's',
  };
  const fold = (s) => {
    let out = '';
    for (const ch of String(s).toLowerCase()) out += CYR[ch] ?? ch;
    return out.replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
  };
  // Search the rendered guide in either script. Leave the full text and its anchors in place.
  const finder = document.querySelector('.guide-find');
  if (finder) {
    const input = finder.querySelector('input');
    const hits = finder.querySelector('#pogoci');
    const entries = [];
    let heading;
    document.querySelectorAll('.guide > h2, .guide > h3, .guide > p, .guide li, .guide tbody tr').forEach((el, i) => {
      if (el.matches('h2, h3')) heading = el;
      if (!heading || el.querySelector('ul, ol')) return;
      const label = el.cells ? Array.from(el.cells, c => c.textContent).join(' · ') : el.textContent.trim();
      el.id ||= 'vodic-' + i;
      entries.push({el, heading, label, text: fold(label)});
    });
    function searchGuide() {
      const value = fold(input.value.trim());
      const article = value.match(/^cl(?:an)?\.?\s*(\d+)$/);
      const query = article ? article[1] : value;
      hits.replaceChildren();
      if (!query) return;
      const seen = new Set();
      for (const {el, heading, label, text} of entries) {
        if (article && !el.querySelector(`a[href$="#clan_${query}"]`)) continue;
        const at = text.indexOf(query);
        if (at < 0 || seen.has(heading)) continue;
        seen.add(heading);
        const a = document.createElement('a');
        a.href = '#' + el.id;
        a.textContent = heading.textContent;
        if (el !== heading) {
          const snippet = document.createElement('span');
          const start = Math.max(0, at - 34);
          snippet.textContent = (start ? '…' : '') + label.slice(start, start + 96) + (label.length > start + 96 ? '…' : '');
          a.append(snippet);
        }
        hits.append(a);
      }
      if (!hits.childElementCount) hits.textContent = hits.dataset.empty;
    }
    input.addEventListener('input', searchGuide);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        input.blur();
        hits.querySelector('a')?.click();
      }
    });
    finder.hidden = false;
    searchGuide();
  }
  const lang = document.documentElement.lang || 'en';
  // An address built from the page's own values is used only when it is a plain relative path (osnova:
  // security.md, addresses only from values checked here): no scheme, no other host.
  const relPath = (s) => (/^[A-Za-z0-9._~\/-]*$/.test(s) && !s.startsWith('//') ? s : null);

  // On a phone the navigation rows scroll sideways: start with the current page's link in view.
  document.querySelectorAll('.round-nav, .main-nav').forEach((nav) => {
    const here = nav.querySelector('[aria-current]');
    if (here && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = Math.max(0, here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2);
    }
  });

  const fmt = new Intl.NumberFormat(lang.startsWith('sr') ? 'sr-Latn' : 'en');

  // A station's page on paper, for election day; without scripts the browser's own print does the same.
  document.querySelectorAll('[data-print]').forEach((b) => {
    b.hidden = false;
    b.addEventListener('click', () => window.print());
  });

  // Search on the home page: municipalities and polling places from search.json, loaded on first use. Every result
  // opens its page across all elections.
  const search = document.querySelector('form[data-search]');
  if (search) {
    const input = search.querySelector('input');
    const out = search.querySelector('[data-search-results]');
    const base = search.dataset.base || '';
    let items = null;
    let loading = null;
    let hits = [];
    const load = () => {
      if (!loading) {
        loading = fetch(search.dataset.index)
          .then((r) => r.json())
          .then((j) => {
            const d = search.dataset;
            // [folded label, folded label with former numbers, [label, url, sub-line]]
            const mun = j.m.map((m) => {
              const f = fold(m[0]);
              return [f, f, [m[0], `${m[4]}/`, d.munSub.replace('{n}', m[2])]];
            });
            const cities = (j.g || []).map((g) => {
              const f = fold(g[0]);
              return [f, f, [g[0], `${g[1]}/`, d.citySub.replace('{n}', g[2])]];
            });
            // a municipality's city settlement by its quarters (Grad Novi Sad, part of Opština Novi Sad)
            const parts = (j.u || []).map((u) => {
              const f = fold(u[0]);
              return [f, f, [u[0], `${u[1]}/`, d.partSub.replace('{m}', u[2])]];
            });
            const st = j.s.map((s) => {
              const m = j.m[s[0]];
              const label = `${m[0]} · ${d.bm} ${s[1]}${s[2] ? ` · ${s[2]}` : ''}`;
              let sub = (s[4] ? d.flagged.replace('{k}', s[4]) : d.clean).replace('{n}', s[5]);
              if (s[6]) sub += ` · ${d.former.replace('{n}', s[6])}`;
              if (s[7]) sub = `${s[7]} · ${sub}`;  // the settlement, which a reader knows (30 Nov 2026)
              const tail = s[3] || s[1].replace(/[^0-9A-Za-z_-]/g, '_');  // /novi-sad/140/
              const f = fold(label);
              // found by its settlement and its address's other words too, but ranked by number as before
              const also = s[7] || s[8] ? ` ${fold(`${s[7] || ''} ${s[8] || ''}`)}` : '';
              return [f, (s[6] ? `${f} ${fold(`${d.bm} ${s[6]}`)}` : f) + also, [label, `${m[4]}/${tail}/`, sub]];
            });
            items = cities.concat(parts, mun, st);
          })
          .catch(() => { loading = null; });
      }
      return loading;
    };
    const render = () => {
      out.textContent = '';
      const q = fold(input.value.trim());
      hits = [];
      if (!q) return;
      if (!items) {
        out.textContent = out.dataset.error;
        return;
      }
      const words = q.split(/\s+/);
      const numbers = words.filter((w) => /^\d+$/.test(w));
      hits = items.filter(([, f]) => words.every((w) => f.includes(w)));
      if (numbers.length) {  // "zemun 25": station 25 before 125 and 250, and before a place that used to be 25
        const exact = (f) => numbers.every((n) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(f));
        const rank = ([now, all]) => (exact(now) ? 0 : exact(all) ? 1 : 2);
        hits = hits.map((h, i) => [rank(h), i, h]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
      }
      hits = hits.slice(0, 12);
      if (!hits.length) {
        const p = document.createElement('p');
        p.textContent = out.dataset.none;
        out.append(p);
        return;
      }
      const ul = document.createElement('ul');
      hits.forEach(([, , it]) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = base + it[1];
        a.textContent = it[0];
        li.append(a);
        if (it[2]) {
          const s = document.createElement('span');
          s.className = 'small muted';
          s.textContent = it[2];
          li.append(s);
        }
        ul.append(li);
      });
      out.append(ul);
    };
    input.addEventListener('focus', load, { once: true });
    input.addEventListener('input', () => { load().then(render); });
    search.addEventListener('submit', (e) => {
      e.preventDefault();
      load().then(() => {
        render();
        if (hits.length) location.href = base + hits[0][2][1];
      });
    });
    if (location.hash === '#pretraga') input.focus();
    // the bottom bar's "Moje mesto" on the home page itself only changes the address's #: the field takes the focus
    addEventListener('hashchange', () => { if (location.hash === '#pretraga') input.focus(); });
  }

  // The next election on the home page: how many days are left, by the reader's calendar; gone once it has passed.
  document.querySelectorAll('[data-days-until]').forEach((el) => {
    const [y, m, d] = el.dataset.daysUntil.split('-').map(Number);
    const now = new Date();
    const days = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
      / 86400000);
    if (days < 0) {
      const box = document.querySelector('[data-next]');
      if (box) box.hidden = true;
      return;
    }
    const one = lang === 'en' ? days === 1 : days % 10 === 1 && days % 100 !== 11;
    el.textContent = days === 0 ? el.dataset.today : days === 1 ? el.dataset.tomorrow
      : el.dataset.in.replace('{n}', days).replace('{unit}', one ? el.dataset.one : el.dataset.many);
  });

  // A long list: its first rows, and a button under them for the rest (a municipality's stations, 6 Nov 2026; the
  // long lists of Commissions, Municipalities, a round's municipalities and Places to watch, C3, 30 Nov 2026). The
  // rows past the first are marked `later`, which the stylesheet hides while the table is `cut`; a filter in use
  // (`filtering`) shows every row it lets through, and after a sort or a group read in the first rows are counted
  // again ('rowschange'). A link to a row further down (#bm-23) opens the whole list, and so does printing.
  document.querySelectorAll('table[data-first]').forEach((table) => {
    const first = Number(table.dataset.first);
    const body = table.tBodies[0];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button secondary more';
    if (table.id) button.setAttribute('aria-controls', table.id);
    if (table.classList.contains('phone-first')) button.classList.add('phone-only');  // cut on a phone only
    (table.closest('.table-wrap') || table).after(button);
    let open = false;
    const show = (all) => {
      open = all;
      const rows = [...body.rows];
      // a button for a handful of rows is more work than the rows
      const short = rows.length <= first + 5;
      rows.forEach((r, i) => r.classList.toggle('later', i >= first));
      table.classList.toggle('cut', !all && !short);
      button.hidden = short || table.classList.contains('filtering');
      button.textContent = (all ? table.dataset.less : table.dataset.more).replace('{n}', fmt.format(rows.length));
      button.setAttribute('aria-expanded', String(all));
    };
    button.addEventListener('click', () => {
      show(!open);
      if (!open) button.scrollIntoView({ block: 'nearest' });
    });
    table.addEventListener('rowschange', () => show(open));
    const target = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      return id ? [...body.rows].find((r) => r.id === id) : undefined;
    };
    const start = target();
    show(Boolean(start) && [...body.rows].indexOf(start) >= first);
    window.addEventListener('beforeprint', () => show(true));  // on paper, every row
    window.addEventListener('hashchange', () => {
      const row = target();
      if (row && !open && row.classList.contains('later')) {
        show(true);
        row.scrollIntoView();
      }
    });
  });
  // a filter in use shows every row it lets through, not only the first ones
  const filtering = (table, on) => {
    if (!table.hasAttribute('data-first') || table.classList.contains('filtering') === on) return;
    table.classList.toggle('filtering', on);
    table.dispatchEvent(new Event('rowschange'));
  };

  document.querySelectorAll('input[data-filter]').forEach((input) => {
    const table = document.querySelector(input.dataset.filter);
    if (!table) return;
    const rows = [...table.tBodies[0].rows];
    const texts = rows.map((r) => fold(r.dataset.text || r.textContent));
    input.addEventListener('input', () => {
      const q = fold(input.value.trim());
      rows.forEach((r, i) => { r.hidden = Boolean(q) && !texts[i].includes(q); });
      filtering(table, Boolean(q));
    });
  });

  document.querySelectorAll('form[data-filter-cards]').forEach((form) => {
    const box = document.querySelector(form.dataset.filterCards);
    if (!box) return;
    const cards = [...box.querySelectorAll('.card')];
    const texts = cards.map((c) => fold(c.dataset.text || ''));
    const mun = form.querySelector('[data-f="mun"]');
    const type = form.querySelector('[data-f="type"]');
    const query = form.querySelector('[data-f="q"]');
    const out = form.querySelector('output');
    // "g-paper" and the like pick every kind of flag in a group: the options listed under it
    const inGroup = {};
    type.querySelectorAll('optgroup[data-g]').forEach((og) => {
      inGroup[`g-${og.dataset.g}`] = [...og.querySelectorAll('option')].map((o) => o.value)
        .filter((v) => !v.startsWith('g-'));
    });
    const has = (card, ty) => {
      const types = card.dataset.types.split(' ');
      return inGroup[ty] ? types.some((x) => inGroup[ty].includes(x)) : types.includes(ty);
    };
    const apply = () => {
      const m = mun.value;
      const ty = type.value;
      const q = fold(query.value.trim());
      let shown = 0;
      cards.forEach((c, i) => {
        const ok = (!m || c.dataset.mun === m)
          && (!ty || has(c, ty))
          && (!q || texts[i].includes(q));
        c.hidden = !ok;
        if (ok) shown += 1;
      });
      if (out) out.textContent = out.dataset.shown.replace('{n}', fmt.format(shown));
    };
    const order = form.querySelector('[data-f="order"]');
    if (order) {
      order.addEventListener('change', () => {
        const sorted = [...cards].sort((a, b) => (order.value === 'place'
          ? (a.dataset.place || '').localeCompare(b.dataset.place || '', lang)
          : cards.indexOf(a) - cards.indexOf(b)));
        box.append(...sorted);
      });
    }
    mun.addEventListener('change', apply);
    type.addEventListener('change', apply);
    query.addEventListener('input', apply);
    // #invalid_spike picks a kind of flag; #m-70092 a municipality (links from the pages across elections)
    const wanted = decodeURIComponent(location.hash.slice(1));
    if (wanted && [...type.options].some((o) => o.value === wanted)) type.value = wanted;
    else if (wanted.startsWith('m-') && [...mun.options].some((o) => o.value === wanted.slice(2))) {
      mun.value = wanted.slice(2);
    }
    apply();
  });

  // The table of stations across elections: minimum elections flagged, kind of flag, same check again, search.
  document.querySelectorAll('form[data-filter-rows]').forEach((form) => {
    const box = document.querySelector(form.dataset.filterRows);
    if (!box) return;
    let rows = [...box.querySelectorAll('[data-k]')];
    let texts = rows.map((r) => fold(r.dataset.text || ''));
    const groups = [...box.querySelectorAll('[data-group]')];
    // A long group is a page of its own (data-src, 30 Nov 2026): its rows are read into the fold when it is opened or
    // the filter is used, and the filter then counts them as the others.
    const lazy = groups.filter((g) => g.dataset.src && relPath(g.dataset.src) !== null);
    let reading = null;
    let read = false;  // tried, whether or not it worked: a failed read is not tried again and again
    const readAll = () => {
      reading = reading || Promise.all(lazy.map((g) => fetch(g.dataset.src)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
        .then((html) => {
          const got = new DOMParser().parseFromString(html, 'text/html').querySelector('table.repeat tbody');
          const body = g.querySelector('tbody');
          if (!got || !body) return;
          body.append(...[...got.rows].map((r) => document.importNode(r, true)));
          const link = g.querySelector('[data-lazy-link]');
          if (link) link.remove();
          delete g.dataset.src;
        }).catch(() => {})))  // the fold keeps its link to the page
        .then(() => {
          read = true;
          rows = [...box.querySelectorAll('[data-k]')];
          texts = rows.map((r) => fold(r.dataset.text || ''));
          box.querySelectorAll('table[data-first]').forEach((t) => t.dispatchEvent(new Event('rowschange')));
        });
      return reading;
    };
    lazy.forEach((g) => g.addEventListener('toggle', () => { if (g.open) readAll(); }));
    const f = (n) => form.querySelector(`[data-f="${n}"]`);
    const out = form.querySelector('output');
    const mun = f('mun');  // places to watch: the municipality, also chosen by #m-<code> from the municipality's page
    const extra = form.querySelector('[data-extra-filters]');
    const back = document.querySelector('[data-mun-back]');
    const apply = () => {
      const ty = f('type').value;
      const same = f('same').checked;
      const q = fold(f('q').value.trim());
      const mc = mun ? mun.value : '';
      const filtered = Boolean(ty || same || q || mc);
      if (out) out.hidden = !filtered;
      if ((ty || same || mc) && extra) extra.open = true;
      if (filtered && !read && lazy.length) { readAll().then(apply); return; }
      if (back) {
        back.hidden = !mc;
        if (mc) {
          const a = back.querySelector('a');
          const href = relPath((form.dataset.munBase || '') + (mun.options[mun.selectedIndex].dataset.slug || ('m/' + mc + '.html')));
          if (href !== null) a.href = href;
          a.textContent = back.dataset.text.replace('{mun}', mun.options[mun.selectedIndex].textContent);
        }
      }
      box.querySelectorAll('table[data-first]').forEach((t) => filtering(t, filtered));
      let shown = 0;
      rows.forEach((r, i) => {
        const codes = ((same ? r.dataset.same : r.dataset.types) || '').split(' ').filter(Boolean);
        const ok = (!same || codes.length > 0) && (!ty || codes.includes(ty)) && (!q || texts[i].includes(q))
          && (!mc || r.dataset.mun === mc);
        r.hidden = !ok;
        if (ok) shown += 1;
      });
      groups.forEach((g) => {
        if (g.dataset.src) return;  // not read yet (no filter in use): it stays as the page wrote it
        const visible = g.querySelectorAll('[data-k]:not([hidden])').length;
        g.hidden = visible === 0;
        const c = g.querySelector('[data-count]');
        if (c) c.textContent = c.textContent.replace(/[\d.,]+/, fmt.format(visible));
        g.open = filtered && visible > 0 && visible <= 400;
      });
      // a group not read yet is shown whole (no filter is in use then): its rows count as the page says
      lazy.forEach((g) => { if (g.dataset.src) shown += Number(g.dataset.n) || 0; });
      if (out) out.textContent = out.dataset.shown.replace('{n}', fmt.format(shown));
    };
    const fromHash = () => {
      const wanted = location.hash.slice(1);
      if (wanted && [...f('type').options].some((o) => o.value === wanted)) {
        f('type').value = wanted;
      } else if (mun && wanted.startsWith('m-') && [...mun.options].some((o) => o.value === wanted.slice(2))) {
        mun.value = wanted.slice(2);
      } else return;
      apply();
    };
    window.addEventListener('hashchange', fromHash);
    if (mun) mun.addEventListener('change', apply);
    document.querySelectorAll('[data-set-same]').forEach((a) => a.addEventListener('click', () => {
      f('type').value = a.dataset.setSame;
      f('same').checked = true;
      apply();
    }));
    ['type', 'same'].forEach((n) => f(n).addEventListener('change', apply));
    f('q').addEventListener('input', apply);
    if (location.hash && location.hash !== '#mesta') fromHash();
    else apply();
  });


  // a link to a folded election (the strip under a station's title, or a link from elsewhere) opens it
  const openFold = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  };
  openFold();
  window.addEventListener('hashchange', openFold);

  // The whole table of votes as a CSV file, made here from the table on the page: plain numbers, the lists' names
  // in the header, and each station's name from the list of stations.
  document.querySelectorAll('button[data-table-csv]').forEach((button) => {
    const table = document.querySelector(button.dataset.tableCsv);
    if (!table || typeof Blob === 'undefined') return;
    const names = button.dataset.names ? document.querySelector(button.dataset.names) : null;
    button.hidden = false;
    const quote = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const number = (v) => v.replace(/[^\d-]/g, '');
    button.addEventListener('click', () => {
      const lines = [...table.rows].map((row, n) => {
        const cells = [...row.cells];
        if (n === 0) {
          return [cells[0].textContent.trim(), button.dataset.station,
            ...cells.slice(1).map((c) => `${c.textContent.trim()}. ${c.title}`)];
        }
        const no = cells[0].textContent.trim();
        const place = names && names.querySelector(`tr[id="bm-${no}"] td:nth-child(2) a`);
        return [no, place ? place.textContent.trim() : '', ...cells.slice(1).map((c) => number(c.textContent))];
      });
      const blob = new Blob([`﻿${lines.map((l) => l.map(quote).join(',')).join('\r\n')}\r\n`],
        { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = button.dataset.file;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  });

  // Uses counted (30 Nov 2026, the maintainer's exception to principle 5): a sum per day for each of a fixed list of
  // uses, in the family's counter (body's data-brojac, there only when the build counts visits). Sent is the use's
  // name and nothing else, each at most once per page opened: no words searched for, no place, no list, no mark of the
  // reader. Without the address nothing is sent; the pages work the same.
  const counter = document.body.dataset.brojac || '';  // only an https host with no path is used (below)
  const sent = new Set();
  const use = (what) => {
    if (!/^https:\/\/[a-z0-9.-]+$/.test(counter) || sent.has(what)) return;
    sent.add(what);
    try {
      fetch(counter + '/e', { method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit',
        headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ e: 'izbori.' + what }) }).catch(() => {});
    } catch (e) { /* an old browser: nothing counted */ }
  };
  // what a tap on these is counted as (the six tabs by their page)
  if (document.querySelector('.giving')) {
    use('podrzi-otvori');
    document.addEventListener('accountcopied', () => use('podrzi-kopiraj'));
  }
  const TAPS = [
    ['#bm-tools [aria-controls=bm-find][aria-expanded=false]', 'bm-pretrazi'],
    ['#bm-tools [aria-controls=bm-compare][aria-expanded=false]', 'bm-uporedi'],
    ['#bm-tools [aria-controls=bm-share][aria-expanded=false]', 'bm-podeli'],
    ['.giving a[download]', 'podrzi-slika'],
    ['form[data-search] [data-search-results] a', 'pretraga-klik'], ['.main-nav a[href$="index.html"], .dno a[href$="index.html"]', 'meni-pocetna'],
    [':is(.main-nav, .dno) a[href$="elections.html"]', 'meni-izbori'], [':is(.main-nav, .menu-more) a[href$="municipalities.html"]', 'meni-koordinatori'],
    [':is(.main-nav, .dno) a[href$="repeat.html"]', 'meni-pracenje'], [':is(.main-nav, .menu-more) a[href$="explore.html"]', 'meni-analize'],
    [':is(.main-nav, .dno) a[href$="guide.html"]', 'meni-vodic'], ['.el-strip a', 'traka'], ['.toc a', 'sadrzaj'], ['.crumbs a', 'mrvice'],
    ['button.sort', 'sortiranje'], ['button.more', 'vise'], ['[data-print]', 'stampa'], ['[data-table-csv]', 'csv'],
    ['[data-map-png]', 'slika'], ['a.doc', 'dokument'], ['[data-forget]', 'zaboravi'], ['.smap path[data-set]', 'mapa'],
    ['[data-tema]', 'tema'], ['.langs a', 'pismo'], ['.ex-qlist a', 'istrazi-pitanje'],
  ];
  document.addEventListener('click', (e) => {
    for (const [sel, what] of TAPS) if (e.target.closest && e.target.closest(sel)) { use(what); return; }
  }, { capture: true });
  // what typing or choosing in these is counted as: the search, a list's filter, "my list", the home page's municipality
  const CHANGES = [['form[data-search] input', 'pretraga'], ['input[data-filter]', 'filter'],
    ['form[data-filter-cards]', 'filter'], ['form[data-filter-rows]', 'filter'], ['[data-mine-bar] select', 'moja-lista'],
    ['form[data-pick-municipality] select', 'vrata-opstina']];
  ['input', 'change'].forEach((kind) => document.addEventListener(kind, (e) => {
    for (const [sel, what] of CHANGES) if (e.target.closest && e.target.closest(sel)) { use(what); return; }
  }, { capture: true }));
  // a search that found nothing: the field has three letters or more and, a moment later, no result to open
  const field = document.querySelector('form[data-search] input');
  if (field) {
    let wait = 0;
    field.addEventListener('input', () => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        const box = document.querySelector('form[data-search] [data-search-results]');
        if (field.value.trim().length >= 3 && box && !box.querySelector('a')) use('pretraga-prazno');
      }, 1500);
    });
  }

  // A table shown as a block per row on a phone keeps its roles for a screen reader, which a block's display takes
  // away in some browsers (29 Nov 2026, site.css "table.blocks").
  document.querySelectorAll('table.blocks').forEach((table) => {
    table.setAttribute('role', 'table');
    table.querySelectorAll('thead, tbody').forEach((g) => g.setAttribute('role', 'rowgroup'));
    table.querySelectorAll('tr').forEach((r) => r.setAttribute('role', 'row'));
    table.querySelectorAll('thead th').forEach((h) => h.setAttribute('role', 'columnheader'));
    table.querySelectorAll('tbody td').forEach((c) => c.setAttribute('role', 'cell'));
  });

  // Click a column header marked data-sort: largest first, click again for smallest first.
  document.querySelectorAll('table').forEach((table) => {
    const heads = [...table.querySelectorAll('thead th')];
    heads.forEach((th, col) => {
      if (!th.hasAttribute('data-sort')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sort';
      button.append(...th.childNodes);
      th.append(button);
      button.addEventListener('click', () => {
        const desc = th.getAttribute('aria-sort') !== 'descending';
        heads.forEach((h) => h.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', desc ? 'descending' : 'ascending');
        const body = table.tBodies[0];
        const value = (r) => {
          const v = parseFloat(r.cells[col]?.dataset.v);
          return Number.isNaN(v) ? null : v;
        };
        const rows = [...body.rows];
        rows.sort((a, b) => {
          const x = value(a);
          const y = value(b);
          if (x === null || y === null) return (x === null) - (y === null);  // empty values last
          return desc ? y - x : x - y;
        });
        body.append(...rows);
        table.dispatchEvent(new Event('rowschange'));  // the first rows are counted again
      });
    });
  });

  // The home page's doors. The municipality picker goes straight to the municipality; without scripts the form
  // opens the list of municipalities. What the reader viewed (places and the last municipality) is kept in this
  // browser only, as shortcuts on the next visit; "forget all" clears it. Nothing is sent anywhere.
  const memory = {
    read() { try { return JSON.parse(localStorage.getItem('viewed') || '{}'); } catch (e) { return {}; } },
    write(v) { try { localStorage.setItem('viewed', JSON.stringify(v)); } catch (e) { /* private window */ } },
    clear() { try { localStorage.removeItem('viewed'); } catch (e) { /* nothing to clear */ } },
  };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const h1 = document.querySelector('main h1');
  const recent = memory.read();
  if (h1 && (document.querySelector('.el-latest') || /\/s\/[^/]+\.html$/.test(location.pathname))) {  // a place's page
    const key = href => href.replace(/^\/cyr\//, '/');
    const places = (recent.places || []).filter(p => key(p.href) !== key(location.pathname));
    const area = document.querySelectorAll('.crumbs a')[1]?.textContent.trim();
    const title = [area, h1.textContent.trim()].filter(Boolean).join(' · ');
    memory.write({ ...recent, places: [{href: location.pathname, title}, ...places].slice(0, 3) });
    recent.places = places;
  } else if (h1 && (document.getElementById('compare') || /\/m\/[^/]+\.html$/.test(location.pathname))) {  // a municipality's or a city's page
    memory.write({ ...memory.read(), municipality: { href: location.pathname, title: h1.textContent.trim() } });
  }
  document.querySelectorAll('form[data-pick-municipality]').forEach((form) => {
    const select = form.querySelector('select');
    const go = () => {
      const href = select.value && relPath((select.dataset.base || '') + select.value);
      if (href) location.href = href;
    };
    select.addEventListener('change', go);
    form.addEventListener('submit', (e) => { if (select.value) { e.preventDefault(); go(); } });
  });
  const inSearch = document.getElementById('bm-find');
  document.querySelectorAll('[data-recent]').forEach((el) => {
    const head = `<span class="recent-h">${el.dataset.heading}</span>`;
    if (el.dataset.recent === 'places' && recent.places && recent.places.length) {
      el.innerHTML = head + recent.places.map((p) => `<li><a href="${esc(p.href)}">${esc(p.title)}</a></li>`).join('');
      el.hidden = false;
    }
    if (el.dataset.recent === 'municipality' && recent.municipality) {
      el.innerHTML = `${head}<a href="${esc(recent.municipality.href)}">${esc(recent.municipality.title)}</a>`;
      el.hidden = false;
    }
  });
  document.querySelectorAll('[data-forget]').forEach((b) => {
    if (recent.places?.length || (!inSearch && recent.municipality)) b.hidden = false;
    b.addEventListener('click', () => { memory.clear();
      if (!inSearch) location.reload();
      else {
        inSearch.querySelector('[data-recent]').replaceChildren();
        inSearch.querySelector('[data-recent]').hidden = b.hidden = true;
        inSearch.querySelector('input').focus();
      } });
  });
})();

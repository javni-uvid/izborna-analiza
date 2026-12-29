// Station tools use the same election data as Analize. Load it only on demand.
(() => {
  const tools = document.getElementById('bm-tools');
  const {round: rid, mun, no} = tools.dataset;
  const compare = document.getElementById('bm-compare');
  const {root, bm} = compare.dataset;
  const title = document.querySelector('.el-latest h2').textContent.trim();
  const area = document.querySelectorAll('.crumbs a')[1]?.textContent || '';
  const label = document.querySelector('.station-title').textContent.trim();
  const fmt = n => n == null ? '—' : n.toLocaleString('sr-Latn');
  const pct = (n, d) => n == null || !d ? '—' : (100 * n / d).toFixed(1).replace('.', ',') + '%';
  const latin = document.documentElement.lang === 'sr-Latn';
  const letters = 'абвгдђежзијклљмнњопрстћуфхцчџш';
  const values = 'a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split(' ');
  const local = str => !latin ? str : str.replace(/[а-яђјљњћџ]/gi, c => {
    const v = values[letters.indexOf(c.toLowerCase())];
    return !v ? c : c === c.toLowerCase() ? v : v[0].toUpperCase() + v.slice(1);
  });

  let election;
  async function loadComparison() {
    const status = compare.querySelector('[role=status]');
    if (election) return;
    if (!/^[A-Za-z0-9_-]+$/.test(rid)) return;
    try {
      election = fetch(`${root}api/r/${rid}/stations.json`).then(r => r.json());
      const data = await election;
      const s = data.stations;
      const indexes = s.mc.map((_, i) => i).filter(i => s.mc[i] === mun)
        .sort((a,b) => String(s.no[a]).localeCompare(String(s.no[b]), 'sr', {numeric: true}));
      const at = indexes.findIndex(i => s.no[i] === no);
      if (at < 0) throw Error();
      compare.querySelector('[data-caption]').textContent = local(data.municipalities[mun]) + ' · ' + title;
      if (indexes.length === 1) { status.textContent = compare.dataset.none; return; }
      const current = indexes[at];
      const others = indexes.filter(i => i !== current);
      const picks = [...compare.querySelectorAll('select')];
      const table = compare.querySelector('table');
      const fields = [...table.tBodies[0].rows];
      data.contestants.forEach((c, j) => {
        const tr = table.tBodies[0].insertRow();
        const th = document.createElement('th');
        th.scope = 'row';
        th.textContent = c.n + '. ' + local(c.short || c.name);
        tr.append(th);
        fields.push(tr);
      });
      const draw = () => {
        const active = [current, ...picks.filter(p => p.value).map(p => Number(p.value))];
        for (const p of picks) for (const o of p.options) {
          o.disabled = !!o.value && picks.some(other => other !== p && other.value === o.value);
        }
        table.querySelectorAll('td,th[data-no]').forEach(el => el.remove());
        for (const i of active) {
          const th = document.createElement('th');
          th.dataset.no = s.no[i];
          th.scope = 'col';
          th.textContent = bm + ' ' + s.no[i];
          table.tHead.rows[0].append(th);
          const counted = s.voted[i] != null && s.reg[i] != null;
          const total = data.votes.reduce((sum,v) => sum + (v[i] || 0), 0);
          const cells = [fmt(s.reg[i]), fmt(s.voted[i]), pct(s.voted[i],s.reg[i]),
            pct(s.invalid[i],s.box[i] || s.voted[i]), fmt(s.flags[i]),
            ...data.votes.map(v => counted ? pct(v[i],total) : '—')];
          fields.forEach((tr, j) => { tr.insertCell().textContent = cells[j]; });
        }
      };
      const nearest = [indexes[at-1], indexes[at+1], ...others].filter(i => i != null);
      const defaults = [...new Set(nearest)];
      picks.forEach((p,j) => {
        if (j) p.add(new Option('—', ''));
        for (const i of others) p.add(new Option(bm + ' ' + s.no[i] + ' · ' + local(s.name[i] || ''), i));
        p.value = String(defaults[j] ?? '');
        p.onchange = draw;
        if (others.length < 2 && j) p.parentElement.hidden = true;
      });
      draw();
      for (const a of compare.querySelectorAll('[data-analysis]')) {
        const href = document.querySelector('.bm-next a[href*="explore.html"]').href.split('#')[0];
        const x = a.dataset.analysis;
        a.href = href + '#v=table&r=' + rid + '&lv=s&k=all&mun=' + encodeURIComponent(mun)
          + '&x=' + x + (x === 'turnout' ? '&fl=any' : '');
        a.parentElement.hidden = false;
      }
      status.textContent = '';
      table.hidden = compare.querySelector('.bm-pick').hidden = compare.querySelector('[data-note]').hidden = false;
    } catch {
      election = null;
      status.textContent = compare.dataset.error;
    }
  }

  // Produce the image locally from exactly the latest result visible on this page.
  const share = document.getElementById('bm-share');
  const send = share.querySelector('[data-send]');
  const download = share.querySelector('a');
  const status = share.querySelector('[role=status]');
  const page = location.origin + location.pathname;
  const error = () => { status.textContent = status.dataset.error; };
  share.querySelector('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(page); status.textContent = status.dataset.ok; }
    catch { status.textContent = page; }
  };
  function picture() {
    const canvas = share.querySelector('canvas');
    if (!canvas.hidden) return;
    const rows = [...document.querySelectorAll('.el-latest .res-row')];
    if (!rows.length) {
      share.querySelector('[data-pending]').hidden = false;
      return;
    }
    const remaining = document.querySelector('.el-latest .res-rest');
    canvas.width = 1080;
    canvas.height = (remaining ? 610 : 550) + rows.length * 110;
    const g = canvas.getContext('2d');
    const text = (value, x, y, size, width, color='#183454') => {
      g.font = 'bold ' + size + 'px Arial';
      g.fillStyle = color;
      g.fillText(value, x, y, width);
    };
    g.fillStyle = '#ffffff';
    g.fillRect(0,0,1080,canvas.height);
    g.fillStyle = '#1e3a5f';
    g.fillRect(0,0,1080,250);
    text(title,50,67,40,980,'#ffd566');
    text(area,50,140,50,980,'white');
    text(label,50,207,39,980,'white');
    text(document.querySelector('.el-latest .vote-base').textContent,50,311,32,980);
    rows.forEach((row,i) => {
      const y = 380 + i*110;
      text(row.firstElementChild.textContent,50,y,37,620);
      text(row.querySelector('i + span').textContent,700,y,33,128);
      text(row.querySelector('b').textContent,856,y,40,180);
      g.fillStyle = '#e5ebf2';
      g.fillRect(50,y+19,980,15);
      g.fillStyle = '#1e3a5f';
      g.fillRect(50,y+19,9.8 * parseFloat(row.querySelector('i i').style.width),15);
    });
    if (remaining) text(remaining.textContent,50,canvas.height-205,26,980);
    document.querySelectorAll('.el-latest .tile').forEach((tile,i) => {
      text(tile.firstElementChild.textContent,50+i*335,canvas.height-138,30,310);
      text(tile.children[1].textContent,50+i*335,canvas.height-80,47,310);
    });
    text(page.replace(location.protocol + '//',''),50,canvas.height-26,26,980);
    canvas.hidden = false;
    canvas.toBlob(blob => {
      if (!blob) { error(); return; }
      download.href = URL.createObjectURL(blob);
      download.hidden = false;
      const files = [new File([blob], 'rezultati.png', {type:'image/png'})];
      if (navigator.canShare?.({files})) {
        send.hidden = false;
        send.onclick = () => navigator.share({files, title, text:page}).catch(e => {
          if (e.name !== 'AbortError') error();
        });
      }
    });
  }

  // RIK disallows framing. A file the reader chooses never leaves this tab.
  const reader = tools.querySelector('.bm-reader');
  const minutes = document.querySelector('.station-minutes');
  if (minutes) {
    document.querySelector('.station-actions').after(reader);
    reader.hidden = false;
    const input = reader.querySelector('input');
    const preview = reader.querySelector('[data-preview]');
    const fileBox = preview.querySelector('.bm-file');
    const msg = reader.querySelector('[role=status]');
    const [minus, plus, clear] = preview.querySelectorAll('button');
    let url, scale;
    function reset() {
      if (url) URL.revokeObjectURL(url);
      fileBox.replaceChildren();
      preview.hidden = true;
      msg.textContent = '';
      scale = 1;
    }
    function zoom(delta) {
      scale = Math.max(1, Math.min(4, scale + delta));
      fileBox.firstChild.style.width = scale * 100 + '%';
      minus.disabled = scale <= 1;
      plus.disabled = scale >= 4;
    }
    minus.onclick = () => zoom(-0.5);
    plus.onclick = () => zoom(0.5);
    clear.onclick = () => { reset(); input.value = ''; };
    input.onchange = async () => {
      reset();
      const file = input.files[0];
      if (!file) return;
      const pdf = file.type === 'application/pdf';
      if (!pdf && !['image/png','image/jpeg','image/webp'].includes(file.type)) {
        msg.textContent = msg.dataset.error;
        return;
      }
      if (pdf && !(await file.slice(0,5).text()).startsWith('%PDF-')) {
        msg.textContent = msg.dataset.error;
        return;
      }
      if (input.files[0] !== file) return;
      const view = document.createElement(pdf ? 'iframe' : 'img');
      view.title = view.alt = fileBox.dataset.title;
      url = URL.createObjectURL(file);
      view.src = url + (pdf ? '#view=FitH' : '');
      fileBox.append(view);
      preview.hidden = false;
      zoom(0);
    };
  }
  const searchLink = document.querySelector('.top-tools .icon-btn');
  searchLink.onclick = e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const field = tools.querySelector('input[type=search]');
    if (field.closest('[hidden]')) tools.querySelector('[aria-controls=bm-find]').click();
    field.focus();
    field.scrollIntoView({block:'center'});
  };
  const buttons = tools.querySelectorAll('button[aria-controls]');
  buttons.forEach(b => {
    b.setAttribute('aria-expanded','false');
    b.onclick = () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      for (const other of buttons) {
        const active = other === b && open;
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        panel.hidden = !active;
        other.setAttribute('aria-expanded', String(active));
        if (active && panel === compare) loadComparison();
        if (active && panel === share) picture();
        if (active && panel.id === 'bm-find') panel.querySelector('input').focus();
      }
    };
  });
})();

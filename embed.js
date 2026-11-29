(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const val = id => $('#' + id).value.trim(), q = JSON.stringify;
  const fields = [], btns = [];
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>');
  const ok = u => /^https?:\/\//i.test(u);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const img = (cls, u) => { const e = h('img', cls); e.src = u; e.alt = ''; e.referrerPolicy = 'no-referrer'; return e; };

  // Tabs
  const group = (btnsSel, onPick) => btnsSel.forEach(b => b.addEventListener('click', () => {
    btnsSel.forEach(x => x.setAttribute('aria-selected', x === b)); onPick(b.dataset.t);
  }));
  group($$('.panel:not(.side) [data-t]'), t => $$('[data-p]').forEach(p => p.hidden = p.dataset.p !== t));
  group($$('.side [data-t]'), t => { $('#pv').hidden = t !== 'pv'; $('#cd').hidden = t !== 'cd'; });

  // Colour sync
  $('#cp').addEventListener('input', e => { $('#color').value = e.target.value.toUpperCase(); update(); });
  $('#color').addEventListener('input', e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) $('#cp').value = e.target.value; update(); });

  // Dynamic lists
  function list(el, arr, defs, label) {
    el.textContent = '';
    arr.forEach((o, i) => {
      const d = h('div', 'item');
      defs.forEach(([k, name, type, opts]) => {
        const l = h('label', type === 'check' ? 'chk' : '', ''); let inp;
        if (type === 'select') { inp = h('select'); opts.forEach(x => inp.add(new Option(x, x))); inp.value = o[k]; }
        else { inp = h('input'); inp.type = type === 'check' ? 'checkbox' : 'text'; if (type === 'check') inp.checked = o[k]; else inp.value = o[k]; }
        inp.addEventListener('input', () => { o[k] = type === 'check' ? inp.checked : inp.value; update(); });
        if (type === 'check') { l.append(inp, name); } else { l.append(name, inp); }
        d.append(l);
      });
      const del = h('button', 'mini del', 'Remove ' + label); del.addEventListener('click', () => { arr.splice(i, 1); list(el, arr, defs, label); update(); });
      d.append(del); el.append(d);
    });
  }
  const FD = [['name', 'Name', 'text'], ['value', 'Value', 'text'], ['inline', 'Inline', 'check']];
  const BD = [['label', 'Label', 'text'], ['style', 'Style', 'select', ['Primary', 'Secondary', 'Success', 'Danger', 'Link']], ['url', 'URL (Link style only)', 'text']];
  $('#addf').addEventListener('click', () => { if (fields.length < 25) { fields.push({ name: 'Field name', value: 'Field value', inline: false }); list($('#fl'), fields, FD, 'field'); update(); } });
  $('#addb').addEventListener('click', () => { if (btns.length < 5) { btns.push({ label: 'Button', style: 'Primary', url: '' }); list($('#bl'), btns, BD, 'button'); update(); } });

  function data() {
    const d = {};
    ['content', 'color', 'title', 'url', 'desc', 'an', 'ai', 'au', 'ft', 'fi', 'th', 'im'].forEach(k => d[k] = val(k));
    d.ts = $('#ts').checked;
    d.fl = fields.filter(f => f.name.trim() && f.value.trim());
    d.bt = btns.filter(b => b.label.trim());
    d.has = !!(d.title || d.desc || d.an || d.ft || d.th || d.im || d.fl.length);
    return d;
  }

  function preview(d) {
    const pv = $('#pv'); pv.textContent = '';
    pv.append(img('', 'https://i.ibb.co/x8wcVxBW/GSRP-2.png'));
    const m = h('div', 'main'), who = h('div', 'who', '<b>Cardinal</b><span class="app">APP</span><small>Today</small>');
    m.append(who);
    if (d.content) m.append(h('div', 'txt', md(d.content)));
    if (d.has) {
      const e = h('div', 'emb'); e.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#F43F5E';
      if (d.an) { const a = h('div', 'au'); if (ok(d.ai)) a.append(img('', d.ai)); a.append(h('span', '', esc(d.an))); e.append(a); }
      if (d.title) { const t = ok(d.url) ? h('a', 'ti', esc(d.title)) : h('div', 'ti', esc(d.title)); if (ok(d.url)) t.href = d.url; e.append(t); }
      if (d.desc) e.append(h('div', 'de', md(d.desc).replace(/\n/g, '<br>')));
      if (d.fl.length) { const g = h('div', 'fl'); d.fl.forEach(f => g.append(h('div', f.inline ? 'in' : '', `<b>${esc(f.name)}</b>${md(f.value)}`))); e.append(g); }
      if (ok(d.im)) e.append(img('im', d.im));
      if (ok(d.th)) e.append(img('th', d.th));
      if (d.ft || d.ts) { const f = h('div', 'ft'); if (ok(d.fi) && d.ft) f.append(img('', d.fi)); f.append(h('span', '', esc([d.ft, d.ts ? 'Today' : ''].filter(Boolean).join(' • ')))); e.append(f); }
      m.append(e);
    }
    if (d.bt.length) { const b = h('div', 'btns'); d.bt.forEach(x => b.append(h('span', x.style, esc(x.label)))); m.append(b); }
    if (!d.content && !d.has && !d.bt.length) m.append(h('div', 'txt', '<i>Nothing to preview. Start building your embed.</i>'));
    pv.append(m);
  }

  const STY = { Primary: 1, Secondary: 2, Success: 3, Danger: 4, Link: 5 };
  function code(d) {
    const p = {};
    if (d.content) p.content = d.content;
    if (d.has) {
      const e = {};
      if (/^#[0-9a-f]{6}$/i.test(d.color)) e.color = parseInt(d.color.slice(1), 16);
      if (d.title) e.title = d.title;
      if (d.title && ok(d.url)) e.url = d.url;
      if (d.an) { e.author = { name: d.an }; if (ok(d.ai)) e.author.icon_url = d.ai; if (ok(d.au)) e.author.url = d.au; }
      if (d.desc) e.description = d.desc;
      if (ok(d.th)) e.thumbnail = { url: d.th };
      if (d.fl.length) e.fields = d.fl.map(f => ({ name: f.name, value: f.value, inline: f.inline }));
      if (ok(d.im)) e.image = { url: d.im };
      if (d.ft) { e.footer = { text: d.ft }; if (ok(d.fi)) e.footer.icon_url = d.fi; }
      if (d.ts) e.timestamp = new Date().toISOString();
      p.embeds = [e];
    }
    if (d.bt.length) p.components = [{ type: 1, components: d.bt.map((b, i) => {
      const c = { type: 2, style: STY[b.style], label: b.label };
      if (b.style === 'Link') c.url = ok(b.url) ? b.url : 'https://example.com'; else c.custom_id = 'btn_' + (i + 1);
      return c;
    }) }];
    return JSON.stringify(p);
  }

  function update() {
    const d = data(); preview(d);
    const text = code(d); $('#cd').textContent = text;
    const n = d.title.length + d.desc.length + d.ft.length + d.an.length + d.fl.reduce((a, f) => a + f.name.length + f.value.length, 0);
    $('#cnt').textContent = n + '/6000'; $('#cnt').style.color = n > 6000 ? '#fda4af' : '';
  }

  $('#copy').addEventListener('click', async () => {
    const t = $('#cd').textContent, b = $('#copy');
    try { await navigator.clipboard.writeText(t); }
    catch { const a = h('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy code', 1600);
  });

  // Image upload through the proxy (the ImgBB key never reaches the browser)
  function wire(btn, inp, file) {
    const say = t => { btn.textContent = t; setTimeout(() => btn.textContent = 'Upload image', 2500); };
    btn.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0], cfg = (window.ENV || {}).UPLOAD_URL; if (!f) return;
      const url = cfg && !/YOUR-/.test(cfg) ? cfg : '/api/upload';
      if (f.size > 4 * 1024 * 1024) return say('Max 4 MB');
      btn.disabled = true; btn.textContent = 'Uploading...';
      try {
        const fd = new FormData(); fd.append('image', f);
        const r = await fetch(url, { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
        if (!r.ok || !j.url) throw new Error(j.error || 'Error ' + r.status);
        inp.value = inp.tagName === 'TEXTAREA' && inp.value.trim() ? inp.value.trim() + '\n' + j.url : j.url; inp.dispatchEvent(new Event('input', { bubbles: true })); say('Uploaded');
      } catch (e) { say(e.message && !/fetch/i.test(e.message) ? e.message : 'Upload failed, try again'); }
      btn.disabled = false; file.value = '';
    });
  }
  $$('.up').forEach(b => wire(b, $('#' + b.dataset.for), b.nextElementSibling));

  $$('.builder input,.builder textarea').forEach(e => e.addEventListener('input', update));
  window.CB = { $, $$, h, ok, md, esc, img, wire };
  update();
})();(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const val = id => $('#' + id).value.trim(), q = JSON.stringify;
  const fields = [], btns = [];
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/`(.+?)`/g, '<code>$1</code>');
  const ok = u => /^https?:\/\//i.test(u);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const img = (cls, u) => { const e = h('img', cls); e.src = u; e.alt = ''; e.referrerPolicy = 'no-referrer'; return e; };

  // Tabs
  const group = (btnsSel, onPick) => btnsSel.forEach(b => b.addEventListener('click', () => {
    btnsSel.forEach(x => x.setAttribute('aria-selected', x === b)); onPick(b.dataset.t);
  }));
  group($$('.panel:not(.side) [data-t]'), t => $$('[data-p]').forEach(p => p.hidden = p.dataset.p !== t));
  group($$('.side [data-t]'), t => { $('#pv').hidden = t !== 'pv'; $('#cd').hidden = t !== 'cd'; });

  // Colour sync
  $('#cp').addEventListener('input', e => { $('#color').value = e.target.value.toUpperCase(); update(); });
  $('#color').addEventListener('input', e => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) $('#cp').value = e.target.value; update(); });

  // Dynamic lists
  function list(el, arr, defs, label) {
    el.textContent = '';
    arr.forEach((o, i) => {
      const d = h('div', 'item');
      defs.forEach(([k, name, type, opts]) => {
        const l = h('label', type === 'check' ? 'chk' : '', ''); let inp;
        if (type === 'select') { inp = h('select'); opts.forEach(x => inp.add(new Option(x, x))); inp.value = o[k]; }
        else { inp = h('input'); inp.type = type === 'check' ? 'checkbox' : 'text'; if (type === 'check') inp.checked = o[k]; else inp.value = o[k]; }
        inp.addEventListener('input', () => { o[k] = type === 'check' ? inp.checked : inp.value; update(); });
        if (type === 'check') { l.append(inp, name); } else { l.append(name, inp); }
        d.append(l);
      });
      const del = h('button', 'mini del', 'Remove ' + label); del.addEventListener('click', () => { arr.splice(i, 1); list(el, arr, defs, label); update(); });
      d.append(del); el.append(d);
    });
  }
  const FD = [['name', 'Name', 'text'], ['value', 'Value', 'text'], ['inline', 'Inline', 'check']];
  const BD = [['label', 'Label', 'text'], ['style', 'Style', 'select', ['Primary', 'Secondary', 'Success', 'Danger', 'Link']], ['url', 'URL (Link style only)', 'text']];
  $('#addf').addEventListener('click', () => { if (fields.length < 25) { fields.push({ name: 'Field name', value: 'Field value', inline: false }); list($('#fl'), fields, FD, 'field'); update(); } });
  $('#addb').addEventListener('click', () => { if (btns.length < 5) { btns.push({ label: 'Button', style: 'Primary', url: '' }); list($('#bl'), btns, BD, 'button'); update(); } });

  function data() {
    const d = {};
    ['content', 'color', 'title', 'url', 'desc', 'an', 'ai', 'au', 'ft', 'fi', 'th', 'im'].forEach(k => d[k] = val(k));
    d.ts = $('#ts').checked;
    d.fl = fields.filter(f => f.name.trim() && f.value.trim());
    d.bt = btns.filter(b => b.label.trim());
    d.has = !!(d.title || d.desc || d.an || d.ft || d.th || d.im || d.fl.length);
    return d;
  }

  function preview(d) {
    const pv = $('#pv'); pv.textContent = '';
    pv.append(img('', 'https://i.ibb.co/x8wcVxBW/GSRP-2.png'));
    const m = h('div', 'main'), who = h('div', 'who', '<b>Cardinal</b><span class="app">APP</span><small>Today</small>');
    m.append(who);
    if (d.content) m.append(h('div', 'txt', md(d.content)));
    if (d.has) {
      const e = h('div', 'emb'); e.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#F43F5E';
      if (d.an) { const a = h('div', 'au'); if (ok(d.ai)) a.append(img('', d.ai)); a.append(h('span', '', esc(d.an))); e.append(a); }
      if (d.title) { const t = ok(d.url) ? h('a', 'ti', esc(d.title)) : h('div', 'ti', esc(d.title)); if (ok(d.url)) t.href = d.url; e.append(t); }
      if (d.desc) e.append(h('div', 'de', md(d.desc).replace(/\n/g, '<br>')));
      if (d.fl.length) { const g = h('div', 'fl'); d.fl.forEach(f => g.append(h('div', f.inline ? 'in' : '', `<b>${esc(f.name)}</b>${md(f.value)}`))); e.append(g); }
      if (ok(d.im)) e.append(img('im', d.im));
      if (ok(d.th)) e.append(img('th', d.th));
      if (d.ft || d.ts) { const f = h('div', 'ft'); if (ok(d.fi) && d.ft) f.append(img('', d.fi)); f.append(h('span', '', esc([d.ft, d.ts ? 'Today' : ''].filter(Boolean).join(' • ')))); e.append(f); }
      m.append(e);
    }
    if (d.bt.length) { const b = h('div', 'btns'); d.bt.forEach(x => b.append(h('span', x.style, esc(x.label)))); m.append(b); }
    if (!d.content && !d.has && !d.bt.length) m.append(h('div', 'txt', '<i>Nothing to preview. Start building your embed.</i>'));
    pv.append(m);
  }

  const STY = { Primary: 1, Secondary: 2, Success: 3, Danger: 4, Link: 5 };
  function code(d) {
    const p = {};
    if (d.content) p.content = d.content;
    if (d.has) {
      const e = {};
      if (/^#[0-9a-f]{6}$/i.test(d.color)) e.color = parseInt(d.color.slice(1), 16);
      if (d.title) e.title = d.title;
      if (d.title && ok(d.url)) e.url = d.url;
      if (d.an) { e.author = { name: d.an }; if (ok(d.ai)) e.author.icon_url = d.ai; if (ok(d.au)) e.author.url = d.au; }
      if (d.desc) e.description = d.desc;
      if (ok(d.th)) e.thumbnail = { url: d.th };
      if (d.fl.length) e.fields = d.fl.map(f => ({ name: f.name, value: f.value, inline: f.inline }));
      if (ok(d.im)) e.image = { url: d.im };
      if (d.ft) { e.footer = { text: d.ft }; if (ok(d.fi)) e.footer.icon_url = d.fi; }
      if (d.ts) e.timestamp = new Date().toISOString();
      p.embeds = [e];
    }
    if (d.bt.length) p.components = [{ type: 1, components: d.bt.map((b, i) => {
      const c = { type: 2, style: STY[b.style], label: b.label };
      if (b.style === 'Link') c.url = ok(b.url) ? b.url : 'https://example.com'; else c.custom_id = 'btn_' + (i + 1);
      return c;
    }) }];
    return JSON.stringify(p);
  }

  function update() {
    const d = data(); preview(d);
    const text = code(d); $('#cd').textContent = text;
    const n = d.title.length + d.desc.length + d.ft.length + d.an.length + d.fl.reduce((a, f) => a + f.name.length + f.value.length, 0);
    $('#cnt').textContent = n + '/6000'; $('#cnt').style.color = n > 6000 ? '#fda4af' : '';
  }

  $('#copy').addEventListener('click', async () => {
    const t = $('#cd').textContent, b = $('#copy');
    try { await navigator.clipboard.writeText(t); }
    catch { const a = h('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy code', 1600);
  });

  // Image upload through the proxy (the ImgBB key never reaches the browser)
  $$('.up').forEach(btn => {
    const inp = $('#' + btn.dataset.for), file = btn.nextElementSibling;
    const say = t => { btn.textContent = t; setTimeout(() => btn.textContent = 'Upload image', 2500); };
    btn.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0], cfg = (window.ENV || {}).UPLOAD_URL; if (!f) return;
      const url = cfg && !/YOUR-/.test(cfg) ? cfg : '/api/upload';
      if (f.size > 4 * 1024 * 1024) return say('Max 4 MB');
      btn.disabled = true; btn.textContent = 'Uploading...';
      try {
        const fd = new FormData(); fd.append('image', f);
        const r = await fetch(url, { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
        if (!r.ok || !j.url) throw new Error(j.error || 'Error ' + r.status);
        inp.value = j.url; inp.dispatchEvent(new Event('input', { bubbles: true })); say('Uploaded');
      } catch (e) { say(e.message && !/fetch/i.test(e.message) ? e.message : 'Upload failed, try again'); }
      btn.disabled = false; file.value = '';
    });
  });

  $$('.builder input,.builder textarea').forEach(e => e.addEventListener('input', update));
  update();
})();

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

  function code(d) {
    const imports = []; if (d.has) imports.push('EmbedBuilder');
    if (d.bt.length) imports.push('ActionRowBuilder', 'ButtonBuilder', 'ButtonStyle');
    const out = [];
    if (imports.length) out.push(`const { ${imports.join(', ')} } = require('discord.js');\n`);
    if (d.has) {
      const c = [];
      if (/^#[0-9a-f]{6}$/i.test(d.color)) c.push(`.setColor(${q(d.color.toUpperCase())})`);
      if (d.title) c.push(`.setTitle(${q(d.title)})`);
      if (d.title && ok(d.url)) c.push(`.setURL(${q(d.url)})`);
      if (d.an) { const a = { name: d.an }; if (ok(d.ai)) a.iconURL = d.ai; if (ok(d.au)) a.url = d.au; c.push(`.setAuthor(${q(a)})`); }
      if (d.desc) c.push(`.setDescription(${q(d.desc)})`);
      if (ok(d.th)) c.push(`.setThumbnail(${q(d.th)})`);
      if (d.fl.length) c.push(`.addFields(\n    ${d.fl.map(f => `{ name: ${q(f.name)}, value: ${q(f.value)}, inline: ${f.inline} }`).join(',\n    ')},\n  )`);
      if (ok(d.im)) c.push(`.setImage(${q(d.im)})`);
      if (d.ft) { const f = { text: d.ft }; if (ok(d.fi)) f.iconURL = d.fi; c.push(`.setFooter(${q(f)})`); }
      if (d.ts) c.push('.setTimestamp()');
      out.push(`const embed = new EmbedBuilder()\n  ${c.join('\n  ')};\n`);
    }
    if (d.bt.length) out.push(`const row = new ActionRowBuilder().addComponents(\n  ${d.bt.map((b, i) => `new ButtonBuilder()\n    .setLabel(${q(b.label)})\n    .setStyle(ButtonStyle.${b.style})\n    ` + (b.style === 'Link' ? `.setURL(${q(ok(b.url) ? b.url : 'https://example.com')})` : `.setCustomId(${q('btn_' + (i + 1))})`)).join(',\n  ')},\n);\n`);
    const o = []; if (d.content) o.push(`content: ${q(d.content)}`); if (d.has) o.push('embeds: [embed]'); if (d.bt.length) o.push('components: [row]');
    out.push(o.length ? `await channel.send({ ${o.join(', ')} });` : '// Add some content to generate code.');
    return out.join('\n');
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

  $$('.builder input,.builder textarea').forEach(e => e.addEventListener('input', update));
  update();
})();

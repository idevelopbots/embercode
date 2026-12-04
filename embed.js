(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const val = id => $('#' + id).value.trim(), q = JSON.stringify;
  const fields = [], btns = [];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ok = u => /^https?:\/\//i.test(u);
  const USER_PFP_PREVIEW = 'https://i.ibb.co/WNYrq2tL/GSRP-2.png';
  const thumbPreviewUrl = u => (u || '').trim() === '{user.pfp}' ? USER_PFP_PREVIEW : (ok(u) ? u.trim() : '');
  const thumbCodeUrl = u => (u || '').trim() === '{user.pfp}' ? '{user.pfp}' : (ok(u) ? u.trim() : '');
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const img = (cls, u) => { const e = h('img', cls); e.src = u; e.alt = ''; e.referrerPolicy = 'no-referrer'; return e; };

  // ===== Full Discord Markdown Parser =====
  function renderAnsi(raw) {
    const FG = {
      30: '#4f545c', 31: '#dc322f', 32: '#859900', 33: '#b58900',
      34: '#268bd2', 35: '#d33682', 36: '#2aa198', 37: '#ffffff'
    };
    const BG = {
      40: '#002b36', 41: '#cb4b16', 42: '#586e75', 43: '#657b83',
      44: '#839496', 45: '#6c71c4', 46: '#93a1a1', 47: '#fdf6e3'
    };
    let bold = false, under = false, fg = null, bg = null;
    const parts = raw.split(/((?:\x1b|\\u001b|\\e)\[[0-9;]*m)/gi);
    let out = '';
    for (const part of parts) {
      const m = part.match(/^(?:\x1b|\\u001b|\\e)\[([0-9;]*)m$/i);
      if (m) {
        const codes = (m[1] ? m[1].split(';') : ['0']).map(Number);
        for (const c of codes) {
          if (c === 0) { bold = false; under = false; fg = null; bg = null; }
          else if (c === 1) bold = true;
          else if (c === 4) under = true;
          else if (c === 22) bold = false;
          else if (c === 24) under = false;
          else if (c === 39) fg = null;
          else if (c === 49) bg = null;
          else if (FG[c]) fg = FG[c];
          else if (BG[c]) bg = BG[c];
        }
        continue;
      }
      if (!part) continue;
      const styles = [];
      if (bold) styles.push('font-weight:700');
      if (under) styles.push('text-decoration:underline');
      if (fg) styles.push('color:' + fg);
      if (bg) styles.push('background:' + bg, 'border-radius:2px', 'padding:0 2px');
      out += styles.length ? `<span style="${styles.join(';')}">${esc(part)}</span>` : esc(part);
    }
    return out;
  }

  function formatTimestamp(sec, style) {
    const d = new Date(Number(sec) * 1000);
    if (isNaN(d.getTime())) return esc(`<t:${sec}${style ? ':' + style : ''}>`);
    const f = style || 'f';
    let label = '';
    if (f === 't') label = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    else if (f === 'T') label = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    else if (f === 'd') label = d.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' });
    else if (f === 'D') label = d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
    else if (f === 'F') label = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    else if (f === 's') label = d.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    else if (f === 'S') label = d.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
    else if (f === 'R') {
      const diff = Math.round((d.getTime() - Date.now()) / 1000);
      const abs = Math.abs(diff);
      const rtf = typeof Intl !== 'undefined' && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }) : null;
      const fmtRel = (val, unit) => rtf ? rtf.format(val, unit) : (val < 0 ? `${Math.abs(val)} ${unit}s ago` : `in ${val} ${unit}s`);
      if (abs < 60) label = fmtRel(diff, 'second');
      else if (abs < 3600) label = fmtRel(Math.round(diff / 60), 'minute');
      else if (abs < 86400) label = fmtRel(Math.round(diff / 3600), 'hour');
      else if (abs < 2592000) label = fmtRel(Math.round(diff / 86400), 'day');
      else if (abs < 31536000) label = fmtRel(Math.round(diff / 2592000), 'month');
      else label = fmtRel(Math.round(diff / 31536000), 'year');
    } else {
      label = d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
    const fullTitle = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return `<span class="dc-ts" title="${esc(fullTitle)}">${esc(label)}</span>`;
  }

  function mdInline(raw, opts = {}) {
    const tokens = [];
    const stash = html => {
      const id = `\x00T${tokens.length}\x00`;
      tokens.push(html);
      return id;
    };

    let s = String(raw);

    // 1. Inline code (`...` or ``...``)
    s = s.replace(/``([^\n]+?)``|`([^`\n]+?)`/g, (_, a, b) => stash(`<code>${esc(a ?? b)}</code>`));

    // 2. Masked links [text](url) or [text](<url>)
    if (!opts.noLinks) {
      s = s.replace(/\[([^\]]+)\]\(<?(https?:\/\/[^\s)>]+)>?\)/gi, (_, label, url) =>
        stash(`<a class="dc-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${mdInline(label, { noLinks: true })}</a>`)
      );
    }

    // 3. Suppressed embed links <https://...>
    s = s.replace(/<(https?:\/\/[^>]+)>/gi, (_, url) =>
      stash(`<a class="dc-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>`)
    );

    // 4. Timestamps <t:UNIX> or <t:UNIX:STYLE>
    s = s.replace(/<t:(-?\d+)(?::([tTdDfFsSR]))?>/g, (_, ts, style) => stash(formatTimestamp(ts, style)));

    // 5. Mentions & Slash Command Links
    s = s.replace(/<@!?(\d+)>/g, (_, id) => stash(`<span class="dc-men" title="User ID: ${esc(id)}">@User</span>`));
    s = s.replace(/<@&(\d+)>/g, (_, id) => stash(`<span class="dc-men role" title="Role ID: ${esc(id)}">@Role</span>`));
    s = s.replace(/<#(\d+)>/g, (_, id) => stash(`<span class="dc-men" title="Channel ID: ${esc(id)}">#channel</span>`));
    s = s.replace(/<\/([a-zA-Z0-9_-]+(?:\s+[a-zA-Z0-9_-]+)*):(\d+)>/g, (_, name, id) =>
      stash(`<span class="dc-men" title="Command ID: ${esc(id)}">/${esc(name)}</span>`)
    );

    // 6. Custom & Animated Emojis <:name:id> / <a:name:id>
    s = s.replace(/<(a)?:([a-zA-Z0-9_~]+):(\d+)>/g, (_, anim, name, id) => {
      const ext = anim ? 'gif' : 'webp';
      const url = `https://cdn.discordapp.com/emojis/${id}.${ext}?size=48&quality=lossless`;
      return stash(`<img class="dc-emoji" src="${url}" alt=":${esc(name)}:" title=":${esc(name)}:" referrerpolicy="no-referrer">`);
    });

    // Escape remaining raw HTML characters
    s = esc(s);

    // 7. Bare URLs
    if (!opts.noLinks) {
      s = s.replace(/(^|[\s(>])(https?:\/\/[^\s<)]+)/gi, (_, pre, url) =>
        `${pre}<a class="dc-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`
      );
    }

    // 8. Spoilers ||text||
    s = s.replace(/\|\|(.+?)\|\|/g, '<span class="dc-spoil" tabindex="0" role="button" title="Click to reveal spoiler">$1</span>');

    // 9. Underline combinations + Bold / Italics / Strikethrough
    s = s.replace(/__\*\*\*(.+?)\*\*\*__/g, '<u><b><i>$1</i></b></u>');
    s = s.replace(/__\*\*(.+?)\*\*__/g, '<u><b>$1</b></u>');
    s = s.replace(/__\*(.+?)\*__/g, '<u><i>$1</i></u>');
    s = s.replace(/__(.+?)__/g, '<u>$1</u>');
    s = s.replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>');
    s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    s = s.replace(/(^|[^\*])\*([^\*\n]+?)\*(?!\*)/g, '$1<i>$2</i>');
    s = s.replace(/(^|\W)_([^_\n]+?)_(?=\W|$)/g, '$1<i>$2</i>');
    s = s.replace(/~~(.+?)~~/g, '<s>$1</s>');

    // Restore stashed HTML tokens
    s = s.replace(/\x00T(\d+)\x00/g, (_, idx) => tokens[Number(idx)]);
    return s;
  }

  function md(src, singleLine = false) {
    if (!src) return '';
    if (singleLine) return mdInline(src);

    const blocks = [];
    const stashBlock = html => {
      const id = `\x00B${blocks.length}\x00`;
      blocks.push(html);
      return id;
    };

    // Extract multi-line & single-line fenced code blocks first
    let text = String(src).replace(/```([a-zA-Z0-9_-]*)\n([\s\S]*?)```|```([^\n`]+)```/g, (_, lang, multi, single) => {
      if (single != null) {
        return stashBlock(`<pre class="dc-pre"><code>${esc(single)}</code></pre>`);
      }
      const l = (lang || '').trim().toLowerCase();
      const body = multi.replace(/\n$/, '');
      if (l === 'ansi') {
        return stashBlock(`<pre class="dc-pre ansi"><span class="dc-lang">ANSI</span><code>${renderAnsi(body)}</code></pre>`);
      }
      const badge = l ? `<span class="dc-lang">${esc(l)}</span>` : '';
      return stashBlock(`<pre class="dc-pre">${badge}<code>${esc(body)}</code></pre>`);
    });

    const lines = text.split('\n');
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Stashed code block
      const bMatch = line.trim().match(/^\x00B(\d+)\x00$/);
      if (bMatch) {
        out.push(blocks[Number(bMatch[1])]);
        i++;
        continue;
      }

      // Multi-line block quote (>>> ...)
      if (/^>>>(?:\s|$)/.test(line)) {
        const rest = [line.replace(/^>>>\s?/, ''), ...lines.slice(i + 1)];
        out.push(`<blockquote class="dc-quote">${md(rest.join('\n'))}</blockquote>`);
        break;
      }

      // Single-line block quote (> ...) - consecutive lines merge into one quote
      if (/^>(?:\s|$)/.test(line)) {
        const qLines = [];
        while (i < lines.length && /^>(?:\s|$)/.test(lines[i])) {
          qLines.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push(`<blockquote class="dc-quote">${md(qLines.join('\n'))}</blockquote>`);
        continue;
      }

      // Headings (#, ##, ###) and Subtext (-#)
      const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        const lvl = hMatch[1].length;
        out.push(`<div class="dc-h dc-h${lvl}">${mdInline(hMatch[2])}</div>`);
        i++;
        continue;
      }
      const subMatch = line.match(/^-#\s+(.+)$/);
      if (subMatch) {
        out.push(`<div class="dc-sub">${mdInline(subMatch[1])}</div>`);
        i++;
        continue;
      }

      // Bulleted list (- item or * item)
      if (/^[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          items.push(`<li>${mdInline(lines[i].replace(/^[-*]\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ul class="dc-ul">${items.join('')}</ul>`);
        continue;
      }

      // Numbered list (1. item)
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        const start = parseInt(line, 10) || 1;
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push(`<li>${mdInline(lines[i].replace(/^\d+\.\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ol class="dc-ol" start="${start}">${items.join('')}</ol>`);
        continue;
      }

      // Regular line (expand any inline-embedded code blocks if present)
      const rendered = mdInline(line).replace(/\x00B(\d+)\x00/g, (_, idx) => blocks[Number(idx)]);
      out.push(rendered);
      i++;
    }

    // Join lines cleanly (block elements don't need extra <br> around them)
    let html = '';
    for (let j = 0; j < out.length; j++) {
      const cur = out[j];
      const isBlock = /^<(?:pre|blockquote|div class="dc-(?:h|sub)"|ul|ol)\b/.test(cur);
      if (j > 0) {
        const prev = out[j - 1];
        const prevBlock = /^<(?:pre|blockquote|div class="dc-(?:h|sub)"|ul|ol)\b/.test(prev);
        if (!isBlock && !prevBlock) html += '<br>';
      }
      html += cur;
    }
    return html;
  }

  // Click or keyboard reveal for ||spoilers||
  document.addEventListener('click', e => {
    const sp = e.target.closest('.dc-spoil');
    if (sp) sp.classList.add('open');
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('dc-spoil')) {
      e.preventDefault();
      e.target.classList.add('open');
    }
  });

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
        else { inp = h('input'); inp.type = type === 'check' ? 'checkbox' : 'text'; if (type === 'check') { inp.className = 'tog'; inp.checked = o[k]; } else inp.value = o[k]; }
        inp.addEventListener('input', () => { o[k] = type === 'check' ? inp.checked : inp.value; update(); });
        if (type === 'check') { l.append(h('span', '', name), inp); } else { l.append(name, inp); }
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
    if (d.content) m.append(h('div', 'txt md', md(d.content)));
    if (d.has) {
      const e = h('div', 'emb'); e.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#F43F5E';
      if (d.an) { const a = h('div', 'au'); if (ok(d.ai)) a.append(img('', d.ai)); a.append(h('span', '', esc(d.an))); e.append(a); }
      if (d.title) { const t = ok(d.url) ? h('a', 'ti', md(d.title, true)) : h('div', 'ti', md(d.title, true)); if (ok(d.url)) t.href = d.url; e.append(t); }
      if (d.desc) e.append(h('div', 'de md', md(d.desc)));
      if (d.fl.length) { const g = h('div', 'fl'); d.fl.forEach(f => g.append(h('div', (f.inline ? 'in ' : '') + 'md', `<b>${md(f.name, true)}</b>${md(f.value)}`))); e.append(g); }
      if (ok(d.im)) e.append(img('im', d.im));
      const thPv = thumbPreviewUrl(d.th);
      if (thPv) e.append(img('th', thPv));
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
      const thCd = thumbCodeUrl(d.th);
      if (thCd) e.thumbnail = { url: thCd };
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
      const f = file.files[0];
      
      // Use ENV config if available, otherwise fallback
      const cfg = window.ENV || {};
      const apiKey = cfg.IMGBB_API_KEY || 'b11040e46020ab982cb5c48dc24945a1';
      const endpoint = cfg.IMGBB_ENDPOINT || 'https://api.imgbb.com/1/upload';

      if (!f) return;
      
      if (f.size > 4 * 1024 * 1024) return say('Max 4 MB');
      btn.disabled = true; btn.textContent = 'Uploading...';
      
      try {
        const fd = new FormData(); 
        fd.append('image', f);
        
        // Construct URL with API Key
        const url = `${endpoint}?key=${apiKey}`;
        
        const r = await fetch(url, { method: 'POST', body: fd }), j = await r.json().catch(() => ({}));
        if (!r.ok || !j.data || !j.data.url) throw new Error(j.error?.message || 'Error ' + r.status);
        
        inp.value = j.data.url;
        inp.dispatchEvent(new Event('input', { bubbles: true })); say('Uploaded');
      } catch (e) { say(e.message && !/fetch/i.test(e.message) ? e.message : 'Upload failed, try again'); }
      btn.disabled = false; file.value = '';
    });
  }
  $$('.up').forEach(b => wire(b, $('#' + b.dataset.for), b.nextElementSibling));

  $$('.builder input,.builder textarea').forEach(e => e.addEventListener('input', update));

  // ===== Components V2 builder =====
  (() => {
    if (window.CB_V2) return;
    window.CB_V2 = true;
    { const w = $('#v2warn'); if (w) w.hidden = true; }
    const FLAG = 32768, STY = { Primary: 1, Secondary: 2, Success: 3, Danger: 4, Link: 5 }, SK = Object.keys(STY);
    const DEF = { con: ['Container', 'Groups components with a colour edge'], text: ['Text', 'Markdown text'], sec: ['Section', 'Text with a button or thumbnail'],
      sep: ['Separator', 'A spacer or divider line'], row: ['Buttons', 'Up to 5 buttons'], img: ['Image gallery', '1 to 10 images'] };
    let uid = 0, bn = 0, popId = null, componentId = 0;
    const mk = t => ({ id: ++uid, t, vis: true, min: false, ...({
      con: { color: '#F43F5E', spoiler: false, kids: [] }, text: { text: 'Nothing yet, make your embed!' },
      sec: { text: 'Section text', acc: 'button', label: 'Click', style: 'Primary', url: '', thumb: '' },
      sep: { divider: true, spacing: 'Small' }, row: { buttons: [{ label: 'Here is what your button looks like!', style: 'Primary', url: '' }] }, img: { items: [''] } }[t]) });
    const nodes = [];
    const find = (id, arr = nodes) => { for (let i = 0; i < arr.length; i++) { if (arr[i].id === id) return { arr, i }; if (arr[i].kids) { const r = find(id, arr[i].kids); if (r) return r; } } };
    const ensureImgItems = n => {
      if (!Array.isArray(n.items)) {
        const legacy = typeof n.urls === 'string' ? n.urls.split('\n').map(s => s.trim()).filter(Boolean) : [];
        n.items = legacy.length ? legacy.slice(0, 10) : [''];
        delete n.urls;
      }
      if (!n.items.length) n.items.push('');
      return n.items;
    };
    const urls = n => ensureImgItems(n).map(s => s.trim()).filter(ok).slice(0, 10);

    function summary(n) {
      if (n.t === 'con') { const k = n.kids.length; return k === 1 ? '1 component' : k + ' components'; }
      if (n.t === 'row') { const b = n.buttons.length; return b === 1 ? '1 button' : b + ' buttons'; }
      if (n.t === 'img') { const u = urls(n).length; return u === 1 ? '1 image' : u + ' images'; }
      if (n.t === 'sep') return n.spacing + (n.divider ? ' · line' : '');
      if (n.t === 'text' || n.t === 'sec') {
        const s = n.text.replace(/\s+/g, ' ').trim();
        return s ? (s.length > 26 ? s.slice(0, 26) + '…' : s) : 'Empty';
      }
      return '';
    }

    function animateReorder(mutateFn) {
      const before = new Map();
      $$('#cv .card[data-id]').forEach(el => {
        before.set(el.dataset.id, el.getBoundingClientRect().top);
      });
      mutateFn();
      requestAnimationFrame(() => {
        $$('#cv .card[data-id]').forEach(el => {
          const prevTop = before.get(el.dataset.id);
          if (prevTop == null) return;
          const dy = prevTop - el.getBoundingClientRect().top;
          if (Math.abs(dy) < 1) return;
          el.style.transition = 'none';
          el.style.transform = `translateY(${dy}px)`;
          el.getBoundingClientRect();
          el.style.transition = 'transform .28s cubic-bezier(.16,1,.3,1)';
          el.style.transform = '';
          el.addEventListener('transitionend', function clean(ev) {
            if (ev.propertyName === 'transform') {
              el.style.transition = '';
              el.removeEventListener('transitionend', clean);
            }
          });
        });
      });
    }

    $$('.modes [data-m]').forEach(b => b.addEventListener('click', () => {
      $$('.modes [data-m]').forEach(x => x.setAttribute('aria-selected', x === b));
      $('#classic').hidden = b.dataset.m !== 'classic'; $('#v2').hidden = b.dataset.m !== 'v2';
    }));
    $$('[data-v]').forEach(b => b.addEventListener('click', () => {
      $$('[data-v]').forEach(x => x.setAttribute('aria-selected', x === b));
      $('#vpv').hidden = b.dataset.v !== 'pv'; $('#vcd').hidden = b.dataset.v !== 'cd';
    }));

    function fld(p, o, k, name, type, opts, redraw, onEdit) {
      const l = h('label', type === 'check' ? 'chk' : ''), area = type === 'area'; let i;
      if (type === 'select') { i = h('select'); opts.forEach(x => i.add(new Option(x, x))); i.value = o[k]; }
      else if (area) { i = h('textarea'); i.rows = 3; i.value = o[k]; }
      else { i = h('input'); i.type = type === 'check' ? 'checkbox' : type === 'color' ? 'color' : 'text'; if (type === 'check') { i.className = 'tog'; i.checked = o[k]; } else { i.value = o[k]; if (type === 'url') i.placeholder = 'https://...'; } }
      i.addEventListener('input', () => { o[k] = type === 'check' ? i.checked : i.value; if (onEdit) onEdit(); if (!redraw) update(); });
      if (redraw) i.addEventListener('change', render);
      type === 'check' ? l.append(h('span', '', name), i) : l.append(name, i);
      if (type === 'url') {
        const b = h('button', 'mini', 'Upload image'), f = h('input'); b.type = 'button'; f.type = 'file'; f.accept = 'image/*'; f.hidden = true;
        l.append(b, f); wire(b, i, f);
      }
      p.append(l);
    }

    const zones = new Map();
    let drag = null;

    function startBlockDrag(e, opts) {
      if (e.button !== 0 || e.target.closest('button,input,textarea,select,label')) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      let started = false, raf = 0, lastX = startX, lastY = startY;

      const syncGhost = () => {
        raf = 0;
        if (!drag) return;
        const x = lastX - drag.ox, y = lastY - drag.oy;
        drag.ghost.style.transform = `translate3d(${x}px,${y}px,0) rotate(1.6deg) scale(1.02)`;
      };

      const onMove = ev => {
        lastX = ev.clientX;
        lastY = ev.clientY;

        if (!started) {
          if (Math.hypot(lastX - startX, lastY - startY) < 5) return;
          started = true;
          const rect = opts.sourceEl.getBoundingClientRect();
          const ghost = opts.ghostEl.cloneNode(true);
          ghost.classList.add('block-drag');
          ghost.style.width = rect.width + 'px';
          ghost.style.transform = `translate3d(${rect.left}px,${rect.top}px,0) rotate(1.6deg) scale(1.02)`;
          document.body.append(ghost);

          const slot = h('div', 'block-slot');
          slot.style.height = (opts.kind === 'move' ? Math.min(rect.height, 96) : 52) + 'px';

          if (opts.kind === 'move') opts.sourceEl.style.display = 'none';
          document.body.style.cursor = 'grabbing';

          drag = {
            kind: opts.kind,
            type: opts.type,
            node: opts.node || null,
            sourceEl: opts.sourceEl,
            ghost,
            slot,
            ox: startX - rect.left,
            oy: startY - rect.top,
            targetArr: null,
            targetIdx: 0
          };
        }

        if (!raf) raf = requestAnimationFrame(syncGhost);

        const hits = document.elementsFromPoint(lastX, lastY);
        let dz = null;
        for (const el of hits) {
          if (el.classList && el.classList.contains('dz')) {
            if (drag.sourceEl && drag.sourceEl.contains(el)) continue;
            const arr = zones.get(el);
            if (arr !== nodes && drag.type === 'con') continue;
            dz = el;
            break;
          }
        }

        $$('.dz.over').forEach(z => { if (z !== dz) z.classList.remove('over'); });

        if (dz) {
          dz.classList.add('over');
          const arr = zones.get(dz);
          const cards = [...dz.children].filter(c => c.classList.contains('card') && c.style.display !== 'none');
          let idx = 0;
          for (const c of cards) {
            const r = c.getBoundingClientRect();
            if (lastY > r.top + r.height / 2) idx++; else break;
          }
          const ref = cards[idx] || null;
          if (drag.slot.parentElement !== dz || drag.slot.nextSibling !== ref) {
            if (ref) dz.insertBefore(drag.slot, ref);
            else dz.append(drag.slot);
          }
          drag.targetArr = arr;
          drag.targetIdx = idx;
        } else {
          drag.slot.remove();
          drag.targetArr = null;
        }
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        if (raf) cancelAnimationFrame(raf);

        if (!started) {
          if (opts.onClick) opts.onClick();
          return;
        }

        document.body.style.cursor = '';
        drag.ghost.remove();
        drag.slot.remove();
        $$('.dz.over').forEach(z => z.classList.remove('over'));
        if (drag.kind === 'move' && drag.sourceEl) drag.sourceEl.style.display = '';

        if (drag.targetArr) {
          const targetArr = drag.targetArr, targetIdx = drag.targetIdx;
          if (drag.kind === 'new') {
            const created = mk(drag.type);
            popId = created.id;
            animateReorder(() => {
              targetArr.splice(targetIdx, 0, created);
              render();
            });
          } else if (drag.kind === 'move' && drag.node) {
            const moving = drag.node;
            const r = find(moving.id);
            if (r) {
              popId = moving.id;
              animateReorder(() => {
                r.arr.splice(r.i, 1);
                targetArr.splice(targetIdx, 0, moving);
                render();
              });
            }
          }
        }
        drag = null;
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    }

    function build(el, arr, nested) {
      zones.set(el, arr);
      el.textContent = ''; el.className = 'dz' + (nested ? ' nest' : '');
      arr.forEach((n, idx) => {
        const c = h('div', 'card' + (n.vis === false ? ' muted' : '') + (n.min ? ' min' : '') + (popId === n.id ? ' block-pop' : ''));
        c.dataset.id = n.id;
        const hd = h('div', 'chd'), g = h('span', 'grip', '&#8942;&#8942;'), del = h('button', 'mini del', 'Remove');
        hd.title = 'Click to minimize/expand, or drag to reorder'; del.type = 'button';

        const col = h('button', 'colbtn', '&#9662;');
        col.type = 'button';
        col.title = n.min ? 'Expand component' : 'Minimize component';
        col.setAttribute('aria-expanded', String(!n.min));

        const sub = h('span', 'csub', esc(summary(n)));
        const refreshSub = () => { sub.textContent = summary(n); };

        const toggleMin = () => {
          n.min = !n.min;
          refreshSub();
          c.classList.toggle('min', n.min);
          col.title = n.min ? 'Expand component' : 'Minimize component';
          col.setAttribute('aria-expanded', String(!n.min));
        };

        col.addEventListener('click', toggleMin);
        hd.addEventListener('pointerdown', e => startBlockDrag(e, {
          kind: 'move',
          type: n.t,
          node: n,
          sourceEl: c,
          ghostEl: c,
          onClick: toggleMin
        }));

        const titleWrap = h('div', 'ctitle');
        titleWrap.append(h('b', '', DEF[n.t][0]), sub);

        const visLbl = h('label', 'vis'), visInp = h('input');
        visLbl.title = 'Toggle visibility in preview & JSON';
        visInp.type = 'checkbox'; visInp.className = 'tog'; visInp.checked = n.vis !== false;
        visInp.addEventListener('change', () => {
          n.vis = visInp.checked;
          c.classList.toggle('muted', !n.vis);
          update();
        });
        visLbl.append(h('span', '', 'Visible'), visInp);

        const up = h('button', 'mini mv', '↑'), dn = h('button', 'mini mv', '↓');
        up.type = 'button'; up.title = 'Move up'; up.disabled = idx === 0;
        dn.type = 'button'; dn.title = 'Move down'; dn.disabled = idx === arr.length - 1;
        up.addEventListener('click', () => animateReorder(() => { [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]; render(); }));
        dn.addEventListener('click', () => animateReorder(() => { [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]]; render(); }));

        del.addEventListener('click', () => animateReorder(() => { const r = find(n.id); r.arr.splice(r.i, 1); render(); }));
        hd.append(g, col, titleWrap, visLbl, up, dn, del);
        const bd = h('div', 'cbody');
        body(bd, n, refreshSub);
        c.append(hd, bd);
        el.append(c);
      });
    }
    function body(c, n, onEdit) {
      if (n.t === 'text') fld(c, n, 'text', 'Text (supports markdown)', 'area', null, false, onEdit);
      if (n.t === 'sep') { fld(c, n, 'divider', 'Show divider line', 'check', null, false, onEdit); fld(c, n, 'spacing', 'Spacing', 'select', ['Small', 'Large'], false, onEdit); }
      if (n.t === 'img') {
        const items = ensureImgItems(n);
        items.forEach((u, i) => {
          const x = h('div', 'item');
          const l = h('label', '', `Image ${i + 1} URL`);
          const inp = h('input');
          inp.type = 'text';
          inp.placeholder = 'https://...';
          inp.value = u;
          inp.addEventListener('input', () => {
            items[i] = inp.value;
            if (onEdit) onEdit();
            update();
          });
          const upBtn = h('button', 'mini', 'Upload image');
          upBtn.type = 'button';
          const file = h('input');
          file.type = 'file';
          file.accept = 'image/*';
          file.hidden = true;
          l.append(inp, upBtn, file);
          wire(upBtn, inp, file);
          x.append(l);
          if (items.length > 1) {
            const d = h('button', 'mini del', 'Remove image');
            d.type = 'button';
            d.addEventListener('click', () => { items.splice(i, 1); render(); });
            x.append(d);
          }
          c.append(x);
        });
        if (items.length < 10) {
          const a = h('button', 'mini', 'Add image');
          a.type = 'button';
          a.addEventListener('click', () => { items.push(''); render(); });
          c.append(a);
        }
      }
      if (n.t === 'row') {
        n.buttons.forEach((b, i) => {
          const x = h('div', 'item'); fld(x, b, 'label', 'Label', 'text'); fld(x, b, 'style', 'Style', 'select', SK); fld(x, b, 'url', 'URL (Link style only)', 'text');
          const d = h('button', 'mini del', 'Remove button'); d.type = 'button'; d.addEventListener('click', () => { n.buttons.splice(i, 1); render(); }); x.append(d); c.append(x);
        });
        if (n.buttons.length < 5) { const a = h('button', 'mini', 'Add button'); a.type = 'button'; a.addEventListener('click', () => { n.buttons.push({ label: 'Button', style: 'Primary', url: '' }); render(); }); c.append(a); }
      }
      if (n.t === 'sec') {
        fld(c, n, 'text', 'Text', 'area', null, false, onEdit); fld(c, n, 'acc', 'Accessory', 'select', ['button', 'thumbnail'], true);
        if (n.acc === 'button') { fld(c, n, 'label', 'Button label', 'text'); fld(c, n, 'style', 'Style', 'select', SK); fld(c, n, 'url', 'URL (Link style only)', 'text'); }
        else fld(c, n, 'thumb', 'Thumbnail URL', 'url');
      }
      if (n.t === 'con') { fld(c, n, 'color', 'Accent colour', 'color'); fld(c, n, 'spoiler', 'Mark as spoiler', 'check'); const z = h('div'); build(z, n.kids, true); c.append(z); }
    }

    const pal = $('#pal');
    Object.keys(DEF).forEach(t => {
      const c = h('div', 'chip', DEF[t][0]); c.title = DEF[t][1]; c.tabIndex = 0;
      const add = () => {
        const created = mk(t);
        popId = created.id;
        nodes.push(created);
        render();
      };
      c.addEventListener('pointerdown', e => startBlockDrag(e, {
        kind: 'new',
        type: t,
        sourceEl: c,
        ghostEl: c,
        onClick: add
      }));
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(); } });
      pal.append(c);
    });

    const btnEl = b => h('span', b.style, esc(b.label || 'Button'));
    function view(n) {
      if (n.vis === false) return null;
      if (n.t === 'text') return h('div', 'v2t md', md(n.text));
      if (n.t === 'sep') return h('div', 'v2s ' + n.spacing + (n.divider ? ' line' : ''));
      if (n.t === 'row') { const r = h('div', 'btns'); n.buttons.forEach(b => r.append(btnEl(b))); return r; }
      if (n.t === 'img') { const g = h('div', 'v2g'); urls(n).forEach(u => g.append(img('', u))); return g; }
      if (n.t === 'sec') {
        const s = h('div', 'v2sec'); s.append(h('div', 'v2t md', md(n.text)));
        if (n.acc === 'button') { const w = h('div', 'btns'); w.append(btnEl(n)); s.append(w); }
        else { const thPv = thumbPreviewUrl(n.thumb); if (thPv) s.append(img('', thPv)); }
        return s;
      }
      const c = h('div', 'v2c'); c.style.borderLeftColor = /^#[0-9a-f]{6}$/i.test(n.color) ? n.color : '#F43F5E'; n.kids.forEach(k => { const v = view(k); if (v) c.append(v); }); return c;
    }

    const bt = b => { const c = { type: 2, style: STY[b.style], label: b.label || 'Button' }; if (b.style === 'Link') c.url = ok(b.url) ? b.url : 'https://example.com'; else c.custom_id = 'btn_' + (++bn); return c; };
    function conv(n) {
      if (n.vis === false) return null;
      if (n.t === 'text') return n.text.trim() ? {type: 10,id: ++componentId,content: n.text} : null;
      if (n.t === 'sep') return { type: 14, divider: n.divider, spacing: n.spacing === 'Large' ? 2 : 1 };
      if (n.t === 'row') return n.buttons.length ? { type: 1, components: n.buttons.map(bt) } : null;
      if (n.t === 'img') return urls(n).length ? { type: 12, items: urls(n).map(u => ({ media: { url: u } })) } : null;
      if (n.t === 'sec') {
        if (!n.text.trim()) return null; const t = { type: 10, content: n.text };
        if (n.acc === 'button') return { type: 9, components: [t], accessory: bt(n) };
        const thCd = thumbCodeUrl(n.thumb);
        return thCd ? { type: 9, components: [t], accessory: { type: 11, media: { url: thCd } } } : t;
      }
      const kids = n.kids.map(conv).filter(Boolean); if (!kids.length) return null;
      const c = {type: 17,  id: ++componentId,  components: kids,  spoiler: n.spoiler};
      if (/^#[0-9a-f]{6}$/i.test(n.color)) c.accent_color = parseInt(n.color.slice(1), 16); return c;
    }
    function update() {
      const pv = $('#vpv'); pv.textContent = ''; pv.append(img('', 'https://i.ibb.co/x8wcVxBW/GSRP-2.png'));
      const m = h('div', 'main', '<div class="who"><b>Cardinal</b><span class="app">APP</span><small>Today</small></div>');
      const visNodes = nodes.map(view).filter(Boolean);
      visNodes.forEach(v => m.append(v)); if (!visNodes.length) m.append(h('div', 'v2t', '<i>Drag a component here to start.</i>')); pv.append(m);
      bn = 0;componentId = 0;$('#vcd').textContent = JSON.stringify({  flags: FLAG,  components: nodes.map(conv).filter(Boolean)});
    }
    function render() { build($('#cv'), nodes, false); popId = null; update(); }

    $('#vcopy').addEventListener('click', async () => {
      const t = $('#vcd').textContent, b = $('#vcopy');
      try { await navigator.clipboard.writeText(t); } catch { const a = h('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
      b.textContent = 'Copied!'; setTimeout(() => b.textContent = 'Copy code', 1600);
    });

    const c = mk('con'); c.kids.push(mk('text'), mk('sep'), mk('row')); nodes.push(c); render();
  })();
  update();
})();


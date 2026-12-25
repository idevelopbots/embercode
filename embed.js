const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Properly convert a hex color string (e.g. "#5865f2") to a base-10 decimal integer for Discord embeds
const num = h => {
  if (!h) return 0;
  let clean = h.startsWith('#') ? h.slice(1) : h;
  return parseInt(clean, 16) || 0;
};

/* ---------- Placeholders (preview only) ---------- */
const PH_USER_ID = '000000000000000000';
const PH = {
  '{user.avatar}': 'https://i.ibb.co/1JbBjg6N/086775544b46d63fd21e4db47baefbf4.webp',
  '{user}': '<@' + PH_USER_ID + '>',
  '{server.members}': '0',
  '{server.name}': 'Hollow Support',
  '{server.boosts}': '67',
  '{server.icon}': 'https://i.postimg.cc/6qKLWwtR/adba13da4c83f18217dad6e467a396e5.jpg',
  '{server.banner}': 'https://i.postimg.cc/7LqBVgpg/7d6f9f514f8b293ef3c772ff034bbd72.jpg'
};
const PH_RE = new RegExp(Object.keys(PH).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
const subPH = v => typeof v === 'string' ? v.replace(PH_RE, m => PH[m])
  : Array.isArray(v) ? v.map(subPH)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, subPH(x)]))
  : v;

/* ---------- Discord markdown ---------- */
const fixAnsi = s => String(s).replace(/```ansi\n([\s\S]*?)```/g, (m, b) => '```ansi\n' + b.replace(/\\u001b|\\x1b|\\033/gi, '\u001b') + '```');

/* Timestamps */
function relTime(sec) {
  const d = sec - Date.now() / 1000, a = Math.abs(d);
  for (const [u, s] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]])
    if (a >= s || u === 'second') return new Intl.RelativeTimeFormat('en', { numeric: 'always' }).format(Math.round(d / s), u);
}

function fmtTs(n, st) {
  const d = new Date(n * 1000); if (isNaN(d)) return null;
  const D = o => d.toLocaleDateString('en-US', o), T = o => d.toLocaleTimeString('en-US', o);
  const tm = { hour: 'numeric', minute: '2-digit' }, tms = { hour: 'numeric', minute: '2-digit', second: '2-digit' };
  const sd = { year: 'numeric', month: '2-digit', day: '2-digit' }, ld = { year: 'numeric', month: 'long', day: 'numeric' };
  switch (st) {
    case 't': return T(tm);
    case 'T': return T(tms);
    case 'd': return D(sd);
    case 'D': return D(ld);
    case 'F': return D({ weekday: 'long', ...ld }) + ' ' + T(tm);
    case 's': return D(sd) + ', ' + T(tm);
    case 'S': return D(sd) + ', ' + T(tms);
    case 'R': return relTime(n);
    default: return D(ld) + ' ' + T(tm);
  }
}

/* Code blocks: syntax highlighting and ANSI colors */
const HL_KW = new Set('function return const let var if else for while do class new import from export default async await try catch finally throw def self None True False null true false undefined in of public private protected static void int string bool boolean fn struct impl use pub match elif lambda with as is not and or switch case break continue typeof this extends interface type enum package namespace using echo'.split(' '));
const HL_A = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
const HL_B = /(#[^\n]*|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;

function hl(code, lang) {
  const re = /^(py|python|sh|bash|shell|zsh|yaml|yml|rb|ruby|toml|ini|r)$/.test(lang) ? HL_B : HL_A;
  let out = '', last = 0;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(last, m.index)); last = m.index + m[0].length;
    const cls = m[1] ? 'hc' : m[2] ? 'hs' : m[3] ? 'hn' : HL_KW.has(m[4]) ? 'hk' : '';
    out += cls ? `<span class="${cls}">${esc(m[0])}</span>` : esc(m[0]);
  }
  return out + esc(code.slice(last));
}

const AF = { 30: '#4f545c', 31: '#dc322f', 32: '#859900', 33: '#b58900', 34: '#268bd2', 35: '#d33682', 36: '#2aa198', 37: '#ffffff' };
const AB = { 40: '#002b36', 41: '#cb4b16', 42: '#586e75', 43: '#657b83', 44: '#839496', 45: '#6c71c4', 46: '#93a1a1', 47: '#fdf6e3' };

function ansi(code) {
  let fg = '', bg = '', b = false, u = false, out = '', last = 0;
  const seg = t => { if (!t) return; const st = [fg && 'color:' + fg, bg && 'background:' + bg, b && 'font-weight:700', u && 'text-decoration:underline'].filter(Boolean).join(';'); out += st ? `<span style="${st}">${esc(t)}</span>` : esc(t); };
  for (const m of code.matchAll(/\u001b\[([\d;]*)m/g)) {
    seg(code.slice(last, m.index)); last = m.index + m[0].length;
    (m[1] || '0').split(';').forEach(x => { x = +x; if (x === 0) { fg = bg = ''; b = u = false; } else if (x === 1) b = true; else if (x === 4) u = true; else if (AF[x]) fg = AF[x]; else if (AB[x]) bg = AB[x]; });
  }
  seg(code.slice(last)); return out;
}

function codeBlock(code, lang) {
  code = code.replace(/\n$/, ''); lang = (lang || '').toLowerCase();
  return `<pre class="cb">${lang === 'ansi' ? ansi(code) : lang ? hl(code, lang) : esc(code)}</pre>`;
}

/* Inline formatting */
function inl(t) {
  const stash = [], keep = h => '\u0001' + (stash.push(h) - 1) + '\u0001', mn = x => keep(`<span class="mn">${x}</span>`);
  const link = (u, x) => keep(`<a href="${u}" target="_blank" rel="noopener">${x}</a>`);
  t = esc(t)
    .replace(/(\\[\s\S])|`+([^`]+?)`+/g, (m, e, c) => e ? m : keep(`<code>${c}</code>`))
    .replace(/\\(&(?:lt|gt|amp|quot);|[^\sA-Za-z0-9&;\u0001])/g, (_, c) => keep(c))
    .replace(/&lt;t:(-?\d+)(?::([tTdDfFsSR]))?&gt;/g, (m, n, s) => { const r = fmtTs(+n, s); return r ? keep(`<span class="mn tsm">${esc(r)}</span>`) : m; })
    .replace(/&lt;@&amp;(\d+)&gt;/g, () => mn('@role'))
    .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => mn(id === PH_USER_ID ? '@aeri' : '@user'))
    .replace(/&lt;#(\d+)&gt;/g, () => mn('#channel'))
    .replace(/&lt;\/([\w -]+):(\d+)&gt;/g, (_, n) => mn('/' + n))
    .replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, i) => keep(`<img class="emo" style="width:1.375em;height:1.375em;vertical-align:middle;display:inline-block" alt=":${n}:" title=":${n}:" src="https://cdn.discordapp.com/emojis/${i}.${a ? 'gif' : 'png'}?size=48" referrerpolicy="no-referrer" onerror="this.replaceWith(document.createTextNode(this.alt))">`))
    .replace(/\[([^\]]+)\]\((?:&lt;)?(https?:\/\/[^\s)]+?)(?:&gt;)?\)/g, (_, x, u) => link(u, x))
    .replace(/&lt;(https?:\/\/[^\s]+?)&gt;/g, (_, u) => link(u, u))
    .replace(/(https?:\/\/[^\s<]*[^\s<.,:;!?"')\]])/g, u => link(u, u))
    .replace(/@(everyone|here)\b/g, m => mn(m))
    .replace(/\|\|(.+?)\|\|/g, '<span class="spl">$1</span>')
    .replace(/__\*\*\*(.+?)\*\*\*__/g, '<u><b><i>$1</i></b></u>')
    .replace(/__\*\*(.+?)\*\*__/g, '<u><b>$1</b></u>')
    .replace(/__\*(.+?)\*__/g, '<u><i>$1</i></u>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<b><i>$1</i></b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(?!\s)(.+?)\*/g, '<i>$1</i>')
    .replace(/(^|[^\w])_(?!\s)(.+?)_(?=[^\w]|$)/g, '$1<i>$2</i>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>');
  const back = x => x.replace(/\u0001(\d+)\u0001/g, (_, i) => stash[i]);
  return back(back(t));
}

/* Blocks */
function md(src) {
  const out = [], parts = String(src ?? '').split(/```(?:([\w+-]*)\n)?([\s\S]*?)```/);
  for (let k = 0; k < parts.length; k += 3) {
    let p = parts[k] || '';
    if (k > 0) p = p.replace(/^\n/, ''); if (k + 3 < parts.length) p = p.replace(/\n$/, '');
    if (p !== '') {
      let all = false;
      p.split('\n').forEach(ln => {
        if (!all && /^>>> /.test(ln)) { all = true; ln = ln.slice(4); }
        const w = h => all ? `<div class="bq">${h}</div>` : h; let m;
        if (m = ln.match(/^(#{1,3}) (.+)/)) out.push(w(`<div class="mh${m[1].length}">${inl(m[2])}</div>`));
        else if (m = ln.match(/^-# (.+)/)) out.push(w(`<div class="mst">${inl(m[1])}</div>`));
        else if (m = ln.match(/^(\s*)[-*] (.+)/)) out.push(w(`<div class="li" style="margin-left:${Math.floor(m[1].length / 2) * 16}px"><span>&bull;</span><span>${inl(m[2])}</span></div>`));
        else if (m = ln.match(/^(\s*)(\d+)\. (.+)/)) out.push(w(`<div class="li" style="margin-left:${Math.floor(m[1].length / 2) * 16}px"><span>${m[2]}.</span><span>${inl(m[3])}</span></div>`));
        else if (!all && (m = ln.match(/^> (.*)/))) out.push(`<div class="bq">${inl(m[1])}</div>`);
        else if (ln === '') out.push('<div class="gap"></div>');
        else out.push(w(`<div>${inl(ln)}</div>`));
      });
    }
    if (k + 2 < parts.length) out.push(codeBlock(parts[k + 2], parts[k + 1]));
  }
  return out.join('');
}

let tt;
const toast = (m, ms = 2200) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), ms); };

function tf(label, val, cb, multi) {
  const w = document.createElement('div'); w.className = 'f';
  w.innerHTML = `<span>${label}</span>${multi ? '<textarea></textarea>' : '<input type="text">'}`;
  const i = w.lastChild; i.value = val || ''; i.oninput = () => cb(i.value); return w;
}

function imf(label, val, cb) {
  const w = document.createElement('div'); w.className = 'f';
  w.innerHTML = `<span>${label}</span><div class="img"><input type="url" placeholder="https://"><button type="button" class="mini">Upload</button><input type="file" accept="image/*" hidden></div>`;
  const [t, f] = w.querySelectorAll('input'), b = w.querySelector('button'); t.value = val || '';
  t.oninput = () => cb(t.value); b.onclick = () => f.click();
  f.onchange = async () => { if (!f.files[0]) return; const u = await upload(f.files[0], b); if (u) { t.value = u; cb(u); } f.value = ''; };
  return w;
}

function clr(val, cb) { const w = document.createElement('div'); w.className = 'f'; w.innerHTML = '<span>Color</span><input type="color">'; const i = w.lastChild; i.value = val; i.oninput = () => cb(i.value); return w; }
function chk(label, val, cb) { const l = document.createElement('label'); l.className = 'chk'; l.innerHTML = `<input type="checkbox"> ${label}`; const i = l.firstChild; i.checked = val; i.onchange = () => cb(i.checked); return l; }
function btn(label, cb, cls = 'mini') { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.onclick = cb; return b; }

/* ---------- Classic ---------- */
const C = { title: '', description: '', url: '', color: '#ffffff', cu: false, an: '', ai: '', ft: '', fi: '', th: '', img: '', ts: false, fields: [], btns: [] };
function buildClassic() {
  const p = $('#classic'); p.innerHTML = ''; const u = () => upd();
  p.append(tf('Title', C.title, v => { C.title = v; u(); }), tf('Description', C.description, v => { C.description = v; u(); }, 1), hint('Supports Discord markdown, <t:UNIX:R> timestamps, mentions, custom emoji and ```lang code blocks. In ```ansi blocks type \\u001b[31m for the escape character.'), tf('Title URL', C.url, v => { C.url = v; u(); }),
    chk('Accent color', C.cu, v => { C.cu = v; u(); }), clr(C.color, v => { C.color = v; C.cu = true; $('#classic .chk input').checked = true; u(); }), tf('Author name', C.an, v => { C.an = v; u(); }), imf('Author icon', C.ai, v => { C.ai = v; u(); }),
    imf('Thumbnail', C.th, v => { C.th = v; u(); }), imf('Image', C.img, v => { C.img = v; u(); }), tf('Footer text', C.ft, v => { C.ft = v; u(); }), imf('Footer icon', C.fi, v => { C.fi = v; u(); }),
    chk('Show timestamp', C.ts, v => { C.ts = v; u(); }));
  const h = document.createElement('h3'); h.textContent = 'Fields'; p.append(h);
  const fl = document.createElement('div'); p.append(fl);
  const draw = () => {
    fl.innerHTML = ''; C.fields.forEach((f, i) => {
      const c = document.createElement('div'); c.className = 'card';
      const hd = document.createElement('header'); hd.innerHTML = `<span>Field ${i + 1}</span>`;
      hd.append(btn('Remove', () => { C.fields.splice(i, 1); draw(); u(); }));
      c.append(hd, tf('Name', f.name, v => { f.name = v; u(); }), tf('Value', f.value, v => { f.value = v; u(); }), chk('Inline', f.inline, v => { f.inline = v; u(); })); fl.append(c);
    });
  };
  p.append(btn('Add field', () => { if (C.fields.length >= 25) return toast('Max 25 fields'); C.fields.push({ name: '', value: '', inline: false }); draw(); u(); }));
  draw();
  const bh = document.createElement('h3'); bh.textContent = 'Buttons'; p.append(bh);
  const bl = document.createElement('div'); p.append(bl);
  const drawB = () => { bl.innerHTML = ''; C.btns.forEach((b, i) => { const m = miniCard('Button ' + (i + 1), () => { C.btns.splice(i, 1); drawB(); u(); }); m.append(...editBtn(b, () => { drawB(); u(); }, u)); bl.append(m); }); };
  p.append(btn('Add button', () => { if (C.btns.length >= 25) return toast('Max 25 buttons'); C.btns.push(nb()); drawB(); u(); }));
  drawB();
}

function classicJSON() {
  const e = {}; 
  if (C.title) e.title = C.title; 
  if (C.description) e.description = fixAnsi(C.description); 
  if (C.url) e.url = C.url; 
  
  if (C.cu && C.color) {
    e.color = num(C.color);
  }

  if (C.an) { e.author = { name: C.an }; if (C.ai) e.author.icon_url = C.ai; }
  if (C.ft) { e.footer = { text: C.ft }; if (C.fi) e.footer.icon_url = C.fi; }
  if (C.th) e.thumbnail = { url: C.th }; if (C.img) e.image = { url: C.img };
  
  const f = C.fields.filter(x => x.name && x.value); 
  if (f.length) e.fields = f.map(x => ({ name: x.name, value: fixAnsi(x.value), inline: x.inline }));
  
  if (C.ts) e.timestamp = new Date().toISOString();
  
  const out = { embeds: [e] };
  const bs = C.btns.map(gBtn).filter(Boolean), rows = [];
  for (let i = 0; i < bs.length; i += 5) rows.push({ type: 1, components: bs.slice(i, i + 5) });
  if (rows.length) out.components = rows;
  return out;
}

/* ---------- Preview images ---------- */
const pimg = (u, c = '') => `<img${c ? ` class="${c}"` : ''} src="${esc(u)}" data-src="${esc(u)}" referrerpolicy="no-referrer" onerror="imgFail(this)">`;
function imgFail(el) {
  const n = +(el.dataset.n || 0), u = el.dataset.src;
  if (n < 3) { el.dataset.n = n + 1; setTimeout(() => { if (el.isConnected) el.src = u + (u.includes('?') ? '&' : '?') + 'r=' + (n + 1); }, 1200 * (n + 1)); return; }
  el.classList.add('bad'); el.alt = 'Image could not be loaded'; el.title = 'Image could not be loaded: ' + u;
}

function classicPV() {
  const j = subPH(classicJSON()), e = j.embeds[0];
  const rows = (j.components || []).map(r => `<div class="ar" style="margin-top:6px">${r.components.map(rBtn).join('')}</div>`).join('');
  return `<div class="e" style="border-color:${C.cu ? C.color : '#4e5058'}">${e.author ? `<div class="au">${e.author.icon_url ? `${pimg(e.author.icon_url, 'ic')}` : ''}${esc(e.author.name)}</div>` : ''}
  ${e.title ? `<div class="ti">${e.url ? `<a>${esc(e.title)}</a>` : esc(e.title)}</div>` : ''}${e.description ? `<div>${md(e.description)}</div>` : ''}
  ${e.fields ? `<div class="fs">${e.fields.map(f => `<div class="${f.inline ? 'in' : ''}"><b>${esc(f.name)}</b>${md(f.value)}</div>`).join('')}</div>` : ''}
  ${e.image ? `${pimg(e.image.url, 'big')}` : ''}${e.thumbnail ? `${pimg(e.thumbnail.url, 'th')}` : ''}
  ${e.footer ? `<div class="ft">${e.footer.icon_url ? `${pimg(e.footer.icon_url, 'ic')}` : ''}${esc(e.footer.text)}</div>` : ''}</div>${rows}`;
}

/* ---------- Components v2 ---------- */
let uidn = 0; const uid = p => p + '_' + (++uidn);
const nb = () => ({ label: 'Click me', style: 1, url: '', cid: uid('button'), dis: false });
const ns = () => ({ cid: uid('select'), ph: '', min: '1', max: '1', opts: [{ label: 'Option 1', value: '1', desc: '' }] });
const NEW = {
  container: () => ({ t: 'container', useColor: false, color: '#ffffff', spoiler: false, children: [] }),
  text: () => ({ t: 'text', content: '' }),
  section: () => ({ t: 'section', content: '', acc: 'thumb', thumb: '', tdesc: '', btn: nb() }),
  row: () => ({ t: 'row', kind: 'buttons', btns: [nb()], sel: ns() }),
  separator: () => ({ t: 'separator', divider: true, spacing: 1 }),
  gallery: () => ({ t: 'gallery', items: [{ url: '', desc: '', spoiler: false }] }),
  label: () => ({ t: 'label', label: '', desc: '', kind: 'input', inp: { cid: uid('input'), style: 1, ph: '', req: true, min: '', max: '' }, sel: ns() })
};
const NAMES = { container: 'Container', section: 'Section', row: 'Action Row', separator: 'Separator', text: 'Text Display', gallery: 'Media Gallery', label: 'Label' };
const V = { mode: 'msg', title: 'My modal', cid: 'my_modal', M: [], D: [] };
V.M = [{ ...NEW.container(), children: [{ t: 'text', content: '## Hello from Hollow!\nWrite your message here.' }] }]; V.D = [NEW.label()];
const cur = () => V.mode === 'msg' ? V.M : V.D;
const BS = [[1, 'Primary'], [2, 'Secondary'], [3, 'Success'], [4, 'Danger'], [5, 'Link (external URL)']];
function sl(label, opts, val, cb) { const w = document.createElement('div'); w.className = 'f'; w.innerHTML = `<span>${label}</span><select>${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`; const s = w.lastChild; s.value = val; s.onchange = () => cb(s.value); return w; }
const hint = t => { const d = document.createElement('p'); d.className = 'hint'; d.textContent = t; return d; };
function miniCard(title, onRemove) { const c = document.createElement('div'); c.className = 'card'; const h = document.createElement('header'); h.innerHTML = `<span>${title}</span>`; if (onRemove) h.append(btn('Remove', onRemove)); c.append(h); return c; }
function editBtn(b, rb, u) {
  return [tf('Label', b.label, v => { b.label = v; u(); }), sl('Style', BS, b.style, v => { b.style = +v; rb(); }),
  b.style == 5 ? tf('URL', b.url, v => { b.url = v; u(); }) : tf('Custom ID', b.cid, v => { b.cid = v; u(); }), chk('Disabled', b.dis, v => { b.dis = v; u(); })];
}
function editSel(s, rb, u) {
  const d = document.createElement('div');
  d.append(tf('Custom ID', s.cid, v => { s.cid = v; u(); }), tf('Placeholder', s.ph, v => { s.ph = v; u(); }), tf('Min selections', s.min, v => { s.min = v; u(); }), tf('Max selections', s.max, v => { s.max = v; u(); }));
  s.opts.forEach((o, i) => {
    const c = miniCard('Option ' + (i + 1), () => { s.opts.splice(i, 1); rb(); });
    c.append(tf('Label', o.label, v => { o.label = v; u(); }), tf('Value', o.value, v => { o.value = v; u(); }), tf('Description', o.desc, v => { o.desc = v; u(); })); d.append(c);
  });
  d.append(btn('Add option', () => { if (s.opts.length >= 25) return toast('Max 25 options'); s.opts.push({ label: '', value: '', desc: '' }); rb(); })); return d;
}

let addBar, dnd, zone;
const CHILD = ['section', 'row', 'separator', 'text', 'gallery'];
function card(b, arr, i, rb, u) {
  const c = document.createElement('div'); c.className = 'card';
  const hd = document.createElement('header');
  hd.innerHTML = `<span class="ttl"><i class="grip" title="Drag to move"><svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor"><circle cx="3" cy="3" r="1.4"/><circle cx="9" cy="3" r="1.4"/><circle cx="3" cy="8" r="1.4"/><circle cx="9" cy="8" r="1.4"/><circle cx="3" cy="13" r="1.4"/><circle cx="9" cy="13" r="1.4"/></svg></i>${NAMES[b.t]}</span>`;
  const ctl = document.createElement('div');
  const up = btn('\u2191', () => { if (i) { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; rb(); } }, 'mini arr'), dn = btn('\u2193', () => { if (i < arr.length - 1) { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; rb(); } }, 'mini arr');
  up.title = 'Move up'; dn.title = 'Move down'; up.disabled = i === 0; dn.disabled = i === arr.length - 1;
  ctl.append(up, dn, btn('Remove', () => { arr.splice(i, 1); rb(); }));
  hd.append(ctl); c.append(hd);
  dnd(c, b, arr, hd.querySelector('.grip'), rb);
  const T = b.t;
  if (T === 'container') {
    const on = chk('Accent color', b.useColor, v => { b.useColor = v; u(); });
    c.append(on, clr(b.color, v => { b.color = v; b.useColor = true; on.firstChild.checked = true; u(); }), chk('Spoiler', b.spoiler, v => { b.spoiler = v; u(); }));
    addBar(c, CHILD, b.children, rb); b.children.forEach((x, j) => c.append(card(x, b.children, j, rb, u))); c.append(zone(b.children, rb));
  }
  if (T === 'text') c.append(tf('Content (markdown, up to 4000 characters)', b.content, v => { b.content = v; u(); }, 1));
  if (T === 'section') {
    c.append(tf('Text (markdown)', b.content, v => { b.content = v; u(); }, 1), sl('Accessory', [['thumb', 'Thumbnail'], ['button', 'Button']], b.acc, v => { b.acc = v; rb(); }));
    if (b.acc === 'thumb') c.append(imf('Thumbnail image', b.thumb, v => { b.thumb = v; u(); }), tf('Alt text', b.tdesc, v => { b.tdesc = v; u(); }));
    else c.append(...editBtn(b.btn, rb, u));
  }
  if (T === 'row') {
    c.append(sl('Contains', [['buttons', 'Buttons (up to 5)'], ['select', 'String Select']], b.kind, v => { b.kind = v; rb(); }));
    if (b.kind === 'buttons') {
      b.btns.forEach((x, j) => { const m = miniCard('Button ' + (j + 1), () => { b.btns.splice(j, 1); rb(); }); m.append(...editBtn(x, rb, u)); c.append(m); });
      c.append(btn('Add button', () => { if (b.btns.length >= 5) return toast('Max 5 buttons'); b.btns.push(nb()); rb(); }));
    }
    else c.append(editSel(b.sel, rb, u));
  }
  if (T === 'separator') { c.append(chk('Show divider line', b.divider, v => { b.divider = v; u(); }), sl('Spacing', [[1, 'Small'], [2, 'Large']], b.spacing, v => { b.spacing = +v; u(); })); }
  if (T === 'gallery') {
    b.items.forEach((x, j) => {
      const m = miniCard('Item ' + (j + 1), () => { b.items.splice(j, 1); rb(); });
      m.append(imf('Image or video URL', x.url, v => { x.url = v; u(); }), tf('Alt text', x.desc, v => { x.desc = v; u(); }), chk('Spoiler', x.spoiler, v => { x.spoiler = v; u(); })); c.append(m);
    });
    c.append(btn('Add item', () => { if (b.items.length >= 10) return toast('Max 10 items'); b.items.push({ url: '', desc: '', spoiler: false }); rb(); }));
  }
  if (T === 'label') {
    c.append(tf('Label', b.label, v => { b.label = v; u(); }), tf('Description', b.desc, v => { b.desc = v; u(); }), sl('Input', [['input', 'Text input'], ['select', 'String Select']], b.kind, v => { b.kind = v; rb(); }));
    if (b.kind === 'select') c.append(editSel(b.sel, rb, u));
    else { const i = b.inp; c.append(tf('Custom ID', i.cid, v => { i.cid = v; u(); }), sl('Style', [[1, 'Short'], [2, 'Paragraph']], i.style, v => { i.style = +v; u(); }), tf('Placeholder', i.ph, v => { i.ph = v; u(); }), chk('Required', i.req, v => { i.req = v; u(); }), tf('Min length', i.min, v => { i.min = v; u(); }), tf('Max length', i.max, v => { i.max = v; u(); })); }
  }
  return c;
}

function buildV2() {
  const p = $('#v2'); p.innerHTML = ''; const u = () => upd(), rb = () => { buildV2(); u(); };
  p.append(sl('Output', [['msg', 'Message'], ['modal', 'Modal (uses Labels)']], V.mode, v => { V.mode = v; rb(); }));
  if (V.mode === 'modal') p.append(tf('Modal title', V.title, v => { V.title = v; u(); }), tf('Modal custom ID', V.cid, v => { V.cid = v; u(); }));
  const list = cur();
  addBar(p, V.mode === 'msg' ? ['container', ...CHILD] : ['label', 'text'], list, rb);
  list.forEach((b, i) => p.append(card(b, list, i, rb, u))); p.append(zone(list, rb));
}

function gBtn(b) { if (!b.label) return null; const o = { type: 2, style: b.style, label: b.label }; if (b.style == 5) { if (!b.url) return null; o.url = b.url; } else o.custom_id = b.cid || 'button'; if (b.dis) o.disabled = true; return o; }
function gSel(s) {
  const op = s.opts.filter(o => o.label && o.value); if (!op.length) return null;
  const o = { type: 3, custom_id: s.cid || 'select', options: op.map(x => ({ label: x.label, value: x.value, ...(x.desc ? { description: x.desc } : {}) })) };
  if (s.ph) o.placeholder = s.ph; if (s.min !== '') o.min_values = +s.min; if (s.max !== '') o.max_values = Math.min(+s.max, op.length); return o;
}

function gen(b) {
  switch (b.t) {
    case 'container': { const o = { type: 17 }; if (b.useColor) o.accent_color = num(b.color); if (b.spoiler) o.spoiler = true; o.components = b.children.map(gen).filter(Boolean); return o; }
    case 'text': return b.content ? { type: 10, content: fixAnsi(b.content.slice(0, 4000)) } : null;
    case 'section': {
      if (!b.content) return null; let a = null;
      if (b.acc === 'thumb' && b.thumb) { a = { type: 11, media: { url: b.thumb } }; if (b.tdesc) a.description = b.tdesc; } else if (b.acc === 'button') a = gBtn(b.btn);
      return a ? { type: 9, components: [{ type: 10, content: fixAnsi(b.content.slice(0, 4000))}], accessory: a } : { type: 10, content: fixAnsi(b.content.slice(0, 4000)) };
    }
    case 'row': { const c = b.kind === 'buttons' ? b.btns.map(gBtn).filter(Boolean) : [gSel(b.sel)].filter(Boolean); return c.length ? { type: 1, components: c } : null; }
    case 'separator': return { type: 14, divider: b.divider, spacing: b.spacing };
    case 'gallery': { const it = b.items.filter(x => x.url).map(x => ({ media: { url: x.url }, ...(x.desc ? { description: x.desc } : {}), ...(x.spoiler ? { spoiler: true } : {}) })); return it.length ? { type: 12, items: it } : null; }
    case 'label': {
      if (!b.label) return null; let c;
      if (b.kind === 'select') c = gSel(b.sel);
      else { const i = b.inp; c = { type: 4, custom_id: i.cid || 'input', style: i.style }; if (i.ph) c.placeholder = i.ph; if (!i.req) c.required = false; if (i.min !== '') c.min_length = +i.min; if (i.max !== '') c.max_length = +i.max; }
      return c ? { type: 18, label: b.label, ...(b.desc ? { description: b.desc } : {}), component: c } : null;
    }
  } return null;
}

function v2JSON() {
  const c = cur().map(gen).filter(Boolean);
  return V.mode === 'msg' ? { flags: 32768, components: c } : { title: V.title || 'Modal', custom_id: V.cid || 'modal', components: c };
}

const STY = { 1: '#5865f2', 2: '#4e5058', 3: '#248046', 4: '#da373c', 5: '#4e5058' };
const rBtn = b => `<span class="bt" style="background:${STY[b.style]};${b.disabled ? 'opacity:.5' : ''}">${esc(b.label)}${b.style === 5 ? ' &#8599;' : ''}</span>`;
const rSel = s => `<div class="sl"><span>${esc(s.placeholder || 'Make a selection')}</span><span>&#9662;</span></div>`;
const isVid = u => /\.(mp4|webm|mov)(\?|$)/i.test(u);

function rc(c) {
  switch (c.type) {
    case 17: return `<div class="c2${c.spoiler ? ' sp' : ''}" style="border-color:${c.accent_color != null ? '#' + c.accent_color.toString(16).padStart(6, '0') : 'transparent'}">${c.spoiler ? '<i class="spb">Spoiler</i>' : ''}${c.components.map(rc).join('') || '<i>Empty container</i>'}</div>`;
    case 10: return `<div>${md(c.content)}</div>`;
    case 9: { const a = c.accessory; return `<div class="sec"><div>${md(c.components[0].content)}</div>${a.type === 11 ? `${pimg(a.media.url)}` : rBtn(a)}</div>`; }
    case 1: return `<div class="ar">${c.components.map(x => x.type === 3 ? rSel(x) : rBtn(x)).join('')}</div>`;
    case 14: return c.divider ? `<hr style="margin:${c.spacing * 3}px 0">` : `<div style="height:${c.spacing * 10}px"></div>`;
    case 12: return `<div class="gal">${c.items.map(i => `<div class="${i.spoiler ? 'sp' : ''}">${isVid(i.media.url) ? `<video src="${esc(i.media.url)}" muted></video>` : `${pimg(i.media.url)}`}</div>`).join('')}</div>`;
    case 18: { const x = c.component; return `<div class="lb"><b>${esc(c.label)}</b>${c.description ? `<small>${esc(c.description)}</small>` : ''}${x.type === 3 ? rSel(x) : `<div class="sl${x.style === 2 ? ' tall' : ''}">${esc(x.placeholder || '')}</div>`}</div>`; }
  } return '';
}

function v2PV() {
  const j = subPH(v2JSON());
  return V.mode === 'msg' ? `<div class="stackv">${j.components.map(rc).join('') || '<i>Add a component to start</i>'}</div>`
    : `<div class="md"><h4>${esc(j.title)}</h4>${j.components.map(rc).join('') || '<i>Add a label to start</i>'}</div>`;
}

/* ---------- Shared ---------- */
let mode = 'classic';
function upd() {
  const j = mode === 'classic' ? classicJSON() : v2JSON();
  $('#json').textContent = JSON.stringify(j, null, 2); $('#pv').innerHTML = mode === 'classic' ? classicPV() : v2PV();
}

function setMode(m) {
  mode = m; $('#tc').classList.toggle('on', m === 'classic'); $('#tv').classList.toggle('on', m === 'v2');
  $('#classic').classList.toggle('hide', m !== 'classic'); $('#v2').classList.toggle('hide', m !== 'v2'); upd();
}

$('#tc').onclick = () => setMode('classic'); $('#tv').onclick = () => setMode('v2');
$('#copy').onclick = async () => {
  const t = $('#json').textContent;
  try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
  toast('JSON copied');
};

/* ---------- Builder upgrades: drag and drop, Copy, autosave ---------- */
(() => {
  if (window.hollowPlus) return;
  window.hollowPlus = 1;
  const KEY = 'hollow-embed-draft';
  let drag = null, target = null;
  const clear = () => document.querySelectorAll('.drop-before,.drop-after,.drop-in,.dz.over')
    .forEach(e => e.classList.remove('drop-before', 'drop-after', 'drop-in', 'over'));

  function find(e) {
    for (let el = document.elementFromPoint(e.clientX, e.clientY); el; el = el.parentElement) {
      const type = drag.kind || drag.b.t;
      if (el._z) return type === 'container' && el._z !== cur() ? null : { el, arr: el._z, i: el._z.length, cls: 'over' };
      if (!el._d) continue;
      const { b, arr } = el._d, r = el.getBoundingClientRect();
      if (b === drag.b) return null;
      if (b.t === 'container' && type !== 'container' && e.clientY > r.top + 40 && e.clientY < r.bottom - 16)
        return { el, arr: b.children, i: b.children.length, cls: 'drop-in' };
      if (type === 'container' && arr !== cur()) continue;
      const after = e.clientY > r.top + r.height / 2;
      return { el, arr, i: arr.indexOf(b) + (after ? 1 : 0), cls: after ? 'drop-after' : 'drop-before' };
    }
    return null;
  }

  function start(e, item) {
    if (e.button) return;
    drag = { ...item, x: e.clientX, y: e.clientY, moved: false };
  }

  addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.moved = true; document.body.classList.add('dragging');
    clear(); target = find(e);
    if (target) target.el.classList.add(target.cls);
    if (e.clientY < 70) scrollBy(0, -14); else if (e.clientY > innerHeight - 70) scrollBy(0, 14);
  });

  function end(e) {
    if (!drag) return;
    if (drag.moved && target && e.type === 'pointerup') {
      let { arr, i } = target;
      const item = drag.kind ? NEW[drag.kind]() : drag.b;
      if (!drag.kind) {
        const k = drag.arr.indexOf(item);
        drag.arr.splice(k, 1);
        if (drag.arr === arr && k < i) i--;
      }
      arr.splice(i, 0, item); buildV2(); upd();
    }
    drag = target = null; clear(); document.body.classList.remove('dragging');
  }

  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  dnd = (c, b, arr, grip) => { c._d = { b, arr }; grip.onpointerdown = e => { e.preventDefault(); start(e, { b, arr }); }; };
  zone = arr => { const z = document.createElement('div'); z.className = 'dz'; z.textContent = 'Drop here'; z._z = arr; return z; };
  addBar = (p, kinds, arr, rb) => {
    const d = document.createElement('div'); d.className = 'adds';
    kinds.forEach(k => {
      const a = btn('+ ' + NAMES[k], () => { arr.push(NEW[k]()); rb(); });
      a.onpointerdown = e => start(e, { kind: k });
      d.append(a);
    });
    p.append(d);
  };

  const fresh = o => {
    if (o && typeof o === 'object') {
      if (o.cid) o.cid = uid(o.cid.split('_')[0]);
      Object.values(o).forEach(fresh);
    }
    return o;
  };

  const oldCard = card;
  card = (b, arr, i, rb, u) => {
    const c = oldCard(b, arr, i, rb, u);
    c.querySelector('header > div').prepend(btn('Copy', () => { arr.splice(i + 1, 0, fresh(structuredClone(b))); rb(); }));
    return c;
  };

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && !('cu' in s.C)) s.V.M.forEach(x => { if (x.t === 'container' && ['#ffffff', '#f786d7'].includes(x.color)) x.useColor = false; });
    if (s) { Object.assign(C, s.C); Object.assign(V, s.V); uidn = s.n; }
  } catch (e) {}

  const oldUpd = upd;
  let off = false;
  upd = () => { oldUpd(); if (!off) try { localStorage.setItem(KEY, JSON.stringify({ C, V, n: uidn })); } catch (e) {} };

  const reset = btn('Reset draft', () => {
    if (reset.textContent === 'Reset draft') { reset.textContent = 'Click again to reset'; setTimeout(() => reset.textContent = 'Reset draft', 3000); return; }
    off = true; localStorage.removeItem(KEY); location.reload();
  });
  $('#classic').before(reset);

  const st = document.createElement('style');
  st.textContent = '.grip,.adds button{touch-action:none;cursor:grab}body.dragging{user-select:none;cursor:grabbing}.drop-in{outline:2px dashed #fff}';
  document.head.append(st);
  buildClassic(); buildV2(); upd();
})();

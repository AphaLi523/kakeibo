'use strict';(() => {
const { icon, slots } = (() => { const module = {};
// 分類のアイコン(24×24の線画)と色。名前がないものはハート
const I = {
  食費: ['#e8842b', 'M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1.5-3 4-3 8h3'],
  日用品: ['#3fa34d', 'M10 3h4v3h-4zM9 6h6l2 4v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9zM7 14.500c1.700-1.500 3.300 1.500 5 0s3.300-1.500 5 0'],
  交通費: ['#a5673f', 'M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 11h14M9 14.500h.01M15 14.500h.01M8 18l-2 3M16 18l2 3'],
  '健康・医療': ['#dc4437', 'M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 7h16v13H4zM12 10.500v6M9 13.500h6'],
  '現金・カード': ['#5b8c2a', 'M18 9V6H6a2 2 0 0 0 0 4M4 8v9a2 2 0 0 0 2 2h14V10H6M16 14.500h.01'],
  音楽: ['#dc4437', 'M9 18V5l11-2v13M9 18a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0zM20 16a3 2.500 0 1 1-6 0 3 2.500 0 0 1 6 0z'],
  '趣味・娯楽': ['#8a56d8', 'M7 7.500h10a5 5 0 0 1 4.700 6.700c-1 3.300-3.700 3.300-4.900.800L16 13.500H8L7.200 15c-1.200 2.500-3.900 2.500-4.900-.800A5 5 0 0 1 7 7.500zM8 9.500v2.400M6.800 10.700h2.400M16 10.700h.01'],
  '衣服・美容': ['#3557c2', 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0z'],
  特別な支出: ['#c99a1a', 'M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.800z'],
  交際費: ['#1f968c', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6zM16 4.500a3.500 3.500 0 0 1 0 6.300M18 14.300c2 .800 3.500 2.700 3.500 5.700'],
  '水道・光熱費': ['#c99a1a', 'M9.500 18h5M10.500 21h3M12 3a6 6 0 0 0-3.600 10.800c.700.600 1 1.200 1 2.200h5.200c0-1 .300-1.600 1-2.200A6 6 0 0 0 12 3z'],
  通信費: ['#2c7fd6', 'M8 2.500h8A1.500 1.500 0 0 1 17.500 4v16a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 20V4A1.500 1.500 0 0 1 8 2.500zM11 18.500h2'],
  '教養・教育': ['#3557c2', 'M12 6c-2-1.500-5-2-9-1.500V19c4-.500 7 0 9 1.500 2-1.500 5-2 9-1.500V4.500C17 4 14 4.500 12 6zM12 6v14.500'],
  自動車: ['#2c7fd6', 'M5 11l2-5.500h10l2 5.500M3.500 11h17v6h-17zM6 17v2.500M18 17v2.500M7 14h.01M17 14h.01'],
  住宅: ['#a5673f', 'M3.500 11.500 12 4l8.500 7.500M6 9.800V20h12V9.800M10 20v-5.500h4V20'],
  '税・社会保障': ['#6b7580', 'M6 3h9l4 4v14H6zM14.500 3v4.500H19M9 12h6M9 16h6'],
  保険: ['#e0559a', 'M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6zM9 12l2 2 4-4'],
  投資: ['#3fa34d', 'M3 17l6-6 4 4 8-9M15.500 6H21v5.500'],
  その他: ['#6b7580', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12h.01M12 12h.01M16 12h.01'],
  '給与・報酬': ['#3fa34d', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 7.500l3 4.500 3-4.500M12 12v5M9.500 12.500h5M9.500 15h5'],
  ポイント: ['#c99a1a', 'M12 3l2.700 5.800 6.300.800-4.600 4.300 1.200 6.300L12 17l-5.600 3.200 1.200-6.300L3 9.600l6.300-.800z'],
};
I.すべて = ['#56616c', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'];
I.未分類 = ['#6b7580', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.700a2.500 2.500 0 1 1 3.700 2.200c-.800.500-1.200 1-1.200 1.900M12 16.800h.01'];
I.その他の収入 = I.その他; I.使途不明金 = I.未分類;
const HEART = ['#e0559a', 'M12 20.500S3.500 15.500 3.500 9.300A4.500 4.500 0 0 1 12 7.300a4.500 4.500 0 0 1 8.500 2c0 6.200-8.500 11.200-8.500 11.200z'];
function icon(name) {
  const [color, d] = Object.hasOwn(I, name) ? I[name] : HEART, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('stroke', color); p.setAttribute('d', d); svg.append(p);
  return svg;
}
// 円グラフの色(1〜8)。分類のアイコンに近い色を先に選ぶ。CLASH=となり合うと見分けにくい組なので、ならべない
const NEAR = { '#3557c2': 1, '#2c7fd6': 1, '#e8842b': 2, '#1f968c': 3, '#c99a1a': 4, '#a5673f': 4, '#e0559a': 5, '#3fa34d': 6, '#5b8c2a': 6, '#8a56d8': 7, '#dc4437': 8 };
const CLASH = new Set(['17', '24', '25', '26', '28', '35', '36', '46', '48', '58', '68']), clash = (a, b) => CLASH.has(a < b ? `${a}${b}` : `${b}${a}`);
// names=大きい順(8つまで)、ring=最後と最初もとなり合う
function slots(names, ring = true) {
  const put = (got) => {
    if (got.length === names.length) return ring && got.length > 1 && clash(got[0], got.at(-1)) ? null : got;
    const name = names[got.length], like = NEAR[(Object.hasOwn(I, name) ? I[name] : HEART)[0]];
    for (const c of [like, 1, 2, 3, 4, 5, 6, 7, 8]) if (c && !got.includes(c) && !(got.length && clash(got.at(-1), c))) { const r = put([...got, c]); if (r) return r; }
    return null;
  };
  return put([]) || names.map((_, i) => i + 1);
}
module.exports = { icon, slots };
return module.exports; })();
const $ = (id) => document.getElementById(id);
const yen = (n) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('ja-JP')}円`;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const toInt = (s) => { const t = String(s).normalize('NFKC').replace(/[,\s円¥]/g, ''); return /^-?\d+$/.test(t) ? Number(t) : NaN; };
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`;
let side = ''; // 記録で見るもの(''=全部 / out=支出 / in=収入)
let only = ''; // 収支の記録を、どの分類にしぼっているか
let calDay = ''; // カレンダーで選んだ日
let month = '', D = null, view = 'home', last = '';
// 別の画面。{ acc: 口座 } / { acc, fund: 投信 } / { card: カード } / { month } / { month, cat }。more=その画面に出す記録
let page = {}, accLimit = 50, more = null;

// ---- 通信 ----
function fail(e) { $('error').textContent = e.message; $('error').hidden = false; }
const K = window.kakeibo, api = (path, data) => K.api(path, data);
async function act(path, data) {
  $('error').hidden = true;
  try { const v = await api(path, data); await load(true); return v; } catch (e) { fail(e); return null; }
}
const query = () => new URLSearchParams({ month, q: $('q').value, category: only, kind: side, noBill: 1 });
async function load(force) {
  if (!K.isOpen()) return;
  // 選んでる最中や入力画面を開いてる間は、画面を勝手に変えない
  if (dragging || sw?.on || !force && ($('dlg').open || document.activeElement?.tagName === 'SELECT')) return;
  try {
    const d = await api(`/api/summary${month ? `?month=${month}` : ''}`);
    const first = !D; D = d; month = d.month;
    const list = view === 'flow' ? await api(`/api/search?${query()}`) : view === 'home' ? await api(`/api/search?${new URLSearchParams({ month, noBill: 1 })}`) : null;
    if (!calDay.startsWith(month)) calDay = d.today.startsWith(month) ? d.today : '';
    const byDay = view === 'flow' && flow === 'cal' ? await dayList() : null;
    if (view === 'page' && page.acc && !d.accounts.some((a) => a.id === page.acc)) view = page.from || 'home'; // 消した口座
    more = view !== 'page' ? null : page.shop ? await api(`/api/shop?${new URLSearchParams({ name: page.shop })}`) : page.card ? await api(`/api/card?${new URLSearchParams({ id: page.card })}`) : page.acc ? await api(`/api/history?${new URLSearchParams({ account: page.acc, limit: accLimit })}`) : page.cat ? await api(`/api/search?${new URLSearchParams({ month: page.month, category: page.cat })}`) : null;
    const s = JSON.stringify([d, list, view, page, more, byDay]);
    if (!force && s === last) return;
    last = s; if (first) $('date').value = d.today;
    draw(); if (list) { if (view === 'home') $('recentItems').replaceChildren(...(list.count ? recRows(list.items.slice(0, 6)) : [none('記録なし')])); else drawList(list); } if (byDay) drawDay(byDay);
  } catch (e) { fail(e); }
}

// ---- 表示 ----
const options = (list, value) => list.map(([v, n]) => el('option', { value: v, textContent: n, selected: v === value }));
const accOpts = (value, blank = '選ばない') => options([['', blank], ...D.accounts.map((a) => [a.id, a.name])], value);
const signed = (n) => `${n > 0 ? '+' : ''}${yen(n)}`;
const spent = (n) => signed(-n || 0); // 支出は「−」。返金は「+」になる
const tone = (v) => (/^[−-]/.test(v) ? 'minus' : v.startsWith('+') ? 'plus' : ''); // マイナスは赤、プラスは緑
const accName = (id) => D.accounts.find((a) => a.id === id)?.name || '';
const cashId = () => (D.accounts.find((a) => a.id === 'cash') || D.accounts.find((a) => a.type === 'cash'))?.id || ''; // 手で入れる支出は、はじめから現金にしておく
const keep = (sel, opts) => { const v = sel.value; sel.replaceChildren(...opts); sel.value = v; if (sel.selectedIndex < 0) sel.selectedIndex = 0; };
// 分類は「大カテゴリ/小カテゴリ」。同じ名前の小カテゴリが2つ以上あるものは、大カテゴリも書く
const catName = (c) => { const [b, s] = c.split('/'); return s === undefined ? b : s ? `${b} › ${s}` : `${b}(小カテゴリなし)`; };
const subName = (c) => { const [b, s] = c.split('/'); return s === 'その他' || D.categories.includes(s) || D.categories.filter((x) => D.subs[x].includes(s)).length > 1 ? `${s}(${b})` : s; };
// 引き出しやカードの引き落としは支出ではないので、選ぶところには出さない。設定としぼりこみでは、その分類の記録があるときだけ出す
const moveOf = (t) => (t.kind === 'out' && t.amount > 0 && !t.lent && ['bank', 'pay'].includes(D.accounts.find((a) => a.id === t.src)?.type) ? { id: t.id, src: t.src } : null); // 振替にできる記録
const moveName = (to) => (to === 'bill' ? 'カードの引き落とし' : to === 'cash' ? '現金の引き出し' : `${accName(to)}へ`);
const MOVES = '現金・カード', canPick = (c, value) => c !== MOVES || (value || '').split('/')[0] === c;
const catOptions = (value) => D.categories.filter((c) => canPick(c, value)).map((c) => (D.subs[c].length ? el('optgroup', { label: c }, ...options([[c, c], ...D.subs[c].map((s) => [`${c}/${s}`, subName(`${c}/${s}`)])], value)) : options([[c, c]], value)[0]));
const none = (t) => el('p', { className: 'note', textContent: t });
// under: 金額の下に小さく出すもの(評価損益)
const line = (name, sub, value, onclick, cls = '', under = null) => el(onclick ? 'button' : 'div', { className: `line ${cls}`, onclick }, el('span', { textContent: name }, ...(sub ? [el('small', { textContent: sub })] : [])), el('b', { className: tone(value), textContent: value }, ...(under ? [under] : [])));

const small = (...a) => a.filter(Boolean).join('・');
// まだ買っていない積立。残高にはもう入っている
const plan = (a) => (a.id === 'rakutensec' && D.pending ? `うち${yen(D.pending.amount)}は${md(D.pending.date)}ごろに買う予定` : '');
// 損益。払った額にたいする%も出す
const gainText = (g, cost) => `${signed(g)}${cost > 0 ? `(${g > 0 ? '+' : g < 0 ? '−' : ''}${Math.abs(g / cost * 100).toFixed(2)}%)` : ''}`;
const gainTag = (g, cost = 0) => (g === null ? null : el('small', { className: g > 0 ? 'up' : g < 0 ? 'down' : '', textContent: gainText(g, cost) }));
const manyInvest = () => D.accounts.filter((x) => x.type === 'invest' && x.gain !== null).length > 1;
const accLine = (a) => line(a.name, a.balance === null ? '' : plan(a), a.balance === null ? '未入力' : yen(a.balance), () => open({ acc: a.id }), 'go', a.type === 'invest' && a.balance !== null ? gainTag(a.gain, manyInvest() ? 0 : D.invest?.cost) : null);

// 証券の口座が2つ以上あるときだけ、評価損益の合計も出す
const investLine = () => (manyInvest() ? [line('証券の評価損益の合計', '', '', null, '', gainTag(D.invest.gain, D.invest.cost))] : []);
const svgEl = (tag, o, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...kids); return e; };
const isNow = () => month === D.today.slice(0, 7);
const VIEWS = { home: 'ホーム', flow: '収支', add: '入力', asset: '資産', set: '設定' };

// 画面を全部かき直す。中身は画面ごとの関数に分けてある
function draw() {
  $('month').textContent = `${month.slice(0, 4)}年${Number(month.slice(5))}月`; $('next').disabled = month >= D.today.slice(0, 7);
  document.body.classList.toggle('sub', !['home', 'flow'].includes(view)); // 月を選べるのはホームと収支だけ
  const tab = view === 'page' ? page.from || 'home' : view;
  $('vTitle').textContent = VIEWS[tab]; $('addTx').hidden = view !== 'add';
  for (const v of [...Object.keys(VIEWS), 'page']) $(`v-${v}`).hidden = v !== view;
  document.querySelectorAll('[data-view]').forEach((b) => (b.dataset.view === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  if (view === 'page') drawPage();
  drawHome(); drawFlow(); drawTodo(); drawQuick(); drawAssets(); drawSettings(); drawMail();
}

// ---- ホーム ----
function drawHome() {
  const { food, settings: st } = D, now = isNow(), over = food.remaining < 0, name = now ? '今月' : `${Number(month.slice(5))}月`;
  $('outCap').textContent = `${name}の支出`; $('outTotal').textContent = yen(D.total);
  $('pace').hidden = D.pace === null; $('pace').textContent = `生活費 いつもより ${signed(D.pace)}`; $('pace').classList.toggle('more', D.pace > 0);
  const max = Math.max(1, D.incomeTotal, D.total), bar = (cls, n) => { const i = el('i', { className: cls }); i.style.width = `${Math.max(0, n) / max * 100}%`; return el('div', { className: 'track', ariaHidden: 'true' }, i); };
  $('balance').replaceChildren(...[['収入', signed(D.incomeTotal), bar('inc', D.incomeTotal)], ['支出', spent(D.total), bar('exp', D.total)], ['収支', signed(D.net)]]
    .map(([k, v, b]) => el('div', { className: b ? '' : 'net' }, el('dt', { textContent: k }), ...(b ? [b] : []), el('dd', { className: tone(v), textContent: v }))));
  // 食費の予算
  const pct = st.foodBudget ? food.spent / st.foodBudget * 100 : 100, width = Math.min(100, Math.max(0, pct));
  $('heroLabel').textContent = over ? 'こえた分' : now ? 'あと' : '残り'; $('remaining').textContent = yen(Math.abs(food.remaining));
  $('budgetBox').classList.toggle('over', over); $('heroPct').textContent = `${Math.round(pct)}%使用`;
  $('meterFill').style.width = `${width}%`; $('meter').setAttribute('aria-label', `予算の${Math.round(pct)}%を使用`);
  $('heroUsed').textContent = `${yen(food.spent)} / ${yen(st.foodBudget)}`; $('heroDay').textContent = now && !over ? `1日${yen(food.perDay)}まで` : '';
  // 総資産・グラフ
  $('wealthTotal').textContent = D.assets === null ? '未入力' : yen(D.assets); drawWealth($('wealthBar'));
  drawTrend($('trend')); drawPie({ box: $('hPieBox'), pie: $('hPie'), mid: $('hPieMid'), list: $('hCats') }, 5);
}
// お金のある場所ごとの割合
const KINDS = [['bank', '銀行', 's1'], ['invest', '証券', 's7'], ['pay', '電子マネー', 's3'], ['cash', '現金', 's4']];
const sumOf = (type) => D.accounts.reduce((n, a) => (a.type === type && a.balance !== null ? n + a.balance : n), 0);
function drawWealth(box) {
  const parts = KINDS.map(([type, name, cls]) => ({ name, cls, sum: sumOf(type) })).filter((p) => p.sum > 0), used = D.cards.reduce((n, c) => n + c.total, 0);
  box.hidden = !parts.length || D.assets === null;
  box.replaceChildren(el('div', { className: 'segbar', ariaHidden: 'true' }, ...parts.map((p) => { const i = el('i', { className: p.cls }); i.style.flexGrow = p.sum; return i; })),
    el('ul', { className: 'legend' }, ...parts.map((p) => el('li', { className: p.cls }, el('span', { textContent: p.name }), el('b', { textContent: yen(p.sum) }))), ...(used ? [el('li', { className: 'card' }, el('span', { textContent: 'カード' }), el('b', { className: tone(yen(-used)), textContent: yen(-used) }))] : [])));
}
// 6か月分の収入と支出。月を押すと、上にその月の数字が出る
let picked = '';
function drawTrend(box) {
  const max = Math.max(1, ...D.months.flatMap((m) => [m.income, m.total])), label = (m) => `${Number(m.month.slice(5))}月`;
  const head = el('div', { className: 'readout' }), cols = D.months.map((m) => {
    const bar = (cls, n) => { const i = el('i', { className: cls }); i.style.height = `${Math.max(0, n) / max * 100}%`; return i; };
    return el('button', { type: 'button', ariaLabel: `${jpMonth(m.month)} 収入${yen(m.income)} 支出${yen(m.total)}`, onclick: () => { picked = m.month; show(); } }, el('span', { className: 'cols' }, bar('inc', m.income), bar('exp', m.total)), el('small', { textContent: label(m) }));
  });
  const show = () => {
    const m = D.months.find((x) => x.month === picked) || D.months.at(-1), net = m.income - m.total;
    cols.forEach((c, i) => { c.ariaPressed = String(D.months[i] === m); });
    head.replaceChildren(el('button', { type: 'button', className: 'more', textContent: jpMonth(m.month), ariaLabel: `${jpMonth(m.month)}の支出を見る`, onclick: () => open({ month: m.month }) }),
      el('dl', {}, ...[['収入', signed(m.income), 'inc'], ['支出', spent(m.total), 'exp'], ['収支', signed(net), '']].map(([k, v, key]) => el('div', {}, el('dt', { className: key && `key ${key}`, textContent: k }), el('dd', { className: tone(v), textContent: v })))));
  };
  box.replaceChildren(head, el('div', { className: 'bars' }, ...cols)); show();
}

// ---- 確認してほしいもの ----
function drawTodo() {
  // ホームには入口だけ出す。押すと、その場所が開く
  const jump = (v, id) => async () => { await go(v); const d = $(id).querySelector('details'); if (d) d.open = true; $(id).scrollIntoView({ block: 'start' }); };
  const owed = D.lents.reduce((n, t) => n + t.owed, 0), list = [
    D.unknown.length && ['分類を選ぶお店', `${D.unknown.length}件`, jump('flow', 'shopBox')], D.same.length && ['同じ記録かも', `${D.same.length}件`, jump('flow', 'sameBox')],
    owed > 0 && ['返してもらうお金', yen(owed), jump('asset', 'lentBox')]].filter(Boolean);
  $('todo').hidden = !list.length; $('todo').replaceChildren(...list.map(([name, value, onclick]) => el('button', { type: 'button', className: 'more', onclick }, el('span', { textContent: name }), el('b', { textContent: value }))));
  $('shopBox').hidden = !D.unknown.length; $('shopN').textContent = D.unknown.length; $('copyShops').hidden = !copyNames().length;
  $('shops').replaceChildren(...D.unknown.slice(0, 5).map((s) => { const sel = el('button', { type: 'button', className: 'choose', ariaLabel: `${s.name}の分類を選ぶ`, ariaHasPopup: 'dialog', textContent: '選んでね', onclick: () => openCats({ title: s.name, move: s.from && { id: s.bank, src: s.from }, done: (category) => act('/api/category', { id: s.id, category }) }) });
    return el('div', { className: 'line' }, el('button', { type: 'button', className: 'peek', ariaLabel: `${s.name}の履歴を見る`, onclick: () => open({ shop: s.name }) }, el('span', { textContent: s.name }), el('small', { textContent: `${s.count}件・${yen(s.total)}` })), sel); }), ...(D.unknown.length > 5 ? [none(`ほか${D.unknown.length - 5}つ`)] : []));
  $('sameBox').hidden = !D.same.length; $('sameN').textContent = D.same.length;
  $('same').replaceChildren(...D.same.map((t) => el('li', {},
    el('span', { textContent: `${yen(t.amount)}: ${md(t.date)} ${t.merchant || '(名前なし)'} と ${md(t.maybeSame.date)} ${t.maybeSame.merchant || '(名前なし)'}${t.maybeSame.amount === t.amount ? '' : `(${yen(t.maybeSame.amount)})`}` }),
    el('button', { textContent: '同じもの', onclick: () => act('/api/same', { id: t.id, same: true }) }), el('button', { textContent: '別のもの', onclick: () => act('/api/same', { id: t.id, same: false }) }))));
}

// ---- 資産 ----
function drawAssets() {
  const head = (name, sum, cls = '') => el('p', { className: 'mhead' }, el('b', { className: cls, textContent: name }), ...(sum === undefined ? [] : [el('span', { textContent: yen(sum) })])), owed = D.lents.reduce((n, t) => n + t.owed, 0);
  $('assetTotal').textContent = D.assets === null ? '—' : yen(D.assets); drawWealth($('assetBar'));
  $('lentBox').hidden = !D.lents.length;
  $('lents').replaceChildren(...(D.lents.length > 1 ? [head('合計', owed)] : []), ...D.lents.map((t) => line(shop(t), small(md(t.date), t.who, t.owed < t.lent && `${yen(t.lent)}のうち`, t.near.some((x) => Date.parse(x.date) - Date.parse(t.date) <= D.near * 86400000 && Math.abs(x.amount - t.owed) <= Math.max(100, Math.round(t.owed / 10))) && 'もう返ってきてるかも'), yen(t.owed), () => backForm(t), 'go')));
  $('assets').replaceChildren(...KINDS.flatMap(([type, name, cls]) => {
    const l = D.accounts.filter((a) => a.type === type), has = l.filter((a) => a.balance !== null); if (!l.length) return [];
    return [head(name, has.length > 1 ? sumOf(type) : undefined, `key ${cls}`), ...l.map((a) => accLine(a)), ...(type === 'invest' ? investLine() : [])];
  }));
  $('cardSum').textContent = D.cards.length > 1 ? yen(-D.cards.reduce((n, c) => n + c.total, 0) || 0) : ''; $('cardSum').className = tone($('cardSum').textContent);
  $('cards').replaceChildren(...(D.cards.length ? D.cards.map((c) => line(c.name, c.next ? (c.late ? '銀行の残高が古いよ' : `${md(c.next)}ごろ引き落とし`) : '', yen(-c.total || 0), () => open({ card: c.id }), 'go')) : [none('なし')]));
  if (document.activeElement !== $('buyDay')) $('buyDay').replaceChildren(...dayOpts()); $('planless').hidden = !D.planless; if (D.planless && !told) { told = true; $('fundFold').open = true; }
  const auto = D.accounts.some((a) => a.id === 'rakutensec' && a.auto), funds = D.funds.filter((f) => !(auto && f.guess));
  $('funds').replaceChildren(...(funds.length ? funds.map((f) => line(f.name, f.nav ? `${f.units.toLocaleString('ja-JP')}口・${md(f.date)}の値段 ${yen(f.nav)}` : `${f.units.toLocaleString('ja-JP')}口`, f.nav ? yen(f.value) : '—', () => fundForm(f), 'go')) : [none('なし')]));
}

// ---- 設定 ----
function drawSettings() {
  const st = D.settings, forget = (text, path, data) => el('div', { className: 'line' }, el('span', { textContent: text }), el('button', { className: 'del', textContent: '忘れる', onclick: () => act(path, data) }));
  if (!$('settings').contains(document.activeElement)) { $('budget').value = st.foodBudget.toLocaleString('ja-JP'); $('eatOut').checked = st.includeEatingOut; }
  $('recN').textContent = D.recs.length ? `${D.recs.length}件` : '';
  $('recs').replaceChildren(...(D.recs.length ? D.recs.map((r) => line(r.name, `毎月${r.day}日・${catName(r.category)}・${accName(r.src) || '口座なし'}`, yen(r.amount), () => recForm(r), 'go')) : [none('なし')]));
  $('inset').replaceChildren(...D.income.map((c) => { const lock = c === D.restIncome, r = line(c, '', '', lock ? null : () => inForm(c), lock ? '' : 'go'); r.dataset.sort = c; return lock ? r : swipe(r, () => confirm(inAsk(c)) && act('/api/income/delete', { name: c })); }));
  $('catset').replaceChildren(...D.categories.filter((c) => c !== MOVES || D.movesUsed).map((c) => { const r = c === '未分類' ? line(c, '', '') : line(c, D.subs[c].join('、'), '', () => catForm(c), 'go'); if (c !== '未分類') r.dataset.sort = c; return c === '未分類' || D.locked.includes(c) ? r : swipe(r, () => confirm(catAsk(c)) && act('/api/category/delete', { name: c })); }));
  const rules = [...D.moves.map((m) => forget(`${m.name} → ${moveName(m.to)}`, '/api/move/forget', { key: m.key })), ...D.inRules.map((r) => forget(`${r.name} → ${r.category}(収入)`, '/api/income/forget', { merchant: r.merchant })), ...D.rules.map((r) => forget(`${r.name} → ${catName(r.category)}`, '/api/rule/delete', { merchant: r.merchant }))];
  $('rules').replaceChildren(...(rules.length ? rules : [none('なし')]));
  $('log').replaceChildren(...(D.log.length ? D.log.map((l) => el('li', { className: l.ok ? '' : 'bad', textContent: `${l.at} ${l.ok ? '' : '⚠ '}${l.text}` })) : [el('li', { className: 'note', textContent: 'なし' })]));
}

// 支出を大カテゴリごとに円グラフで。大きい6つに色をつけて、残りは灰色の「ほか」にまとめる。押すと、まん中にその分が出る
// at=出す場所 { box, pie, mid, list }、limit=一覧に出す数
let slice = '';
function drawPie(at, limit = Infinity) {
  const list = D.months.at(-1).cats, plus = list.filter((c) => c.total > 0), sum = plus.reduce((n, c) => n + c.total, 0), top = plus.slice(0, 6), rest = plus.slice(6);
  const color = slots(top.map((c) => c.name), !rest.length), parts = [...top.map((c, i) => ({ ...c, cls: `s${color[i]}` })), ...(rest.length ? [{ name: 'ほか', total: rest.reduce((n, c) => n + c.total, 0), cls: 's0', rest: true }] : [])];
  const pct = (n) => (sum && n > 0 ? (n / sum < 0.01 ? '1%未満' : `${Math.round(n / sum * 100)}%`) : '');
  at.box.hidden = !sum; if (!parts.some((p) => p.name === slice)) slice = '';
  if (sum) {
    let from = 0; const gap = parts.length > 1 ? 0.6 : 0, arcs = [], marks = [];
    for (const p of parts) {
      const w = p.total / sum * 100, a = (from + w / 2) / 50 * Math.PI, c = svgEl('circle', { class: `arc ${p.cls}`, cx: 100, cy: 100, r: 80, pathLength: 100, 'stroke-dasharray': `${Math.max(0.3, w - gap)} 100`, 'stroke-dashoffset': -from, transform: 'rotate(-90 100 100)' });
      c.dataset.name = p.name; c.onclick = () => { slice = slice === p.name ? '' : p.name; show(); }; arcs.push(c); from += w;
      if (w >= 7 && !p.rest) { const i = icon(p.name); i.removeAttribute('stroke'); for (const [k, v] of Object.entries({ class: `mark ${p.cls}`, x: 100 + 80 * Math.sin(a) - 9, y: 100 - 80 * Math.cos(a) - 9, width: 18, height: 18 })) i.setAttribute(k, v); marks.push(i); }
    }
    const show = () => {
      const p = parts.find((x) => x.name === slice); for (const c of arcs) c.classList.toggle('dim', Boolean(p) && c.dataset.name !== slice);
      at.mid.replaceChildren(el('small', { textContent: p ? p.name : '支出' }), el('b', { textContent: yen(p ? p.total : D.total) }), ...(p ? [el('small', { textContent: pct(p.total) })] : []));
    };
    at.pie.replaceChildren(svgEl('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': `支出の内わけ。${parts.map((p) => `${p.name} ${pct(p.total)}`).join('、')}` }, ...arcs, ...marks), at.mid); show();
  }
  at.list.replaceChildren(...(list.length ? list.slice(0, limit).map((c) => {
    const i = icon(c.name), r = line(c.name, small(pct(c.total), `${c.count}件`), yen(c.total), () => open({ month, cat: c.name }), 'go'); i.removeAttribute('stroke');
    r.prepend(el('span', { className: `dot-ic ${parts.find((p) => p.name === c.name)?.cls || 's0'}` }, i)); return r;
  }) : [none('記録なし')]));
}
// 月ごと。くらべるのは終わった月どうしだけ(途中の月は少なく見えるので)
function drawMonths() {
  const box = el('div', { className: 'chart' }); drawTrend(box);
  $('months').replaceChildren(box, ...D.months.map((m, i) => {
    const b = D.months[i - 1], diff = b && (b.total || b.income) && m.month < D.today.slice(0, 7) ? m.total - b.total : null;
    return line(jpMonth(m.month), `収支 ${signed(m.income - m.total)}`, spent(m.total), () => open({ month: m.month }), 'go', diff === null ? null : el('small', { textContent: `前の月より ${signed(diff)}` }));
  }).reverse());
}
// 記録のしぼりこみ。大カテゴリだけでも、小カテゴリまででも選べる
const NAMES = { '': 'すべて', '@move': '振替' };
function drawOnly() {
  for (const x of $('sides').children) { x.ariaPressed = String(x.dataset.side === side); x.onclick = () => { if (side === x.dataset.side) return; side = x.dataset.side; only = ''; load(true); }; }
  const [b, s] = only.split('/'); if (!(only in NAMES) && !(side === 'in' ? D.income.includes(only) : D.categories.includes(b) && (s === undefined || D.subs[b].includes(s)))) { only = ''; load(true); } // 消したり名前を変えたりした分類
  const name = NAMES[only] ?? catName(only); $('fc').replaceChildren(el('span', { textContent: NAMES[only] ?? (s || b) })); $('fc').ariaLabel = `分類でしぼる。今は${name}`; $('fc').classList.toggle('on', Boolean(only));
}
let told = false; // 積立の知らせで、1回だけ開いておく
// 収支の中の切りかえ(記録・分類・月ごと)
let flow = 'list';
function drawFlow() { for (const b of $('flowTabs').children) { const on = b.dataset.flow === flow; b.ariaPressed = String(on); $(`f-${b.dataset.flow}`).hidden = !on; b.onclick = async () => { flow = b.dataset.flow; if (flow === 'cal') { drawCal(); drawDay(await dayList()); } drawFlow(); }; } if (flow === 'cal') drawCal(); drawTrio(); drawPie({ box: $('pieBox'), pie: $('pie'), mid: $('pieMid'), list: $('cats') }); drawMonths(); drawOnly(); }
const drawTrio = () => $('trio').replaceChildren(...[['収入', signed(D.incomeTotal)], ['支出', spent(D.total)], ['収支', signed(D.net)]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { className: tone(b), textContent: b }))));
// 画面を切りかえる。iPhoneの「戻る」の動きでも帰れるように、ブラウザの履歴に1つずつ足す(y=戻ったときの位置)
async function open(to) {
  to.from = view === 'page' ? page.from : view; page = to; // from: 戻ったときに出す画面
  history.replaceState({ ...history.state, y: scrollY }, ''); history.pushState({ page: to }, '');
  accLimit = 50; view = 'page'; await load(true); scrollTo(0, 0); $('back').focus({ preventScroll: true });
}
$('back').onclick = () => history.back();
addEventListener('popstate', async (e) => {
  if (!D) return; if ($('dlg').open) $('dlg').close();
  if (e.state?.page && !e.state.page.banks) { page = e.state.page; view = 'page'; } else if (view === 'page') view = page.from || 'home'; else return;
  await load(true); scrollTo(0, e.state?.y || 0);
});
const jpMonth = (m) => `${m.slice(0, 4)}年${Number(m.slice(5))}月`;
const shop = (t) => t.merchant || (t.status === '速報' ? '(お店の名前待ち)' : '(名前なし)');
function drawPage() {
  const put = (title, amount, sub, head, rows) => { $('pTitle').textContent = title; $('pAmount').textContent = amount; $('pSub').textContent = sub; $('pHead').textContent = head; $('pItems').replaceChildren(...rows); };
  $('pEdit').hidden = !(page.acc || page.shop) || Boolean(page.fund);
  if (page.shop) return drawShop(put);
  if (page.fund) return drawFund(put);
  if (page.card) return drawCard(put);
  if (page.acc) return drawAcc(put);
  const m = D.months.find((x) => x.month === page.month) || { total: 0, cats: [] };
  if (!page.cat) {
    return put(`${jpMonth(page.month)}の支出`, yen(m.total), '', '分類ごと', m.cats.length ? m.cats.map((c) => line(c.name, small(`${c.count}件`, m.total > 0 && c.total > 0 && `${Math.round(c.total / m.total * 100)}%`), yen(c.total), () => open({ month: page.month, cat: c.name }), 'go')) : [none('記録なし')]);
  }
  const top = m.cats.find((c) => c.name === page.cat.split('/')[0]), sub = page.cat.includes('/'), cur = sub ? top?.subs.find((c) => c.name === page.cat) : top;
  const parts = !sub && top && (top.subs.length > 1 || !top.subs[0].name.endsWith('/')) ? [...top.subs.map((c) => line(c.name.split('/')[1] || '小カテゴリなし', small(`${c.count}件`, top.total > 0 && c.total > 0 && `${Math.round(c.total / top.total * 100)}%`), yen(c.total), () => open({ month: page.month, cat: c.name }), 'go')), el('h2', { textContent: '使った記録' })] : [];
  put(catName(page.cat), yen(cur?.total || 0), small(jpMonth(page.month), `${more.count}件`), parts.length ? '小カテゴリごと' : '使った記録', [...parts,
    ...(more.count ? more.items.map((t) => txSwipe(t, line(shop(t), small(md(t.date), !sub && t.category.split('/')[1], accName(t.src), CANCELS[t.cancel], lentText(t), t.memo), spent(t.own), () => txForm(t)))) : [none('記録なし')]),
    ...(more.count > more.items.length ? [none(`新しい${more.items.length}件だけ`)] : [])]);
}
function drawCard(put) {
  const sel = el('select', { onchange: () => { const id = sel.value; sel.blur(); act('/api/paybank', { card: page.card, id }); } }, ...options(D.accounts.filter((a) => a.type === 'bank').map((a) => [a.id, a.name]), more.bank));
  const rows = more.bills.flatMap((b) => [el('p', { className: 'mhead' }, el('b', { textContent: `${md(b.date)}ごろ引き落とし` }), el('span', { className: tone(spent(b.total)), textContent: spent(b.total) })),
    ...(b.late ? [none(`${accName(more.bank)}の残高が古いよ`)] : []),
    ...b.items.map((t) => line(shop(t), small(md(t.date), accName(t.src || t.dst), t.kind === 'move' ? (accName(t.dst) ? `${accName(t.dst)}へ` : '振替') : catName(t.category), CANCELS[t.cancel], t.memo), spent(t.kind === 'in' ? -t.amount : t.amount), () => txForm(t)))]);
  put(`${accName(page.card)}の使用分`, yen(-more.total || 0), '', '引き落とし', [field('引き落としの口座', sel), ...(rows.length ? rows : [none('なし')])]);
}
// 証券で、残高に足していない(足した)分の下に出す行
function extraRow(a, t) {
  const plus = t.delta > 0, set = (on) => act('/api/extra', { account: a.id, id: t.id, on });
  const [text, label, on] = { before: ['残高に入れてない', plus ? '残高に足す' : '残高から引く', true], on: [plus ? '残高に足したよ' : '残高から引いたよ', '戻す', false], done: ['残高に入ってるよ', '', false] }[t.extra];
  return el('p', { className: 'extra' }, el('span', { textContent: text }), ...(label ? [el('button', { type: 'button', textContent: label, ariaLabel: `${md(t.day)} ${yen(Math.abs(t.delta))} ${label}`, onclick: () => set(on) })] : []));
}
const LIKE = '値段は推定';
// カード積立で買う日。1日・8日・12日は、楽天証券の「履歴」の約定日と見くらべて選べるように書く
const DAYS = [['1', '1日(約定は2日ごろ)'], ['8', '8日(約定は9日ごろ)'], ['12', '12日(約定は13日ごろ)']];
const dayOpts = () => options([['', D.buyDay ? '自動' : `自動(${D.day}日)`], ...DAYS, ...Array.from({ length: 28 }, (_, i) => String(i + 1)).filter((d) => !DAYS.some((x) => x[0] === d)).map((d) => [d, `${d}日`])], String(D.buyDay || ''));
const setDay = (sel) => { const v = sel.value; sel.blur(); act('/api/buyday', { day: v ? Number(v) : null }); };
function fundRows() {
  const own = D.funds.filter((f) => f.lots.length), done = own.filter((f) => f.gain !== null);
  const auto = D.accounts.some((a) => a.id === 'rakutensec' && a.auto), sel = el('select', { onchange: () => { const name = sel.value; sel.blur(); act('/api/tsumi', { name }); } }, ...options(D.tsumiList.map((n) => [n, n]), D.tsumi));
  const wait = D.spots.filter((s) => !s.done && !s.inCsv), write = el('div', { className: 'row' }, el('button', { type: 'button', className: 'pri', textContent: '買った投信を書き込む', onclick: () => spotForm() }));
  const pick = auto && D.funds.some((f) => f.guess && f.name === D.tsumi) ? [field('カードで積み立ててる投信', sel), field('積立で買う日', el('select', { onchange: (e) => setDay(e.target) }, ...dayOpts()))] : [];
  pick.unshift(write); pick.push(...wait.map((s) => line(s.name, `${md(s.date)}に買った・${s.trade > D.today ? `${md(s.trade)}に約定の予定` : `${md(s.trade)}約定(予測)・値段待ち`}`, yen(s.yen), () => spotForm(s), 'go')));
  if (pick.length > 1 && !own.length) return [...pick, none('値段待ち'), el('h2', { textContent: '入出金' })];
  if (!own.length) return [write, none('なし'), el('h2', { textContent: '入出金' })];
  const cost = done.reduce((n, f) => n + f.cost, 0), g = done.reduce((n, f) => n + f.gain, 0);
  return [...pick, ...own.map((f) => line(f.name, small(`払った額 ${yen(f.cost)}`, `${f.lots.length}回`), f.nav ? yen(f.value) : '—', () => open({ acc: 'rakutensec', fund: f.id }), 'go', gainTag(f.gain, f.cost))),
    ...(done.length > 1 ? [line('投信の合計', `払った額 ${yen(cost)}`, yen(cost + g), null, 'sum', gainTag(g, cost))] : []), el('h2', { textContent: '入出金' })];
}
function drawFund(put) {
  const f = D.funds.find((x) => x.id === page.fund); if (!f) return put('投信', '', 'この投信はもうないよ。', '', []);
  put(f.name, f.nav ? yen(f.value) : '値段はまだ', small(f.gain !== null ? `評価損益 ${gainText(f.gain, f.cost)}` : '', `払った額 ${yen(f.cost)}`, f.nav && `${md(f.date)}の値段 ${yen(f.nav)}(1万口)`, f.like && LIKE), '買った記録(約定日ごと)', [
    ...(f.fit ? [] : [none('口数が合ってないよ。取引履歴のCSV(期間は「すべて」)を入れ直してね。')]),
    ...f.lots.map((x) => line(`${x.date.replaceAll('-', '/')} 約定${f.guess || x.spot || x.paid ? '(予測)' : ''}`, small(x.paid && `${md(x.paid)}にカード払い`, x.bought && `${md(x.bought)}に買った`, `買った値段 ${yen(x.nav)}`, `${x.units.toLocaleString('ja-JP')}口`, `払った額 ${yen(x.yen)}`), x.value === null ? '—' : yen(x.value), x.spot ? () => spotForm(D.spots.find((s) => s.id === x.spot)) : null, x.spot ? 'go' : '', gainTag(x.gain, x.yen)))]);
}
function drawShop(put) {
  const rows = [], t0 = more.items.find((t) => t.category === '未分類') || more.items[0]; let mo = '';
  $('pEdit').hidden = !t0; $('pEdit').textContent = '分類を選ぶ'; $('pEdit').onclick = () => openCats({ value: t0.category, title: page.shop, move: moveOf(t0), done: (category) => act('/api/category', { id: t0.id, category }) });
  for (const t of more.items) {
    if (t.date.slice(0, 7) !== mo) { mo = t.date.slice(0, 7); rows.push(el('p', { className: 'mhead' }, el('b', { textContent: jpMonth(mo) }), el('span', { textContent: yen(more.months[mo]) }))); }
    rows.push(txSwipe(t, line(shop(t), small(md(t.date), catName(t.category), accName(t.src), CANCELS[t.cancel], lentText(t), t.memo), spent(t.own), () => txForm(t))));
  }
  if (more.count > more.items.length) rows.push(none(`新しい${more.items.length}件だけ`));
  put(page.shop, yen(more.total), `今までに${more.count}件`, '今までの履歴', rows.length ? rows : [none('記録なし')]);
}
function drawAcc(put) {
  const a = D.accounts.find((x) => x.id === page.acc), rows = []; let mo = '';
  $('pEdit').textContent = a.balance === null || (a.auto && a.type !== 'pay') ? '残高を入れる' : '残高を直す'; $('pEdit').onclick = () => accForm(a);
  for (const t of more.items) {
    if (t.day.slice(0, 7) !== mo) { mo = t.day.slice(0, 7); const s = more.months[mo]; rows.push(el('p', { className: 'mhead' }, el('b', { textContent: jpMonth(mo) }), el('span', { textContent: `入 ${yen(s.in)}・出 ${yen(s.out)}` }))); }
    const other = accName(t.src === a.id ? t.dst : t.src);
    const what = t.back ? `割り勘の振替・${backText(t)}` : t.kind === 'move' ? (other ? `${other}${t.delta < 0 ? 'へ' : 'から'}` : '振替') : catName(t.category);
    rows.push(line(shop(t), small(t.day === t.date || a.id !== 'rakutensec' || t.src !== 'card' ? md(t.day) : `${md(t.date)}にカード払い → ${md(t.day)}約定`, what, t.plan && `${md(t.plan)}ごろに買う予定`, CANCELS[t.cancel], t.memo), signed(t.delta), () => txForm(t)));
    if (t.extra) rows.push(extraRow(a, t));
  }
  if (!rows.length) rows.push(none('なし'));
  if (more.count > more.items.length) rows.push(el('button', { type: 'button', textContent: `もっと見る(あと${more.count - more.items.length}件)`, onclick: () => { accLimit += 100; load(true); } }));
  put(a.name, a.balance === null ? '未入力' : yen(a.balance), a.balance === null || a.type !== 'invest' ? '' : a.auto ? small(a.gain !== null && `評価損益 ${gainText(a.gain, manyInvest() ? 0 : D.invest.cost)}`, plan(a)) : small(plan(a), a.gain !== null && `評価損益 ${gainText(a.gain, manyInvest() ? 0 : D.invest.cost)}`, ''), a.id === 'rakutensec' ? '投信の損益' : '入出金', a.id === 'rakutensec' ? [...fundRows(), ...rows] : rows);
}
// 返ってきた分は、払った口座から入った口座への振替として見せる。カードの使用分は払った全額のままなので、記録の中身(src)は空のまま
const backText = (t) => (t.from && t.from !== t.dst ? `${accName(t.from) || '?'} → ${accName(t.dst) || '?'}` : `${accName(t.dst) || '口座なし'}に戻った分`);
const lentText = (t) => t.lent > 0 && '割り勘';
const CANCELS = { refund: 'キャンセル・返金', part: '一部キャンセルずみ', all: 'キャンセルずみ' };
function drawList({ count, items }) {
  const all = Boolean($('q').value.trim());
  $('count').textContent = all || only || count > items.length ? `${only ? `${NAMES[only] ?? catName(only)}・` : ''}${all ? '全部の月から' : ''}${count}件${count > items.length ? `(新しい${items.length}件を表示)` : ''}` : '';
  $('empty').hidden = count > 0;
  $('items').replaceChildren(...recRows(items, all));
}
// 記録の行。日が変わるところに日付を出す(one: 1日分だけのときは出さない)
const wday = (d) => '日月火水木金土'[new Date(`${d}T00:00`).getDay()];
function recRows(items, all, one) {
  let day = '';
  return items.flatMap((t) => {
    const name = shop(t), move = t.kind === 'move', head = one || t.date === day ? [] : [el('p', { className: 'mhead', textContent: `${all ? t.date.replaceAll('-', '/') : md(t.date)}(${wday(t.date)})` })]; day = t.date;
    // 左の絵を押すと分類、ほかを押すと記録を直す
    const pic = t.category === '未分類' ? el('b', { textContent: '？' }) : icon(move ? MOVES : t.category.split('/')[0]);
    const cat = move ? el('span', { className: 'ic' }, pic) : el('button', { type: 'button', className: 'ic', ariaLabel: `${name}の分類、${catName(t.category)}。変える`, ariaHasPopup: 'dialog', onclick: () => openCats({ value: t.category, title: name, ...(t.kind === 'in' ? { income: true } : { move: moveOf(t) }), done: (category) => act('/api/category', { id: t.id, category }) }) }, pic);
    const where = t.back ? backText(t) : move ? `${accName(t.src) || '?'} → ${accName(t.dst) || '?'}` : accName(t.kind === 'in' ? t.dst : t.src);
    return [...head, txSwipe(t, el('div', { className: 'rec' }, cat, line(name, small(t.back ? '割り勘の振替' : move ? '振替' : catName(t.category), where, t.status === '速報' && '速報', CANCELS[t.cancel], lentText(t), t.lent && t.who, t.memo), t.kind === 'out' ? spent(t.own) : t.kind === 'in' ? signed(t.amount) : yen(t.amount), () => txForm(t))))];
  });
}

// ---- カレンダー ----
const dayList = async () => (calDay ? api(`/api/search?${new URLSearchParams({ day: calDay, noBill: 1 })}`) : { items: [] });
const tiny = (n) => (n > 0 ? '+' : '') + (Math.abs(n) < 100000 ? n.toLocaleString('ja-JP') : `${Math.round(n / 1000) / 10}万`).replace('-', '−'); // せまいマスに入る形
function drawCal() {
  const [y, m] = month.split('-').map(Number), size = new Date(y, m, 0).getDate(), blank = new Date(y, m - 1, 1).getDay();
  $('cal').replaceChildren(...[...'日月火水木金土'].map((w) => el('span', { className: 'w', textContent: w })), ...Array.from({ length: size }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`, v = D.days[date] || { out: 0, in: 0 };
    const b = el('button', { type: 'button', ariaPressed: String(date === calDay), ariaLabel: small(`${md(date)}(${wday(date)})`, v.out && `支出${spent(v.out)}`, v.in && `収入${signed(v.in)}`), onclick: async () => {
      calDay = date; for (const x of $('cal').querySelectorAll('button')) x.ariaPressed = String(x === b); drawDay(await dayList());
    } }, el('b', { textContent: i + 1 }), ...[v.out ? tiny(-v.out) : '', v.in ? tiny(v.in) : ''].map((n) => el('small', { className: tone(n), textContent: n })));
    if (date === D.today) b.setAttribute('aria-current', 'date'); if (!i) b.style.gridColumnStart = blank + 1; return b;
  }));
}
function drawDay({ items }) {
  const v = D.days[calDay] || { out: 0, in: 0 }; $('dayBox').hidden = !calDay; if (!calDay) return;
  $('dayBox').replaceChildren(el('p', { className: 'mhead' }, el('b', { textContent: `${md(calDay)}(${wday(calDay)})` }), el('span', {}, ...[v.out && ['支出', spent(v.out)], v.in && ['収入', signed(v.in)]].filter(Boolean).flatMap(([k, n], i) => [`${i ? '・' : ''}${k} `, el('span', { className: tone(n), textContent: n })]))), ...(items.length ? recRows(items, false, true) : [none('記録なし')]));
}

const txAsk = (t) => `${md(t.date)} ${shop(t)} ${yen(t.amount)} を削除する？元に戻せないよ。`;
const txSwipe = (t, r) => swipe(r, () => confirm(txAsk(t)) && act('/api/delete', { id: t.id })); // 記録を左にスワイプで消す

// ---- 入力画面 ----
const dlg = $('dlg'), form = $('form');
const field = (label, input) => el('label', {}, label, input);
const input = (value = '', props = {}) => el('input', { value, autocomplete: 'off', ...props });
const amountInput = (v) => input(v === null || v === undefined ? '' : v.toLocaleString('ja-JP'), { inputMode: 'numeric', className: 'amt' });
function openForm(title, fields, save, remove, extra, after, back) { // after=保存したあとに出す画面、back=「やめる」でも after に戻る
  const err = el('p', { className: 'bad', role: 'alert' });
  const send = async (path, data) => { try { await api(path, data); $('error').hidden = true; if (after) { await load(true); after(); return; } dlg.close(); await load(true); } catch (e) { err.textContent = e.message; } };
  const h = el('h2', { id: 'dt', textContent: title, tabIndex: -1, autofocus: fields.length > 1 }); // 開いただけで名前の入力にならないように、題名を選んでおく
  form.replaceChildren(h, ...fields, ...(extra ? [el('button', { type: 'button', textContent: extra.label, onclick: () => (extra.go ? extra.go() : confirm(extra.ask) && send(extra.path, extra.data)) })] : []), err, el('div', { className: 'foot' },
    el('button', { type: 'button', textContent: 'やめる', onclick: () => (back ? after() : dlg.close()) }), el('button', { className: 'pri', textContent: '保存' })),
    // 「やめる」と押しまちがえないように、右上に置く(style.css)。並びは最後にして、開いたときに選ばれないようにする
    ...(remove ? [el('button', { type: 'button', className: 'del drop', textContent: '削除', ariaLabel: `${title}を削除`, onclick: () => confirm(remove.ask) && send(remove.path, remove.data) })] : []));
  form.onsubmit = (e) => { e.preventDefault(); send(...save()); };
  if (!dlg.open) dlg.showModal(); (fields.length > 1 ? h : form.querySelector('input:enabled') || h).focus(); dlg.scrollTop = 0;
}
const num = (i) => { const n = toInt(i.value); return Number.isNaN(n) ? null : n; };

function txForm(t) {
  let kind = t?.kind || 'out';
  const back = t?.amount < 0; // キャンセル・返金。iPhoneの数字キーにマイナスがないので、プラスで見せて保存で戻す
  const amount = amountInput(back ? -t.amount : t?.amount), name = input(t?.merchant), memo = input(t?.memo), cat = el('select'), src = el('select', {}, ...accOpts(t?.src)), dst = el('select', {}, ...accOpts(t?.dst));
  const date = input(t?.date || (month === D.today.slice(0, 7) ? D.today : `${month}-01`), { type: 'date' });
  const [fc, fs, fd] = [field('分類', cat), field('出どころの口座', src), field('入り先の口座', dst)];
  const seg = [['out', '支出'], ['in', '収入'], ['move', '振替']].map(([k, n]) => el('button', { type: 'button', textContent: n, onclick: () => pick(k) }));
  const split = back ? null : makeSplit(amount, (n, i, unit) => field(n === 'もらう' ? '返してもらう金額(円)' : n === 'だれ' ? 'だれから' : n, i), t);
  const pick = (k) => {
    kind = k; seg.forEach((b, i) => { b.ariaPressed = String(['out', 'in', 'move'][i] === k); });
    fc.hidden = k === 'move'; fs.hidden = k === 'in' || Boolean(t?.back && k === 'move'); fd.hidden = k === 'out'; split?.rows.forEach((r, i) => { r.classList.toggle('off', k !== 'out'); }); if (!t) src.value = k === 'out' ? cashId() : '';
    { const v = t?.kind === k ? t.category : k === 'in' ? D.restIncome : '食費'; cat.replaceChildren(...(k === 'in' ? options(D.income.map((c) => [c, c]), v) : catOptions(v))); }
  };
  pick(kind);
  const value = () => { const n = num(amount); return back && n !== null ? -Math.abs(n) : n; };
  openForm(back ? 'キャンセル・返金を直す' : t ? '記録を直す' : '入力する', [...(back ? [] : [el('div', { className: 'seg' }, ...seg)]), field(back ? '返ってきた金額(円)' : '金額(円)', amount), field('お店・内容', name), fc, fs, fd, ...(split?.rows || []), ...(t?.gots?.length ? [el('div', {}, el('b', { className: 'small', textContent: '返ってきた分' }), ...t.gots.map((x) => Object.assign(line(shop(x), small(md(x.date), accName(x.dst)), yen(x.amount), () => txForm(x), 'go'), { type: 'button' })))] : []), field('日付', date), field('メモ', memo)],
    () => [t ? '/api/update' : '/api/add', { id: t?.id, kind, amount: value(), merchant: name.value, memo: memo.value, category: cat.value, src: src.value, dst: dst.value, date: date.value, ...(split && kind === 'out' && split.value()) }],
    t && { ask: txAsk(t), path: '/api/delete', data: { id: t.id } },
    (t?.canCancel && { label: 'キャンセルになった', ask: `${md(t.date)} ${t.merchant} ${yen(t.amount)} をキャンセルにする？`, path: '/api/cancel', data: { id: t.id } }) || (t?.joined > 0 && { label: `${t.joined}件に戻す`, ask: `元の${t.joined}件に戻す？`, path: '/api/move/split', data: { id: t.id } })
    || (t?.canUnback && { label: '割り勘の分じゃない', ask: 'ふつうの収入に戻す？', path: '/api/lent/undo', data: { id: t.id } })
    || (((t?.kind === 'in' && D.splits) || t?.canLink) && { label: t.canLink ? '同じ入金を選ぶ' : '割り勘で返ってきた分にする', go: () => linkForm(t) }));
}
// 日付が離れていても、自分で「同じお金」を選んで1つにまとめる
async function linkForm(t) {
  let list; try { list = await api(`/api/lent/matches?${new URLSearchParams({ id: t.id })}`); } catch (e) { return fail(e); }
  if (!list.length) return alert(t.canLink ? '同じになりそうな入金は入ってないよ。' : '合いそうな割り勘はないよ。');
  const sel = el('select', {}, ...options(list.map((x) => [String(x.id), `${x.date.replaceAll('-', '/')} ${x.name || '(名前なし)'}${x.who ? `・${x.who}` : ''} ${x.type === 'lent' ? '残り' : ''}${yen(x.amount)}`]), String(list[0].id)));
  openForm('同じお金を選ぶ', [none(`${md(t.date)} ${shop(t)} ${yen(t.amount)}`), field('これと同じ', sel)], () => ['/api/lent/link', { id: t.id, to: Number(sel.value) }]);
}
function accForm(a) {
  const card = a?.type === 'card', name = input(a?.name), ahead = a?.id === 'rakutensec' && !a.auto && D.pending ? D.pending.amount : 0, bal = amountInput(a && a.balance !== null && !a.auto ? (card ? -a.balance : a.balance - ahead) : null);
  const type = el('select', {}, ...options([['bank', '銀行'], ['pay', '電子マネー'], ['cash', '現金'], ['invest', '証券']]));
  if (a?.id === 'rakutensec' || a?.type === 'pay') bal.placeholder = '空なら記録から計算';
  const gain = amountInput(a && a.gain !== null ? Math.abs(a.gain) : null), sign = el('select', { ariaLabel: 'プラスかマイナスか' }, ...options([['1', 'プラス'], ['-1', 'マイナス']], a?.gain < 0 ? '-1' : '1')); // iPhoneの数字キーにマイナスがないので選ぶ形
  const gainBox = el('div', { className: 'gain' }, field('今のプラスマイナス', sign), field('その金額(円)', gain));
  (type.onchange = () => { gainBox.hidden = (a ? a.type : type.value) !== 'invest'; })();
  openForm(a ? a.name : '口座を追加', [field('名前', name), ...(a ? [] : [field('種類', type)]), field(card ? 'まだ引き落とされてない金額(円)' : a ? '今の残高(円)' : '今の残高(円)', bal), gainBox,
    ...(a?.id === 'rakutensec' && D.pending ? [none(`これから買う${yen(D.pending.amount)}は入れないでね`)] : [])],
  () => ['/api/account/save', { id: a?.id, name: name.value, type: type.value, balance: bal.value.trim() ? toInt(bal.value) : null, gain: gainBox.hidden || !gain.value.trim() ? null : toInt(gain.value) * Number(sign.value) || 0 }],
  a && !a.builtin && { ask: `${a.name}を削除する？記録は残るよ。`, path: '/api/account/delete', data: { id: a.id } });
}
// カード以外で好きに買った投信。買った日を入れると、約定日を予測して値段と損益を計算する
function spotForm(s) {
  const name = el('select', {}, ...options([...new Set([...D.spotNames, ...(s ? [s.name] : [])])].map((n) => [n, n]), s?.name)), amount = amountInput(s?.yen), date = input(s?.date || D.today, { type: 'date', max: D.today });
  const late = input('', { type: 'checkbox', checked: Boolean(s?.late) }), src = el('select', {}, ...options([...D.accounts.filter((a) => a.type === 'bank').map((a) => [a.id, a.name]), ['', 'ほかの所(楽天証券の残高に足す)'], ['inside', '楽天証券の残高にもう入ってるお金']], s ? s.src : 'rakuten'));
  const say = el('p', { className: 'note', role: 'status' });
  const show = async () => { try { const p = await api('/api/predict', { name: name.value, date: date.value, late: late.checked }); say.textContent = `約定日の予測: ${p.trade.replaceAll('-', '/')}${p.order !== date.value ? `(${md(p.order)}の注文)` : ''}`; } catch { say.textContent = ''; } };
  name.onchange = date.onchange = late.onchange = show; show();
  openForm(s ? '買った投信を直す' : '買った投信を書き込む', [field('投信', name), field('買った金額(円)', amount), field('買った日', date), el('label', { className: 'check' }, late, '15:30をすぎてから注文した'), field('お金の出どころ', src), say],
    () => ['/api/spot/save', { id: s?.id, name: name.value, amount: num(amount), date: date.value, late: late.checked, src: src.value }],
    s && { ask: `${md(s.date)} ${s.name} ${yen(s.yen)} を削除する？元に戻せないよ。`, path: '/api/spot/delete', data: { id: s.id } });
}
async function fundForm(f) {
  $('error').hidden = true;
  let list = [];
  if (!f) { $('addFund').disabled = true; try { ({ list } = await api('/api/funds', {})); } catch (e) { fail(e); return; } finally { $('addFund').disabled = false; } }
  const units = amountInput(f?.units), plan = amountInput(f?.plan), q = input('', { placeholder: 'オールカントリー', type: 'search' }), sel = el('select');
  const flat = (s) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const show = () => { const hit = list.filter((x) => flat(x.name).includes(flat(q.value))); sel.replaceChildren(...options([['', hit.length ? `選んでね(${hit.length}本)` : '見つからないよ'], ...hit.map((x) => [x.code, x.name])], hit.length === 1 ? hit[0].code : '')); };
  q.oninput = show; show();
  openForm(f ? f.name : '投信を追加', [...(f ? [] : [field('名前で探す', q), field('投信', sel)]), field('持ってる口数', units), field('毎月のカード積立額(円)', plan)],
    () => ['/api/fund/save', { id: f?.id, code: sel.value, units: num(units), plan: plan.value.trim() ? toInt(plan.value) || 0 : null }],
    f && { ask: `${f.name}を削除する？値段を自動で取らなくなるよ。残高はそのまま残るよ。`, path: '/api/fund/delete', data: { id: f.id } });
}
function recForm(r) {
  const name = input(r?.name, { placeholder: '家賃' }), amount = amountInput(r?.amount), cat = el('select', {}, ...catOptions(r?.category || (D.categories.includes('住宅') ? D.subs['住宅'].includes('家賃') ? '住宅/家賃' : '住宅' : 'その他'))), src = el('select', {}, ...accOpts(r?.src));
  const day = el('select', {}, ...options(Array.from({ length: 31 }, (_, i) => [String(i + 1), `${i + 1}日`]), String(r?.day || 27))), start = el('select', {}, ...options([['0', '今月から'], ['1', '来月から']]));
  openForm('毎月の支払い', [field('内容', name), field('金額(円)', amount), field('分類', cat), field('支払う口座', src), field('毎月何日', day), ...(r ? [] : [field('いつから', start)])],
    () => ['/api/rec/save', { id: r?.id, name: name.value, amount: num(amount), category: cat.value, src: src.value, day: Number(day.value), nextMonth: start.value === '1' }],
    r && { ask: `${r.name}を削除する？もう記録した分は残るよ。`, path: '/api/rec/delete', data: { id: r.id } });
}
// 大カテゴリの画面。小カテゴリを足す・直す・消すのもここから
const catAsk = (c) => { const used = Object.entries(D.uses).reduce((n, [k, v]) => (k.split('/')[0] === c ? n + v : n), 0); return `「${c}」を小カテゴリごと削除する？${used ? `\n買い物の記録${used}件は消えないで、「未分類」に入るよ。` : ''}`; };
function catForm(c) {
  const lock = D.locked.includes(c), name = input(c, { disabled: lock }), box = el('div', { className: 'subs' }), list = el('div'), err = el('p', { className: 'bad', role: 'alert' });
  // 小カテゴリは、この画面のまま足す・消す・並べかえる
  const run = async (path, data) => { err.textContent = ''; try { await api(path, data); await load(true); } catch (e) { err.textContent = e.message; return false; } finally { draw(); } return true; };
  const draw = () => list.replaceChildren(...(D.subs[c] || []).map((s) => {
    const del = () => confirm(`「${s}」を削除する？${D.uses[`${c}/${s}`] ? `\n買い物の記録${D.uses[`${c}/${s}`]}件は消えないで、「${c}」に入るよ。` : ''}`) && run('/api/category/delete', { name: `${c}/${s}` });
    const r = el('div', { className: 'line' }, el('span', { textContent: s }), el('span', { className: 'btns' },
      ...(D.fixedSubs.includes(`${c}/${s}`) ? [] : [el('button', { type: 'button', textContent: '直す', ariaLabel: `${s}を直す`, onclick: () => subForm(c, s) })]),
      el('button', { type: 'button', className: 'del', textContent: '削除', ariaLabel: `${s}を削除`, onclick: () => del() })));
    r.dataset.sort = s; return swipe(r, del);
  }));
  const add = input('', { placeholder: '新しい小カテゴリ', ariaLabel: '新しい小カテゴリ', maxLength: 20 });
  const put = async () => { if (!add.value.trim()) { add.focus(); return; } add.focus(); if (await run('/api/category/save', { parent: c, name: add.value })) add.value = ''; };
  add.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); put(); } };
  if (c) {
    draw(); sortable(list, (order) => run('/api/category/sort', { parent: c, list: order }));
    box.append(el('b', { textContent: '小カテゴリ' }), list, el('div', { className: 'addrow' }, add, el('button', { type: 'button', textContent: '追加', onclick: put })), err);
  }
  openForm(c || '大カテゴリを追加', [field('名前', name), ...(c ? [box] : [])],
    () => (add.value.trim() ? ['/api/category/save', { parent: c, name: add.value }] : ['/api/category/save', { old: c, name: name.value }]), c && !lock && { ask: catAsk(c), path: '/api/category/delete', data: { name: c } }, null,
    c ? null : () => catForm(name.value.trim())); // 足したら、そのまま小カテゴリを足せるようにする
}
const inAsk = (c) => `「${c}」を削除する？${D.uses[c] ? `\n収入の記録${D.uses[c]}件は消えないで、「${D.restIncome}」に入るよ。` : ''}`;
function inForm(c) {
  const name = input(c);
  openForm(c || '収入の分類を追加', [field('名前', name)], () => ['/api/income/save', { old: c, name: name.value }], c && { ask: inAsk(c), path: '/api/income/delete', data: { name: c } });
}
function subForm(c, s) {
  const name = input(s);
  openForm(`${c} › ${s}`, [field('名前', name)], () => ['/api/category/save', { old: `${c}/${s}`, name: name.value }], null, null, () => catForm(c), true);
}
// 長押しで上下に動かす。data-sort のついた行が対象で、離したら done(新しい順番) を呼ぶ
let dragging = false;
function sortable(box, done) {
  let hold = 0, d = null;
  const rows = () => [...box.children].filter((x) => x.dataset.sort);
  const place = () => { // 指の位置に合わせて、ほかの行をよける
    const dy = d.y - d.y0 + d.scroller.scrollTop - d.s0, mid = d.tops[d.i] + d.h / 2 + dy; d.to = d.i;
    d.el.style.transform = `translateY(${dy}px) scale(1.02)`;
    d.rows.forEach((r, k) => {
      if (k === d.i) return; const c = d.tops[k] + d.hs[k] / 2, up = k > d.i && mid > c, down = k < d.i && mid < c;
      r.style.transform = up ? `translateY(${-d.h}px)` : down ? `translateY(${d.h}px)` : ''; if (up) d.to = Math.max(d.to, k); if (down) d.to = Math.min(d.to, k);
    });
  };
  const edge = () => { // 上や下のはしに来たら、画面を送る
    if (!d) return; const low = d.scroller.tagName === 'DIALOG' ? d.scroller.getBoundingClientRect().bottom - 60 : innerHeight - 130, high = d.scroller.tagName === 'DIALOG' ? d.scroller.getBoundingClientRect().top + 60 : 110;
    const v = d.y > low ? 7 : d.y < high ? -7 : 0; if (v) { d.scroller.scrollTop += v; place(); } d.raf = requestAnimationFrame(edge);
  };
  const start = (r, y, id) => {
    const l = rows(), rect = l.map((x) => x.getBoundingClientRect()), scroller = box.closest('dialog') || document.scrollingElement, i = l.indexOf(r);
    d = { el: r, id, y, y0: y, rows: l, i, to: i, tops: rect.map((x) => x.top), hs: rect.map((x) => x.height), h: rect[i].height, scroller, s0: scroller.scrollTop };
    dragging = true; box.classList.add('sorting'); r.classList.add('lift'); navigator.vibrate?.(10); place(); edge();
  };
  const end = (ok) => {
    clearTimeout(hold); if (!d) return; const { rows: l, i, to, el: r, raf } = d; cancelAnimationFrame(raf); d = null; dragging = false;
    l.forEach((x) => { x.style.transform = ''; }); box.classList.remove('sorting'); r.classList.remove('lift');
    const stop = (e) => { e.preventDefault(); e.stopPropagation(); }; box.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => box.removeEventListener('click', stop, true), 50); // 離したときに開かないように
    if (!ok || to === i) return; l.splice(to, 0, l.splice(i, 1)[0]);
    box.prepend(...l); done(l.map((x) => x.dataset.sort));
  };
  let at = null;
  box.addEventListener('pointerdown', (e) => {
    const r = e.target.closest('[data-sort]'), b = e.target.closest('button'); if (!r || (b && b !== r) || e.button || !e.isPrimary || d) return;
    at = { x: e.clientX, y: e.clientY }; clearTimeout(hold); hold = setTimeout(() => start(r, at.y, e.pointerId), 380);
  });
  document.addEventListener('pointermove', (e) => {
    if (d) { if (e.pointerId === d.id) { d.y = e.clientY; place(); } } else if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 8) { clearTimeout(hold); at = null; }
  });
  document.addEventListener('pointerup', () => { at = null; end(true); }); document.addEventListener('pointercancel', () => { at = null; end(false); });
  box.addEventListener('touchmove', (e) => { if (d) e.preventDefault(); }, { passive: false }); // 動かしてる間は、画面を流さない
  box.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-sort]')) e.preventDefault(); });
}
// 左にスワイプしたら消す。離す前に戻せばやめられる
const swipes = new WeakMap(), swipe = (r, del) => { r.classList.add('swipe'); swipes.set(r, del); return r; };
let sw = null;
document.addEventListener('pointerdown', (e) => {
  const r = e.target.closest?.('.swipe'); if (!r || e.button || !e.isPrimary || sw?.on) return;
  sw = { r, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, go: false };
});
document.addEventListener('pointermove', (e) => {
  if (!sw || e.pointerId !== sw.id) return; const dx = sw.x - e.clientX /* 左に動かした長さ */, dy = Math.abs(e.clientY - sw.y);
  if (!sw.on) { if (dragging || dy > 10 || dx < -10) { sw = null; return; } if (dx < 12 || dx < dy * 1.5) return; sw.on = true; sw.r.classList.add('swiping'); }
  const x = Math.max(0, dx - 12); sw.go = x > 90; sw.r.classList.toggle('far', sw.go); sw.r.style.transform = `translateX(${-x}px)`;
});
const swipeEnd = (ok) => (e) => {
  if (!sw || e.pointerId !== sw.id) return; const { r, on, go } = sw; sw = null; if (!on) return;
  const stop = (x) => { x.preventDefault(); x.stopPropagation(); }; document.addEventListener('click', stop, { capture: true, once: true }); // 離したときに開かないように
  setTimeout(() => {
    document.removeEventListener('click', stop, true); if (ok && go) swipes.get(r)();
    r.classList.remove('far'); r.classList.add('home'); r.style.transform = ''; setTimeout(() => r.classList.remove('swiping', 'home'), 260);
  }, 30);
};
document.addEventListener('pointerup', swipeEnd(true)); document.addEventListener('pointercancel', swipeEnd(false));
sortable($('inset'), (list) => act('/api/income/sort', { list }));
sortable($('catset'), (list) => act('/api/category/sort', { list: [...list, ...D.categories.filter((c) => c !== '未分類' && !list.includes(c))] })); // 出していない分類は後ろに

// ---- 操作 ----
$('toAsset').onclick = () => go('asset'); $('toCats').onclick = () => { flow = 'cat'; go('flow'); }; $('toList').onclick = () => { flow = 'list'; go('flow'); };
$('design').onclick = () => { localStorage.setItem('kakeibo-design', 'old'); location.reload(); }; // どちらのデザインで開くかは boot.js が見る
async function go(v) { view = v; only = side = ''; await load(true); scrollTo(0, 0); }
document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => { $('q').value = ''; go(b.dataset.view); }; });
// 割り勘。人数を選ぶと、返してもらう分を計算する(割り切れない分は自分がもつ)。row(名前, 部品)=1行の作り方
function makeSplit(amount, row, t) {
  const sel = el('select', { className: 'plain', ariaLabel: '割り勘' }, ...options([['', 'しない'], ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [String(n), `${n}人で割る`]), ['x', '返してもらう額を自分で入れる'], ['all', '全額立て替え']], t?.lent ? 'x' : ''));
  const lent = amountInput(t?.lent || null), who = input(t?.who, { className: 'plain', placeholder: '名前', maxLength: 50 }), mine = el('p', { className: 'note' });
  const rows = [row('もらう', lent, '円'), row('だれ', who)];
  const calc = (e) => {
    const n = toInt(amount.value) || 0, v = sel.value; rows.forEach((r) => { r.hidden = !v; });
    if (v !== 'x' && e?.target !== lent) lent.value = v && n > 0 ? (v === 'all' ? n : Math.floor(n / Number(v)) * (Number(v) - 1)).toLocaleString('ja-JP') : '';
    const back = toInt(lent.value) || 0; mine.hidden = !v || !n; mine.textContent = back > n ? '返してもらう額が、払った額より多いよ' : `自分の分 ${yen(n - back)}`;
  };
  sel.onchange = (e) => { calc(e); if (sel.value === 'x') lent.focus(); }; lent.oninput = (e) => { sel.value = 'x'; calc(e); }; amount.addEventListener('input', calc); calc();
  return { rows: [row('割り勘', sel), ...rows, mine], reset: () => { sel.value = ''; who.value = ''; calc(); },
    value: () => { if (!sel.value) return { lent: 0, who: '' }; const n = lent.value.trim() ? toInt(lent.value) : 0; return { lent: Number.isNaN(n) ? -1 : n, who: who.value }; } };
}
const qSplit = makeSplit($('amount'), (name, input, unit) => el('div', { className: 'qrow' }, el('span', { className: 'ql', textContent: name }), input, ...(unit ? [el('span', { textContent: unit })] : [])));
$('qSplit').append(...qSplit.rows);
function backForm(t) {
  const amount = amountInput(t.owed), dst = el('select', {}, ...options(D.accounts.filter((a) => !['card', 'invest'].includes(a.type)).map((a) => [a.id, a.name]), cashId())), date = input(D.today, { type: 'date' });
  // もう入っているお金を選んだら、金額・口座・日付はその記録のものを使う
  const got = el('select', {}, ...options([['', '入ってない(新しく入れる)'], ...[...t.near].sort((a, b) => Math.abs(a.amount - t.owed) - Math.abs(b.amount - t.owed)).map((x) => [String(x.id), `${x.date.replaceAll('-', '/')} ${x.merchant || '(名前なし)'} ${yen(x.amount)}`])], ''));
  const rows = [field('返ってきた金額(円)', amount), field('入った口座', dst), field('日付', date)]; got.onchange = () => rows.forEach((r) => { r.hidden = Boolean(got.value); });
  openForm('返してもらった', [none(`${md(t.date)} ${shop(t)}${t.who ? `・${t.who}` : ''}。残りは${yen(t.owed)}`), ...(t.near.length ? [field('もう入ってるお金から選ぶ', got)] : []), ...rows],
    () => {
      const chosen = t.near.find((x) => String(x.id) === got.value); if (chosen) return ['/api/lent/link', { id: chosen.id, to: t.id }];
      const n = num(amount), data = { id: t.id, amount: n, dst: dst.value, date: date.value }, off = (x) => Math.abs(x.amount - n);
      // だいたい同じ額(1割か100円まで)の収入がもう入っていたら、二重にしないか聞く
      const x = n > 0 && n <= t.owed && t.near.filter((c) => Math.abs(Date.parse(c.date) - Date.parse(date.value)) <= D.near * 86400000 && off(c) <= Math.max(100, Math.round(n / 10))).sort((a, b) => off(a) - off(b) || (b.dst === dst.value) - (a.dst === dst.value))[0];
      if (x) data.use = confirm(`${md(x.date)}に「${x.merchant || '名前なし'}」から${yen(x.amount)}(${accName(x.dst) || '口座なし'})が、もう入ってるよ。\nこれが返ってきた分？\n\nOK → 1つにまとめる\nキャンセル → 別のお金として足す`) ? x.id : 0;
      return ['/api/lent/back', data];
    }, null,
    { label: 'もう返ってこない', ask: `残りの${yen(t.owed)}を、自分の支出にする？`, path: '/api/lent/drop', data: { id: t.id } });
}

// 入力の画面
let qKind = 'out', qCat = '食費', qTimer = 0, qSrcOf = '';
const qSay = (t, bad) => { clearTimeout(qTimer); $('qMsg').textContent = t; $('qMsg').className = bad ? 'bad' : ''; if (t) qTimer = setTimeout(() => { $('qMsg').textContent = ''; }, bad ? 6000 : 3000); };
function drawQuick() {
  const out = qKind === 'out', mv = qKind === 'move', list = out ? D.categories.filter((c) => c !== '未分類') : D.income, [b, s] = qCat.split('/');
  if (!list.includes(b)) qCat = list[0]; else if (s && !D.subs[b].includes(s)) qCat = b;
  document.querySelectorAll('#qKind button').forEach((x) => { x.ariaPressed = String(x.dataset.kind === qKind); });
  $('qSplit').hidden = !out; $('qDstRow').hidden = !mv; $('qCatRow').hidden = mv; $('qLabel').textContent = mv ? '金額' : out ? '支出' : '収入'; $('qSrcLabel').textContent = mv ? 'から' : out ? '払い方' : '入り先'; $('qSend').textContent = `${mv ? '振替' : out ? '支出' : '収入'}を入力する`;
  const ways = (mv ? ['bank', 'pay', 'cash', 'invest'] : ['cash', 'pay']).flatMap((type) => D.accounts.filter((a) => a.type === type)); // カードや銀行の分はメールとCSVから入るので、ここには出さない(「くわしく入力」では選べる)
  keep($('quickSrc'), options([...(out && ways.length ? [] : [['', mv ? '選んでね' : '選ばない']]), ...ways.map((a) => [a.id, a.name])]));
  if (mv) keep($('quickDst'), options([['', '選んでね'], ...ways.map((a) => [a.id, a.name])]));
  if (qSrcOf !== qKind) { qSrcOf = qKind; $('quickSrc').value = out ? cashId() : ''; } // 最初と、支出⇔収入を切りかえたとき
  $('qCatIcon').replaceChildren(icon(qCat.split('/')[0])); $('qCatText').textContent = qCat.replace('/', ' › '); drawDate(); drawOften(mv ? [] : list);
}
// よく使う分類を4つまで出して、1回押すだけで選べるようにする
function drawOften(list) {
  const ok = (c) => { const [b, s] = c.split('/'); return list.includes(b) && b !== MOVES && (!s ? !c.includes('/') : D.subs[b]?.includes(s)); };
  const top = Object.entries(D.uses).filter(([c]) => ok(c)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c]) => c); $('qOften').hidden = top.length < 2;
  $('qOften').replaceChildren(...top.map((c) => el('button', { type: 'button', ariaPressed: String(c === qCat), textContent: c.split('/').pop(), title: catName(c), onclick: () => { qCat = c; drawQuick(); } })));
}
// 分類を選ぶ画面。top がなければ大カテゴリ、あればその小カテゴリを並べる
const still = matchMedia('(prefers-reduced-motion:reduce)');
// いま選んでいる分類の行き先。{ value: 選択中, income: 収入の分類か, title: だれの分類か, done: 決まったとき }
let ask = {};
function openCats(to) { ask = to; drawCats(); $('catDlg').showModal(); $('catTitle').focus(); }
function closeCats() { // 下にすべらせてから閉じる
  const d = $('catDlg'); if (!d.open || d.classList.contains('closing')) return;
  d.classList.add('closing'); setTimeout(() => { d.close(); d.classList.remove('closing'); }, still.matches ? 0 : 230);
}
// 大⇔小の切りかえ。高さは変えたあとの形にしてから、ずれた分だけ transform で動かす(高さを動かすとかくかくするため)
function slideCats(top) {
  const d = $('catDlg'), from = d.offsetHeight; drawCats(top); if (still.matches) return;
  const o = { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' };
  d.animate([{ transform: `translateY(${d.offsetHeight - from}px)` }, { transform: 'none' }], o);
  $('catTiles').animate([{ opacity: 0, transform: `translateX(${top ? 48 : -48}px)` }, { opacity: 1, transform: 'none' }], o);
}
function drawCats(top) {
  const out = !ask.income, [b, s] = (ask.value || '').split('/'), pick = (c) => (e) => {
    const { done } = ask; if (!done) return; ask.done = null; // 2回押しても1回だけ
    document.querySelectorAll('#catTiles .tile').forEach((x) => { x.ariaPressed = String(x === e.currentTarget); }); done(c);
    setTimeout(closeCats, still.matches ? 0 : 130); // 選んだ枠が見えてから閉じる
  };
  const tile = (name, text, on, onclick) => el('button', { type: 'button', className: 'tile', ariaPressed: String(on), onclick }, icon(name), el('span', { textContent: text }));
  $('catBack').hidden = !top; $('catTitle').textContent = top === '@move' ? 'どこへ移した？' : top || ask.title || '分類を選ぶ';
  // 銀行や電子マネーから出たお金は、支出に数えない振替としても選べる
  const { move } = ask, moves = () => [...(D.accounts.find((a) => a.id === move.src)?.type === 'bank' ? ['bill'] : []), ...D.accounts.filter((a) => a.type !== 'card' && a.id !== move.src).map((a) => a.id)].map((to) => tile(MOVES, moveName(to), false, (e) => { ask.done &&= () => act('/api/move', { id: move.id, to }); pick('')(e); }));
  if (ask.find) { // しぼりこみ用。大カテゴリを選ぶと、小カテゴリの前に「(大カテゴリ)すべて」も出す
    if (side === 'in') return showTiles([tile('すべて', 'すべて', !ask.value, pick('')), ...D.income.map((c) => tile(c, c, c === ask.value, pick(c)))]);
    return showTiles(top ? [tile(top, `${top}すべて`, ask.value === top, pick(top)), ...D.subs[top].map((x) => tile(top, x, ask.value === `${top}/${x}`, pick(`${top}/${x}`)))]
      : [tile('すべて', 'すべて', !ask.value, pick('')), ...D.categories.filter((c) => c !== MOVES || D.movesUsed).map((c) => tile(c, c, c === b, D.subs[c].length ? () => slideCats(c) : pick(c))), ...(side ? [] : [tile(MOVES, '振替', ask.value === '@move', pick('@move'))])]);
  }
  showTiles([...(top === '@move' ? moves() : top
    ? D.subs[top].map((x) => tile(top, x, b === top && s === x, pick(`${top}/${x}`)))
    : (out ? D.categories.filter((c) => c !== '未分類' && canPick(c, ask.value)) : D.income).map((c) => tile(c, c, c === b, out && D.subs[c].length ? () => slideCats(c) : pick(c)))), ...(!top && move ? [tile(MOVES, '振替', false, () => slideCats('@move'))] : [])]);
}
function showTiles(list) {
  $('catTiles').replaceChildren(...list); $('catDlg').scrollTop = 0; if ($('catDlg').open) $('catTitle').focus();
}
// 調べてもらう用。金額・日付と、振込の相手の名前は入れない
const copyNames = () => D.unknown.map((s) => s.name).filter((n) => !/振込|送金|フリコミ|ソウキン|振替/.test(n.normalize('NFKC')));
$('copyShops').onclick = async () => {
  const b = $('copyShops'), l = copyNames(); let ok = true; try { await navigator.clipboard.writeText(l.join('\n')); } catch { ok = false; }
  b.textContent = ok ? `${l.length}件コピーしたよ` : 'コピーできなかったよ'; setTimeout(() => { b.textContent = 'お店の名前だけコピー'; }, 2500);
};
$('qCatBtn').onclick = () => openCats({ value: qCat, income: qKind === 'in', done: (c) => { qCat = c; drawQuick(); } });
$('catBack').onclick = () => slideCats(); $('catClose').onclick = closeCats; $('catDlg').oncancel = (e) => { e.preventDefault(); closeCats(); };
$('catDlg').onclick = (e) => { if (e.target === $('catDlg')) closeCats(); }; // 外側を押したら閉じる
function drawDate() {
  const v = $('date').value; if (!v) { $('dText').textContent = '日付を選んでね'; return; }
  const [y, m, d] = v.split('-').map(Number); $('dText').textContent = `${v.slice(0, 4) === D?.today.slice(0, 4) ? '' : `${y}年`}${m}月${d}日(${'日月火水木金土'[new Date(y, m - 1, d).getDay()]})`;
}
const stepDay = (n) => { const [y, m, d] = ($('date').value || D.today).split('-').map(Number); $('date').value = new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); drawDate(); };
$('dPrev').onclick = () => stepDay(-1); $('dNext').onclick = () => stepDay(1); $('date').onchange = $('date').oninput = drawDate;
document.querySelectorAll('#qKind button').forEach((x) => { x.onclick = () => { qKind = x.dataset.kind; drawQuick(); }; });
$('quick').onsubmit = async (e) => {
  e.preventDefault(); const amount = toInt($('amount').value), out = qKind === 'out', acc = $('quickSrc').value;
  if (!amount) { qSay('先に金額を入れてね', true); $('amount').focus(); return; }
  const mv = qKind === 'move', to = $('quickDst').value;
  if (mv && (!acc || !to || acc === to)) { qSay(acc && acc === to ? '「から」と「へ」に別の口座を選んでね' : '「から」と「へ」を選んでね', true); $(acc ? 'quickDst' : 'quickSrc').focus(); return; }
  $('qSend').disabled = true;
  try {
    const ok = await act('/api/add', { kind: qKind, amount, merchant: $('qName').value, category: mv ? '' : qCat, src: out || mv ? acc : '', dst: mv ? to : out ? '' : acc, date: $('date').value, ...(out && qSplit.value()) });
    if (!ok) { qSay($('error').textContent, true); return; }
    qSay(`${mv ? '振替' : qCat.split('/').pop()} ${yen(amount)}を入れたよ`); $('amount').value = $('qName').value = ''; qSplit.reset(); $('quickSrc').value = out ? cashId() : ''; $('quickDst').value = ''; $('date').value = D.today; drawDate(); document.activeElement?.blur();
  } finally { $('qSend').disabled = false; }
};
$('settings').onsubmit = async (e) => {
  e.preventDefault(); document.activeElement?.blur();
  const ok = await act('/api/settings', { foodBudget: num($('budget')), includeEatingOut: $('eatOut').checked });
  $('saved').textContent = ok ? '保存したよ' : ''; setTimeout(() => { $('saved').textContent = ''; }, 2500);
};
const move = (n) => { const [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + n, 1); month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return load(true); };
$('prev').onclick = () => move(-1); $('next').onclick = () => move(1);
// カレンダーと分類を左右になぞると月が変わる(左へ=次の月、右へ=前の月)。指についてきて、はなすとすべって入れかわる
let cs = null, calBusy = false, calSkip = 0, calIn = null; // calIn: 新しい月が入ってくる動き。途中でも、次をなぞれる
const calGo = async (box, from, step) => {
  const w = box.offsetWidth, still = matchMedia('(prefers-reduced-motion:reduce)').matches, slide = (a, b, ms, easing) => (still ? null : box.animate([{ transform: `translateX(${a}px)`, opacity: 1 - Math.min(1, Math.abs(a) / w) }, { transform: `translateX(${b}px)`, opacity: 1 - Math.min(1, Math.abs(b) / w) }], { duration: ms, easing, fill: 'forwards' }));
  const done = (a, ms) => a && Promise.race([a.finished.catch(() => {}), new Promise((r) => { setTimeout(r, ms + 80); })]); // 画面がかくれていて動きが止まっても、先に進む
  calBusy = true; let out = null;
  try {
    out = slide(from, step ? -step * w : 0, step ? 140 : 220, step ? 'ease-in' : 'cubic-bezier(.22,1,.36,1)'); box.style.transform = box.style.opacity = ''; await done(out, step ? 140 : 220);
    if (step) { await move(step); const come = calIn = slide(step * w, 0, 260, 'cubic-bezier(.22,1,.36,1)'); done(come, 260)?.then(() => come.cancel()); }
  } finally { out?.cancel(); calBusy = false; }
};
const calArea = { cal: 'cal', 'f-cat': 'catBox' }; // なぞるところ: 動くもの
for (const [area, box] of Object.entries(calArea)) $(area).addEventListener('pointerdown', (e) => { cs = e.button || !e.isPrimary || calBusy ? null : { box: $(box), id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0, on: false }; });
addEventListener('pointermove', (e) => {
  if (!cs || e.pointerId !== cs.id) return;
  const dx = e.clientX - cs.x, dy = Math.abs(e.clientY - cs.y);
  if (!cs.on) { if (dy > 10 && dy > Math.abs(dx)) { cs = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < dy * 1.5) return; cs.on = true; calIn?.cancel(); }
  cs.dx = dx < 0 && $('next').disabled ? dx * .2 : dx; // 次の月がないときは、少しだけ動いて戻る
  cs.box.style.transform = `translateX(${cs.dx}px)`; cs.box.style.opacity = 1 - Math.min(1, Math.abs(cs.dx) / cs.box.offsetWidth);
});
const calEnd = (e) => {
  if (!cs || e.pointerId !== cs.id) return;
  const { box, on, dx, at } = cs; cs = null; if (!on) return;
  calSkip = e.timeStamp; const far = Math.abs(dx) > box.offsetWidth * .25 || (Math.abs(dx) > 30 && Math.abs(dx) / (e.timeStamp - at) > .4);
  calGo(box, dx, e.type === 'pointerup' && far && !(dx < 0 && $('next').disabled) ? (dx < 0 ? 1 : -1) : 0);
};
addEventListener('pointerup', calEnd); addEventListener('pointercancel', calEnd);
for (const area of Object.keys(calArea)) $(area).addEventListener('click', (e) => { if (calBusy || e.timeStamp - calSkip < 300) { e.stopPropagation(); e.preventDefault(); } }, true); // なぞったあとに、日や分類を押したことにしない
let timer; $('q').oninput = () => { clearTimeout(timer); timer = setTimeout(() => load(true), 200); }; $('fc').onclick = () => openCats({ find: true, value: only, title: 'どの分類を見る？', done: (c) => { only = c; load(true); } });
$('addTx').onclick = () => D && txForm(); $('addAcc').onclick = () => accForm(); $('buyDay').onchange = () => setDay($('buyDay'));
$('addFund').onclick = () => fundForm(); $('addRec').onclick = () => recForm(); $('addCat').onclick = () => catForm(); $('addIn').onclick = () => inForm();
$('pick').onclick = () => $('file').click();
$('file').onchange = async () => {
  const files = [...$('file').files], out = []; $('file').value = ''; if (!files.length) return;
  let to = ''; $('pick').disabled = true; $('error').hidden = true; $('uploaded').textContent = '読み込み中…';
  for (const f of files) { // 1つ読めなくても、残りは続ける
    try { const v = await api('/api/upload', { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) }); out.push(v.message); if (v.month > to) to = v.month; }
    catch (e) { out.push(`⚠ ${f.name}: ${e.message}`); }
  }
  $('pick').disabled = false; await load(true);
  $('uploaded').replaceChildren(...out.map((t) => el('div', { textContent: t })), ...(to ? [el('button', { type: 'button', textContent: `${Number(to.slice(5))}月を見る`, onclick: () => { month = to; go('flow'); } })] : []));
};
document.querySelectorAll('[data-practice]').forEach((b) => { b.onclick = () => act('/api/practice', { kind: b.dataset.practice }); });
$('reset').onclick = () => confirm('練習データを全部消して、最初に戻す？') && act('/api/reset', {});

// ---- メール ----
async function sync() {
  if (!K.isOpen()) return;
  K.api('/api/prices', {}).then(() => load()).catch(console.error); // 投信の値段(メールを待たせない)
  $('syncNow').disabled = true; $('mailText').textContent = 'メールを確認中…';
  try { await K.api('/api/sync', {}); } catch (e) { fail(e); }
  K.api('/api/prices', {}).then(() => load()).catch(console.error); // メールで新しい積立が入ったとき
  $('syncNow').disabled = false; await load();
  if (D) drawMail();
}
function drawMail() {
  // 見てほしいものがある画面のボタンに、赤い点をつける
  const dot = (v, on, say) => { const b = document.querySelector(`.dock [data-view=${v}]`); b.classList.toggle('dot', on); if (on) b.title = say; else b.removeAttribute('title'); };
  dot('set', !D.mail.connected, 'Gmailにつながってないよ'); dot('flow', D.unknown.length > 0 || D.same.length > 0, '確認してほしい記録があるよ');
  $('mailText').textContent = D.mail.connected || D.mail.status !== 'Gmailにつながってないよ' ? D.mail.status : '';
  $('link').hidden = D.mail.connected; $('syncNow').hidden = !D.mail.connected;
}
$('syncNow').onclick = sync; $('link').onclick = () => K.login();
setInterval(sync, 5 * 60000); // 開いてる間は5分ごと

// ---- 合言葉 ----
let restoring = '';
async function enter() {
  $('pass').value = $('pass2').value = ''; restoring = ''; $('gate').hidden = true; document.body.classList.remove('locked');
  await load(true); drawMail(); await sync();
}
async function gate() {
  const has = await K.exists();
  $('gate').hidden = false; document.body.classList.add('locked');
  const mode = restoring ? 'restore' : has ? 'unlock' : 'create';
  $('gateText').textContent = { unlock: '合言葉を入れてね。', restore: 'バックアップを作ったときの合言葉を入れてね。', create: '合言葉を決めてね(8文字以上)。あとでまた使うから、控えておいてね。' }[mode];
  $('pass2box').hidden = mode !== 'create'; $('gateGo').textContent = { unlock: '開く', restore: '戻す', create: 'はじめる' }[mode];
  $('pass').autocomplete = mode === 'create' ? 'new-password' : 'current-password';
  $('restore').hidden = has || Boolean(restoring); $('erase').hidden = !has;
  $('gate').onsubmit = async (e) => {
    e.preventDefault(); const err = $('gateErr'); err.textContent = '';
    if (mode === 'create' && $('pass').value !== $('pass2').value) { err.textContent = '2つの合言葉がちがうよ'; return; }
    $('gateGo').disabled = true;
    try {
      await K.open(mode, $('pass').value, restoring);
      await enter();
    } catch (x) { err.textContent = x.message; } finally { $('gateGo').disabled = false; }
  };
}
$('restore').onclick = () => $('backupFile').click();
$('backupFile').onchange = async () => { const f = $('backupFile').files[0]; $('backupFile').value = ''; if (f) { restoring = await f.text(); gate(); } };
$('erase').onclick = async () => { if (confirm('この端末の家計簿を全部削除する？バックアップがないと元に戻せないよ。')) { await K.erase(); gate(); } };
$('backup').onclick = async () => {
  const name = `家計簿バックアップ-${D.today}.json`, file = new File([await K.backup()], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('lock').onclick = async () => { if (confirm('鍵をかける？次に開くときは合言葉がいるよ。忘れてたら開けないよ。')) { await K.lock(); location.reload(); } };
// 新しい版があれば切りかえる。true=切りかえて開き直すところ
async function renew(ms) {
  const sw = navigator.serviceWorker, reg = await sw?.getRegistration(); if (!reg || !sw.controller) return false; // はじめて開いたとき
  const changed = new Promise((r) => { sw.addEventListener('controllerchange', () => r(true), { once: true }); }), wait = (t) => new Promise((r) => { setTimeout(() => r(false), t); });
  try { if (await Promise.race([reg.update().then(() => true), wait(ms)]) !== true) return false; } catch { return false; } // 電波がないとき
  return reg.installing || reg.waiting ? Promise.race([changed, wait(8000)]) : false;
}
const idle = () => !$('dlg').open && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
let left = 0, day = new Date().toDateString();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { left = Date.now(); return; }
  if (!K.isOpen()) return;
  if (Date.now() - left > 50 * 60000) { location.reload(); return; } // Gmailの許可は1時間で切れるので、長くはなれたら開き直してつなぎ直す
  if (Date.now() - left > 60000 && idle() && await renew(4000) && idle()) { location.reload(); return; }
  if (day !== new Date().toDateString()) { day = new Date().toDateString(); await K.due(); await load(true); }
  sync();
});

(async () => {
  document.querySelectorAll('.practice').forEach((e) => { e.hidden = !K.practice; });
  if ('serviceWorker' in navigator) {
    if (!location.hash && await renew(4000)) { location.reload(); return; } // Googleから戻ってきたところ(#つき)では、許可をなくさないように開き直さない
    navigator.serviceWorker.register('sw.js').catch(console.error);
  }
  // 2つの画面で同時に開くと、片方の記録が消えてしまうので1つだけにする
  if (navigator.locks) {
    const ok = await new Promise((r) => navigator.locks.request(`kakeibo-${K.practice}`, { ifAvailable: true }, (l) => { r(Boolean(l)); return l ? new Promise(() => {}) : null; }));
    if (!ok) { $('gate').hidden = false; $('gate').replaceChildren(el('p', { textContent: '別の画面で家計簿を開いてるよ。そっちを閉じてから開き直してね。' })); return; }
  }
  await K.start();
  let opened = false; try { opened = await K.open('resume'); } catch (e) { console.error(e); }
  await (opened ? enter() : gate());
})();
// 指2本の拡大を止める(iPhoneは viewport の指定だけだと止まらないことがある)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
})();

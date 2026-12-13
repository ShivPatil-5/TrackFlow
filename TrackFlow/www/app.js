/* =====================================================================
   TrackFlow – offline expense tracker (plain JavaScript, no frameworks)
   Sections: 1 Icons · 2 State · 3 Helpers · 4 Pages · 5 Sheets · 6 Startup
   ===================================================================== */

/* ---------- 1. ICONS (24x24 stroke paths) ---------- */
const ICON_PATHS = {
  menu:'M4 7h16M4 12h16M4 17h10', list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  wallet:'M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l12-3v3M16 13h2', chart:'M5 20V10M12 20V4M19 20v-7',
  plus:'M12 5v14M5 12h14', check:'M5 12l5 5 9-10', swap:'M7 7h13M16 3l4 4-4 4M17 17H4M8 13l-4 4 4 4', tag:'M3 12V4h8l10 10-8 8z', backspace:'M9 5h11v14H9L3 12zM12 9l6 6M18 9l-6 6', close:'M6 6l12 12M18 6L6 18',
  food:'M6 3v8a3 3 0 0 0 3 3v7M9 3v6M12 3v8M17 3c-2 2-2 7 0 9v9', car:'M5 16h14M6 16l1.5-5h9L18 16M7 19v-3M17 19v-3',
  home:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', bag:'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0', bolt:'M13 3L5 14h6l-1 7 8-11h-6z',
  job:'M4 8h16v11H4zM9 8V6h6v2M4 13h16', gift:'M4 11h16v9H4zM3 8h18v3H3zM12 8v12', phone:'M8 3h8v18H8zM11 18h2',
  bank:'M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18', cash:'M3 7h18v10H3zM12 10v4',
  pig:'M5 12a7 7 0 0 1 12-4h3v4l-2 2v3h-3v-2H9v2H6v-3a6 6 0 0 1-1-2z', health:'M12 21s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z',
  fun:'M5 12a7 7 0 1 0 14 0 7 7 0 0 0-14 0zM9 10h.01M15 10h.01M9 15c2 2 4 2 6 0', book:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12',
  plane:'M3 13l18-8-6 16-3-7z', paw:'M8 9a1.5 1.5 0 1 0 0-.01M16 9a1.5 1.5 0 1 0 0-.01M12 14c-3 0-5 3-3 5 1.5 1 4.5 1 6 0 2-2 0-5-3-5z'
};
const icon = (name, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[name] || ICON_PATHS.bag}"/></svg>`;
const PICKABLE_ICONS = ['food','car','home','bag','bolt','job','gift','health','fun','book','plane','paw'];

/* ---------- 2. STATE (saved to the phone with localStorage) ---------- */
const STORAGE_KEY = 'trackflow.v1';
const CURRENCIES = ['INR','USD','EUR','GBP','JPY','AED'];
const defaultState = () => ({
  settings: { currency: 'INR', theme: 'dark', decimals: 2 },
  categories: [
    { id:'food', name:'Food', icon:'food', type:'expense' }, { id:'transport', name:'Transport', icon:'car', type:'expense' },
    { id:'rent', name:'Rent', icon:'home', type:'expense' }, { id:'shopping', name:'Shopping', icon:'bag', type:'expense' },
    { id:'bills', name:'Bills', icon:'bolt', type:'expense' }, { id:'health', name:'Health', icon:'health', type:'expense' },
    { id:'fun', name:'Fun', icon:'fun', type:'expense' },
    { id:'salary', name:'Salary', icon:'job', type:'income' }, { id:'gift', name:'Gift', icon:'gift', type:'income' }
  ],
  accounts: [
    { id:'gpay', name:'GPay', icon:'phone', balance:0 }, { id:'phonepe', name:'PhonePe', icon:'phone', balance:0 },
    { id:'bank', name:'Bank account', icon:'bank', balance:0 }, { id:'cash', name:'Cash', icon:'cash', balance:0 },
    { id:'savings', name:'Savings', icon:'pig', balance:0 }
  ],
  logs: []   // { id, type:'income'|'expense', amount, categoryId, note, date:'YYYY-MM-DD' }
});
let state = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || defaultState();
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

let viewedMonth = (d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 7))(new Date());   // 'YYYY-MM' currently shown by the month toggle
let activeTab = 0;

/* ---------- 3. HELPERS ---------- */
const $ = id => document.getElementById(id);
/** Gives every category a circle colour (defaults fixed, custom ones cycle through a palette). */
const CATEGORY_COLORS = { food:'#C62828', transport:'#283593', rent:'#6A1B9A', shopping:'#EF6C00', bills:'#455A64', health:'#D84315', fun:'#4527A0', salary:'#2E7D32', gift:'#00695C' };
const EXTRA_COLORS = ['#AD1457','#00695C','#EF6C00','#4527A0','#2E7D32','#283593'];
const ensureCategoryColors = () => state.categories.forEach((c, i) => { c.color = c.color || CATEGORY_COLORS[c.id] || EXTRA_COLORS[i % 6]; });
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** Format a number as money using the chosen currency and decimal places. */
function formatMoney(value) {
  const d = state.settings.decimals;
  return new Intl.NumberFormat(undefined, { style:'currency', currency:state.settings.currency, minimumFractionDigits:d, maximumFractionDigits:d }).format(value);
}
/** Count a number up from 0 to its target (ease-out, ~0.9s). Elements opt in with data-count="123.4". */
function animateCounters(root) {
  root.querySelectorAll('[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count), prefix = el.dataset.prefix || '', start = performance.now(), duration = 900;
    const tick = now => {
      const t = Math.min((now - start) / duration, 1), eased = 1 - Math.pow(1 - t, 3);
      el.textContent = prefix + formatMoney(target * eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
const logsInViewedMonth = () => state.logs.filter(l => l.date.startsWith(viewedMonth)).sort((a, b) => b.date.localeCompare(a.date));
const sumLogs = (logs, type) => logs.filter(l => l.type === type).reduce((s, l) => s + l.amount, 0);
const findCategory = id => state.categories.find(c => c.id === id) || { name:'Other', icon:'bag' };
const monthTitle = () => new Date(viewedMonth + '-01T00:00').toLocaleDateString(undefined, { month:'long', year:'numeric' });

/* ---------- 4. PAGES ---------- */
function renderRecords() {
  const logs = logsInViewedMonth(), income = sumLogs(logs, 'income'), expense = sumLogs(logs, 'expense');
  $('pageRecords').innerHTML = `
    <div class="glass hero">
      <div class="muted">Remaining this month</div>
      <div class="bigNumber" data-count="${income - expense}"></div>
      <div class="muted">Income <b class="num income" data-count="${income}"></b> &nbsp;·&nbsp; Expense <b class="num expense" data-count="${expense}"></b></div>
    </div>
    ${logs.length ? logs.map(l => { const c = l.type === 'transfer' ? { name:'Transfer', icon:'swap' } : findCategory(l.categoryId); return `
      <div class="glass row"><div class="icon" style="${c.color ? 'background:' + c.color + ';color:#fff;border-radius:50%' : ''}">${icon(c.icon)}</div>
        <div class="grow"><div>${l.note || c.name}</div><div class="muted small">${c.name} · ${l.date}</div></div>
        <div class="num ${l.type}">${l.type === 'income' ? '+' : l.type === 'expense' ? '−' : ''}${formatMoney(l.amount)}</div>
        <button data-delete-log="${l.id}" class="muted" aria-label="Delete log">${icon('close', 18)}</button></div>`; }).join('')
      : '<div class="empty muted">No logs for this month yet.<br>Tap “Add log” to start.</div>'}`;
  $('pageRecords').querySelectorAll('[data-delete-log]').forEach(b => b.onclick = () => {
    const log = state.logs.find(l => l.id === b.dataset.deleteLog); if (log) applyLogToAccounts(log, -1);   // undo its effect on balances
    state.logs = state.logs.filter(l => l !== log); save(); renderAll(); });
  animateCounters($('pageRecords'));
}

function renderWallets() {
  const total = state.accounts.reduce((s, a) => s + a.balance, 0);
  $('pageWallets').innerHTML = `
    <div class="glass hero"><div class="muted">Total across accounts</div><div class="bigNumber" data-count="${total}"></div></div>
    ${state.accounts.map(a => `
      <button class="glass row" data-account="${a.id}"><div class="icon">${icon(a.icon)}</div>
        <div class="grow">${a.name}<div class="num" style="font-size:19px;margin-top:2px" data-count="${a.balance}"></div></div>${icon('plus', 18)}</button>`).join('')}`;
  $('pageWallets').querySelectorAll('[data-account]').forEach(b => b.onclick = () => openAdjustSheet(b.dataset.account));
}

function renderAnalytics() {
  const expenses = logsInViewedMonth().filter(l => l.type === 'expense'), total = sumLogs(expenses, 'expense');
  // Group spending by category, biggest first
  const totals = {};
  expenses.forEach(l => totals[l.categoryId] = (totals[l.categoryId] || 0) + l.amount);
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const palette = ['#C4B5FD','#FCD34D','#7DD3FC','#FF9A8B','#94A3B8','#86EFAC','#F9A8D4'], circumference = 2 * Math.PI * 60;
  let offset = 0;
  const arcs = rows.map(([id, amount], i) => {
    const length = circumference * amount / total, arc = `<circle cx="80" cy="80" r="60" fill="none" stroke="${palette[i % 7]}" stroke-width="16" stroke-dasharray="0 ${circumference}" data-length="${Math.max(length - 4, 0)}" data-circ="${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)"/>`;
    offset += length; return arc; }).join('');
  $('pageAnalytics').innerHTML = total ? `
    <div class="glass donut"><div style="position:relative;width:160px;height:160px"><svg width="160" height="160" viewBox="0 0 160 160">${arcs}</svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><span class="muted small">Spent</span><b class="num" data-count="${total}"></b></div></div></div>
    ${rows.map(([id, amount], i) => { const c = findCategory(id); return `
      <div class="row" style="padding:8px 4px"><div class="icon" style="width:36px;height:36px;color:${palette[i % 7]}">${icon(c.icon, 18)}</div>
        <div class="grow">${c.name}<div class="bar"><i style="background:${palette[i % 7]}" data-width="${amount / total * 100}"></i></div></div><span class="num" data-count="${amount}"></span></div>`; }).join('')}`
    : '<div class="empty muted">No expenses this month to analyse.</div>';
}
/** Plays the chart drawing + counting animation (called whenever the Analytics tab is shown). */
function playAnalyticsAnimation() {
  const page = $('pageAnalytics'); animateCounters(page);
  page.querySelectorAll('circle').forEach(c => c.setAttribute('stroke-dasharray', '0 ' + c.dataset.circ));
  page.querySelectorAll('.bar i').forEach(b => b.style.width = '0');
  requestAnimationFrame(() => requestAnimationFrame(() => {
    page.querySelectorAll('circle').forEach(c => c.setAttribute('stroke-dasharray', `${c.dataset.length} ${c.dataset.circ}`));
    page.querySelectorAll('.bar i').forEach(b => b.style.width = b.dataset.width + '%');
  }));
}

function renderAll() {
  ensureCategoryColors();
  $('monthLabel').textContent = monthTitle();
  document.documentElement.dataset.theme = state.settings.theme;
  renderRecords(); renderWallets(); renderAnalytics();
  if (activeTab === 1) animateCounters($('pageWallets'));
  if (activeTab === 2) playAnalyticsAnimation();
}

/* ---------- 5. BOTTOM SHEETS (add log, adjust account, menu) ---------- */
function openSheet(html, onMount) {
  $('overlay').innerHTML = `<div class="glass sheet">${html}</div>`; $('overlay').classList.add('open');
  onMount && onMount($('overlay').firstChild);
}
const closeSheet = () => $('overlay').classList.remove('open');
$('overlay').addEventListener('click', e => { if (e.target === $('overlay')) closeSheet(); });
/** Marks one button of a group as selected and returns its value. */
function bindChoice(root, selector, onPick) {
  root.querySelectorAll(selector).forEach(btn => btn.onclick = () => {
    root.querySelectorAll(selector).forEach(b => b.classList.remove('on')); btn.classList.add('on'); onPick(btn.dataset.value); });
}

/* ----- Add-log composer: full screen, calculator-style amount entry ----- */
const KEYPAD = ['+','7','8','9','−','4','5','6','×','1','2','3','÷','0','.','='];   // operators sit in the left column
const OPERATORS = '+−×÷';

/** Evaluates an expression like "120+45×2". Returns NaN while it is incomplete or invalid. */
function evaluateExpression(expression) {
  const js = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!/^[0-9+\-*/.]+$/.test(js)) return NaN;               // whitelist: digits and operators only
  try { const result = Function('"use strict";return (' + js + ')')(); return isFinite(result) ? result : NaN; } catch (e) { return NaN; }
}
/** Applies (sign = 1) or undoes (sign = -1) a log's effect on the account balances. */
function applyLogToAccounts(log, sign) {
  const from = state.accounts.find(a => a.id === log.accountId), to = state.accounts.find(a => a.id === log.toAccountId);
  if (log.type === 'income' && from) from.balance += sign * log.amount;
  if (log.type === 'expense' && from) from.balance -= sign * log.amount;
  if (log.type === 'transfer') { if (from) from.balance -= sign * log.amount; if (to) to.balance += sign * log.amount; }
}

function openComposer() {
  const now = new Date(), localIso = new Date(now - now.getTimezoneOffset() * 60000).toISOString();
  const draft = {                                            // everything the user is typing, before Save
    type:'expense', accountId:(state.accounts[0] || {}).id, toAccountId:(state.accounts[1] || {}).id, categoryId:null, expression:'',
    date: localIso.slice(0, 10).startsWith(viewedMonth) ? localIso.slice(0, 10) : viewedMonth + '-01', time: localIso.slice(11, 16)
  };
  const composer = $('composer'), accountName = id => (state.accounts.find(a => a.id === id) || { name:'Account' }).name;
  composer.innerHTML = `
    <div class="composerTop"><button id="cancelLog" class="muted">${icon('close', 20)}Cancel</button><button id="saveLog">${icon('check', 20)}Save</button></div>
    <div class="seg tabs" id="typeSeg"><button data-value="income">Income</button><button data-value="expense">Expense</button><button data-value="transfer">Transfer</button></div>
    <div class="pickRow"><div><div class="muted small" id="leftLabel"></div><button id="leftPick" class="glass pick"></button></div>
      <div><div class="muted small" id="rightLabel"></div><button id="rightPick" class="glass pick"></button></div></div>
    <textarea id="noteInput" class="glass notes" placeholder="Add notes"></textarea>
    <div class="glass display"><span id="expressionText"></span><button id="backspace" aria-label="Backspace">${icon('backspace', 26)}</button></div>
    <div class="keypad">${KEYPAD.map(k => `<button class="key ${OPERATORS.includes(k) || k === '=' ? 'op' : ''}" data-key="${k}">${k}</button>`).join('')}</div>
    <div class="dateRow"><input id="dateInput" type="date" class="field" value="${draft.date}"><input id="timeInput" type="time" class="field" value="${draft.time}"></div>`;

  /** Redraws the parts of the composer that depend on the draft. */
  const refresh = () => {
    const isTransfer = draft.type === 'transfer', category = state.categories.find(c => c.id === draft.categoryId);
    composer.querySelectorAll('#typeSeg button').forEach(b => b.classList.toggle('on', b.dataset.value === draft.type));
    $('leftLabel').textContent = isTransfer ? 'From' : 'Account'; $('rightLabel').textContent = isTransfer ? 'To' : 'Category';
    $('leftPick').innerHTML = icon('wallet', 20) + accountName(draft.accountId);
    $('rightPick').innerHTML = isTransfer ? icon('wallet', 20) + accountName(draft.toAccountId)
      : category ? `<span class="dot" style="background:${category.color}">${icon(category.icon, 16)}</span>${category.name}` : icon('tag', 20) + 'Category';
    $('expressionText').textContent = draft.expression || '0';
  };
  bindChoice($('typeSeg'), 'button', type => {
    draft.type = type; const c = state.categories.find(x => x.id === draft.categoryId); if (!c || c.type !== type) draft.categoryId = null; refresh(); });
  $('leftPick').onclick = () => pickAccount(id => { draft.accountId = id; refresh(); });
  $('rightPick').onclick = () => draft.type === 'transfer' ? pickAccount(id => { draft.toAccountId = id; refresh(); })
                                                           : pickCategory(draft.type, id => { draft.categoryId = id; refresh(); });
  composer.querySelectorAll('[data-key]').forEach(btn => btn.onclick = () => {
    const key = btn.dataset.key;
    if (key === '=') { const result = evaluateExpression(draft.expression); if (!isNaN(result)) draft.expression = String(Math.round(result * 100) / 100); }
    else if (OPERATORS.includes(key)) {
      if (!draft.expression) return;
      if (OPERATORS.includes(draft.expression.slice(-1))) draft.expression = draft.expression.slice(0, -1);   // swap the previous operator
      draft.expression += key;
    } else draft.expression += key;
    refresh();
  });
  $('backspace').onclick = () => { draft.expression = draft.expression.slice(0, -1); refresh(); };
  $('cancelLog').onclick = () => composer.classList.remove('open');
  $('saveLog').onclick = () => {
    const amount = evaluateExpression(draft.expression), isTransfer = draft.type === 'transfer';
    if (!(amount > 0)) { $('expressionText').classList.add('error'); return setTimeout(() => $('expressionText').classList.remove('error'), 600); }
    if (isTransfer ? draft.accountId === draft.toAccountId : !draft.categoryId) return $('rightPick').click();   // ask for what is missing
    const log = { id:newId(), type:draft.type, amount:Math.round(amount * 100) / 100, accountId:draft.accountId,
      toAccountId:isTransfer ? draft.toAccountId : null, categoryId:isTransfer ? null : draft.categoryId,
      note:$('noteInput').value.trim(), date:$('dateInput').value || draft.date, time:$('timeInput').value };
    applyLogToAccounts(log, 1); state.logs.push(log); viewedMonth = log.date.slice(0, 7);
    save(); composer.classList.remove('open'); renderAll();
  };
  refresh(); void composer.offsetWidth; composer.classList.add('open');
}

/** Bottom sheet listing the accounts with their balances. */
function pickAccount(onPick) {
  openSheet(`<h3 style="text-align:center">Select an account</h3>${state.accounts.map(a => `
    <button class="glass row" data-pick="${a.id}"><div class="icon">${icon(a.icon)}</div><div class="grow">${a.name}</div><span class="num">${formatMoney(a.balance)}</span></button>`).join('')}`,
    sheet => sheet.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { closeSheet(); onPick(b.dataset.pick); }));
}
/** Bottom sheet with round, coloured category icons (only categories of the chosen type). */
function pickCategory(type, onPick) {
  openSheet(`<h3 style="text-align:center">Select a category</h3><div class="catGrid">${state.categories.filter(c => c.type === type).map(c => `
    <button data-pick="${c.id}"><span class="dot big" style="background:${c.color}">${icon(c.icon, 30)}</span><span>${c.name}</span></button>`).join('')}</div>
    <button id="newCategoryButton" class="chip" style="margin:16px auto 0">${icon('plus', 16)}Add new category</button>`, sheet => {
    sheet.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { closeSheet(); onPick(b.dataset.pick); });
    $('newCategoryButton').onclick = () => openNewCategorySheet(type, () => pickCategory(type, onPick));
  });
}
function openNewCategorySheet(type, onDone) {
  let chosenIcon = PICKABLE_ICONS[0];
  openSheet(`<h3>New ${type} category</h3><input id="newCategoryName" class="field" placeholder="Name">
    <div class="chips" id="newIconPicker">${PICKABLE_ICONS.map(n => `<button class="chip ${n === chosenIcon ? 'on' : ''}" data-value="${n}" aria-label="${n}">${icon(n, 18)}</button>`).join('')}</div>
    <button id="createCategory" class="primary">Add category</button>`, () => {
    bindChoice($('newIconPicker'), '.chip', v => chosenIcon = v);
    $('createCategory').onclick = () => { const name = $('newCategoryName').value.trim(); if (!name) return;
      state.categories.push({ id:newId(), name, icon:chosenIcon, type }); ensureCategoryColors(); save(); onDone(); };
  });
}

function openAdjustSheet(accountId) {
  const account = state.accounts.find(a => a.id === accountId);
  openSheet(`<h3>${account.name}</h3><div class="muted" style="margin-bottom:12px">Current: ${formatMoney(account.balance)}</div>
    <input id="adjustAmount" class="field" type="number" inputmode="decimal" placeholder="Amount" step="any">
    <div class="seg"><button id="addMoney" class="on">Add</button><button id="deductMoney">Deduct</button></div>
    <button id="removeAccount" class="chip">Remove this account</button>`, () => {
    const apply = sign => { const amount = parseFloat($('adjustAmount').value); if (!(amount > 0)) return;
      account.balance += sign * amount; save(); closeSheet(); renderAll(); animateCounters($('pageWallets')); };
    $('addMoney').onclick = () => apply(1); $('deductMoney').onclick = () => apply(-1);
    $('removeAccount').onclick = () => { state.accounts = state.accounts.filter(a => a.id !== accountId); save(); closeSheet(); renderAll(); animateCounters($('pageWallets')); };
  });
}

function openAddAccountSheet() {
  openSheet(`<h3>Add account</h3><input id="accountName" class="field" placeholder="Name (e.g. Paytm, SBI)">
    <input id="accountStart" class="field" type="number" inputmode="decimal" placeholder="Starting amount" step="any"><button id="saveAccount" class="primary">Add account</button>`, () => {
    $('saveAccount').onclick = () => { const name = $('accountName').value.trim(); if (!name) return;
      state.accounts.push({ id:newId(), name, icon:'bank', balance:parseFloat($('accountStart').value) || 0 }); save(); closeSheet(); renderAll(); animateCounters($('pageWallets')); };
  });
}

function openMenuSheet() {
  let newType = 'expense', newIcon = PICKABLE_ICONS[0];
  const option = (value, label, current) => `<button data-value="${value}" class="${String(value) === String(current) ? 'on' : ''}">${label}</button>`;
  openSheet(`<h3>Settings</h3>
    <div class="muted small">Currency</div><select id="currencySelect" class="field">${CURRENCIES.map(c => `<option ${c === state.settings.currency ? 'selected' : ''}>${c}</option>`).join('')}</select>
    <div class="muted small">Appearance</div><div class="seg" id="themeSeg">${option('dark','Dark',state.settings.theme)}${option('light','Light',state.settings.theme)}</div>
    <div class="muted small">Decimal places</div><div class="seg" id="decimalSeg">${[0,1,2,3].map(n => option(n, n, state.settings.decimals)).join('')}</div>
    <div class="muted small" style="margin-bottom:8px">Categories (tap × to remove)</div>
    <div class="chips">${state.categories.map(c => `<span class="chip">${icon(c.icon, 16)}${c.name}<button data-remove-category="${c.id}" aria-label="Remove ${c.name}">×</button></span>`).join('')}</div>
    <div class="muted small" style="margin-bottom:8px">New custom category</div>
    <input id="categoryName" class="field" placeholder="Category name">
    <div class="seg" id="categoryTypeSeg">${option('expense','Expense','expense')}${option('income','Income','expense')}</div>
    <div class="chips" id="iconPicker">${PICKABLE_ICONS.map(n => `<button class="chip ${n === newIcon ? 'on' : ''}" data-value="${n}" aria-label="${n}">${icon(n, 18)}</button>`).join('')}</div>
    <button id="saveCategory" class="primary">Add category</button>`, () => {
    $('currencySelect').onchange = e => { state.settings.currency = e.target.value; save(); renderAll(); };
    bindChoice($('themeSeg'), 'button', v => { state.settings.theme = v; save(); renderAll(); });
    bindChoice($('decimalSeg'), 'button', v => { state.settings.decimals = +v; save(); renderAll(); });
    bindChoice($('categoryTypeSeg'), 'button', v => newType = v); bindChoice($('iconPicker'), '.chip', v => newIcon = v);
    document.querySelectorAll('[data-remove-category]').forEach(b => b.onclick = () => {
      state.categories = state.categories.filter(c => c.id !== b.dataset.removeCategory); save(); renderAll(); openMenuSheet(); });
    $('saveCategory').onclick = () => { const name = $('categoryName').value.trim(); if (!name) return;
      state.categories.push({ id:newId(), name, icon:newIcon, type:newType }); save(); renderAll(); openMenuSheet(); };
  });
}

/* ---------- 6. STARTUP: tabs, swiping, month toggle ---------- */
const TABS = [['list','Records'], ['wallet','Wallets'], ['chart','Analytics']];
$('menuButton').innerHTML = icon('menu');
$('tabBar').innerHTML = '<i id="tabIndicator"></i>' + TABS.map(([i, label], n) => `<button data-tab="${n}">${icon(i)}<span>${label}</span></button>`).join('');

function setActiveTab(index) {
  activeTab = index; updateFab(index);
  document.querySelectorAll('#tabBar button').forEach((b, n) => b.classList.toggle('active', n === index));
  $('monthSwitch').style.visibility = index === 1 ? 'hidden' : 'visible';   // wallets are not month-based
  if (index === 0) animateCounters($('pageRecords'));
  if (index === 1) animateCounters($('pageWallets'));
  if (index === 2) playAnalyticsAnimation();
}
/** One floating button whose label and action follow the visible tab (hidden on Analytics). */
function updateFab(index) {
  const fab = $('fab'); fab.classList.toggle('hidden', index === 2);
  if (index === 0) { fab.innerHTML = icon('plus', 20) + 'Add log'; fab.onclick = openComposer; }
  if (index === 1) { fab.innerHTML = icon('plus', 20) + 'Add account'; fab.onclick = openAddAccountSheet; }
}
// While swiping: slide the tab indicator and drift the background glows in step with the finger (one update per frame)
let scrollUpdateQueued = false;
$('pages').addEventListener('scroll', () => {
  if (scrollUpdateQueued) return; scrollUpdateQueued = true;
  requestAnimationFrame(() => {
    scrollUpdateQueued = false;
    const progress = $('pages').scrollLeft / $('pages').clientWidth;          // 0 → 2 across the three tabs
    $('tabIndicator').style.transform = `translateX(${progress * 100}%)`;
    document.documentElement.style.setProperty('--parallax', -progress * 60 + 'px');
    const index = Math.round(progress); if (index !== activeTab) setActiveTab(index);
  });
}, { passive:true });
document.querySelectorAll('#tabBar button').forEach(b => b.onclick = () =>
  $('pages').scrollTo({ left: b.dataset.tab * $('pages').clientWidth, behavior:'smooth' }));

const shiftMonth = delta => { const d = new Date(viewedMonth + '-01T00:00'); d.setMonth(d.getMonth() + delta);
  viewedMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); renderAll(); if (activeTab === 2) playAnalyticsAnimation(); };
$('prevMonth').onclick = () => shiftMonth(-1); $('nextMonth').onclick = () => shiftMonth(1);
$('menuButton').onclick = openMenuSheet;

renderAll(); setActiveTab(0);

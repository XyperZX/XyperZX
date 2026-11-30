// Linear Edge — partner portal UI
(() => {
  const D = window.LE_PORTAL, T = D.t, B = window.LE_BACKEND;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = new Intl.NumberFormat(D.lang === 'en' ? 'en-IE' : D.lang + '-' + (D.lang === 'el' ? 'GR' : D.lang.toUpperCase()), { style: 'currency', currency: 'EUR' });
  const dateFmt = new Intl.DateTimeFormat(D.lang, { day: '2-digit', month: 'short', year: 'numeric' });
  const LKEY = 'le-list';
  const getList = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch { return []; } };
  const setList = (l) => { try { localStorage.setItem(LKEY, JSON.stringify(l)); } catch { /* ignore */ } $('#listCount').textContent = l.length; };
  let prices = {};

  if (B.demo) $('#demoNote').hidden = false;

  // Remember a product added from a product page (?add=CODE)
  const addCode = new URLSearchParams(location.search).get('add');
  if (addCode) {
    const p = D.products.find((x) => x.code === addCode);
    if (p) { const l = getList(); if (!l.some((i) => i.code === p.code)) l.push({ code: p.code, name: p.name, finish: p.finishes[0].name, meters: 30 }); setList(l); }
    history.replaceState(null, '', location.pathname + location.hash);
  }

  const views = { auth: $('#authView'), status: $('#statusView'), app: $('#appView') };
  const show = (v) => Object.entries(views).forEach(([k, el]) => { el.hidden = k !== v; });

  async function route() {
    const user = await B.session();
    if (!user) return show('auth');
    const prof = await B.profile();
    if (!prof || prof.status !== 'approved') {
      views.status.innerHTML = `<h2 class="h-sm">${esc(prof?.company || '')}</h2><p>${prof?.status === 'rejected' ? T.rejected : T.pending}</p><button class="btn ghost sm" id="logout2">${T.logout}</button>`;
      $('#logout2').onclick = async () => { await B.signOut(); route(); };
      return show('status');
    }
    $('#helloCompany').textContent = prof.company;
    prices = await B.prices();
    renderCatalog(); renderList(); await renderHistory();
    setList(getList());
    show('app');
    if (addCode) selectTab('list');
  }

  // ---------- auth ----------
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target), err = $('.form-err', e.target); err.hidden = true;
    try { await B.signIn(f.get('email'), f.get('password')); route(); } catch (x) { err.textContent = x.code === 'wrong' || /invalid/i.test(x.message) ? T.wrong : T.error; err.hidden = false; }
  });
  $('#registerForm').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), err = $('.form-err', e.target); err.hidden = true;
    try { await B.signUp(f); route(); } catch (x) { err.textContent = x.message && !B.demo ? x.message : T.error; err.hidden = false; }
  });
  $('#forgotBtn').addEventListener('click', async () => {
    const email = $('#loginForm [name=email]').value;
    if (!email) { $('#loginForm [name=email]').focus(); return; }
    try { await B.resetPassword(email); alertMsg($('#loginForm .form-err'), '✓ ' + email, true); } catch { alertMsg($('#loginForm .form-err'), T.error); }
  });
  const alertMsg = (el, msg, ok) => { el.textContent = msg; el.hidden = false; el.style.background = ok ? '#e6f3ea' : ''; el.style.color = ok ? '#1e5b33' : ''; };
  $('#logoutBtn').addEventListener('click', async () => { await B.signOut(); route(); });

  // ---------- tabs ----------
  function selectTab(name) {
    $$('.tab').forEach((t) => { const on = t.dataset.tab === name; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); });
    $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== name; });
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));

  // ---------- catalog ----------
  function renderCatalog() {
    const rows = D.products.map((p) => `<tr data-code="${esc(p.code)}">
      <td><span class="code">${p.code}</span></td><td><a href="${p.url}">${esc(p.name)}</a><br><span class="fine">${esc(p.cat)}</span></td>
      <td><select aria-label="${T.finish}">${p.finishes.map((f) => `<option>${esc(f.name)}</option>`).join('')}</select></td>
      <td class="price">${prices[p.code] != null ? money.format(prices[p.code]) : esc(T.onRequest)}</td>
      <td><input type="number" min="3" step="3" value="30" aria-label="${T.meters}"></td>
      <td><button class="btn sm dark-btn" type="button">${T.add}</button></td></tr>`).join('');
    const pane = $('[data-pane=catalog]');
    pane.innerHTML = `<div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">${D.common.code}</th><th scope="col"></th><th scope="col">${T.finish}</th><th scope="col">${T.pricePerM}</th><th scope="col">${T.meters}</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table></div><p class="fine">${T.vatNote}</p>`;
    $$('tbody tr', pane).forEach((tr) => $('button', tr).addEventListener('click', (ev) => {
      const p = D.products.find((x) => x.code === tr.dataset.code);
      const l = getList();
      l.push({ code: p.code, name: p.name, finish: $('select', tr).value, meters: Math.max(1, Number($('input', tr).value) || 30) });
      setList(l); renderList();
      ev.target.textContent = '✓'; setTimeout(() => { ev.target.textContent = T.add; }, 1200);
    }));
  }

  // ---------- list ----------
  function renderList() {
    const l = getList(), pane = $('[data-pane=list]');
    if (!l.length) { pane.innerHTML = `<p class="card-flat">${T.listEmpty}</p>`; return; }
    let total = 0, unpriced = 0;
    const rows = l.map((i, idx) => {
      const has = prices[i.code] != null, pr = has ? prices[i.code] : 0, line = pr * i.meters;
      if (has) total += line; else unpriced++;
      return `<tr data-i="${idx}"><td><span class="code">${esc(i.code)}</span></td><td>${esc(i.name)}<br><span class="fine">${esc(i.finish)}</span></td>
      <td><input type="number" min="1" step="3" value="${Number(i.meters) || 1}" aria-label="${T.meters}"> <span class="fine">${Math.ceil(i.meters / 3)} ${T.bars}</span></td>
      <td class="price">${has ? money.format(pr) : esc(T.onRequest)}</td><td class="price">${has ? money.format(line) : '—'}</td><td><button class="btn sm ghost" type="button">${T.remove}</button></td></tr>`;
    }).join('');
    pane.innerHTML = `<div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">${D.common.code}</th><th scope="col"></th><th scope="col">${T.meters}</th><th scope="col">${T.pricePerM}</th><th scope="col">${T.total}</th><th scope="col"></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="tot"><span class="fine">${T.subtotal}</span><span>${money.format(total)}</span></div>${unpriced ? `<p class="fine">${esc(T.unpriced)}</p>` : ''}
      <form class="form" id="sendForm"><label>${T.notes}<textarea name="notes" rows="3"></textarea></label>
      <div class="cta-row"><button class="btn ghost" data-kind="quote" type="submit">${T.sendQuote}</button><button class="btn dark-btn" data-kind="order" type="submit"${unpriced ? ' disabled' : ''}>${T.sendOrder}</button></div>
      <p class="form-ok" hidden></p><p class="form-err" hidden>${T.error}</p></form><p class="fine">${T.vatNote}</p>`;
    $$('tbody tr', pane).forEach((tr) => {
      const idx = Number(tr.dataset.i);
      $('input', tr).addEventListener('change', (e) => { const L = getList(); L[idx].meters = Math.max(1, Number(e.target.value) || 1); setList(L); renderList(); });
      $('button', tr).addEventListener('click', () => { const L = getList(); L.splice(idx, 1); setList(L); renderList(); });
    });
    const form = $('#sendForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kind = e.submitter?.dataset.kind || 'quote';
      const items = getList().map((i) => ({ ...i, price: prices[i.code] ?? null }));
      try {
        await B.createRequest({ kind, items, notes: new FormData(form).get('notes'), total: Math.round(total * 100) / 100 });
        setList([]); renderList(); await renderHistory();
        const ok = document.createElement('p'); ok.className = 'form-ok'; ok.textContent = kind === 'order' ? T.sentOrder : T.sentQuote;
        $('[data-pane=list]').prepend(ok);
      } catch { $('.form-err', form).hidden = false; }
    });
  }

  // ---------- history ----------
  async function renderHistory() {
    const reqs = await B.myRequests(), pane = $('[data-pane=history]');
    if (!reqs.length) { pane.innerHTML = `<p class="card-flat">${T.historyEmpty}</p>`; return; }
    pane.innerHTML = `<div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">${T.date}</th><th scope="col">${T.kind}</th><th scope="col"></th><th scope="col">${T.total}</th><th scope="col">${T.status}</th><th scope="col"></th></tr></thead><tbody>${reqs.map((r) => `<tr data-id="${Number(r.id)}">
      <td>${dateFmt.format(new Date(r.created_at))}</td><td>${esc(T.kinds[r.kind] || r.kind)}</td>
      <td>${r.items.map((i) => `<span class="code">${esc(i.code)}</span> × ${Number(i.meters) || 0} m`).join('<br>')}</td>
      <td class="price">${money.format(r.total || 0)}</td><td><span class="pill ${esc(r.status)}">${esc(T.statuses[r.status] || r.status)}</span></td>
      <td><button class="btn sm ghost" type="button">${T.reorder}</button></td></tr>`).join('')}</tbody></table></div>`;
    $$('tbody tr', pane).forEach((tr) => $('button', tr).addEventListener('click', () => {
      const r = reqs.find((x) => String(x.id) === tr.dataset.id);
      setList([...getList(), ...r.items.map(({ code, name, finish, meters }) => ({ code, name, finish, meters }))]);
      renderList(); selectTab('list');
    }));
  }

  if (location.hash === '#register') setTimeout(() => $('#registerForm input')?.focus({ preventScroll: true }), 300);
  route().catch(() => show('auth'));
})();

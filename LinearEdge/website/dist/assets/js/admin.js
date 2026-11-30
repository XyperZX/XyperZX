// Linear Edge — admin (approve partners, handle requests, edit prices)
(() => {
  const A = window.LE_ADMIN, T = A.t, P = A.p, B = window.LE_BACKEND;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' });
  const df = new Intl.DateTimeFormat('el', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const TYPES = { contractor: P.types[0], architect: P.types[1], reseller: P.types[2] };
  const TIERN = { standard: 'Standard', pro: 'Pro (−8%)', dealer: 'Dealer (−15%)' };
  if (B.demo) { $('#demoNote').hidden = false; $('#demoNote').textContent += ' Admin: admin@linearedge.gr / admin1234'; }

  async function route() {
    const u = await B.session(); const prof = u ? await B.profile() : null;
    const ok = prof && prof.is_admin;
    $('#adminLogin').hidden = !!ok; $('#adminApp').hidden = !ok;
    if (u && !ok) { const e = $('#adminLogin .form-err'); e.textContent = T.noAccess; e.hidden = false; }
    if (ok) { await partners(); await requests(); await pricesTab(); }
  }
  $('#adminLogin').addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await B.signIn(f.get('email'), f.get('password')); route(); } catch { const er = $('.form-err', e.target); er.textContent = P.wrong; er.hidden = false; }
  });
  $('#logoutBtn').addEventListener('click', async () => { await B.signOut(); route(); });
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.classList.toggle('on', x === t));
    $$('.tabpane').forEach((p) => { p.hidden = p.dataset.pane !== t.dataset.tab; });
  }));

  async function partners() {
    const rows = await B.allProfiles(), pane = $('[data-pane=partners]');
    rows.sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0));
    pane.innerHTML = `<div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">Εταιρεία</th><th scope="col">ΑΦΜ</th><th scope="col">Τύπος</th><th scope="col">Επαφή</th><th scope="col">Κατάσταση</th><th scope="col">${T.tier}</th><th scope="col"></th></tr></thead><tbody>${rows.map((r) => `<tr data-id="${esc(r.id)}">
      <td><b>${esc(r.company)}</b><br><span class="fine">${esc(r.city || '')}</span></td><td class="code">${esc(r.vat)}</td><td>${esc(TYPES[r.partner_type] || r.partner_type)}</td>
      <td>${esc(r.contact_name)}<br><span class="fine">${esc(r.email)} ${esc(r.phone || '')}</span></td>
      <td><span class="pill ${r.status === 'approved' ? 'confirmed' : r.status === 'rejected' ? 'cancelled' : 'new'}">${r.status === 'approved' ? 'Εγκεκριμένος' : r.status === 'rejected' ? 'Απορρίφθηκε' : 'Σε αναμονή'}</span></td>
      <td><select>${B.TIERS.map((t) => `<option value="${t}"${t === r.tier ? ' selected' : ''}>${TIERN[t]}</option>`).join('')}</select></td>
      <td style="white-space:nowrap">${r.is_admin ? '<span class="fine">admin</span>' : `<button class="btn sm" data-a="approved" type="button">${T.approve}</button> <button class="btn sm ghost" data-a="rejected" type="button">${T.reject}</button>`}</td></tr>`).join('')}</tbody></table></div>`;
    $$('tbody tr', pane).forEach((tr) => {
      $$('button', tr).forEach((b) => b.addEventListener('click', async () => { await B.updateProfile(tr.dataset.id, { status: b.dataset.a, tier: $('select', tr).value }); partners(); }));
      $('select', tr).addEventListener('change', async (e) => { await B.updateProfile(tr.dataset.id, { tier: e.target.value }); });
    });
  }

  async function requests() {
    const rows = await B.allRequests(), pane = $('[data-pane=requests]');
    if (!rows.length) { pane.innerHTML = '<p class="card-flat">—</p>'; return; }
    pane.innerHTML = `<div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">${P.date}</th><th scope="col">Συνεργάτης</th><th scope="col">${P.kind}</th><th scope="col">Είδη</th><th scope="col">${P.total}</th><th scope="col">${P.status}</th></tr></thead><tbody>${rows.map((r) => `<tr data-id="${Number(r.id)}">
      <td>${df.format(new Date(r.created_at))}</td><td><b>${esc(r.profiles?.company)}</b><br><span class="fine">${esc(r.profiles?.email)}</span></td>
      <td>${esc(P.kinds[r.kind] || r.kind)}</td><td>${r.items.map((i) => `<span class="code">${esc(i.code)}</span> ${esc(i.finish)} × ${Number(i.meters) || 0} m`).join('<br>')}${r.notes ? `<br><span class="fine">«${esc(r.notes)}»</span>` : ''}</td>
      <td class="price">${money.format(r.total || 0)}</td>
      <td><select>${Object.entries(P.statuses).map(([k, v]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div>`;
    $$('tbody tr', pane).forEach((tr) => $('select', tr).addEventListener('change', async (e) => { await B.updateRequest(Number(tr.dataset.id), { status: e.target.value }); }));
  }

  async function pricesTab() {
    const rows = await B.allPrices(), pane = $('[data-pane=prices]');
    const get = (code, tier) => rows.find((r) => r.code === code && r.tier === tier)?.price ?? '';
    pane.innerHTML = `<form id="priceForm"><div class="table-wrap"><table class="ptable"><thead><tr><th scope="col">Κωδικός</th><th scope="col">Προϊόν</th>${B.TIERS.map((t) => `<th scope="col">${TIERN[t]} €/μ.</th>`).join('')}</tr></thead><tbody>${A.products.map((p) => `<tr>
      <td class="code">${p.code}</td><td>${esc(p.name)}</td>${B.TIERS.map((t) => `<td><input type="number" step="0.01" min="0" name="${p.code}|${t}" value="${get(p.code, t)}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="cta-row"><button class="btn dark-btn">${T.save}</button><span class="fine" id="savedNote" hidden>✓ ${T.saved}</span></div></form>`;
    $('#priceForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const out = [...new FormData(e.target)].filter(([, v]) => v !== '').map(([k, v]) => { const [code, tier] = k.split('|'); return { code, tier, price: Number(v) }; });
      await B.savePrices(out); $('#savedNote').hidden = false; setTimeout(() => { $('#savedNote').hidden = true; }, 2000);
    });
  }

  route();
})();

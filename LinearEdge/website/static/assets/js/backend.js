// Linear Edge — data backend for the partner portal and admin.
// Uses Supabase when configured (config.js); otherwise a DEMO backend stored in localStorage.
window.LE_BACKEND = (() => {
  const cfg = window.LE_CONFIG || {};
  const TIERS = ['standard', 'pro', 'dealer'];
  const TIER_MULT = { standard: 1, pro: 0.92, dealer: 0.85 };
  // Demo base prices (€/m excl. VAT) — illustrative only.
  const DEMO_BASE = { 'LE-SK100': 9.9, 'LE-SK80R': 6.5, 'LE-SK60O': 9.9, 'LE-SK80': 5.4, 'LE-TL22': 5.9, 'LE-TL32': 6.9, 'LE-TL50': 8.9, 'LE-SL15': 5.2, 'LE-CC': 10.5, 'LE-HC': 7.9, 'LE-SG10': 2.4, 'LE-SG10L': 4.9, 'LE-ST65': 12.9, 'LE-ST25': 3.9, 'LE-STA': 6.9 };

  // ---------------- Supabase ----------------
  if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const must = ({ data, error }) => { if (error) throw error; return data; };
    let profileCache = null;
    return {
      demo: false, TIERS,
      async session() { const { data } = await sb.auth.getSession(); return data.session?.user || null; },
      async signIn(email, password) { must(await sb.auth.signInWithPassword({ email, password })); profileCache = null; },
      async signUp(f) {
        must(await sb.auth.signUp({ email: f.email, password: f.password, options: { data: { company: f.company, vat: f.vat, contact_name: f.contact_name, phone: f.phone, city: f.city, partner_type: f.partner_type } } }));
      },
      async signOut() { await sb.auth.signOut(); profileCache = null; },
      async resetPassword(email) { must(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
      async profile() {
        if (profileCache) return profileCache;
        const u = await this.session(); if (!u) return null;
        profileCache = must(await sb.from('profiles').select('*').eq('id', u.id).single());
        return profileCache;
      },
      async prices() {
        const p = await this.profile();
        const rows = must(await sb.from('prices').select('code,price').eq('tier', p.tier));
        return Object.fromEntries(rows.map((r) => [r.code, Number(r.price)]));
      },
      async createRequest(r) { must(await sb.from('requests').insert({ kind: r.kind, items: r.items, notes: r.notes, total: r.total })); },
      async myRequests() { return must(await sb.from('requests').select('*').order('created_at', { ascending: false })); },
      // admin
      async allProfiles() { return must(await sb.from('profiles').select('*').order('created_at', { ascending: false })); },
      async updateProfile(id, patch) { must(await sb.from('profiles').update(patch).eq('id', id)); },
      async allRequests() { return must(await sb.from('requests').select('*, profiles(company,email)').order('created_at', { ascending: false })); },
      async updateRequest(id, patch) { must(await sb.from('requests').update(patch).eq('id', id)); },
      async allPrices() { return must(await sb.from('prices').select('*')); },
      async savePrices(rows) { must(await sb.from('prices').upsert(rows)); },
    };
  }

  // ---------------- DEMO (localStorage) ----------------
  const KEY = 'le-demo-db-v2';
  // Illustrative demo prices for codes without a hand-set demo price (by family; NOT derived from real costs).
  const FAMILY = { 'LE-L': 4.9, 'LE-C': 6.9, 'LE-S': 7.9, 'LE-T': 6.5 };
  const allCodes = (window.LE_PORTAL?.products || window.LE_ADMIN?.products || []).map((p) => p.code);
  for (const c of allCodes) if (!(c in DEMO_BASE)) DEMO_BASE[c] = FAMILY[c.slice(0, 4)] ?? 5.9;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const write = (db) => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* ignore */ } };
  let db = read();
  if (!db) {
    const prices = [];
    for (const [code, base] of Object.entries(DEMO_BASE)) for (const tier of TIERS) prices.push({ code, tier, price: Math.round(base * TIER_MULT[tier] * 100) / 100 });
    const now = Date.now();
    db = {
      seq: 3, session: null, prices,
      users: [
        { id: 'u1', email: 'demo@linearedge.gr', password: 'demo1234', profile: { id: 'u1', email: 'demo@linearedge.gr', company: 'Demo Κατασκευαστική ΑΕ', vat: '000000000', contact_name: 'Demo', phone: '', city: 'Αθήνα', partner_type: 'contractor', status: 'approved', tier: 'standard', is_admin: false, created_at: new Date(now - 864e5 * 9).toISOString() } },
        { id: 'u2', email: 'admin@linearedge.gr', password: 'admin1234', profile: { id: 'u2', email: 'admin@linearedge.gr', company: 'Linear Edge', vat: '', contact_name: 'Admin', phone: '', city: 'Παλαιό Φάληρο', partner_type: 'reseller', status: 'approved', tier: 'dealer', is_admin: true, created_at: new Date(now - 864e5 * 20).toISOString() } },
        { id: 'u3', email: 'aitisi@example.gr', password: 'x', profile: { id: 'u3', email: 'aitisi@example.gr', company: 'Αρχιτεκτονικό Γραφείο Παράδειγμα', vat: '123456789', contact_name: 'Μ. Παπαδοπούλου', phone: '210 0000000', city: 'Θεσσαλονίκη', partner_type: 'architect', status: 'pending', tier: 'standard', is_admin: false, created_at: new Date(now - 864e5).toISOString() } },
      ],
      requests: [
        { id: 1, user_id: 'u1', kind: 'quote', status: 'quoted', notes: 'Έργο Γλυφάδα, παράδοση σε 2 εβδομάδες', total: 594, created_at: new Date(now - 864e5 * 6).toISOString(), items: [{ code: 'LE-SK100', name: 'Σοβατεπί LED 100', finish: 'Μαύρο ματ', meters: 60, price: 9.9 }] },
        { id: 2, user_id: 'u1', kind: 'order', status: 'shipped', notes: '', total: 387, created_at: new Date(now - 864e5 * 3).toISOString(), items: [{ code: 'LE-ST65', name: 'Σκαλοπάτι LED 65×27', finish: 'Ανοδιωμένο ασημί ματ', meters: 30, price: 12.9 }] },
      ],
    };
    write(db);
  }
  const me = () => db.users.find((u) => u.id === db.session) || null;
  const delay = (v) => new Promise((r) => setTimeout(() => r(v), 250));
  const fail = (m) => { const e = new Error(m); e.code = m; throw e; };
  return {
    demo: true, TIERS,
    async session() { return delay(me()); },
    async signIn(email, password) { const u = db.users.find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password); if (!u) fail('wrong'); db.session = u.id; write(db); return delay(); },
    async signUp(f) {
      if (db.users.some((x) => x.email.toLowerCase() === f.email.toLowerCase())) fail('exists');
      const id = 'u' + (++db.seq);
      db.users.push({ id, email: f.email, password: f.password, profile: { id, email: f.email, company: f.company, vat: f.vat, contact_name: f.contact_name, phone: f.phone, city: f.city, partner_type: f.partner_type, status: 'pending', tier: 'standard', is_admin: false, created_at: new Date().toISOString() } });
      db.session = id; write(db); return delay();
    },
    async signOut() { db.session = null; write(db); },
    async resetPassword() { return delay(); },
    async profile() { return delay(me()?.profile || null); },
    async prices() { const p = me().profile; return delay(Object.fromEntries(db.prices.filter((r) => r.tier === p.tier).map((r) => [r.code, r.price]))); },
    async createRequest(r) { db.requests.unshift({ id: ++db.seq, user_id: db.session, status: 'new', created_at: new Date().toISOString(), ...r }); write(db); return delay(); },
    async myRequests() { return delay(db.requests.filter((r) => r.user_id === db.session)); },
    async allProfiles() { return delay(db.users.map((u) => u.profile)); },
    async updateProfile(id, patch) { Object.assign(db.users.find((u) => u.id === id).profile, patch); write(db); return delay(); },
    async allRequests() { return delay(db.requests.map((r) => ({ ...r, profiles: { company: db.users.find((u) => u.id === r.user_id)?.profile.company, email: db.users.find((u) => u.id === r.user_id)?.email } }))); },
    async updateRequest(id, patch) { Object.assign(db.requests.find((r) => r.id === id), patch); write(db); return delay(); },
    async allPrices() { return delay(db.prices); },
    async savePrices(rows) { for (const r of rows) { const x = db.prices.find((p) => p.code === r.code && p.tier === r.tier); if (x) x.price = r.price; else db.prices.push(r); } write(db); return delay(); },
  };
})();

# linearedge.gr: οδηγίες

Custom, γρήγορο site σε 4 γλώσσες (EL/EN/DE/FR) με B2B πύλη συνεργατών και σελίδα διαχείρισης.
Τρέχει στο **Netlify** με ελάχιστο ή μηδενικό κόστος. Για τη βάση δεδομένων χρησιμοποιεί το δωρεάν πακέτο του **Supabase**.

## Τι περιέχει
| Φάκελος | Τι είναι |
|---|---|
| `build.mjs` | Φτιάχνει όλο το site μέσα στο `dist/` (`node build.mjs`) |
| `src/products.mjs` | **Κατάλογος προϊόντων**: κωδικοί, διαστάσεις, φινιρίσματα, κείμενα. Εδώ προσθέτετε ή αλλάζετε προϊόντα |
| `src/i18n/*.mjs` | Όλα τα κείμενα του site ανά γλώσσα |
| `src/layout.mjs` | Στοιχεία επικοινωνίας (`CONTACT`) και links social media |
| `static/assets/js/config.js` | Κλειδιά Supabase και Google Analytics |
| `supabase/schema.sql` | Η βάση δεδομένων της πύλης |
| `dist/` | Το έτοιμο site για ανέβασμα |

## 1. Ανέβασμα στο Netlify (5 λεπτά)
**Γρήγορος τρόπος (χωρίς GitHub):**
1. Στο Netlify: **Add new site → Deploy manually**.
2. Σύρετε τον φάκελο `dist` (ή το `LinearEdge-site-dist.zip` αφού το αποσυμπιέσετε) στο παράθυρο.

**Μόνιμος τρόπος (με GitHub):** συνδέστε το repo. Το `netlify.toml` τρέχει αυτόματα το `node build.mjs` και δημοσιεύει το `dist`.

## 2. Domain linearedge.gr (Papaki → Netlify)
1. Netlify → Site → **Domain management → Add domain** → `linearedge.gr`.
2. Στο Papaki → DNS του domain, βάλτε:
   - `A` record για `@` → `75.2.60.5`
   - `CNAME` για `www` → `<όνομα-site>.netlify.app`
3. Στο Netlify πατήστε **Verify** και ενεργοποιήστε το **HTTPS**, που είναι δωρεάν.

## 3. Φόρμα επικοινωνίας → email
Οι φόρμες πηγαίνουν στο **Netlify Forms** (δωρεάν έως 100 υποβολές τον μήνα).
Netlify → **Forms → contact → Form notifications → Email** → `info@linearedge.gr`.

## 4. Πύλη συνεργατών: ενεργοποίηση (15 λεπτά)
Μέχρι να γίνει αυτό, η πύλη δουλεύει σε **λειτουργία επίδειξης**: τα δεδομένα μένουν μόνο στον browser.
Δοκιμαστικοί λογαριασμοί:
- συνεργάτης: `demo@linearedge.gr` / `demo1234`
- admin: `admin@linearedge.gr` / `admin1234`, στο `/admin/`

Για την πραγματική πύλη:
1. Ανοίξτε δωρεάν λογαριασμό στο **supabase.com → New project** (region: Frankfurt).
2. **SQL Editor** → επικολλήστε όλο το `supabase/schema.sql` → **Run**. Μετά το `supabase/seed-prices.sql` → **Run** (αρχικές τιμές για όλους τους κωδικούς, τις αλλάζετε από το admin).
3. **Authentication → URL Configuration** → Site URL: `https://linearedge.gr`.
4. **Project Settings → API**: αντιγράψτε το **Project URL** και το **anon public key** στο `static/assets/js/config.js`. Το anon key είναι σχεδιασμένο να είναι δημόσιο και η ασφάλεια εξασφαλίζεται από τους κανόνες RLS.
5. Ξαναχτίστε (`node build.mjs`) και ανεβάστε.
6. Κάντε μια αίτηση από το site με το `info@linearedge.gr` και μετά τρέξτε στο SQL Editor:
   `update public.profiles set is_admin = true, status = 'approved', tier = 'dealer' where email = 'info@linearedge.gr';`
7. Από το `/admin/`: εγκρίνετε συνεργάτες, ορίζετε κλίμακα τιμών (Standard / Pro −8% / Dealer −15%), αλλάζετε τιμές και διαχειρίζεστε αιτήματα και παραγγελίες.

**Ασφάλεια (δοκιμασμένη με `supabase/test-rls.sql`):** κάθε συνεργάτης βλέπει μόνο τις δικές του τιμές και παραγγελίες· τιμές, σύνολα και κατάσταση κάθε αιτήματος **ξαναϋπολογίζονται στον server**, ώστε να μην μπορεί κανείς να τα αλλοιώσει από τον browser. Μόνο ο admin εγκρίνει, αλλάζει τιμές και βλέπει όλους.
Οι κωδικοί του προμηθευτή δεν υπάρχουν πουθενά στο site (ούτε στο admin): η αντιστοίχιση κρατιέται εκτός site, στο `tools/data/`.

## 5. Google Analytics
Φτιάξτε ιδιότητα GA4, βάλτε το `G-XXXX` στο `config.js` στο πεδίο `GA_ID` και ξαναχτίστε.
Φορτώνει **μόνο** αν ο επισκέπτης πατήσει «Αποδοχή» στο μήνυμα για τα cookies (GDPR).
Search Console: προσθέστε το `linearedge.gr` και υποβάλετε το `https://linearedge.gr/sitemap.xml`.

## Πριν το επίσημο άνοιγμα (λίστα ελέγχου)
- [ ] Επιβεβαίωση διαστάσεων στα προϊόντα με `verify: true` (`src/products.mjs`) από τα TDS του προμηθευτή
- [ ] Πραγματικές τιμές χονδρικής από το `/admin/` (οι σημερινές είναι **δοκιμαστικές**)
- [x] Φωτογραφίες προϊόντων: 97 προϊόντα, χωρίς λογότυπα και υδατογράφημα, χωρίς φόντο (διάφανα PNG/WebP)
- [x] Τεχνικά φυλλάδια (TDS) για κάθε κωδικό σε EL/EN, κατάλογοι ανά κατηγορία, πλήρης κατάλογος, ετικέτες συσκευασίας
- [ ] Φωτογραφίες από δικά μας έργα (σελίδα «Έργα»)
- [ ] Υπογραφή της άδειας χρήσης φωτογραφιών από τον προμηθευτή (το PDF να μείνει εκτός repo)
- [ ] Ανέβασμα PDF και CAD, όπου υπάρχουν
- [ ] ΓΕΜΗ, ΑΦΜ και επωνυμία στο footer και στους όρους, μόλις ιδρυθεί η εταιρεία
- [ ] Νομικός έλεγχος όρων και πολιτικής απορρήτου (είναι προσχέδια)
- [ ] Links social media στο `src/layout.mjs`
- [ ] Ανάγνωση των κειμένων DE/FR από native speaker (προαιρετικά)

## Εργαλεία (για όποιον συντηρεί το site)
| Εντολή | Τι κάνει |
|---|---|
| `node build.mjs` | Build στο `dist/` (ενημερώνει αυτόματα και τις μικρές εκδόσεις των φωτογραφιών) |
| `node build-preview.mjs` | Build + αντίγραφο για GitHub Pages στο `/docs` |
| `python3 -I tools/build_catalog.py <φάκελος>` | Ξαναφτιάχνει τον κατάλογο (`src/catalog.json`) και τις φωτογραφίες προϊόντων |
| `python3 -I tools/dewatermark.py <in> <out>` | Αφαιρεί το αχνό υδατογράφημα από φωτογραφίες |
| `node tools/audit/no-supplier.mjs dist` | Ελέγχει ότι το όνομα του προμηθευτή δεν εμφανίζεται πουθενά |
| `node tools/audit/links.cjs dist` | Ελέγχει ότι δεν υπάρχουν σπασμένα links/εικόνες |
| `npx html-validate -c tools/audit/htmlvalidate.json "dist/**/*.html"` | Έλεγχος HTML |
| `node tools/audit/axe.cjs <url> all` | Προσβασιμότητα (axe) + έλεγχος πλάτους σε κινητό |
| `node tools/serve.cjs dist 8770` | Τοπικός server με συμπίεση, όπως το Netlify |
| `psql … -f supabase/test-stub.sql -f supabase/schema.sql -f supabase/seed-prices.sql -f supabase/test-rls.sql` | Τεστ ασφαλείας της βάσης (11 έλεγχοι) |

## Έντυπα (TDS, κατάλογοι, ετικέτες)
`node tools/make_docs.mjs` (μία φορά πριν: `cd tools && npm i`) φτιάχνει:
- `static/assets/docs/tds/<κωδικός>-el.pdf` και `-en.pdf`: τεχνικό φυλλάδιο A4 για κάθε προϊόν (φωτογραφία, τομή, στοιχεία, τοποθέτηση, QR προς τη σελίδα του)
- `static/assets/docs/brochure-<κατηγορία>-<γλώσσα>.pdf` και `catalogue-<γλώσσα>.pdf`: κατάλογοι
- `../print/labels-linear-edge.pdf`: ετικέτες 100 x 50 mm για κάθε κωδικό (εσωτερική χρήση, δεν ανεβαίνει στο site)

Οι σελίδες DE/FR δείχνουν τα αγγλικά PDF. Ξανατρέξτε το εργαλείο όταν αλλάξουν προϊόντα ή φωτογραφίες.

## Φωτογραφίες προϊόντων
Ο καθαρισμός (λογότυπα, υδατογράφημα, φόντο) γίνεται με τα εργαλεία στο `tools/photo-clean/` (οδηγίες στο README.txt εκεί).
Το `tools/data/photo-kinds.json` λέει στο site ποια εικόνα είναι cut-out, σχέδιο ή φωτογραφία χώρου.

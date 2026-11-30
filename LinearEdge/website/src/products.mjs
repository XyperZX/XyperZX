// Product catalogue. `ref` = supplier code (internal only, never rendered publicly).
// Any spec left null is shown as "on request / see TDS". Values marked verify:true must be
// confirmed against the supplier's technical data sheet before launch.

export const categories = [
  {
    id: 'skirting', section: 'skirting', slug: { el: 'sovatepi-led', en: 'led-skirting', de: 'led-sockelleisten', fr: 'plinthes-led' },
    name: { el: 'Σοβατεπί LED', en: 'LED skirting', de: 'LED-Sockelleisten', fr: 'Plinthes LED' },
    lead: {
      el: 'Επιφανειακά και χωνευτά σοβατεπί αλουμινίου με κανάλι LED. Το φως «πλένει» το δάπεδο και ο χώρος αποκτά βάθος.',
      en: 'Surface and flush aluminium skirting with an LED channel. Light washes the floor and gives the room depth.',
      de: 'Aufgesetzte und flächenbündige Alu-Sockelleisten mit LED-Kanal. Das Licht streift den Boden und gibt dem Raum Tiefe.',
      fr: 'Plinthes aluminium en applique ou affleurantes avec canal LED. La lumière rase le sol et donne de la profondeur.',
    },
  },
  {
    id: 'ceiling', section: 'trimless', slug: { el: 'profil-skias-gypsosanidas', en: 'shadow-gap-plasterboard', de: 'schattenfuge-trockenbau', fr: 'joint-creux-placo' },
    name: { el: 'Προφίλ σκιάς & γυψοσανίδας', en: 'Shadow gap & plasterboard', de: 'Schattenfuge & Trockenbau', fr: 'Joint creux & plaque de plâtre' },
    lead: {
      el: 'Trimless, slim, γωνιακά οροφής και αρμοί σκιάς. Γραμμές φωτός που χάνονται μέσα στον σοβά.',
      en: 'Trimless, slim, ceiling-corner and shadow-gap profiles. Lines of light that disappear into the plaster.',
      de: 'Trimless-, Slim-, Deckenecken- und Schattenfugenprofile. Lichtlinien, die im Putz verschwinden.',
      fr: 'Profilés trimless, slim, corniches et joints creux. Des lignes de lumière qui disparaissent dans le plâtre.',
    },
  },
  {
    id: 'stairs', section: 'stair', slug: { el: 'skalopatia-antiolisthitika', en: 'stair-nosing-anti-slip', de: 'treppenkanten-rutschfest', fr: 'nez-de-marche-antiderapant' },
    name: { el: 'Σκαλοπάτια & αντιολισθητικά', en: 'Stair nosing & anti-slip', de: 'Treppenkanten & rutschfest', fr: 'Nez de marche & antidérapant' },
    lead: {
      el: 'Μύτες σκαλοπατιών με ή χωρίς LED, για μάρμαρο, πλακάκι και ξύλο. Ασφάλεια στο πάτημα, φως στην ακμή.',
      en: 'Stair nosings with or without LED for marble, tile and timber. A safe step and light on the edge.',
      de: 'Treppenkantenprofile mit oder ohne LED für Marmor, Fliese und Holz. Sicherer Tritt, Licht an der Kante.',
      fr: 'Nez de marche avec ou sans LED pour marbre, carrelage et bois. Un pas sûr, la lumière sur l’arête.',
    },
  },
  {
    id: 'led', section: 'channel', slug: { el: 'profil-led', en: 'led-profiles', de: 'led-profile', fr: 'profiles-led' },
    name: { el: 'Προφίλ LED', en: 'LED profiles', de: 'LED-Profile', fr: 'Profilés LED' },
    lead: {
      el: 'Επιφανειακά κανάλια, χωνευτά προφίλ με πτερύγια, κρεμαστά, γωνίες πλακιδίων και διαχυτές. Η γραμμή φωτός για κάθε επιφάνεια.',
      en: 'Surface channels, recessed winged profiles, pendants, tile corners and diffusers. A line of light for every surface.',
      de: 'Aufbaukanäle, Einbauprofile mit Flügeln, Pendelprofile, Fliesenecken und Abdeckungen. Die Lichtlinie für jede Oberfläche.',
      fr: 'Canaux en applique, profilés encastrés à ailettes, suspensions, angles de carrelage et diffuseurs. La ligne de lumière pour chaque surface.',
    },
  },
];

const F = { anod: 'anod', black: 'black', white: 'white', anth: 'anth', grey: 'grey', bronze: 'bronze', ral: 'ral' };

export const products = [
  // ---------- SKIRTING ----------
  {
    code: 'LE-SK100', cat: 'skirting', section: 'skirting', led: true,
    specs: { h: 100, d: 10, len: 3000, mount: 'surface' }, finishes: [F.black, F.anth, F.white, F.grey, F.ral],
    name: { el: 'Σοβατεπί LED 100', en: 'LED skirting 100', de: 'LED-Sockelleiste 100', fr: 'Plinthe LED 100' },
    desc: {
      el: 'Επιφανειακό σοβατεπί αλουμινίου 100 mm με κρυφό κανάλι LED στη βάση. Τοποθετείται πάνω στον τελικό τοίχο, χωρίς σκάψιμο.',
      en: '100 mm surface-mounted aluminium skirting with a concealed LED channel at the base. Fixes onto the finished wall, no chasing.',
      de: '100 mm aufgesetzte Alu-Sockelleiste mit verdecktem LED-Kanal am Fuß. Montage auf der fertigen Wand, ohne Stemmen.',
      fr: 'Plinthe aluminium en applique de 100 mm avec canal LED dissimulé en pied. Pose sur mur fini, sans saignée.',
    },
  },
  {
    code: 'LE-SK80R', cat: 'skirting', section: 'skirting-recessed', led: true,
    specs: { h: 80, d: null, len: 3000, mount: 'recessed' }, finishes: [F.anod, F.black, F.white, F.ral],
    name: { el: 'Χωνευτό σοβατεπί LED 80', en: 'Flush LED skirting 80', de: 'Bündige LED-Sockelleiste 80', fr: 'Plinthe LED affleurante 80' },
    desc: {
      el: 'Σοβατεπί που μπαίνει στο ίδιο επίπεδο με τον σοβά ή τη γυψοσανίδα. Καθαρή γραμμή χωρίς προεξοχή και φως στο δάπεδο.',
      en: 'Skirting set flush with the plaster or plasterboard. A clean line with no projection and light on the floor.',
      de: 'Sockelleiste bündig mit Putz oder Gipskarton. Klare Linie ohne Vorsprung, Licht auf dem Boden.',
      fr: 'Plinthe posée au nu du plâtre ou de la plaque. Une ligne nette sans saillie, la lumière au sol.',
    },
  },
  {
    code: 'LE-SK60O', cat: 'skirting', section: 'skirting', led: true, verify: true,
    specs: { h: null, d: null, len: 3000, mount: 'surface' }, finishes: [F.anod, F.black, F.ral],
    name: { el: 'Σοβατεπί LED Oval', en: 'Oval LED skirting', de: 'LED-Sockelleiste Oval', fr: 'Plinthe LED Ovale' },
    desc: {
      el: 'Σοβατεπί LED με καμπύλη κάτω ακμή. Το φως βγαίνει μαλακά, χωρίς ορατή πηγή.',
      en: 'LED skirting with a curved lower edge. Soft light with no visible source.',
      de: 'LED-Sockelleiste mit gerundeter Unterkante. Weiches Licht ohne sichtbare Quelle.',
      fr: 'Plinthe LED à arête inférieure arrondie. Une lumière douce, sans source visible.',
    },
  },
  {
    code: 'LE-SK80', cat: 'skirting', section: 'skirting-plain', led: false,
    specs: { h: 80, d: null, len: 3000, mount: 'surface' }, finishes: [F.anod, F.black, F.white, F.ral],
    name: { el: 'Σοβατεπί αλουμινίου 80', en: 'Aluminium skirting 80', de: 'Alu-Sockelleiste 80', fr: 'Plinthe aluminium 80' },
    desc: {
      el: 'Λιτό σοβατεπί αλουμινίου 80 mm, χωρίς φωτισμό. Ταιριάζει δίπλα στις εκδόσεις LED για ενιαία εικόνα σε όλο το έργο.',
      en: 'Minimal 80 mm aluminium skirting without lighting. Pairs with the LED versions for one look across a project.',
      de: 'Schlichte 80 mm Alu-Sockelleiste ohne Licht. Passt zu den LED-Varianten für ein einheitliches Bild.',
      fr: 'Plinthe aluminium sobre de 80 mm, sans éclairage. S’associe aux versions LED pour un rendu homogène.',
    },
  },
  // ---------- CEILING / SHADOW GAP ----------
  {
    code: 'LE-TL22', cat: 'ceiling', section: 'trimless', led: true,
    specs: { w: 22, len: 3000, mount: 'plaster' }, finishes: [F.anod, F.white, F.black],
    name: { el: 'Trimless 22', en: 'Trimless 22', de: 'Trimless 22', fr: 'Trimless 22' },
    desc: {
      el: 'Προφίλ trimless πλάτους 22 mm που χάνεται μέσα στη γυψοσανίδα. Μένει μόνο μια λεπτή γραμμή φωτός.',
      en: '22 mm trimless profile plastered into the board. Only a thin line of light remains.',
      de: '22 mm Trimless-Profil, eingespachtelt in den Gipskarton. Es bleibt nur eine feine Lichtlinie.',
      fr: 'Profilé trimless de 22 mm noyé dans la plaque. Il ne reste qu’une fine ligne de lumière.',
    },
  },
  {
    code: 'LE-TL32', cat: 'ceiling', section: 'trimless', led: true,
    specs: { w: 32, len: 3000, mount: 'plaster' }, finishes: [F.anod, F.white, F.black],
    name: { el: 'Trimless 32', en: 'Trimless 32', de: 'Trimless 32', fr: 'Trimless 32' },
    desc: {
      el: 'Trimless 32 mm για πιο έντονη γραμμή φωτός σε σαλόνια, διαδρόμους και καταστήματα.',
      en: '32 mm trimless for a bolder line of light in living rooms, corridors and retail.',
      de: '32 mm Trimless für eine kräftigere Lichtlinie in Wohnräumen, Fluren und Läden.',
      fr: 'Trimless de 32 mm pour une ligne plus affirmée : séjours, couloirs, commerces.',
    },
  },
  {
    code: 'LE-TL50', cat: 'ceiling', section: 'trimless', led: true,
    specs: { w: 50, len: 3000, mount: 'plaster' }, finishes: [F.anod, F.white, F.black],
    name: { el: 'Trimless 50', en: 'Trimless 50', de: 'Trimless 50', fr: 'Trimless 50' },
    desc: {
      el: 'Το φαρδύτερο trimless της σειράς, 50 mm. Για γενικό φωτισμό από γραμμές, χωρίς σποτάκια.',
      en: 'The widest trimless in the range at 50 mm. General lighting from lines, without downlights.',
      de: 'Das breiteste Trimless der Serie mit 50 mm. Grundbeleuchtung aus Linien statt Spots.',
      fr: 'Le trimless le plus large de la gamme, 50 mm. Un éclairage général en lignes, sans spots.',
    },
  },
  {
    code: 'LE-SL15', cat: 'ceiling', section: 'trimless', led: true,
    specs: { w: 15, len: 3000, mount: 'plaster' }, finishes: [F.anod, F.white, F.black],
    name: { el: 'Slim 15', en: 'Slim 15', de: 'Slim 15', fr: 'Slim 15' },
    desc: {
      el: 'Η πιο λεπτή γραμμή φωτός, 15 mm. Για διακοσμητικές γραμμές σε τοίχο και οροφή.',
      en: 'The finest line of light at 15 mm. For decorative lines on walls and ceilings.',
      de: 'Die feinste Lichtlinie mit 15 mm. Für dekorative Linien an Wand und Decke.',
      fr: 'La ligne de lumière la plus fine, 15 mm. Pour des lignes décoratives au mur et au plafond.',
    },
  },
  {
    code: 'LE-CC', cat: 'ceiling', section: 'corner', led: true, verify: true,
    specs: { len: 3000, mount: 'surface' }, finishes: [F.white, F.black],
    name: { el: 'Γωνιακό LED οροφής', en: 'Ceiling-corner LED', de: 'Deckenecken-LED', fr: 'Corniche LED' },
    desc: {
      el: 'Κορνίζα LED στη γωνία τοίχου και οροφής. Το φως ανεβαίνει στο ταβάνι και ο χώρος φαίνεται ψηλότερος.',
      en: 'LED cornice at the wall-ceiling corner. Light rises onto the ceiling and the room feels taller.',
      de: 'LED-Deckenleiste in der Ecke von Wand und Decke. Das Licht steigt an die Decke, der Raum wirkt höher.',
      fr: 'Corniche LED à l’angle mur-plafond. La lumière monte au plafond, la pièce paraît plus haute.',
    },
  },
  {
    code: 'LE-HC', cat: 'ceiling', section: 'corner', led: true, verify: true,
    specs: { len: 3000, mount: 'plaster' }, finishes: [F.anod, F.white],
    name: { el: 'Κρυφή γωνία LED γυψοσανίδας', en: 'Hidden plasterboard corner LED', de: 'Verdeckte Trockenbau-Ecke LED', fr: 'Angle LED caché pour placo' },
    desc: {
      el: 'Προφίλ για κρυφό φωτισμό στη γωνία ψευδοροφής. Ενσωματώνεται στη γυψοσανίδα και δεν φαίνεται.',
      en: 'Profile for concealed light at the corner of a suspended ceiling. Built into the board and out of sight.',
      de: 'Profil für verdecktes Licht in der Ecke einer abgehängten Decke. In den Gipskarton integriert, unsichtbar.',
      fr: 'Profilé pour lumière indirecte à l’angle d’un faux plafond. Intégré à la plaque, invisible.',
    },
  },
  {
    code: 'LE-SG10', cat: 'ceiling', section: 'shadow', led: false,
    specs: { w: 10, len: 3000, mount: 'plaster' }, finishes: [F.white, F.black],
    name: { el: 'Αρμός σκιάς 10', en: 'Shadow gap 10', de: 'Schattenfuge 10', fr: 'Joint creux 10' },
    desc: {
      el: 'Προφίλ Z 10 mm για αρμό σκιάς ανάμεσα σε τοίχο και οροφή. Η οροφή «αιωρείται».',
      en: '10 mm Z profile for a shadow gap between wall and ceiling. The ceiling appears to float.',
      de: '10 mm Z-Profil für eine Schattenfuge zwischen Wand und Decke. Die Decke scheint zu schweben.',
      fr: 'Profilé Z de 10 mm pour un joint creux entre mur et plafond. Le plafond semble flotter.',
    },
  },
  {
    code: 'LE-SG10L', cat: 'ceiling', section: 'shadow', led: true, verify: true,
    specs: { len: 3000, mount: 'plaster' }, finishes: [F.white, F.black, F.anod],
    name: { el: 'Αρμός σκιάς LED', en: 'LED shadow gap', de: 'LED-Schattenfuge', fr: 'Joint creux LED' },
    desc: {
      el: 'Αρμός σκιάς με κανάλι LED. Η σκιά γίνεται φως που κατεβαίνει στον τοίχο.',
      en: 'Shadow gap with an LED channel. The shadow becomes light grazing down the wall.',
      de: 'Schattenfuge mit LED-Kanal. Aus dem Schatten wird Streiflicht an der Wand.',
      fr: 'Joint creux avec canal LED. L’ombre devient une lumière rasante sur le mur.',
    },
  },
  // ---------- STAIRS ----------
  {
    code: 'LE-ST65', cat: 'stairs', section: 'stair', led: true,
    specs: { w: 65, h: 27, len: 3000, mount: 'tread' }, finishes: [F.anod, F.black, F.ral],
    name: { el: 'Σκαλοπάτι LED 65×27', en: 'LED stair nosing 65×27', de: 'LED-Treppenkante 65×27', fr: 'Nez de marche LED 65×27' },
    desc: {
      el: 'Μύτη σκαλοπατιού 65 × 27 mm με αντιολισθητικές αυλακώσεις και LED από κάτω. Φωτίζει κάθε σκαλί για ασφάλεια τη νύχτα.',
      en: '65 × 27 mm stair nosing with anti-slip grooves and LED underneath. Lights every step for safety at night.',
      de: 'Treppenkante 65 × 27 mm mit Rillen und LED an der Unterseite. Beleuchtet jede Stufe für Sicherheit bei Nacht.',
      fr: 'Nez de marche 65 × 27 mm, rainures antidérapantes et LED en sous-face. Chaque marche éclairée la nuit.',
    },
  },
  {
    code: 'LE-ST25', cat: 'stairs', section: 'stair-antislip', led: false,
    specs: { w: 25, h: 25, len: 3000, mount: 'tread' }, finishes: [F.anod, F.black, F.bronze],
    name: { el: 'Γωνία σκαλοπατιού L 25×25', en: 'L stair nosing 25×25', de: 'L-Treppenkante 25×25', fr: 'Nez de marche L 25×25' },
    desc: {
      el: 'Απλή γωνία αλουμινίου L 25 × 25 mm που προστατεύει την ακμή από σπασίματα και φθορά.',
      en: 'Simple 25 × 25 mm aluminium L angle that protects the step edge from chipping and wear.',
      de: 'Einfacher Alu-L-Winkel 25 × 25 mm, schützt die Stufenkante vor Abplatzen und Verschleiß.',
      fr: 'Cornière aluminium L 25 × 25 mm qui protège l’arête des éclats et de l’usure.',
    },
  },
  {
    code: 'LE-STA', cat: 'stairs', section: 'stair-antislip', led: false, verify: true,
    specs: { len: 3000, mount: 'tread' }, finishes: [F.anod, F.black],
    name: { el: 'Αντιολισθητική μύτη με ένθετο', en: 'Anti-slip nosing with insert', de: 'Rutschfeste Kante mit Einlage', fr: 'Nez antidérapant à insert' },
    desc: {
      el: 'Μύτη σκαλοπατιού με αντιολισθητικό ένθετο. Για ξενοδοχεία, δημόσιους χώρους και εξωτερικές σκάλες.',
      en: 'Stair nosing with an anti-slip insert. For hotels, public spaces and outdoor stairs.',
      de: 'Treppenkante mit rutschfester Einlage. Für Hotels, öffentliche Bereiche und Außentreppen.',
      fr: 'Nez de marche à insert antidérapant. Pour hôtels, lieux publics et escaliers extérieurs.',
    },
  },
];


// ---------- generated catalogue (tools/build_catalog.py → src/catalog.json) ----------
import fs from 'node:fs';
const MOUNT = { skirting: 'surface', 'skirting-plain': 'surface', 'skirting-recessed': 'recessed', trimless: 'plaster', shadow: 'plaster', stair: 'tread', 'stair-antislip': 'tread', channel: 'surface' };
const catalog = JSON.parse(fs.readFileSync(new URL('./catalog.json', import.meta.url), 'utf8'));
for (const c of catalog) {
  const known = products.find((p) => p.code === c.code);
  if (known) { known.photos = c.photos; known.material = c.material; continue; }
  const mount = c.section === 'corner' ? (c.cat === 'ceiling' ? 'plaster' : 'surface') : MOUNT[c.section] || 'surface';
  products.push({ code: c.code, cat: c.cat, section: c.section, led: c.led, material: c.material, photos: c.photos,
    specs: { ...c.specs, mount }, finishes: c.finishes, name: c.name, desc: c.desc });
}
const codes = new Set();
for (const p of products) { if (codes.has(p.code)) throw new Error('duplicate code ' + p.code); codes.add(p.code); }

// Finishes for the colour preview (CSS values) and LED temperatures
export const finishes = {
  anod: { css: '#b9bec3', edge: '#7f868c', name: { el: 'Ανοδιωμένο ασημί ματ', en: 'Anodised silver matt', de: 'Eloxiert silber matt', fr: 'Anodisé argent mat' } },
  black: { css: '#26282b', edge: '#0e0f10', name: { el: 'Μαύρο ματ', en: 'Matt black', de: 'Schwarz matt', fr: 'Noir mat' } },
  white: { css: '#eeede9', edge: '#bdbbb5', name: { el: 'Λευκό ματ', en: 'Matt white', de: 'Weiß matt', fr: 'Blanc mat' } },
  anth: { css: '#4a4e53', edge: '#2a2d30', name: { el: 'Ανθρακί', en: 'Anthracite', de: 'Anthrazit', fr: 'Anthracite' } },
  grey: { css: '#8d9196', edge: '#5d6166', name: { el: 'Γκρι', en: 'Grey', de: 'Grau', fr: 'Gris' } },
  bronze: { css: '#8a6a44', edge: '#5a4329', name: { el: 'Μπρούτζος', en: 'Bronze', de: 'Bronze', fr: 'Bronze' } },
  ral: { css: '#6d7f74', edge: '#46534b', name: { el: 'Οποιοδήποτε RAL (από 300 m)', en: 'Any RAL (from 300 m)', de: 'Jede RAL-Farbe (ab 300 m)', fr: 'Tout RAL (dès 300 m)' } },
};

export const ledTemps = [
  { k: 2700, css: '#ffb75a' },
  { k: 3000, css: '#ffcd85' },
  { k: 4000, css: '#fff2dc' },
];

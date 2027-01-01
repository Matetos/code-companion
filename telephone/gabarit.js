// Le petit Claude de Code Companion : on voit s'il travaille, et ses bébés. Sinon il vit sa journée. On lui fait un câlin, on lui sort un objet.
// Fabriqué par `outils/telephone.py` du mod, à partir de `gabarit.js`. Le mod écrit `data.json` : l'état, des heures et des couleurs.
//@IMAGES@
// Les dates : copiées telles quelles.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  const date = new Date(when), p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const sayDay = (day, locale, options) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);

const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const CARACTERES = ["Normal", "Calme", "Rieur", "Gentil", "Violent"];
// Sa journée : l'heure où ça commence, la pose, le mot court, le mot long.
const JOURNEE = [[7, "cafe", "Café", "Petit café"], [9, "arrosoir", "Jardin", "Il jardine"], [12, "crepe", "Crêpe", "Pause crêpe"], [14, "loupe", "Enquête", "Il enquête"], [16, "glace", "Goûter", "Le goûter"], [18, "guitare", "Concert", "Petit concert"], [20, "livre", "Lecture", "Il bouquine"], [22, "dodo", "Dodo", "Dodo"]];
const OBJETS = [["yoyo", "Yo-yo", "Le yo-yo"], ["arrosoir", "Jardin", "Au jardin"], ["cube", "Cube", "Casse-tête"], ["tambour", "Tambour", "Le tambour"], ["spa", "Spa", "Séance spa"], ["cerceau", "Cerceau", "Le cerceau"], ["piment", "Piment", "Trop épicé"], ["tricot", "Tricot", "Le tricot"], ["peinture", "Peinture", "Il peint"]];
// Ce qu'il dit, dans l'ordre des caractères : normal, calme, rieur, gentil, violent.
const DITS = {
  cafe: ["Encore cinq minutes.", "Une gorgée, puis une idée.", "Je bois, donc je suis réveillé.", "Bien dormi, toi ?", "Café. Noir. Tout de suite."],
  travail: ["Ça avance, promis.", "Une ligne après l’autre.", "J’ai caché une blague dedans.", "Je m’en occupe, repose-toi.", "Ce clavier va souffrir !"],
  attente: ["J’ai une question.", "Quand tu voudras.", "Psst ! Par ici !", "J’ai besoin de toi.", "ALLÔ ?! Une réponse !"],
  crepe: ["Hop, sans les mains !", "Deux degrés de plus.", "Si elle colle au plafond, j’ai rien vu.", "La première est pour toi.", "Saute, j’ai dit !"],
  loupe: ["Il y a un bug par ici.", "Un indice. Puis un autre.", "Trouvé ! Ah non, c’est mon œil.", "On va le trouver ensemble.", "Montre-toi, sale bug !"],
  glace: ["Surtout, ne pas la pencher.", "Fraise. Un choix sérieux.", "Regarde ailleurs, je finis vite.", "Tu en veux un peu ?", "Elle fond ? Pas avant moi !"],
  guitare: ["J’en connais trois. Trois notes.", "Un morceau lent, ce soir.", "Une chanson sur toi ? Trop tard.", "Celle-ci est pour toi.", "PLUS FORT !"],
  livre: ["Chut, le héros arrive.", "Chapitre sept. Passionnant.", "Il n’y a pas d’images, scandale.", "Je te raconterai la fin.", "Meurs, méchant du chapitre trois !"],
  dodo: ["Zzz…", "Repos mérité.", "Zzz… pfff… zzz…", "Fais de beaux rêves.", "Zzz… bagarre… zzz"],
  caresse: ["Encore !", "C’est noté. Merci.", "Hi hi, ça chatouille !", "Moi aussi, je t’aime bien.", "Grrr… bon, encore une."],
  yoyo: ["Il redescend, il remonte.", "Tout est dans le poignet.", "Attention les dents !", "Je t’apprends, si tu veux.", "Reviens ici, toi !"],
  arrosoir: ["Elle me regarde, non ?", "Patience, et un peu d’eau.", "Elle a déjà mordu le facteur.", "Je l’ai appelée comme toi.", "Pousse ! Plus vite !"],
  cube: ["Presque. Depuis mardi.", "Vingt coups suffisent.", "Je décolle les autocollants ?", "Tu m’aides pour le bleu ?", "Je vais le casser, ce cube."],
  tambour: ["Et un, et deux !", "En rythme, s’il vous plaît.", "Les voisins adorent. Enfin, je crois.", "Un roulement pour toi !", "BOUM ! BOUM ! BOUM !"],
  spa: ["Ne pas déranger.", "Dix minutes de silence.", "J’ai mangé un concombre. Pardon.", "Prends soin de toi aussi.", "Je me détends. ET VITE."],
  cerceau: ["Un tour, deux tours…", "Le centre de gravité, tout est là.", "J’ai pas de hanches, et pourtant.", "À toi après !", "Il tombera avant moi !"],
  piment: ["C’était une mauvaise idée.", "Intéressant. Très chaud.", "Qui veut des grillades ?", "N’y goûte pas, surtout !", "JE SUIS UN DRAGON !"],
  tricot: ["Une écharpe. Ou un filet.", "Une maille à l’endroit.", "C’est un pull pour un serpent.", "Il sera à ta taille.", "Ces aiguilles sont des armes."],
  peinture: ["C’est moi. En mieux.", "Étude en rouge et jaune.", "Ça vaut au moins deux biscuits.", "Je te le mets sur le frigo ?", "De l’art, et de la colère !"],
};
const REFUS = ["Doucement !", "Pas si vite !", "Patience…"];   // ce qu'il dit quand on insiste
const MERCI = ["Merci !", "Merci.", "Hi hi !", "Câlin !", "Grrr !"];
const P = (light, dark) => ({ light, dark });
const INK = P("#14203A", "#F1F5FB"), GRAY = P("#14203AC4", "#F1F5FBC4"), PALE = "#F1F5FB";
// Le ciel suit l'heure : matin, jour, soir, nuit. Puis le sol.
const CIELS = { matin: [P("#FFF0C4", "#4A3A22"), P("#8CCB8F", "#1F4A38")], jour: [P("#BFE3F7", "#1C4260"), P("#8CCB8F", "#1F4A38")], soir: [P("#DCCBF5", "#3E2D5C"), P("#86BE95", "#1C4033")], nuit: ["#16223F", "#1E3B38"] };
const MIN = 60000, CALIN_MS = MIN;           // le temps qu'il savoure un câlin
const REPOS_CALIN = 3 * MIN, REPOS_OBJET = 5 * MIN;   // entre deux câlins, et le temps qu'il garde un objet
const SILENCE = 90 * MIN, FETE = 45 * MIN;   // sans nouvelles, l'ordinateur est éteint ; et le temps qu'on annonce que c'est fini

const heureDe = ctx => { const [h, m] = formatOf("en-GB", { timeZone: ctx.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ctx.now)).split(":"); return Number(h) + Number(m) / 60; };
const rangDe = h => (JOURNEE.findLastIndex(([debut]) => h >= debut) + JOURNEE.length) % JOURNEE.length;
const caractereDe = ctx => Math.max(0, CARACTERES.indexOf(settingsOf(ctx).option));
const quandDe = (ctx, ms) => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: ctx.timeZone }).format(new Date(ms));
const dureeDe = min => min < 60 ? Math.max(1, min) + " min" : Math.floor(min / 60) + " h " + String(min % 60).padStart(2, "0");
/** Ce que le mod a dit, tant que c'est encore vrai. */
const suiviDe = ({ state: { suivi: d }, now }) => {
  const vif = !!d && now - d.at < SILENCE;
  return { etat: vif && d.etat !== "repos" ? d.etat : d && d.fini && now - d.fini < FETE ? "fini" : "repos", depuis: d?.depuis ?? 0, fini: d?.fini ?? 0, duree: d?.duree ?? 0, petits: vif ? d.petits : [], couleur: d?.couleur ?? "" };
};
const VRAI = { travail: ["travail", "Au boulot", "Il travaille"], attente: ["attente", "Il t’attend", "Il t’attend"], fini: ["fini", "C’est fini", "C’est fini !"] };
/** Ce qu'il fait maintenant : savourer un câlin, jouer avec un objet, travailler pour de vrai, ou vivre sa journée. */
const actuel = ctx => {
  const { state: s, now } = ctx, h = heureDe(ctx), rang = rangDe(h), c = caractereDe(ctx), d = suiviDe(ctx), vrai = VRAI[d.etat];
  const moment = h >= 22 || h < 7 ? "nuit" : h < 9 ? "matin" : h < 18 ? "jour" : "soir", refuse = now - s.refusA < CALIN_MS, joue = refuse ? null : now - s.calinA < CALIN_MS ? ["caresse", MERCI[c], MERCI[c]] : s.objet >= 0 && now - s.objetA < REPOS_OBJET ? OBJETS[s.objet] : null;
  const [pose, ...noms] = joue ?? vrai ?? JOURNEE[rang].slice(1), [court, long] = refuse ? [REFUS[s.refus], REFUS[s.refus]] : noms, autre = joue || refuse, n = d.petits.filter(p => p.etat === "travail").length, quand = ms => quandDe(ctx, ms);
  // La ligne des faits : elle reste là quand il joue au milieu du travail.
  const fait = d.etat === "travail" ? (autre ? "Boulot depuis " : "Depuis ") + quand(d.depuis) : d.etat === "attente" ? (autre ? "Attend depuis " : "Depuis ") + quand(d.depuis) : d.etat === "fini" ? (autre ? "Fini à " + quand(d.fini) : "À " + quand(d.fini) + ", en " + dureeDe(d.duree)) : n > 0 ? n + (n > 1 ? " bébés au travail" : " bébé au travail") : "";
  return { pose, court, long, rang, c, moment, fait, ...d, dit: joue || d.etat !== "fini" ? DITS[pose][c] : "", bavarde: !autre && !!vrai && d.etat !== "fini" };
};
/** Un dessin du mod, en un seul Dots. La première couleur est celle de sa peau. */
const claude = (pose, c, cote, peau) => {
  const [columns, tout] = POSES[pose], vues = tout.split("|"), data = [];
  for (const [, l, n] of (vues[c] ?? vues[0]).matchAll(/(\D)(\d*)/g)) { const teinte = l === "." ? null : l === "a" && peau ? peau : "#" + TEINTES[LETTRES.indexOf(l)]; for (let i = Number(n || 1); i > 0; i--) data.push(teinte); }
  return Dots({ data, columns, gap: 0, shape: "square", empty: "clear", width: columns * cote, height: (data.length / columns) * cote, accentable: true });
};
/** Trop tôt : rien n'est compté, il le dit seulement. */
const refuser = ({ state: s, now }) => { s.refus = (s.refus + 1) % REFUS.length; s.refusA = now; };
const bebe = (p, cote) => claude(p.etat === "attente" ? "bAttente" : p.etat === "souci" ? "bSouci" : "bTravail", 0, cote, p.couleur);

widget = {
  layout: 2,
  settings: { option: { title: "Caractère", type: "list", choices: CARACTERES, default: "Normal" } },
  initialState: { objet: -1, objetA: 0, calinA: 0, calins: {}, suivi: null, refus: 0, refusA: 0 },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), ms = v => (typeof v === "string" && Date.parse(v)) || 0, n = v => (Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0), teinte = v => (/^#[0-9a-f]{6}$/i.test(v) ? v : ""), parmi = (v, mots) => (mots.includes(v) ? v : mots[0]);
    ctx.state.suivi = !d || !ms(d.at) ? null : { at: ms(d.at), etat: parmi(d.etat, ["repos", "travail", "attente"]), depuis: ms(d.depuis), fini: ms(d.fini), duree: n(d.dureeMin), jour: String(d.jour ?? "").slice(0, 10), jourMin: n(d.jourMin), couleur: teinte(d.couleur), petits: (Array.isArray(d.petits) ? d.petits : []).slice(0, 5).map(p => ({ etat: parmi(p?.etat, ["travail", "attente", "souci"]), couleur: teinte(p?.couleur) })) };
  },
  timeline(ctx) {
    const s = ctx.state, d = new Date(ctx.now), h = d.getHours(), rang = rangDe(h + d.getMinutes() / 60), nuit = h < 7 ? -1 : 0;
    const suite = Array.from({ length: 5 }, (_, i) => { const k = rang + 1 + i; return new Date(d.getFullYear(), d.getMonth(), d.getDate() + nuit + Math.floor(k / 8), JOURNEE[k % 8][0]).getTime() + 1000; }), minuits = [1].map(n => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime() + 1000);
    const faits = s.suivi ? [s.suivi.at + SILENCE + 1000, s.suivi.fini + FETE + 1000] : [];
    return [s.refusA + CALIN_MS + 1000, s.calinA + CALIN_MS + 1000, s.calinA + REPOS_CALIN + 1000, s.objetA + REPOS_OBJET + 1000, ...faits, ...suite, ...minuits].filter(at => at > ctx.now).sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  actions: {
    calin(ctx) { const s = ctx.state, jour = dayOf(ctx.now, ctx.timeZone); if (ctx.now - s.calinA < REPOS_CALIN) return refuser(ctx); s.calinA = ctx.now; s.refusA = 0; s.calins = Object.fromEntries([...Object.entries(s.calins), [jour, (s.calins[jour] ?? 0) + 1]].filter(([j]) => jour - j < 7)); },
    surprise(ctx) { const s = ctx.state; if (ctx.now - s.objetA < REPOS_OBJET) return refuser(ctx); s.refusA = 0; s.objet = s.objet < 0 ? dayOf(ctx.now, ctx.timeZone) % OBJETS.length : (s.objet + 1) % OBJETS.length; s.objetA = ctx.now; s.calinA = 0; },
  },
  render(ctx) {
    const { width: W, height: H, family: f } = ctx, v = actuel(ctx), nuit = v.moment === "nuit", [ciel, sol] = CIELS[v.moment], encre = nuit ? PALE : INK, gris = nuit ? "#F1F5FBC4" : GRAY, jour = dayOf(ctx.now, ctx.timeZone);
    const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: encre, lineLimit: 1, ...o }), heure = at => formatOf(ctx.locale, { hour: "numeric", minute: "2-digit", hour12: ctx.units.hours === 12, timeZone: "UTC" }).format(new Date(at * 3600000));
    const astre = d => Circle({ fill: nuit ? "#F7E3A1" : "#FFC53D", width: d, height: d });
    const s = ctx.state, poseL = POSES[v.pose][0], lui = cote => claude(v.pose, v.c, cote, v.couleur);
    const bot = (cote, width, height, disque = 0) => Button({ action: "calin", style: "plain", label: "Faire un câlin à Claude", width, height }, ZStack({ width, height, align: "bottom" }, disque && v.pose !== "attente" ? VStack({ width, height, align: "leading", padding: { top: 10, leading: 12 }, spacing: 0 }, astre(disque), Spacer({ minLength: 0 })) : null, VStack({ width, height, spacing: 0 }, Spacer({ minLength: 0 }), lui(cote))));
    /** Un bouton qui se repose compte les minutes à la place de son nom. */
    const nomme = (nom, fin, couleur) => fin > ctx.now ? Text({ timerInterval: [ctx.now, fin], countsDown: true }, { font: 15, weight: "semibold", color: couleur, monospacedDigit: true, lineLimit: 1, width: 40, textAlign: "center" }) : t(nom, 15, "semibold", { color: couleur });
    const finO = s.objet >= 0 ? s.objetA + REPOS_OBJET : 0, finC = s.calinA + REPOS_CALIN;
    const pale = fin => (fin > ctx.now ? { color: encre, opacity: 0.16 } : encre), surPale = fin => (fin > ctx.now ? encre : sol);
    const plein = o => Button({ action: "surprise", style: "plain" }, HStack({ spacing: 6, clip: "capsule", background: pale(finO), height: 40, padding: { leading: 14, trailing: 18 }, ...o }, Icon("gift", { font: 17, weight: "semibold", color: surPale(finO) }), nomme("Surprise", finO, surPale(finO))));
    const discret = o => Button({ action: "calin", style: "plain" }, HStack({ spacing: 6, clip: "capsule", border: { color: { color: encre, opacity: 0.3 }, width: 1 }, height: 40, padding: { leading: 14, trailing: 18 }, ...o }, Icon("heart", { font: 17, weight: "semibold", color: encre }), nomme("Câlin", finC, encre)));
    const terre = (height, o, ...kids) => VStack({ width: W, height, background: sol, spacing: 0, ...o }, kids);
    const racine = { fullBleed: true, padding: 0, spacing: 0, maxWidth: "infinity", maxHeight: "infinity", containerBackground: { linear: [ciel, ciel] }, tint: encre, color: encre, design: "rounded" };
    const bebes = (liste, cote) => liste.map(p => bebe(p, cote)), texte = (mot, lignes) => t(mot, 15, "regular", lignes > 1 ? { lineLimit: lignes, lineGap: 2 } : { minScale: 0.8 });
    const mots = (font, ...lignes) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity", frameAlign: "leading" }, t(v.long, font, "bold", { minScale: 0.85 }), ...lignes);
    /** Un ciel, ses mots en haut, Claude debout sur le sol, et ses bébés de chaque côté. */
    const scene = (width, height, cote) => { const aCote = v.petits.length > 0, l = 52 * cote, bord = (width - l) / 2, k = Math.min(3, (bord - 4) / 34), cotes = [1, 0].map(r => bebes(v.petits.slice(0, 4).filter((_, i) => i % 2 === r), k));
      return ZStack({ width, height, align: "bottom" }, VStack({ width, height, padding: { top: 20, horizontal: 20 }, spacing: 0 }, HStack({ align: "top", spacing: 8 }, mots(28, texte(v.fait || v.dit, 1), v.bavarde ? texte(v.dit, 1) : null), astre(28)), Spacer({ minLength: 0 })),
        VStack({ height: height + 3, spacing: 0, offset: { y: 3 } }, Spacer({ minLength: 0 }), HStack({ width, align: "bottom", spacing: 0 }, aCote ? HStack({ width: bord, align: "bottom", spacing: 0 }, cotes[0]) : null, bot(cote, l, 36 * cote), aCote ? HStack({ width: bord, align: "bottom", spacing: 0 }, cotes[1]) : null))); };
    // D'abord les chiffres du jour, s'il y en a ; puis la suite de sa journée.
    const jourMin = s.suivi && dayOf(s.suivi.at, ctx.timeZone) === jour ? s.suivi.jourMin : 0, nb = e => v.petits.filter(p => p.etat === e).length, [actifs, perdus, casses] = ["travail", "attente", "souci"].map(nb);
    const etats = [actifs ? actifs + " au travail" : "", perdus + casses > 1 && perdus ? perdus + casses + " à voir" : perdus ? "1 t’attend" : casses ? casses + " en panne" : ""].filter(Boolean).join(", ");
    const chiffres = [...(jourMin ? [["Aujourd’hui", dureeDe(jourMin) + " de travail"]] : []), ...(v.petits.length ? [["Bébés", etats]] : [])];
    const suite = (n, height) => VStack({ spacing: 0, maxWidth: "infinity" }, [...chiffres, ...daysFrom(v.rang + 1, n).map(k => JOURNEE[k % 8]).map(([h, , , nom]) => [heure(h), nom])].slice(0, n).map(([quand, nom]) => HStack({ height, spacing: 12 }, t(quand, 15, "regular", { color: gris, width: 88, frameAlign: "leading", monospacedDigit: true }), t(nom, 15, "semibold", { maxWidth: "infinity", frameAlign: "leading" }))));
    const boutons = HStack({ spacing: 8 }, plein({ maxWidth: "infinity" }), discret({ maxWidth: "infinity" }));
    const semaine = () => { const jours = daysFrom(jour - 6, 7), n = j => ctx.state.calins[j] ?? 0, haut = Math.max(3, ...jours.map(n));
      return VStack({ spacing: 8, maxWidth: "infinity" }, HStack(t("Câlins", 15, "semibold"), Spacer(), t(n(jour) + " aujourd’hui", 15, "regular", { color: gris, contentTransition: "numericText" })),
        HStack({ align: "bottom", spacing: 0, label: "Les câlins des sept derniers jours" }, jours.map(j => VStack({ spacing: 4, maxWidth: "infinity" }, VStack({ height: 28, spacing: 0 }, Spacer({ minLength: 0 }), Capsule({ fill: n(j) > 0 || j === jour ? encre : { color: encre, opacity: 0.25 }, width: 10, height: Math.max(10, (n(j) / haut) * 28) })), t(sayDay(j, ctx.locale, { weekday: "narrow" }), 13, j === jour ? "bold" : "regular", { color: j === jour ? encre : gris})))));
    };
    if (f === "small") {
      const k = v.petits.length || v.pose === "fini" ? 2 : 7 / 3, place = Math.min(2, Math.floor((W - 12 - poseL * k) / 31)), reste = v.petits.length - place;
      return VStack(racine,
        ZStack({ width: W, height: H - 56, align: "bottom" }, VStack({ width: W, height: H - 56, align: "leading", padding: { top: 15, horizontal: 20 }, spacing: 0 }, t(v.court, 17, "bold"), Spacer({ minLength: 0 })),
          VStack({ width: W, height: H - 53, spacing: 0, offset: { y: 3 } }, Spacer({ minLength: 0 }), HStack({ width: W, align: "bottom", spacing: 2 }, lui(k), v.petits.length && place > 0 ? VStack({ spacing: 2 }, reste > 0 ? t("+" + reste, 13, "semibold") : null, HStack({ align: "bottom", spacing: 2 }, bebes(v.petits.slice(0, place), 1.7))) : null))),
        terre(56, { padding: { horizontal: 16, bottom: 16, top: 8 } }, HStack({ spacing: 8, height: 32 }, Button({ action: "surprise", style: "plain" }, HStack({ background: pale(finO), clip: "capsule", height: 32, maxWidth: "infinity" }, nomme("Surprise", finO, surPale(finO)))), Button({ action: "calin", style: "plain" }, Icon("heart", { label: finC > ctx.now ? "Câlin au repos" : "Faire un câlin", style: finC > ctx.now ? "fill" : "bold", font: 17, weight: "semibold", color: encre, width: 32, height: 32, clip: "circle", border: { color: { color: encre, opacity: 0.3 }, width: 1 } })))));
    }
    if (f === "medium") return VStack(racine,
      HStack({ width: W, height: H - 60, spacing: 8, align: "top" }, VStack({ width: 152, height: H - 57, padding: { leading: 8 }, spacing: 0 }, Spacer({ minLength: 0 }), bot(8 / 3, 144, H - 70, 18)),
        VStack({ padding: { top: 20, trailing: 20 }, height: H - 57, maxWidth: "infinity", spacing: 0, align: "leading" }, v.fait ? mots(20, texte(v.fait, 1), !v.petits.length && jourMin ? texte("Aujourd’hui : " + dureeDe(jourMin), 1) : null) : mots(20, texte(v.dit, v.petits.length ? 1 : 2)), Spacer({ minLength: 0 }), v.petits.length ? HStack({ align: "bottom", spacing: 4 }, bebes(v.petits.slice(0, 4), 1.9)) : null)),
      terre(60, { padding: { leading: 20, trailing: 16, bottom: 16, top: 8 } }, HStack({ spacing: 8 }, Spacer({ minLength: 0 }), discret({ height: 36, width: 100, padding: 0 }), plein({ height: 36, width: 122, padding: 0 }))));
    if (f === "large") return VStack(racine, scene(W, 196, 3), terre(H - 196, { padding: { horizontal: 20, top: 12, bottom: 16 } }, suite(3, (H - 196 - 78) / 3), Spacer({ minLength: 0 }), HStack({ margin: { horizontal: -4 } }, boutons)));
    if (f === "extraWide") return HStack(racine, VStack({ spacing: 0, width: W / 2, height: H }, scene(W / 2, H - 76, 4), VStack({ width: W / 2, height: 76, background: sol, padding: { horizontal: 16, top: 16, bottom: 20 } }, boutons)),
      VStack({ width: W / 2, height: H, background: sol, padding: 20, spacing: 0 }, suite(7, 32), Spacer({ minLength: 0 }), semaine()));
    return VStack(racine, scene(W, 232, 4), terre(H - 232, { padding: { horizontal: 20, top: 12, bottom: 16 } }, suite(5, 30), Spacer({ minLength: 0 }), semaine(), Spacer({ minLength: 0 }), HStack({ margin: { horizontal: -4 } }, boutons)));
  },
  extraWide: ctx => widget.render(ctx),
};

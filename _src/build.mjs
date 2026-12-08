// Génère le site statique AAMO dans ../site à partir de refs.json et des fonds de carte.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(here, '../site');
const raw = JSON.parse(fs.readFileSync(path.join(here, 'refs.json'), 'utf8'));
const MAP = JSON.parse(fs.readFileSync(path.join(here, 'geo/map.json'), 'utf8'));
const COORDS = (await import('./geo/coords.mjs')).default;

const VER = Date.now().toString(36);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CATS = {
  pil: { slug: 'operations-d-amenagement', label: 'Pilotage et coordination', short: 'pilotage' },
  som: { slug: 'equipement-et-immobilier', label: 'Stratégie opérationnelle et montage', short: 'stratégie' },
  con: { slug: 'conduite-de-projet-et-accompagnement-operationnel', label: 'Conduite de projet et accompagnement opérationnel', short: 'conduite' },
  for: { slug: 'formation', label: 'Formation', short: 'formation' },
};
const ORDER = ['pil', 'som', 'con', 'for'];
const bySlug = Object.fromEntries(Object.entries(CATS).map(([k, v]) => [v.slug, k]));

// Normalise les références
const REFS = {};
const LIST = { pil: [], som: [], con: [], for: [] };
for (const [slug, v] of Object.entries(raw)) {
  const cat = bySlug[slug];
  for (const r of v.refs) {
    const yrs = (r.annee.match(/\d{4}/g) || []).map(Number);
    const c = COORDS[r.id];
    const o = {
      id: r.id, cat, annee: r.annee.replace(/\s*[–-]\s*/g, ' – ').trim(), start: Math.min(...yrs), end: Math.max(...yrs),
      objet: r.objet.replace(/\s*\[concours\].*$/, ' [concours]').trim(),
      client: r.client.trim(), mission: r.mission.trim(), description: r.description.trim(), credit: r.credit.replace(/^©\s*/, '').trim(),
      note: (r.note || '').trim(), lieu: c ? c[2] : (r.id === 'som-37' ? 'Le Port, La Réunion' : 'Mission nationale'),
      w: r.size ? r.size[0] : 1000, h: r.size ? r.size[1] : 600,
    };
    if (o.id === 'som-05' && !o.client) o.client = 'TRAPPES';
    REFS[o.id] = o; LIST[cat].push(o);
  }
}
const N = { pil: LIST.pil.length, som: LIST.som.length, con: LIST.con.length, for: LIST.for.length };
const NMISSIONS = N.pil + N.som + N.con;
const LOGOS = new Set(['som-36', 'for-01', 'for-02', 'for-03', 'for-04', 'for-05']);
const minYear = Math.min(...Object.values(REFS).filter(r => r.cat !== 'for').map(r => r.start));

// Données pour le script
fs.mkdirSync(path.join(SITE, 'js'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'js/refs.js'), 'window.AAMO_REFS=' + JSON.stringify(Object.fromEntries(Object.values(REFS).map(r => [r.id, { cat: r.cat, annee: r.annee, objet: r.objet, client: r.client, mission: r.mission, lieu: r.lieu }]))) + ';window.AAMO_CATS=' + JSON.stringify(Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, { slug: v.slug, short: v.short }]))) + ';');

// ---------- Gabarit ----------
const NAV = [['votre-agence', 'Votre agence'], ['nos-prestations', 'Nos prestations'], ['nos-references', 'Nos références'], ['contact', 'Contact']];
const refHref = (root, r) => `${root}nos-references/${CATS[r.cat].slug}/index.html#${r.id}`;
const img = (root, r, attrs = '') => `<img src="${root}img/refs/${r.id}.jpg" width="${r.w}" height="${r.h}" alt="${esc(r.objet)}" ${attrs}>`;
const arrowSvg = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 36 36 12M16 12h20v20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="square"/></svg>`;

function page({ file, title, desc, current, body, reach = true }) {
  const depth = file.split('/').length - 1;
  const root = '../'.repeat(depth);
  const nav = NAV.map(([s, l]) => `<a href="${root}${s}/index.html"${current === s ? ' aria-current="page"' : ''}>${l}</a>`).join('');
  const html = `<!DOCTYPE html>
<html lang="fr" data-root="${root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=Work+Sans:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}css/aamo.css?v=${VER}">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <a class="wordmark" href="${root}index.html" aria-label="AAMO, accueil"><b>A</b>amo</a>
  <button class="menu-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="nav" id="nav" aria-label="Navigation principale">${nav}<a class="btn" href="mailto:contact@aamo.fr">Nous écrire</a></nav>
</header>
<main id="contenu">
${body(root)}
${reach ? reachSection(root) : ''}
</main>
${footer(root)}
<script src="${root}js/refs.js?v=${VER}"></script>
<script src="${root}js/aamo.js?v=${VER}"></script>
</body>
</html>
`;
  const out = path.join(SITE, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('écrit', file);
}

function footer(root) {
  return `<footer class="foot">
  <div class="t-statement"><p>Agence d’Assistance à Maîtrise d’Ouvrage, à Lyon et à Paris.</p><p class="legal small">© 2026 AAMO</p></div>
  <nav class="t-nav" aria-label="Pied de page"><ul>
    <li><a href="${root}index.html">Accueil</a></li>${NAV.map(([s, l]) => `<li><a href="${root}${s}/index.html">${l}</a></li>`).join('')}
    <li><a href="https://www.linkedin.com/company/aamo-agence-d%27assistance-%C3%A0-ma%C3%AEtrise-d%27ouvrage/" rel="noopener">LinkedIn</a></li></ul></nav>
  <div class="t-time small"><p><b>Lyon</b><br>La Cordée, 61 cours de la Liberté, 69003</p><p>Il est <span class="num" data-time>9 h</span> à Lyon.</p></div>
  <div class="t-mail"><p class="small muted">Écrire à l’agence</p><a class="mail link" href="mailto:contact@aamo.fr">contact@aamo.fr</a></div>
  <div class="t-word" aria-hidden="true"><span><b>A</b>amo</span></div>
  <a class="t-go" href="${root}contact/index.html"><span>Un projet à piloter ?</span>${arrowSvg}</a>
  <p class="credits small">Photographies des références : © leurs auteurs, crédités sur chaque fiche. Plan scénographique de Lyon vers 1550, domaine public, via Wikimedia Commons. Fonds de carte : france-geojson d’après IGN Admin Express (Licence Ouverte) et world.geo.json.</p>
</footer>`;
}

const STRIP = ['pil-14', 'som-21', 'con-09', 'pil-02', 'som-33', 'con-15', 'pil-24', 'som-30', 'con-11', 'pil-11', 'som-13', 'som-31', 'pil-29', 'con-03', 'som-24', 'pil-04'];
function reachSection(root) {
  const imgs = STRIP.map(id => `<img src="${root}img/refs/${id}.jpg" alt="" width="${REFS[id].w}" height="${REFS[id].h}" decoding="async">`).join('');
  return `<section class="reach" aria-labelledby="reach-h">
  <div class="strip">${imgs}${imgs}</div>
  <div class="wrap"><div class="grid">
    <h2 class="head" id="reach-h">Parlons de votre projet</h2>
    <p class="sub">Une opération à monter, un NPNRU à coordonner, une équipe projet à renforcer : décrivez-le en une ligne, ou écrivez à <a href="mailto:contact@aamo.fr">contact@aamo.fr</a>.</p>
    <form class="composer" data-mailto action="mailto:contact@aamo.fr" method="post" enctype="text/plain">
      <label><span class="lab">Votre nom</span><input name="nom" autocomplete="name" placeholder="Prénom Nom"></label>
      <label><span class="lab">Votre projet, en une ligne</span><input name="sujet" placeholder="Ex. : OPC urbain d’un quartier NPNRU"></label>
      <button type="submit">Écrire à AAMO <span class="arrow" aria-hidden="true">→</span></button>
    </form>
    <p class="fine small">Le bouton ouvre votre messagerie avec le message prêt à envoyer.</p>
  </div></div>
</section>`;
}

// ---------- Carte ----------
function proj(bbox, W) { const [x0, y0, x1, y1] = bbox, k = Math.cos(((y0 + y1) / 2) * Math.PI / 180), s = W / ((x1 - x0) * k); return ([lon, lat]) => [+((lon - x0) * k * s).toFixed(1), +((y1 - lat) * s).toFixed(1)]; }
const pFR = proj([-5.3, 41.3, 9.7, 51.2], 1000), pAU = proj([2.0, 44.05, 7.25, 46.65], 1000);
function centroid(d) { const n = d.match(/-?\d+(\.\d+)?/g).map(Number); let x = 0, y = 0, c = 0, minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9; for (let i = 0; i < n.length; i += 2) { minx = Math.min(minx, n[i]); maxx = Math.max(maxx, n[i]); miny = Math.min(miny, n[i + 1]); maxy = Math.max(maxy, n[i + 1]); } return [(minx + maxx) / 2, (miny + maxy) / 2]; }
const DEP_NUDGE = { '69': [-8, -40], '01': [10, -10], '74': [20, 10], '38': [0, 30], '42': [-10, 0], '73': [10, 20], '63': [0, -30], '43': [0, 10], '26': [10, 20], '07': [-10, 20] };

function dots(root, pts, r, rh) {
  return ['som', 'con', 'pil'].flatMap(cat => LIST[cat].filter(x => pts[x.id]).map(x => {
    const [cx, cy] = pts[x.id];
    return `<a class="pt pt--${cat}" data-ref="${x.id}" data-cat="${cat}" href="${refHref(root, x)}" style="--rh:${rh}px" aria-label="${esc(x.objet)}, ${esc(x.lieu)}, ${esc(x.annee)}"><circle cx="${cx}" cy="${cy}" r="${r}"/></a>`;
  })).join('');
}
function label(p, lonlat, text, dx = 12, dy = 5, cls = 'lbl') { const [x, y] = p(lonlat); return `<text class="${cls}" x="${x + dx}" y="${y + dy}">${text}</text>`; }

function atlas(root, { headingTag = 'h2', first = 'pil-01' } = {}) {
  const F = MAP.france, A = MAP.aura;
  const fr = `<svg viewBox="-10 -10 1020 ${F.h + 20}" role="img" aria-labelledby="fr-t"><title id="fr-t">Carte de France des missions d’AAMO</title>
    <g class="land">${F.regions.map(g => `<path class="${g.n === 'Auvergne-Rhône-Alpes' ? 'aura' : ''}" d="${g.d}"/>`).join('')}</g><path class="che" d="${F.che}"/>
    ${label(pFR, [2.35, 48.86], 'Paris', -64, -12)}${label(pFR, [4.84, 45.76], 'Lyon', -50, 4)}${label(pFR, [6.14, 46.2], 'Genève', 14, -10)}${label(pFR, [4.36, 43.84], 'Nîmes', -60, 22)}${label(pFR, [-0.57, 44.84], 'Bordeaux', 14, 5)}
    ${dots(root, F.pts, 7, 10)}</svg>`;
  const au = `<svg viewBox="0 0 1000 ${A.h}" role="img" aria-labelledby="au-t"><title id="au-t">Auvergne-Rhône-Alpes et Genève</title>
    <g class="other">${A.others.map(d => `<path d="${d}"/>`).join('')}</g><path class="che" d="${A.che}"/>
    <g class="land">${A.deps.map(g => `<path d="${g.d}"/>`).join('')}</g>
    ${A.deps.map(g => { const [x, y] = centroid(g.d); const n = DEP_NUDGE[g.c] || [0, 0]; return `<text class="lbl" x="${(x + n[0]).toFixed(0)}" y="${(y + n[1]).toFixed(0)}" text-anchor="middle">${esc(g.n)}</text>`; }).join('')}
    ${label(pAU, [4.84, 45.76], 'Lyon', -66, 6, 'lbl-big')}${label(pAU, [5.72, 45.19], 'Grenoble', 16, 30, 'lbl-big')}${label(pAU, [6.14, 46.2], 'Genève', 22, -16, 'lbl-big')}${label(pAU, [3.08, 45.78], 'Clermont-Ferrand', -90, 48, 'lbl-big')}
    ${dots(root, A.pts, 10, 15)}</svg>`;
  const filters = ['pil', 'som', 'con'].map(c => `<button class="filter" type="button" data-cat="${c}" aria-pressed="true" style="--c:var(--${c})"><span class="sw"></span>${CATS[c].label}<span class="count num">${N[c]}</span></button>`).join('');
  const f = REFS[first];
  return `<section class="atlas" id="carte" aria-labelledby="atlas-h" data-first="${first}">
  <div class="wrap grid">
    <div class="atlas-head" data-reveal><${headingTag} class="head" id="atlas-h"><span class="num" data-total>${NMISSIONS}</span> missions sur la carte</${headingTag}>
      <p>Chaque point est une mission, de Lille à Marseille et de Brest à Genève, avec la région Auvergne-Rhône-Alpes au premier plan. Pointez-en un pour lire la mission ; filtrez par métier.</p></div>
    <div class="atlas-filters" role="group" aria-label="Filtrer les missions par métier">${filters}</div>
    <div class="atlas-maps">
      <figure class="map">${fr}<figcaption class="small">France. La région Auvergne-Rhône-Alpes est en ton plus soutenu.</figcaption></figure>
      <div class="atlas-side">
        <figure class="map">${au}<figcaption class="small">Auvergne-Rhône-Alpes et le Grand Genève, où se concentre l’essentiel de nos missions.</figcaption></figure>
        <div class="detail" aria-live="polite" style="--c:var(--${f.cat})">${img(root, f, 'loading="lazy"')}<div class="meta"><p class="years"><span class="sw"></span><span class="num">${esc(f.annee)}</span> · ${esc(f.lieu)}</p><p class="dt">${esc(f.objet)}</p><p class="client">${esc(f.client)}</p><p class="mission">${esc(f.mission)}</p><a class="link" href="${refHref(root, f)}">Lire la fiche <span class="arrow">→</span></a></div></div>
      </div>
    </div>
    <p class="atlas-note small">Hors carte : la résorption de l’habitat insalubre de la Rivière des Galets au Port (La Réunion), l’accompagnement de projets Action Cœur de Ville pour la Banque des Territoires et l’ingénierie Petites Villes de Demain pour la Caisse des Dépôts, menés à l’échelle nationale.</p>
  </div>
</section>`;
}

// ---------- Planche-contact ----------
function frames(root, list, h = 120) {
  return `<ul class="frames" style="--fh:${h}px">${list.filter(r => !LOGOS.has(r.id)).map((r, k) => `<li style="--k:${k}"><a href="${refHref(root, r)}" data-ref="${r.id}">${img(root, r, `style="--ratio:${r.w}/${r.h}" loading="lazy"`)}</a></li>`).join('')}</ul>`;
}

// ---------- Accueil ----------
const RING = ['pil-09', 'som-21', 'con-11', 'pil-14', 'som-30', 'con-09', 'pil-02', 'som-33', 'pil-24', 'con-15', 'som-13', 'pil-29', 'som-18', 'con-12', 'pil-11', 'som-31', 'pil-04', 'som-03', 'con-16', 'pil-32'];
function ring(root) {
  return RING.map((id, k) => {
    const r = REFS[id], t = (-90 + k * 18) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    let a = Math.atan2(0.53 * c, -1 * s) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180; a = Math.max(-30, Math.min(30, a));
    const w = Math.round(150 - 50 * Math.max(0, -s)), ratio = k % 2 ? '3 / 4' : '4 / 3';
    const wide = Math.abs(s) < 0.8 ? ' class="wide-only"' : '';
    return `<li${wide} style="--c:${c.toFixed(3)};--s:${s.toFixed(3)};--a:${a.toFixed(1)}deg;--w:${ratio === '3 / 4' ? Math.round(w * 0.78) : w}px;--ratio:${ratio};--z:${Math.round(20 + s * 10)};--k:${k}"><a href="${refHref(root, r)}" data-ref="${id}">${img(root, r, k < 6 ? '' : 'loading="lazy"').replace(`alt="${esc(r.objet)}"`, `alt="${esc(r.objet)}, ${esc(r.annee)}"`)}</a></li>`;
  }).join('');
}

const TRADES = {
  pil: [
    ['OPC urbain', 'Ordonnancement, pilotage et coordination des projets de renouvellement urbain : Mureaux, Limay, Saint-Denis, Épinay-sur-Seine, Chambéry, Oyonnax, Villeurbanne.'],
    ['OPCIC', 'Ordonnancement, pilotage et coordination inter-chantiers, quand les opérations s’imbriquent : centre-ville de Saint-Denis, espaces publics de Pissevin à Nîmes, Métropole de Lyon.'],
    ['Coordination de plans de sauvegarde', 'Suivi et contrôle des plans de sauvegarde de copropriétés dégradées : Corot, Saint-André, les Cévennes, la Galerie Wagner, le parc Saint-Roch.'],
    ['Planification opérationnelle', 'Coordinateur et planificateur opérationnel du quartier des Acacias à Genève, plannings partagés de la ZAC Saint-Jean et du Vallon des hôpitaux.'],
    ['Procédures réglementaires', 'Identifier, structurer et ordonnancer les procédures françaises et suisses du Future Circular Collider du CERN.'],
    ['Management d’accord-cadre', 'Cadrage, structuration et pilotage des projets d’espaces publics et d’infrastructures de la Métropole de Lyon, avec SCE.'],
    ['Plans d’actions Petites Villes de Demain', 'Pour la Caisse des Dépôts, ajuster les actions des communes bénéficiaires à leurs nouvelles priorités.'],
  ],
  som: [
    ['Montage opérationnel', 'Choisir l’outil juste, ZAC, concession, consultation d’opérateurs, et le mettre en œuvre : Bordeaux Lac, Charial, Grenoble, Montbrison, Avignon.'],
    ['Montage financier', 'Bilans d’aménagement et plans de financement qui tiennent : Villeneuve-de-Berg, Bron, Épône, Bourg-Saint-Maurice.'],
    ['Études programmatiques et urbaines', 'Définir ce que le site peut accueillir avant de dessiner : Métropole Européenne de Lille, Trappes, Vizille.'],
    ['Reconversion de friches', 'Portefeuilles de friches en stratégie ZAN : onze sites entre Isère, Drôme et Ardèche, les thermes Henry à Châtel-Guyon.'],
    ['Revitalisation de centres-bourgs', 'Opérations de Revitalisation du Territoire et Action Cœur de Ville : La Côte-Saint-André, Sennecey-le-Grand, Craponne-sur-Arzon.'],
    ['Plans guides', 'Fixer un cap à long terme, comme le plan guide horizon 2040 de la ZAE Euro 2000 à Nîmes.'],
    ['Programmation foncière', 'Élaboration du programme pluriannuel d’intervention 2019 – 2023 de l’EPF SMAF d’Auvergne.'],
  ],
  con: [
    ['Chef de projet externalisé', 'Prendre en main le projet pour le maître d’ouvrage, comme pour la réhabilitation de l’Académie OL en centre d’entraînement.'],
    ['Conduite d’opération', 'Piloter études et réalisation jusqu’à la livraison : espaces publics de l’îlot Regensburg, projet urbain des Alpins, friche de Courcy.'],
    ['Choix de l’aménageur', 'Préparer et conduire la désignation de l’aménageur et la procédure de ZAC : Château Rouge à Annemasse, les Petits Ruisseaux.'],
    ['Grands équipements', 'Planification générale et procédures environnementales de l’Arena de l’Olympique Lyonnais et du nouveau stade de Brest.'],
    ['Concours de maîtrise d’œuvre', 'Accompagner la ville dans la procédure de concours, comme pour les espaces publics du quartier de la Plaine à Oyonnax.'],
    ['Bilans d’aménagement', 'Évaluer l’équilibre d’une opération, comme pour le site Agoralim de la Semmaris à Goussainville.'],
  ],
};

function home() {
  const enCours = ['pil', 'som', 'con'].map(c => [c, LIST[c].filter(r => r.start <= 2026 && r.end >= 2027)]);
  const nCours = enCours.reduce((a, [, l]) => a + l.length, 0);
  page({
    file: 'index.html', title: 'AAMO, Agence d’Assistance à Maîtrise d’Ouvrage à Lyon', current: 'home',
    desc: 'AAMO, agence d’assistance à maîtrise d’ouvrage à Lyon : pilotage et coordination, stratégie opérationnelle et montage, conduite de projet. 86 missions pour collectivités et aménageurs.',
    body: root => `
<section class="ring-hero" aria-labelledby="h1">
  <ul class="ring" aria-label="Une sélection de missions">${ring(root)}</ul>
  <div class="ring-core">
    <h1 class="display lines" id="h1"><span class="line"><span data-line style="--i:0">Conduire vos</span></span><span class="line"><span data-line style="--i:1">projets urbains</span></span></h1>
    <div class="after-lines">
      <p class="sub" aria-live="polite"><span data-default>AAMO est une agence d’assistance à maîtrise d’ouvrage installée à Lyon. Pilotage, montage et conduite de vos opérations, de la faisabilité à la livraison.</span><span data-project></span></p>
      <a class="btn" href="${root}nos-references/index.html">Voir nos ${NMISSIONS} références <span class="arrow" aria-hidden="true">→</span></a>
    </div>
  </div>
</section>

<section class="section intro wrap" aria-labelledby="intro-h">
  <div class="grid" data-reveal>
    <h2 class="head" id="intro-h">Votre interlocuteur unique</h2>
    <p class="lead">Opération d’aménagement, espace public, équipements : nous vous accompagnons pour imaginer et concrétiser vos projets. Nous nous investissons à vos côtés pour que vos projets soient porteurs, efficients et économes.</p>
    <div class="cols">
      <p><b>Qui nous sommes.</b> Une agence d’assistance à maîtrise d’ouvrage globale, créée autour de l’expérience de son fondateur en conduite de projets publics et privés, en France et à l’étranger. Huit personnes, et un réseau d’experts assemblé pour chaque mission.</p>
      <p><b>Ce que nous faisons.</b> Pilotage et coordination, stratégie opérationnelle et montage, conduite de projet et accompagnement opérationnel. Nous intervenons sur toutes les phases de vos projets, de la faisabilité à la mise en exploitation.</p>
      <p><b>Où nous intervenons.</b> En Auvergne-Rhône-Alpes d’abord, de Lyon à Grenoble, Chambéry et Clermont-Ferrand ; en Île-de-France, en Occitanie et en Provence ; à Genève, pour l’État de Genève, la Ville et le CERN.</p>
      <p><b>Comment nous joindre.</b> La Cordée, 61 cours de la Liberté, 69003 Lyon. Greenspace, 28 rue du Chemin Vert, 75011 Paris. Par courriel à <a class="link" href="mailto:contact@aamo.fr">contact@aamo.fr</a>, ou sur <a class="link" href="https://www.linkedin.com/company/aamo-agence-d%27assistance-%C3%A0-ma%C3%AEtrise-d%27ouvrage/" rel="noopener">LinkedIn</a>.</p>
    </div>
  </div>
</section>

${atlas(root)}

<section class="trades wrap" aria-labelledby="trades-h">
  <div class="grid">
    <h2 class="head" id="trades-h" data-reveal><span>Trois métiers</span></h2>
    ${['pil', 'som', 'con'].map(c => `<div class="col" style="--c:var(--${c})" data-reveal><h3><span class="sw"></span><span>${CATS[c].label}</span></h3><ul>${TRADES[c].map(([n, d]) => `<li><button type="button" data-def="${esc(d)}">${n}</button></li>`).join('')}</ul><p class="sum">${esc(TRADES[c][0][1])}</p><a class="more link" href="${root}nos-references/${CATS[c].slug}/index.html">${N[c]} références <span class="arrow">→</span></a></div>`).join('')}
    <div class="explain" aria-live="polite"><p class="title">De la faisabilité à la livraison</p><p>Pointez un savoir-faire : sa définition et les missions où nous l’avons exercé s’affichent ici.</p></div>
  </div>
</section>

${tilesSection(root)}

<section class="section current wrap" aria-labelledby="cur-h">
  <div class="grid">
    <div class="cur-head"><h2 class="head" id="cur-h">Missions en cours</h2><p class="intro-txt">${nCours} missions qui se poursuivent au-delà de 2026, de la copropriété en plan de sauvegarde au projet métropolitain.</p></div>
    <div class="rows">${enCours.map(([c, l]) => `<div class="group" style="--c:var(--${c})"><h3>${CATS[c].label}</h3><ul>${l.map(r => `<li><a href="${refHref(root, r)}" data-ref="${r.id}"><span class="dot" aria-hidden="true"></span><span class="name">${esc(r.objet)}<small>${esc(r.client)}</small></span><span class="val num">${esc(r.annee)}</span></a></li>`).join('')}</ul></div>`).join('')}</div>
    <figure class="peek">${img(root, REFS['pil-01'], 'loading="lazy"')}<figcaption class="small muted">${esc(REFS['pil-01'].objet)} · Genève</figcaption></figure>
  </div>
</section>

<section class="about wrap" aria-labelledby="about-h">
  <div class="grid">
    <div class="facts"><p><b>À Lyon</b>La Cordée, 61 cours de la Liberté, 69003</p><p><b>À Paris</b>Greenspace, 28 rue du Chemin Vert, 75011</p><p><b>En ligne</b><a class="link" href="https://www.linkedin.com/company/aamo-agence-d%27assistance-%C3%A0-ma%C3%AEtrise-d%27ouvrage/" rel="noopener">LinkedIn</a></p></div>
    <div class="body" data-reveal>
      <h2 class="head" id="about-h">L’agence</h2>
      <p class="statement"><img class="portrait" src="${root}img/team/vincent-thourin.jpg" width="290" height="400" alt="Vincent Thourin" loading="lazy"><b>Vincent Thourin</b> a fondé AAMO sur son expérience de la conduite de projets publics et privés, en France et à l’étranger. Mathilde Pavard et Stéphane Sallée sont ses associés.</p>
      <p class="bio">L’agence assemble les compétences de son réseau d’experts pour répondre avec agilité à chacune de vos problématiques. Autour des associés : Coralie Bally, Barthélémy Guibourg, Evgenia Moskalyuk et Inès Symoneaux, consultants, et Svitlana Zalomaikina, assistante commerciale et administrative. <a class="link" href="${root}votre-agence/index.html">Rencontrer l’équipe</a></p>
    </div>
  </div>
</section>`,
  });
}

function tilesSection(root) {
  // 6 × 4 tuiles. Une photographie découpée ; cinq tuiles pleines, jamais côte à côte.
  const photo = `${root}img/refs/con-09.jpg`;
  const special = {
    '0,0': `<div class="tile heading"><h2>À toute échelle</h2><p>De la copropriété au grand équipement.</p></div>`,
    '4,1': `<div class="tile fact"><p class="big num">450 M CHF</p><p>Projet urbain Eaux-Vives, Genève, conduit de 2012 à 2019.</p></div>`,
    '1,2': `<div class="tile fact hide-sm"><p class="big num">15,7 ha</p><p>Le quartier des Acacias, Genève : coordination et planification jusqu’en 2031.</p></div>`,
    '3,3': `<div class="tile fact"><p class="big num">16 000 places</p><p>L’Arena de l’Olympique Lyonnais : planification et procédures.</p></div>`,
    '5,3': `<a class="tile action" href="${root}nos-references/index.html"><span>Toutes les références</span>${arrowSvg}</a>`,
  };
  let html = '';
  let mobileIndex = 0;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
    const key = `${x},${y}`;
    if (special[key]) { html += special[key]; continue; }
    const i = y * 6 + x;
    const mx = mobileIndex % 3, my = Math.floor(mobileIndex / 3) % 6; mobileIndex++;
    html += `<div class="tile pic" role="presentation"><span style="background-image:url('${photo}');--x:${x};--y:${y};--mx:${mx};--my:${my}"></span></div>`;
  }
  return `<section class="tiles" aria-labelledby="tiles-h">
  <div class="board">${html.replace('<h2>', '<h2 id="tiles-h">').replace('</div>', `</div><img class="board-photo" src="${photo}" width="${REFS['con-09'].w}" height="${REFS['con-09'].h}" alt="Le lac de Divonne-les-Bains au pied du Jura, site du projet Grand Lac" loading="lazy">`)}</div>
  <p class="caption small muted">Projet Grand Lac, Divonne-les-Bains (2022 – 2023) · © ${esc(REFS['con-09'].credit)}</p>
</section>`;
}

// ---------- Votre agence ----------
const TEAM = [['vincent-thourin', 'Vincent Thourin', 'Directeur associé, consultant'], ['mathilde-pavard', 'Mathilde Pavard', 'Directrice associée, consultante'], ['stephane-sallee', 'Stéphane Sallée', 'Responsable d’agence associé, consultant'], ['coralie-bally', 'Coralie Bally', 'Consultante'], ['barthelemy-guibourg', 'Barthélémy Guibourg', 'Consultant'], ['evgenia-moskalyuk', 'Evgenia Moskalyuk', 'Consultante'], ['ines-symoneaux', 'Inès Symoneaux', 'Consultante'], ['svitlana-zalomaikina', 'Svitlana Zalomaikina', 'Assistante commerciale et administrative']];
function agence() {
  page({
    file: 'votre-agence/index.html', title: 'Votre agence · AAMO', current: 'votre-agence',
    desc: 'AAMO, agence d’assistance à maîtrise d’ouvrage globale à Lyon et Paris : présentation et équipe.',
    body: root => `
<section class="opening wrap" aria-labelledby="h1">
  <div class="grid">
    <h1 class="display lines" id="h1"><span class="line"><span data-line style="--i:0">Une agence,</span></span><span class="line"><span data-line style="--i:1">un interlocuteur</span></span></h1>
    <p class="sub lead after-lines">Opération d’aménagement, espace public, équipements : nous vous accompagnons pour imaginer et concrétiser vos projets, porteurs, efficients et économes.</p>
  </div>
</section>
<section class="sheet" aria-label="Quelques missions de l’agence">${frames(root, ['pil-11', 'som-21', 'pil-24', 'con-09', 'som-30', 'pil-14', 'som-33', 'con-15', 'pil-02', 'som-18', 'con-12', 'pil-29'].map(i => REFS[i]), 150)}</section>
<section class="section present wrap" aria-labelledby="pres-h">
  <div class="grid" data-reveal>
    <h2 class="head" id="pres-h" style="grid-column:1/-1;margin-bottom:40px">Présentation</h2>
    <p class="lead">AAMO est une agence d’<b>assistance à maîtrise d’ouvrage globale</b> créée spécifiquement pour répondre à vos problématiques de ressources et d’expertises. Nous intervenons sur <b>toutes les phases</b> de vos projets.</p>
    <div class="cols">
      <p>AAMO a été créée autour de l’expérience en conduite de projets publics et privés, en France et à l’étranger, de son fondateur. Une expertise pointue en <b>conduite</b> et <b>montage de projet</b> fait notre spécificité.</p>
      <p>En tant qu’acteur global du secteur, AAMO assemble les compétences de son <b>réseau d’experts</b> pour répondre avec agilité à chacune de vos problématiques. Nous sommes votre <b>interlocuteur unique</b>.</p>
      <p>Collectivités, métropoles, aménageurs, bailleurs, établissements publics fonciers et opérateurs privés nous confient leurs projets : ${NMISSIONS} missions depuis ${minYear}, en France et en Suisse. <a class="link" href="${root}nos-references/index.html">Voir les références</a></p>
    </div>
  </div>
</section>
<section class="section team wrap" aria-labelledby="team-h">
  <div class="grid">
    <h2 class="head" id="team-h">L’équipe</h2>
    <p class="tsub">Trois associés, quatre consultants et une assistante, entre Lyon et Paris.</p>
    <ul data-reveal>${TEAM.map(([f, n, r]) => `<li><img src="${root}img/team/${f}.jpg" alt="${n}" width="436" height="600" loading="lazy"><h3>${n}</h3><p>${r}</p></li>`).join('')}</ul>
  </div>
</section>
<section class="offices" aria-labelledby="off-h">
  <div class="wrap grid">
    <h2 class="head" id="off-h">Deux adresses</h2>
    <div class="office" data-reveal><div><h3>Lyon</h3><p>La Cordée<br>61 cours de la Liberté<br>69003 Lyon</p></div><figure>${img(root, REFS['pil-17'], 'loading="lazy"')}<figcaption class="small muted">La Métropole de Lyon vue du ciel, terrain de notre accord-cadre. © ${esc(REFS['pil-17'].credit)}</figcaption></figure></div>
    <div class="office" data-reveal><div><h3>Paris</h3><p>Greenspace<br>28 rue du Chemin Vert<br>75011 Paris</p></div><figure>${img(root, REFS['pil-12'], 'loading="lazy"')}<figcaption class="small muted">Le centre-ville de Saint-Denis, l’une de nos missions franciliennes. © ${esc(REFS['pil-12'].credit)}</figcaption></figure></div>
  </div>
</section>`,
  });
}

// ---------- Prestations ----------
const OFFERS = [
  { cat: 'som', h: 'Expertise en montage de projet et faisabilité', q: 'On peut aussi bâtir quelque chose de beau avec les pierres qui entravent le chemin.', a: 'Goethe',
    p: 'Nos expertises croisées des problématiques financières, réglementaires, opérationnelles et organisationnelles des projets urbains nous permettent d’imaginer avec vous des solutions innovantes pour concrétiser vos projets. Nous intervenons en amont des projets pour permettre leur déploiement dans les meilleures conditions.',
    c: 'Nous sécurisons le déploiement de votre projet.', pics: ['som-19', 'som-21', 'som-30'] },
  { cat: 'con', h: 'Conduite d’opération et maîtrise d’ouvrage déléguée', q: 'La confiance est un élément majeur : sans elle, aucun projet n’aboutit.', a: 'Tabarly',
    p: 'Notre expertise du management de projets urbains et immobiliers vous assure le respect de vos objectifs. Notre reporting régulier vous assure à tout instant une parfaite maîtrise des enjeux et de l’actualité du projet. Nous intervenons sur une partie ou sur l’ensemble du processus projet, de la faisabilité à la mise en exploitation.',
    c: 'Nous conduisons vos projets.', pics: ['con-11', 'con-15', 'con-12'] },
  { cat: 'pil', h: 'Expertise en management de projet complexe', q: 'La science des projets consiste à prévenir les difficultés de l’exécution.', a: 'Vauvenargues',
    p: 'Notre expertise de la conduite opérationnelle des projets urbains complexes vous assure l’anticipation nécessaire au déroulement serein du projet. Nous adaptons nos démarches et outils à votre environnement et à vos pratiques. Nous intervenons en conseil, AMO, OPCU, OPCIC et comme formateurs en management de projet.',
    c: 'Nous accompagnons vos chefs de projet.', pics: ['pil-14', 'pil-02', 'pil-11'] },
];
function prestations() {
  page({
    file: 'nos-prestations/index.html', title: 'Nos prestations · AAMO', current: 'nos-prestations',
    desc: 'Montage de projet et faisabilité, conduite d’opération et maîtrise d’ouvrage déléguée, management de projet complexe : les prestations d’AAMO.',
    body: root => `
<section class="opening wrap" aria-labelledby="h1">
  <div class="grid">
    <h1 class="display lines" id="h1"><span class="line"><span data-line style="--i:0">Sécuriser, conduire,</span></span><span class="line"><span data-line style="--i:1">accompagner</span></span></h1>
    <p class="sub lead after-lines">Trois expertises pour vos projets urbains et immobiliers, de la faisabilité à la mise en exploitation.</p>
    <div class="aside after-lines">${OFFERS.map((o, i) => `<a href="#offre-${o.cat}" style="--c:var(--${o.cat})"><span class="sw"></span>${o.h}</a>`).join('')}</div>
  </div>
</section>
${OFFERS.map(o => `<section class="offer" id="offre-${o.cat}" style="--c:var(--${o.cat})" aria-labelledby="o-${o.cat}">
  <div class="wrap grid">
    <h2 class="head" id="o-${o.cat}" data-reveal><span>${o.h}</span></h2>
    <div class="side" data-reveal><blockquote><p>« ${o.q} »</p><cite>${o.a}</cite></blockquote></div>
    <div class="main" data-reveal><p>${o.p}</p><p class="claim">${o.c}</p>
      <div class="pics">${o.pics.map(id => `<a href="${refHref(root, REFS[id])}">${img(root, REFS[id], 'loading="lazy"')}</a>`).join('')}</div>
      <a class="more link" href="${root}nos-references/${CATS[o.cat].slug}/index.html">Les ${N[o.cat]} références ${CATS[o.cat].short === 'stratégie' ? 'en stratégie opérationnelle et montage' : CATS[o.cat].short === 'conduite' ? 'en conduite de projet' : 'en pilotage et coordination'} <span class="arrow">→</span></a></div>
  </div>
</section>`).join('\n')}
<section class="roles wrap" aria-labelledby="roles-h">
  <div class="grid" data-reveal>
    <h2 class="head" id="roles-h">Nos modes d’intervention</h2>
    <dl>
      <dt>Conseil</dt><dd>Un regard extérieur sur la stratégie, la gouvernance ou l’organisation d’un projet, à un moment clé.</dd>
      <dt>AMO</dt><dd>Assistance à maîtrise d’ouvrage : montage, conduite d’opération ou chef de projet externalisé, sur une phase ou sur toute la durée du projet.</dd>
      <dt>OPCU</dt><dd>Ordonnancement, pilotage et coordination urbaine des projets d’ensemble, notamment des quartiers NPNRU.</dd>
      <dt>OPCIC</dt><dd>Ordonnancement, pilotage et coordination inter-chantiers, quand plusieurs opérations se superposent sur un même territoire.</dd>
      <dt>Formation</dt><dd>Modules de management de projet pour l’ESTP, l’ESSEC, l’ENTPE et le CDES. <a class="link" href="${root}nos-references/formation/index.html">Voir les formations</a></dd>
    </dl>
  </div>
</section>`,
  });
}

// ---------- Références ----------
function catLinks(root, active) {
  return ORDER.map(c => `<a href="${root}nos-references/${CATS[c].slug}/index.html" style="--c:var(--${c})"${active === c ? ' aria-current="page"' : ''}><span class="sw"></span>${CATS[c].label}<span class="count num">${N[c]}</span></a>`).join('');
}
function references() {
  const cover = { pil: 'pil-14', som: 'som-30', con: 'con-11', for: 'for-01' };
  page({
    file: 'nos-references/index.html', title: 'Nos références · AAMO', current: 'nos-references',
    desc: `${NMISSIONS} missions d’assistance à maîtrise d’ouvrage depuis ${minYear} : pilotage et coordination, stratégie opérationnelle et montage, conduite de projet, formation.`,
    body: root => `
<section class="opening wrap" aria-labelledby="h1">
  <div class="grid">
    <h1 class="display lines" id="h1"><span class="line"><span data-line style="--i:0">${NMISSIONS} missions,</span></span><span class="line"><span data-line style="--i:1">depuis ${minYear}</span></span></h1>
    <p class="sub lead after-lines">Toutes nos références, de la copropriété en plan de sauvegarde au grand projet transfrontalier. Pointez une image pour la nommer, ouvrez-la pour lire la mission.</p>
    <div class="aside after-lines">${catLinks(root)}</div>
  </div>
</section>
<section class="sheet" aria-label="Planche-contact des références">
  ${['pil', 'som', 'con'].map(c => `<div class="run" style="--c:var(--${c})"><div class="run-head"><h2><span class="sw"></span>${CATS[c].label}</h2><a class="link" href="${root}nos-references/${CATS[c].slug}/index.html">${N[c]} fiches <span class="arrow">→</span></a></div>${frames(root, LIST[c], 120)}</div>`).join('')}
  <div class="sheet-bar" aria-hidden="true"><span class="y">${minYear} – 2031</span><span class="t">${NMISSIONS} missions, ${N.for} formations</span><span class="c">Pointez une vignette</span></div>
</section>
<section class="cats wrap" aria-labelledby="cats-h">
  <div class="grid">
    <h2 class="head" id="cats-h">Quatre registres</h2>
    ${ORDER.map(c => `<a class="cat" href="${root}nos-references/${CATS[c].slug}/index.html" style="--c:var(--${c})" data-reveal><img src="${root}img/refs/${cover[c]}.jpg" alt="" width="${REFS[cover[c]].w}" height="${REFS[cover[c]].h}" loading="lazy"${c === 'for' ? ' style="object-fit:contain;background:#fff;padding:12%"' : ''}><span class="ct"><b>${CATS[c].label}</b><span>${c === 'for' ? 'Modules de management de projet' : `${Math.min(...LIST[c].map(r => r.start))} – ${Math.max(...LIST[c].map(r => r.end))}`}</span><span class="n"><i></i><span class="num">${N[c]}</span> ${c === 'for' ? 'formations' : 'missions'}</span></span></a>`).join('')}
  </div>
</section>
${atlas(root, { first: 'som-11' })}`,
  });

  for (const c of ORDER) {
    const L = LIST[c];
    const span = c === 'for' ? '' : `${Math.min(...L.map(r => r.start))} – ${Math.max(...L.map(r => r.end))}`;
    const subs = {
      pil: 'OPC urbain, OPCIC, coordination de plans de sauvegarde et planification opérationnelle, pour les métropoles, les villes et les aménageurs.',
      som: 'Montages opérationnels et financiers, études programmatiques et urbaines, reconversion de friches et revitalisation de centres-bourgs.',
      con: 'Conduite d’opération, chef de projet externalisé, choix de l’aménageur et grands équipements, de l’étude à la livraison.',
      for: 'Des modules de management de projet enseignés dans les écoles d’ingénieurs et de management.',
    };
    page({
      file: `nos-references/${CATS[c].slug}/index.html`, title: `${CATS[c].label} · Nos références · AAMO`, current: 'nos-references',
      desc: `${L.length} références AAMO en ${CATS[c].label.toLowerCase()}. ${subs[c]}`,
      body: root => `
<section class="opening wrap" aria-labelledby="h1" style="--c:var(--${c})">
  <div class="grid">
    <h1 class="display lines" id="h1">${splitTitle(CATS[c].label).map((l, i) => `<span class="line"><span data-line style="--i:${i}">${l}</span></span>`).join('')}</h1>
    <p class="sub lead after-lines">${L.length} ${c === 'for' ? 'formations' : 'missions'}${span ? `, de ${span.replace(' – ', ' à ')}` : ''}. ${subs[c]}</p>
    <div class="aside after-lines">${catLinks(root, c)}</div>
  </div>
</section>
${c === 'for' ? '' : `<section class="sheet" aria-label="Planche-contact"><div class="run" style="--c:var(--${c})">${frames(root, L, 110)}</div><div class="sheet-bar" aria-hidden="true"><span class="y">${span}</span><span class="t">${L.length} missions en ${CATS[c].label.toLowerCase()}</span><span class="c">Pointez une vignette</span></div></section>`}
<section class="section" aria-labelledby="reg-h" style="--c:var(--${c});--ct:var(--${c}-text)">
  <h2 class="head wrap reg-h" id="reg-h">${c === 'for' ? 'Les modules' : 'Toutes les fiches'}</h2>
  <ol class="register">${L.map(r => `
    <li id="${r.id}" aria-label="${esc(r.objet)}"${c === 'for' ? ' data-reveal' : ''}>
      <p class="years"><b class="num">${esc(r.annee.split(' – ')[0])}</b>${r.annee.includes(' – ') ? `jusqu’en ${esc(r.annee.split(' – ')[1])}` : esc(r.annee.includes('et') ? r.annee : '')}</p>
      <figure${LOGOS.has(r.id) ? ' class="logo"' : ''}>${img(root, r, 'loading="lazy"')}${r.credit && !LOGOS.has(r.id) ? `<figcaption class="small">© ${esc(r.credit)}</figcaption>` : ''}</figure>
      <div class="txt"><p class="rt">${esc(r.objet)}</p><p class="client">${esc(r.client)}</p><p class="mission">${esc(r.mission)}</p>${r.description ? `<p class="desc">${esc(r.description)}</p>` : ''}${r.note ? `<p class="note small">${esc(r.note)}</p>` : ''}${c !== 'for' ? `<p class="where small">${esc(r.lieu)}</p>` : ''}</div>
    </li>`).join('')}
  </ol>
</section>`,
    });
  }
}
function splitTitle(t) {
  const m = { 'Pilotage et coordination': ['Pilotage et', 'coordination'], 'Stratégie opérationnelle et montage': ['Stratégie opérationnelle', 'et montage'], 'Conduite de projet et accompagnement opérationnel': ['Conduite de projet,', 'accompagnement'], 'Formation': ['Formation'] };
  return m[t] || [t];
}

// ---------- Contact ----------
function contact() {
  page({
    file: 'contact/index.html', title: 'Contact · AAMO', current: 'contact', reach: false,
    desc: 'Contacter AAMO : contact@aamo.fr. La Cordée, 61 cours de la Liberté, 69003 Lyon. Greenspace, 28 rue du Chemin Vert, 75011 Paris.',
    body: root => `
<section class="opening wrap" aria-labelledby="h1">
  <div class="grid">
    <h1 class="display lines" id="h1"><span class="line"><span data-line style="--i:0">Nous écrire,</span></span><span class="line"><span data-line style="--i:1">nous rencontrer</span></span></h1>
    <p class="sub lead after-lines">Un projet à monter, une opération à piloter, une équipe à renforcer : dites-nous où vous en êtes.</p>
  </div>
</section>
<section class="sheet" aria-label="Quelques missions">${frames(root, ['pil-17', 'som-33', 'con-15', 'pil-32', 'som-21', 'pil-24', 'con-09', 'som-30', 'pil-02', 'con-11', 'som-13', 'pil-14'].map(i => REFS[i]), 140)}</section>
<section class="contact-main wrap" aria-labelledby="mail-h" style="padding-top:clamp(64px,7vw,112px)">
  <div class="grid">
    <div class="mail" data-reveal><h2 id="mail-h"><a href="mailto:contact@aamo.fr">contact@aamo.fr</a></h2><p>Nous répondons depuis Lyon ou Paris, selon la localisation de votre projet.</p></div>
    <p class="li"><a class="btn btn--ink" href="https://www.linkedin.com/company/aamo-agence-d%27assistance-%C3%A0-ma%C3%AEtrise-d%27ouvrage/" rel="noopener">Suivre AAMO sur LinkedIn <span class="arrow" aria-hidden="true">→</span></a></p>
    <form class="form" data-mailto action="mailto:contact@aamo.fr" method="post" enctype="text/plain" aria-label="Préparer un message">
      <label class="f-name"><span class="lab">Votre nom</span><input name="nom" autocomplete="name"></label>
      <label class="f-org"><span class="lab">Votre organisation</span><input name="organisation" autocomplete="organization" placeholder="Ville, métropole, aménageur…"></label>
      <label class="f-subj"><span class="lab">Objet</span><input name="sujet" placeholder="Ex. : montage d’une ZAC"></label>
      <label class="f-msg"><span class="lab">Votre projet</span><textarea name="message" placeholder="Le site, le calendrier, ce que vous attendez de nous."></textarea></label>
      <div class="f-go"><button class="btn" type="submit">Préparer le message <span class="arrow" aria-hidden="true">→</span></button><p class="small">Ouvre votre messagerie, message rédigé, adressé à contact@aamo.fr.</p></div>
    </form>
  </div>
</section>
<section class="plan" aria-labelledby="addr-h">
  <div class="wrap grid">
    <figure data-reveal><img src="${root}assets/plan-lyon-1550.jpg" width="1600" height="1193" alt="Plan scénographique de Lyon vers 1550 : remparts, tours et vergers en contrebas de la colline" loading="lazy"><figcaption class="small muted">Lyon vers 1550, planche 4 du plan scénographique. Domaine public, via Wikimedia Commons.</figcaption></figure>
    <div class="addr" data-reveal>
      <h2 class="head" id="addr-h">Nos bureaux</h2>
      <div><h3>Lyon</h3><p>La Cordée<br>61 cours de la Liberté<br>69003 Lyon</p><p class="small"><a class="link" href="https://www.openstreetmap.org/search?query=61%20cours%20de%20la%20Libert%C3%A9%2069003%20Lyon" rel="noopener">Voir sur la carte</a></p></div>
      <div><h3>Paris</h3><p>Greenspace<br>28 rue du Chemin Vert<br>75011 Paris</p><p class="small"><a class="link" href="https://www.openstreetmap.org/search?query=28%20rue%20du%20Chemin%20Vert%2075011%20Paris" rel="noopener">Voir sur la carte</a></p></div>
    </div>
  </div>
</section>`,
  });
}

home(); agence(); prestations(); references(); contact();
console.log('Missions :', N, 'total', NMISSIONS, 'depuis', minYear);

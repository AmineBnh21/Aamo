# AAMO — refonte du site (HTML/CSS statique)

Le site livré est dans `site/`. Une page par URL de l'ancien site :

| Ancienne URL | Fichier |
| --- | --- |
| `/` | `site/index.html` |
| `/votre-agence/` | `site/votre-agence/index.html` |
| `/nos-prestations/` | `site/nos-prestations/index.html` |
| `/nos-references/` | `site/nos-references/index.html` |
| `/nos-references/operations-d-amenagement/` (Pilotage et coordination) | `site/nos-references/operations-d-amenagement/index.html` |
| `/nos-references/equipement-et-immobilier/` (Stratégie opérationnelle et montage) | `site/nos-references/equipement-et-immobilier/index.html` |
| `/nos-references/conduite-de-projet-et-accompagnement-operationnel/` | `site/nos-references/conduite-de-projet-et-accompagnement-operationnel/index.html` |
| `/nos-references/formation/` | `site/nos-references/formation/index.html` |
| `/contact/` | `site/contact/index.html` |

Les liens internes pointent vers `…/index.html` : le site s'ouvre aussi bien depuis un serveur que directement depuis le disque.

## Voir le site en local

```bash
cd site
python -m http.server 8765
# puis http://127.0.0.1:8765/
```

## Régénérer les pages

Les pages sont produites par `_src/build.mjs` à partir de :

- `_src/refs.json` — les 91 références extraites de l'ancien site (années, objet, maître d'ouvrage, mission, description, crédit photo) ;
- `_src/geo/coords.mjs` — la position de chaque mission sur la carte (à la commune, approximative) ;
- `_src/geo/map.json` — les fonds de carte projetés (régions, départements, Suisse).

```bash
node _src/build.mjs
```

Pour ajouter une référence : l'ajouter dans `refs.json` (avec un `id` du type `pil-33`), déposer son image dans `site/img/refs/<id>.jpg`, lui donner une position dans `coords.mjs`, relancer le build.

## À confirmer avant mise en ligne

- **Logo** : le mot-symbole est recomposé en texte (Work Sans + trait carmin) faute de fichier vectoriel. Fournir le logo SVG pour le remplacer.
- **Positions sur la carte** : géolocalisées à la commune d'après l'intitulé de chaque mission ; à vérifier (notamment Copropriété Corot, Barby Dessous à Montélimar, Rives du Rhône).
- **Textes ajoutés** (le reste est repris mot pour mot de l'ancien site) : les quatre colonnes de l'accueil, les définitions des savoir-faire (« Trois métiers »), les trois chiffres du plateau d'images, les « modes d'intervention » de la page Prestations, les phrases d'introduction des pages. Tous sont tirés des fiches de références, mais à relire.
- **Formulaires** : sans serveur, ils ouvrent la messagerie du visiteur avec un message pré-rempli adressé à contact@aamo.fr.
- **Polices** : chargées depuis Google Fonts (Newsreader, Work Sans). À auto-héberger si la politique RGPD de l'agence l'exige.
- **Mentions légales** : l'ancien site n'en affichait pas ; à ajouter.

## Crédits

- Photographies des références : © leurs auteurs, crédités sous chaque fiche (repris de l'ancien site).
- Plan scénographique de Lyon vers 1550, planche 4 — domaine public, via Wikimedia Commons.
- Fonds de carte : france-geojson (Grégoire David) d'après IGN Admin Express, Licence Ouverte ; contour suisse : world.geo.json.

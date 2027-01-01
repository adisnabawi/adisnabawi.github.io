# adisnabawi.github.io

Personal resume site of **Adis Nabawi Bin Azizan**: Software Engineering Team Leader and Database Specialist.

**Live:** https://adisnabawi.github.io

## Features

- Interactive 3D hero built with [Three.js](https://threejs.org): drag to spin the scene and click the orbs to collect skills
- Built-in game: XP, levels, achievements, toasts and confetti, with progress saved in the browser
- Light and dark mode that follows the system setting, with a circular reveal when switching
- Scroll animations: progress bar, section reveals, count-up stats and a timeline that fills as you scroll
- **Download PDF** button that downloads a typeset two-page A4 resume
- Responsive layout that respects `prefers-reduced-motion`

## Structure

```
index.html       Page content
css/style.css    Styles, themes and print layout
resume/          PDF resume: source page, build script and the PDF itself
js/theme.js      Applies the saved or system theme before first paint
js/main.js       Scroll effects, typewriter, theme toggle, hover effects
js/game.js       XP, levels, achievements and confetti
js/scene.js      Three.js hero scene (ES module, loaded from jsDelivr)
```

No build step and no dependencies to install. Three.js is loaded from a CDN through an import map.

Security: `index.html` has a Content Security Policy, and the import map pins Three.js with an integrity hash. When upgrading Three.js, update the version in both URLs and in the policy, the `sha384` integrity hash, and the `sha256` hash of the import map in the policy. Any new external script, style, font or image host must be added to the policy too.

## Run locally

Open `index.html` through any static server (ES modules don't load from `file://`):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Updating the resume

All content lives in `index.html`, grouped by section (`#about`, `#experience`, `#projects`, `#skills`, `#certs`, `#education`, `#contact`). Edit the text there and push to `master`. GitHub Pages deploys it automatically.

The PDF has its own, more concise source in `resume/index.html`. Update it too, then regenerate the PDF (needs Google Chrome) and commit the result:

```bash
./resume/build.sh
```

When you change a CSS or JS file, bump the `?v=` number on its `<link>`/`<script>` tag in `index.html` so browsers don't serve a cached copy.

## Contact

- Email: adisazizan@gmail.com
- LinkedIn: [linkedin.com/in/adisazizan](https://www.linkedin.com/in/adisazizan)

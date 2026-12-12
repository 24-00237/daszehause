# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A set of interactive 3D design studies on Andre Parrocho's site, published with GitHub Pages at https://parrocho.org/ (custom domain; the `CNAME` file in the repo root holds it once it is connected, and https://24-00237.github.io/daszehause/ forwards there). The site root is a short personal home page; the studies all live under `studies/`. They come in two groups: **Design Studies** (places) and **Models** (objects that travel between the places). Each one is a self-contained HTML page:

- `index.html` (repo root): the personal home page at parrocho.org: the name, then a grid of sheets: Design Studies (the studies' star map, drawn static) and Villa Aurelia (its plan, drawn as SVG, with a link to the PDF field guide under the sheet). Keep it quiet and short; add new work as more sheets in its grid
- `games/villa-aurelia/`: Villa Aurelia, a game (a first-person walk through a fictional neoclassical villa by the sea, with six details to find). It is Andre's own work and **not** part of Design Studies: it has no card on the studies page, no star on the star map, no switcher links, no `studio.js`, `REG` or `WHY` entry. `index.html` is the game as Andre sent it, one self-contained 5.5 MB file (three.js, textures and sound inlined; it loads nothing from outside) with two additions at the very end, after its last `<script>`: a marked `#parrocho` block (a style and an `← parrocho.org` link to `../../`, shown on the title screen only), then a marked touch controls block (a style and a script, added 12 Dec 2026 after Andre tried it on his iPhone). The touch block runs only where the main pointer is coarse and cannot hover, or with `?touch=1` (`?touch=0` turns it off), so a Mac sees nothing new: a pad at the bottom left sends the game's own W A S D (and Shift when pushed to the edge) key events, extra fingers on the canvas are kept from the game's one-finger drag-to-look, Journal moves to the bottom right, key hints are hidden and the field guide's controls list is swapped for touch controls. Don't edit the game's code; when Andre sends a new build, replace the file and append both blocks again. Andre plays it on a Mac and an iPhone 15 or newer, not Android. `villa-aurelia-guide.pdf` is his two-page field guide
- `studies/index.html`: the Design Studies page (no 3D, just CSS and SVG); its "Andre Parrocho" byline links back to the home page. It has a clickable star map of how everything connects, then a Design Studies section and a Models section. Models still to come (Nebelfänger, the arsenal, the wardrobe) show as dashed "Coming soon" cards and faint stars
- `zuhause/`: das Zuhause, a residence in tropical brutalism
- `fernweh/`: Fernweh, an explorer yacht (it docks at das Zuhause's jetty)
- `bergruhe/`: Bergruhe, an Alpine cabin
- `heimweg/`: Heimweg, an electric off-roader, the first of the Models (it is also parked in Bergruhe's garage, charges in Denkraum's garage and in Geborgenheit's bay, parks itself in Sternweh's showroom, and drives up to Endlich and into its garage)
- `denkraum/`: Denkraum, a small studio high in a Manila tower, built around a vault
- `geborgenheit/`: Geborgenheit, a sanctuary set into the wall of a river gorge in Mindanao, with a garden under a light well and a vault
- `sternweh/`: Sternweh, an observatory home: one glass dome sunk into the Atacama Desert, reached on foot at night, with a buried ring of panelled hallways and a real southern sky
- `durchfahrt/`: Durchfahrt, a non-stop archipelago train across the Philippines: a network map home view (Natural Earth coastlines), a journey timer, a 3D train with every car, and a typhoon story run it opens on. Three.js loads lazily here, only when the train is first shown
- `endlich/`: Endlich, an estate plan by Lake Neusiedl in Austria where every journey ends: a ring sunk into the vineyards round das Zuhause (half-sunk), an embassy for each other place, a Generations slider, an arrival at dusk, and two drawn SVG sheets (an estate plan and a world map) under Show
- `zuhause/`, `fernweh/`, … `endlich/` at the repo root: small redirect pages from before the move to `studies/` (11 Dec 2026). They pass on `?query` and `#hash`, so old links and shared setups still open. Leave them in place; a new study needs no redirect

Every study folder below is under `studies/` (so `studies/zuhause/` and so on), with `studies/shared/`, `studies/icons/`, `studies/manifest.webmanifest` and `studies/preview.png` beside them.

There is no build step, no package manager, no tests and no linter. Everything (HTML, CSS, JS) is written inline in each `index.html`. Pushing to `main` publishes the site.

## Previewing locally

Every link is relative (no domain, no `/daszehause/` prefix), so serve the repo root:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/ (home page) or http://localhost:8000/studies/heimweg/ and so on. Keep links relative when you add pages: only `og:url`, `og:image` and `canonical` use the full https://parrocho.org/ address.

## How a study page is built

All the 3D pages follow the same pattern, so a change to one is usually a model for the others:

- **Three.js r128** loads from a CDN as classic globals (`three.min.js` from cdnjs, `OrbitControls.js` from jsdelivr), not as ES modules. Use the `THREE.*` globals and r128 APIs.
- **The design is data-driven.** Near the top of the main script are `DEF` (default design options), `STUDIES` (named variants that override `DEF`), a control schema array that builds the side panel, `PRESETS` (scene/time-of-day settings), and `VIEWS` / `WALKS` (camera positions). In the control schema, `t` is the control type (`r` range, `o` options, `b` boolean, `c` colour swatches, `p` presets) and `k` is the key into the state object `S`. Controls marked `v:1` are scene settings (time, weather) rather than part of the design. To add a feature you usually add a key to `DEF`, a control to the schema, and the geometry in the build function that reads `S`.
- **State is saved in `localStorage`** under keys named after the study (`zuhauseS2`/`zuhauseV`, `fernwehS`/`fernwehV`/`fernwehTour`/`fernwehPin`, `bergruheS`/`bergruheV`/`bergruheTour`, `heimwegS`/`heimwegV`, `denkraumS`/`denkraumV`/`denkraumTour`, `geborgenheitS`/`geborgenheitV`/`geborgenheitTour`, `sternwehS`/`sternwehV`/`sternwehTour`, `durchfahrtS`/`durchfahrtV`/`durchfahrtTour`, `endlichS`/`endlichV`/`endlichTour`), plus `<study>Fold` for which panel sections are open. Fernweh reads `zuhauseS2` so the yacht scene matches the residence. If you rename keys or change their meaning, existing visitors' saved state goes stale (that is why das Zuhause is on `S2`).
- **Every page has a switcher** (a ← link to the home page, a link to each Design Study, then a thin rule, a small "Models" label and a link to each Model; the current page's link is hidden) and a save-image export (`toDataURL`). A new study or model needs a link added to every page's switcher, a card on the home page and a star on its star map (with lines for its real links to the others). The switcher stays on one row and scrolls sideways with a fade at the right edge.
- **Shared toolbar layout.** Top left: `Camera ▾` and `Show ▾` (things to watch or do: present, save image…). Bottom left: the drawing modes (`Render`, `White model`, then `X-ray` or `Line drawing`), collapsed into a `Style ▾` menu on phones, then `Scene ▾` (labels, units, lights…). Keep new buttons within this pattern.
- **Panel sections fold.** A small script at the end of each page turns every `aside section` heading into a fold button; the first section starts open. On narrow screens, outside camera views step back (`Math.min(2,1.15/aspect)`) so the model fits the width.

## The Heimweg car builder is copied into six files

`function heimweg(o)` is the shared car builder. It is copied **identically** into `heimweg/index.html`, `bergruhe/index.html` (for Bergruhe's garage), `denkraum/index.html` (for Denkraum's garage), `geborgenheit/index.html` (for the bay on the plateau) `sternweh/index.html` (for the showroom and the stop in the desert) and `endlich/index.html` (for its garage at the end of the ring). Its header comment documents the interface: `heimweg(o) -> {g, up, lights, doors, head}`, with the nose pointing +x, y up and the wheels on y=0. Any change to the car must be made in all six copies. Only the code that calls it should differ between the pages.

## Shared tools: shared/studio.js

Every study page loads `studies/shared/studio.js` in its `<head>` (`<script src="../shared/studio.js" data-study="zuhause"></script>`). It adds **Floor plan**, **Share this setup**, **Revisions** and **Design notes** after the `Save image` chip in the page's Show menu (it watches the DOM, so pages need no other change). Its `REG` table holds each study's localStorage keys, title and revision list.

- **Share links** put the saved `S` and `V` into `#setup=` (deflated JSON, base64url). Opening one keeps the visitor's own setup under `studioMine:<study>`, writes the shared one, and reloads; a bar offers Keep it or Back to mine. If you rename a study's storage keys, update `REG`.
- **Revisions** are `[full commit sha, folder the page lived in then, date, note]`. The page is fetched from raw.githubusercontent.com at that commit and shown in a sandboxed frame with in-memory storage, so old versions never touch saved state. Add an entry when a study gets a notable batch of changes (the newest stop is always the live page). Folders are relative to `studies/` as the site stands (studio.js takes its `SITE` from its own address), and name where the file sat in the repo at that commit: das Zuhause lived at the repo root before `e420faa`, so its early entries use folder `''`; everything before 11 Dec 2026's move sat at the root, so entries use `zuhause/`, not `studies/zuhause/`. Entries for commits after the move use `studies/<study>/`.
- **Full screen** is a tab the script appends to `#stage` (right edge, centred). It adds `stu-full` to `<html>`, which fixes `#stage` over the viewport and hides every child of `#stage` except canvases, `svg`, `#labs`, `#glabs` (Durchfahrt's tour labels), `#dims`, `.vig`, `.flash`, `.load`, `.titlecard` and `.cap`; it then fires a window `resize`. It asks for true full screen on `<html>` where allowed, and otherwise (iPhone Safari) just fills the window. A new page needs its 3D view in an element with `id="stage"`, and any overlay that should stay visible in full screen added to that list.
- **Design notes** is a third chip after Revisions. It opens a panel titled "Why it's built this way" with the study's entry in `WHY`: a one-line lead and five or six `[label, note]` pairs (site, structure, materials, light, weather, water, power…). Write each note in a sentence or two that reads on a phone, from what the study itself draws and its README section, and update it when a study changes in a way the notes describe. The panel docks on the right over the design panel on wide screens and is a bottom sheet below 600px; Escape or Close shuts it.
- **Floor plan** turns the page's own 3D scene into a plan: an orthographic camera straight down, the scene clipped 1.2 m above the chosen floor, cut walls drawn solid in ink, things below the cut in greys by height, glass and thin sheets sliced into lines. The page opts in with `window.STUDIO_3D={R,scene,plan(){…}}` inside its main script block (its `const R`, `scene` and `G` are not globals). `plan()` returns `{levels:[[name, floor y, cut height?, [x,z] to measure the whole level?, [x0,x1,z0,z1] frame?]…], level, box, rooms:[[name,x,z,level,size?]…], up?, reach?, note?}`. Take room names and places from the page's own labels (`G.labs`, or `dims` tags in das Zuhause). A room's size is measured on the model, wall to wall at the cut; give `size:false` for open zones inside a bigger room, where a measurement would be wrong, and check every measured size against the code before trusting it. While the plan is open, `R.render` is held so the page stops drawing; closing restores it. A study with no sensible plan sets `plan:false` in `REG` (Durchfahrt: a route map and a moving train), and the chip is left out. Heimweg's plan is a cabin plan; Fernweh's are deck plans.
- **Corner shadows** (`STUDIO_AO`, defined at the top of studio.js so it also works inside Revisions frames) are screen-space ambient occlusion. A page makes one with `STUDIO_AO(R,{r,k})` (reach in metres, darkness 0 to 1), sets `ao.on` each frame (off in X-ray, line drawing, light mode and on a slow screen), and either draws with `ao.draw(scene,cam)` instead of `R.render` or adds `ao.pass(scene,cam)` right after its composer's RenderPass. Glass, water, leaves, sky and anything transparent are left out of the shade. Pages whose composer does ACES itself in a last pass wrap `CMP.render()` in `STUDIO_UNTONE(scene,exposure,fn)`, so fog and a plain background keep the colour they have without the composer.
- **Night glow** uses the same composer pattern in Bergruhe, Fernweh, Heimweg, Denkraum, Endlich, Geborgenheit and Sternweh (RenderPass, corner shadows, UnrealBloomPass, a last pass doing ACES and sRGB; the render target has `stencilBuffer:true` so its depth buffer is 24-bit, not 16). das Zuhause draws without tone mapping, so its composer only runs at night and ends with a plain copy. das Zuhause's reflections come from a small gradient sky room made into a PMREM map (`ENV`), put on the shiny `RM` materials only and remade when the sky colour changes.
- A new study needs the script tag, a `REG` entry, a `WHY` entry and a `STUDIO_3D` hook (or `plan:false`).

## Design voice

Each page opens its `<style>` with a `VOICE / IDEA / PICTURE / COLOUR and TYPE / LAYOUT` comment that sets that study's look: Archivo type, warm paper tones, one accent colour, a panel beside the 3D view that stacks on narrow screens. Read it before changing the UI and stay within it. The README describes each study's features; update it when you add a notable feature.

## Conventions

- Commit messages start with the study's name, then a plain description: `Heimweg: tyre width option; fuel can off by default`, `Home page: ...`.
- Interface text is plain, calm English; dimensions are metric.
- Check changes on phone widths as well. Every study has a phone layout (das Zuhause puts compact menus at the bottom).

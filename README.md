# FortuneStick-legal

Promo site (`index.html`) and privacy policy (`privacy.html`) for the Fortune Stick app. Static files, served with GitHub Pages from the root of `main`.

- `assets/home.js`: scroll steps, number shuffle, theme picker (canister/theme colours copied from the app's `Catalog.cs`).
- `assets/canister.js`: the 3D canister (three.js r188, vendored in `assets/vendor/`). No build step.
- Fonts are self-hosted (OFL) in `assets/fonts/`.

Preview locally with `python3 -m http.server` (modules do not load from `file://`).

# Lifelines II

A life simulator game: live one year at a time, from birth to death.

- `public/` is what Cloudflare serves (the built game, app icons and web app manifest).
- `src/` is the source: numbered JavaScript modules, `style.css`, and `head.html` / `body.html`. Run `python3 src/build.py` to rebuild `public/index.html`.
- `src/t-bot.js` plays hundreds of random lives headlessly (`node src/t-bot.js 200`); `src/smoke.js` clicks through the game in a browser.
- `wrangler.jsonc` deploys `public/` as a Cloudflare Worker. Every push to `main` redeploys once the repo is connected in Cloudflare (Workers & Pages > Create > Import a repository).

On a phone: open the site, then Share > Add to Home Screen (iPhone) or menu > Install app (Android).

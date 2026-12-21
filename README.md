# Kaun Artist

A party drawing game. Everyone gets the same secret word except one person, the **con artist**, who only learns the category. Take turns adding one line each to a shared drawing, then vote on who was faking it.

Play it: **https://pvnkmrksk.github.io/kaun-artist/**

## Two ways to play

- **Pass one phone around.** Set the number of players and a category, then hand the phone round. Each player taps to see their word and hides it before passing on.
- **Everyone on their own phone.** One person taps *Host a party* and gets a 6-letter code and a QR code. Everyone else opens the site, taps *Join a party* (or scans the QR), and picks their player number. Each phone shows only its own word. Tap *Next round* together.

## Install it as an app

It's a PWA. On Android (Chrome), tap **Install as an app** on the start screen, or use the browser menu's *Install app*. On iPhone (Safari), tap **Share → Add to Home Screen**. Once installed it opens full-screen and works offline.

## How the party mode works without a server

There is no backend. The party code packs a random seed plus the settings (player count, category, whether the con artist sees the category). Every phone runs the same deterministic shuffle on that seed and the round number, so they all agree on the word, the con artist and who draws first, without ever talking to each other. It works offline once the page has loaded, and nothing about the game leaves anyone's phone.

Because the words come from `words.js`, everyone in a party needs the same version of the site. Editing the word lists changes what a given code deals.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All screens |
| `style.css` | Look and layout |
| `app.js` | Game logic, party codes, deterministic dealing |
| `words.js` | Word library: about 430 everyday nouns in 12 categories |
| `vendor/qrcode.js` | QR-code generator (MIT) |
| `manifest.webmanifest`, `icon-*.png` | PWA install info and icons |
| `sw.js` | Offline cache. Bump `VERSION` after changes |
| `fonts/Samarkan.woff` | Title font |

No build step and no dependencies. The QR-code library (`vendor/qrcode.js`, MIT, by Kazuhiko Arase) is bundled so everything works offline.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

To test party mode across phones on the same Wi-Fi, open `http://<your-computer's-IP>:8000` on each phone.

## Host on GitHub Pages (free)

1. Push this repo to GitHub.
2. In the repo, go to **Settings → Pages**.
3. Under *Build and deployment*, set **Source: Deploy from a branch**, **Branch: `main`**, folder **`/ (root)`**, and save.
4. After a minute the site is live at `https://<user>.github.io/kaun-artist/`.

Any other static host works the same way (Netlify, Cloudflare Pages, Vercel): point it at the repo root with no build command.

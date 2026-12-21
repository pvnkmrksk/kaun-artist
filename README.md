# Kaun Artist

**▶ Play now: [pvnkmrksk.github.io/kaun-artist](https://pvnkmrksk.github.io/kaun-artist/)**. No download or sign-up. It runs in any phone browser and can be installed as an app.

A party drawing game. Everyone gets the same secret word except one person, the **con artist**, who only learns the theme. Take turns adding one line each to a shared drawing, then vote in secret on who was faking it.

<p>
<img src="docs/profile.png" width="19%" alt="Pick a name and a funny face">
<img src="docs/lobby.png" width="19%" alt="Party lobby with seats and QR code">
<img src="docs/drawing.png" width="19%" alt="Drawing together, one line each">
<img src="docs/vote.png" width="19%" alt="Secret vote">
<img src="docs/answer.png" width="19%" alt="The reveal and scores">
</p>

## Two ways to play

**Pass one phone around.** Set the number of players and a theme, then hand the phone round. Each player taps to see their word and hides it before passing on. Then draw on the same phone, one line each in your own colour, or on paper. Then pass the phone round again so everyone can vote in secret. This mode works fully offline.

**Everyone on their own phone.**
1. One person taps **Host a party**, picks a name and a funny face (or draws one), and opens the party. They get a 5-letter code and a QR code.
2. Everyone else scans the QR code, or taps **Join a party** and types the code.
3. Everyone taps a free seat. Seats go round the table in drawing order, and a taken seat can't be grabbed by anyone else. The host sees *Waiting for players to join…* until at least 3 people are seated.
4. The host starts the game. Each phone shows only its owner's word.
5. Draw together: whoever's turn it is draws one line on their own phone, and everyone sees it appear live. Two times round. You can undo your own line until the next person draws, once.
6. The host opens voting. Everyone taps who they think the con artist is, in secret.
7. Only the host reveals the answer and starts the next round.

### Scoring

- **Spot the con artist:** +1 for every player who votes for the real con artist.
- **Fool the room:** +1 to the con artist for every player who votes for someone else.
- **Wrong guess or wrongly accused:** nothing.

Scores carry over from round to round, and the lobby shows the running totals. In pass-and-play they're kept on the phone until you reset them in Settings.

### Fair turns

The con artist isn't picked by pure chance, which can easily hand one person five turns and another none. In every block of rounds, each player is the con artist once, in a random order, and never twice in a row. Over any stretch of a game, nobody is more than one con-artist turn ahead of anyone else. The first drawer rotates round the table.

### Words

About 350 everyday things anyone can recognise and draw, in five broad themes: **Living things**, **Food & home**, **Out and about**, **Stuff we use** and **Fun & games**, plus **Mixed**. In pass-and-play you can also type your own secret word. Edit `words.js` to change the lists.

## Install it as an app

It's a PWA. On Android (Chrome), tap **Install as an app** on the start screen. On iPhone (Safari), tap **Share → Add to Home Screen**. Once installed it opens full-screen, and everything except party mode works with no internet.

## How party mode works

There's no game server. Phones connect directly to each other with WebRTC through [PeerJS](https://peerjs.com). PeerJS's free public server only introduces the phones; after that, game data goes phone to phone, with the host's phone acting as the referee. Party mode needs internet on every phone. It works best when everyone is on the same Wi-Fi, and usually works on mobile data too.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

To test party mode without the public PeerJS server, run your own and point the app at it:

```sh
npx peer --port 9000
# open http://localhost:8000/?peer=localhost:9000
```

## Deploy

It's a plain static site with no build step. On GitHub: **Settings → Pages → Deploy from a branch → `main` / root**. Any static host works the same way (Netlify, Cloudflare Pages, Vercel). After changing files, bump `VERSION` in `sw.js` so installed copies update.

## Files

| File | What it is |
| --- | --- |
| `index.html` | All screens |
| `style.css` | Look and layout |
| `app.js` | Game logic: pass-and-play, party host and guest |
| `net.js` | Phone-to-phone connection (PeerJS) |
| `draw.js` | Shared drawing board |
| `faces.js` | Funny face avatars |
| `words.js` | Word library |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Offline cache and app install |
| `vendor/` | QR code generator and PeerJS (both MIT) |
| `docs/` | Screenshots |

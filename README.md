# Hit Zero

A 3D Christmas forest runner. Help Tavi get home by dodging Tricky Roots, following her lantern and the fireflies at night, and bringing every monster’s number to exactly zero.

## Play

Download or clone this repository and open `index.html` in a modern browser. The game can play offline: the winter art, audio, fonts, and 26-second English story tutorial are embedded. No server, sign-in, or installation is required to play.

- **Desktop:** A/D or left/right arrows to switch lanes. Click a monster, or hold Space to auto-aim and fire. Press 1, 2, or 3 to select ±1, ±5, or ±10.
- **Touch:** Swipe or use the left/right buttons. Tap a monster to fire, or hold Fire to auto-aim. Pick your spell with its on-screen button.
- **Math:** Red monsters subtract. Blue monsters add. Shots that overshoot zero bounce off. Perfect Count medals are optional.
- **Rounds:** 10 rounds with three lives and retry checkpoints. Daylight (1–2), Lantern Night (3–5), First Light (6–8), and daylight (9–10).
- **Story:** You can skip the opening or replay it from **Story & tutorial**. The cutscene has captions and a written transcript. Pause and camera controls are available during play.

## Build and test

Use Node.js 18 or newer, npm, and FFmpeg/FFprobe (FFprobe checks the tutorial media in the full test suite).

```sh
npm ci
npm run build
npm test
```

The build writes a new standalone game to `dist/index.html`. Use `npm run build:player` to refresh the checked-in `index.html`. The game is built in Three.js and includes a software rendering fallback. `src/` contains the game, `qa/` contains test suites, and [the media notes](media/README.md) document the local tutorial render.

## Third-party notices

Original game art, animated characters, and tutorial music are included in this repository. For the third-party Three.js and esbuild MIT notices and the SIL Open Font Licenses for Lilita One and Nunito, see [licenses/](licenses/). The play-ready build also embeds the runtime notices.

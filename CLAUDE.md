# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Bouncer": a small mobile-first physics puzzle game (drag to launch a ball, collect all the stars) written as a static web page with plain JavaScript and Box2dWeb. It was packaged as a Firefox OS app (`manifest.webapp`) and an iPhone home-screen web app (meta tags in `index.html`).

## Running

There is no build step, package manager, linter or test suite. Serve the directory over HTTP and open `index.html`:

```
python3 -m http.server 8000
```

The primary target is an iPhone (Safari and home-screen web app, touch input); it must also work with a mouse in desktop browsers. Check changes in a WebKit-based browser as well as Chrome.

Offline play is provided by the service worker `sw.js`, which stores every file listed in its `FILES` array and serves the stored copy first, refreshing it in the background (a change is seen the second time the game is opened). Add new assets to `FILES`. Service workers need https, so the game must be hosted on an https site to work offline on a phone. Registration is skipped on `localhost` so edits show immediately; open `index.html?sw` to exercise it locally.

`index.html` declares `cache.manifest` (AppCache, ignored by current browsers). When adding or renaming assets, add them to the manifest and bump its `# rev N` comment, otherwise old browsers that honour it keep serving the old files.

Set `debug = true` at the top of `scripts/game.js` to draw Box2D debug shapes instead of sprites.

`unlockAllLevels` (also at the top of `scripts/game.js`) is `true` while the levels are being developed: every level can be opened from the menu. Set it to `false` for release, so a level needs the previous one to be passed.

## Architecture

All game code is in `scripts/game.js`, loaded at the end of `index.html`; everything is a global. `index.html` holds the CSS, the overlay panels (menu, intro, passed, failed, final) and inline `onclick` handlers that call the globals `startGame`, `restartLevel`, `nextLevel`, `playAgain`, `initMenu` and `toggleSound`.

### Levels and tiles

`Levels` is an array of 16-row × 10-column grids. Levels 10 to 19 were checked with a simulation to be winnable; when designing a level keep the border closed (a ball that leaves the world never stops and the level never ends), leave the three cells up and left of the `-1` cell empty (the ball is centred on that cell's corner), put something under every star (they fall), and remember a ball is exactly one tile wide, so it does not fit through a one-tile gap. Cell codes:

| Code | Meaning |
|---|---|
| `-1` | ball launch position (one per level) |
| `0` | empty |
| `1` | wall (static, bouncy) |
| `2` | block (dynamic) |
| `3` | star (dynamic, the collectible) |
| `4` | floor (static, low restitution) |

Codes above 0 index into `gameObjects` as `code - 1`, so the order of `gameObjects` is tied to the level data. Each body carries a copy of its `gameObjects` entry as user data, which is what `step()` and `draw()` read (`type`, `group`, `imgObj`).

One tile is 1 Box2D unit and 30 px (`SCALE`). The canvas is 300×480 px. The launch point is the top-left corner of the `-1` cell, not its centre: the marker, the aim line and the new ball all use `(col * 30, row * 30)`.

### Flow

- `runLevel(n)` is the only way a level starts: it stops the loop, hides every panel, builds a new `b2World` in `createLevel()`, paints the background and starts the loop.
- `loop()` runs on `requestAnimationFrame`. It advances the physics in fixed steps of 1/60 s (`step()`) according to elapsed time, then calls `draw()` once, so game speed does not depend on the screen's refresh rate.
- `step()` collects stars touched by a ball (they are destroyed after the body list has been walked), then decides the outcome: no stars left calls `levelPassed()`; all `MAX_BALLS` (3) launched and nothing moving for half a second calls `levelFailed()`. Both stop the loop and show a panel.
- "Nothing moving" is measured by displacement (`REST_DISTANCE`), not velocity, and `slowDown()` damps slow bounces and slow rolling. Both exist because Box2D leaves bodies hopping on the bouncy walls or rolling indefinitely, which made levels never end. Keep them in mind before changing restitution, gravity or the step.

Input: touch and mouse handlers on the canvas. A drag anywhere shows the aim line from the launch point to the pointer; on release a ball is created at the launch point with velocity proportional to that vector. A tap or click without movement does nothing, and nothing can be launched once the three balls are used. `setAim()` converts page coordinates to canvas pixels, which is required because the canvas is scaled by CSS.

### Layout

`fitStage()` sizes and centres `#stage` (the 44 px header plus the canvas) so the canvas keeps its 300:480 proportions on any screen. `HEAD_HEIGHT` in `game.js` must match the 44 px used for `#head` and `#canvasDebug` in the CSS. The body is fixed and the page blocks scrolling, pinch zoom and text selection so drags are not interpreted as browser gestures on iPhone.

### Rendering

Static tiles (`group: "background"`) are not redrawn per frame: `createBackground()` paints them and the faded launch marker once per level on an offscreen canvas. Each frame `draw()` copies that canvas, then draws the aim line and the dynamic bodies (`group: "object"` and the balls) at their Box2D position and angle. Images are loaded once at startup by `loadImages()`.

### Audio

Browsers, iPhone in particular, only allow sound to start from a touch or click. `unlockAudio()` runs on every one of them: it resumes the Web Audio context used for the star sound and starts the menu music if it is wanted (`musicWanted`). The music plays only while the menu is shown.

The speaker button (`.soundButton`, an inline SVG that appears twice in `index.html`: in the bar of the game and in the menu panel, because the panels cover the bar) calls `toggleSound()`. `soundOn` silences both the music and the star sound and is kept in `localStorage["sound"]` (`"off"` when muted); `showSound()` updates both buttons.

### Progress

`localStorage[levelIndex]` holds the best star rating of a completed level (3 if won with the first ball, 1 with the third). Access goes through `getScore()`/`setScore()`. A level is playable if it is level 0, has a score, or the previous level has one. `unlockAllLevels` overrides this (see Running).

## Leftovers to be aware of

- `scripts/game copy.js` is an older copy of the game script and is not loaded by anything; edit `scripts/game.js`.
- `new_menu_music.mp3` (repo root) is an empty file; `css/animate.css` and `audio/ouch.mp3` are not used by the page.

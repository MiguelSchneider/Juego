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

`unlockAllLevels` (also at the top of `scripts/game.js`) is `true` while the levels are being developed: every level can be opened from the menu. Set it to `false` for release, so the worlds and levels have to be earned (see Progress). While it is `true`, opening `index.html?locked` plays with the locks on.

## Architecture

All game code is in `scripts/game.js`, loaded at the end of `index.html`; everything is a global. `index.html` holds the CSS, the overlay panels (menu, intro, passed, failed, final) and inline `onclick` handlers that call the globals `startGame`, `restartLevel`, `nextLevel`, `playAgain`, `initMenu` and `toggleSound`.

### Levels and tiles

`Levels` is an array of 16-row × 10-column grids. There are 80 in 8 worlds of `WORLD_SIZE` (10), plus a ninth world, Stardust Lab, that is being filled with levels the owner draws with `editor.html` and tests by hand (add them at the end; the menu copes with a world that is not full, and with a last page that has one world only). The owner does not want those checked or measured by simulation unless asked, so `tools/solutions.json` has `null` for them. The same goes for indexes 14, 15, 17, 18, 43, 44, 57, 62 and 63, which the owner redrew by hand (so they were not measured, and may not sit in their world's easy-to-hard order). Of the first 80: `Worlds` holds the name, the heading and the colours of the sky and the hills of each, and a comment in `Levels` marks where each world starts. Each world brings one piece (basics, blocks, trampoline, ice, bomb, spikes, portals, everything) and a level only uses pieces of its world or earlier ones. Inside a world the levels go from easy to hard, measured by simulation (how many of 216 single shots win, and how many balls are needed). All 80 were checked with a simulation to be winnable (which only proves that some exact sequence of shots wins: a level can pass and still be unfair to a finger, as the old level 20 was, so also look at how many shots or pairs of shots win), and `tools/solutions.json` keeps one winning sequence of launch velocities for each (same order as `Levels`; not loaded by the game). When adding or moving levels keep worlds whole, and remember the stars are saved by level index (`MOVED` and `moveScores()` show how the stars were carried over when the 34 old levels were reordered). When designing a level keep the border closed (a ball that leaves the world never stops and the level never ends), leave the three cells up and left of the `-1` cell empty (the ball is centred on that cell's corner), put the `-1` cell in columns 3 to 7 and rows 3 to 13 (see Input), put something under every star (they fall), and remember a ball is exactly one tile wide, so it does not fit through a one-tile gap. Cell codes:

| Code | Meaning |
|---|---|
| `-1` | ball launch position (one per level) |
| `0` | empty |
| `1` | wall (static, bouncy) |
| `2` | block (dynamic) |
| `3` | star (dynamic, the collectible) |
| `4` | floor (static, low restitution) |
| `5` | trampoline (static) |
| `6` | ice (static until a ball hits it) |
| `7` | spikes (static) |
| `8` | bomb (dynamic, explodes when a ball touches it) |
| `9` | portal (`PORTAL`; not a body, two per level or none) |

Codes above 0, except the portal, index into `gameObjects` as `code - 1`, so the order of `gameObjects` is tied to the level data. Each body carries a copy of its `gameObjects` entry as user data, which is what `step()` and `draw()` read (`type`, `group`, `imgObj`).

One tile is 1 Box2D unit and 30 px (`SCALE`). The game is drawn in a space of 300×480 units (`WIDTH`, `HEIGHT`), which is not the size of the canvas in pixels: `fitStage()` calls `setResolution()` so the canvases have as many pixels as the screen shows (up to `MAX_RESOLUTION` per unit) and `draw()` scales its context by `resolution`. Use `WIDTH`/`HEIGHT`, never `canvasDebug.width`, for game coordinates. The launch point is the top-left corner of the `-1` cell, not its centre: the marker, the slingshot and the new ball all use `(col * 30, row * 30)`.

### Trampoline, ice and spikes

`createLevel()` installs a contact listener that notes every pair of bodies that starts touching (`touches`); `touchSpecials()` reads it once per step, after Box2D has resolved the collisions. A ball that lands on the top of a trampoline leaves at `TRAMPOLINE_SPEED` at least. Each trampoline does that once (the owner wanted every jump to be a resource, and it also keeps a ball that falls straight on it from bouncing for ever, which would never end the level): it is then `spent`, `sinkTrampoline()` swaps its body for the lower half of the tile with hardly any bounce, and the drawing swings for a moment and goes down, turning grey (`sink`, 0 to 1). A ball that lands on two at once only spends one. Ice is destroyed by the first ball that touches it (only balls break it). A ball that touches spikes is destroyed; the level then fails in the usual way when nothing moves. Trampoline and ice are `group: "object"` although they are static, because they are redrawn every frame (`drawTrampoline()`, `drawIce()`); spikes are painted with the background (`drawSpikeTile()`). The dotted preview stops at all three. Box2D does not wake a sleeping body when what it rests on is removed (a star stayed in the air after its ice broke), so `wakeAll()` is called whenever something solid goes: ice, a bomb, a collected star, the top half of a trampoline. Call it too if another piece ever removes a body. A star is not a full square for Box2D: its fixture is a little smaller than the tile with the corners cut off (see `createLevel()`), because a full square falling flush against a wall caught on the joint between two wall tiles and stayed in the air (level 32). Any change to that shape changes how every level plays, so the stored solutions have to be found again.

### Bomb and portals

A bomb is a dynamic block that `explode()`s when a ball touches it (from `touchSpecials()`): every dynamic body within `BOMB_RADIUS` tiles gets a velocity away from it (up to `BOMB_SPEED`, less with distance, walls do not shield), ice within reach breaks and other bombs get a `fuse` of `BOMB_FUSE` steps, so they chain. Nothing in it is random, so a shot always gives the same result (the simulation relies on that).

Portals are not Box2D bodies: `createLevel()` puts the two cells with code 9 in `portals`, and `usePortals()` (once per step) moves a ball whose centre is within `PORTAL_REACH` of one to the other, keeping its velocity. Only balls travel. The exit ignores the ball until it has left (`portalExit`), and a ball travels at most `PORTAL_USES` times, otherwise one portal above the other would be an endless fall and the level would never end. The dotted preview follows the ball through a portal (once). `drawPortals()` draws them every frame, under the launcher.

### Flow

- `runLevel(n)` is the only way a level starts: it stops the loop, hides every panel, builds a new `b2World` in `createLevel()`, paints the background and starts the loop.
- `loop()` runs on `requestAnimationFrame`. It advances the physics in fixed steps of 1/60 s (`step()`) according to elapsed time, then calls `draw()` once, so game speed does not depend on the screen's refresh rate.
- `step()` collects stars touched by a ball (they are destroyed after the body list has been walked), then decides the outcome: no stars left calls `celebrate()`, which saves the result and starts the party (confetti, the blocks cheer, nothing can be launched); after `CELEBRATE_STEPS` `levelPassed()` shows its card, and the game keeps running behind it (`celebrating` counts down to 1 and stays there; `#passedLevel` has no background of its own) until the player restarts or goes on. All `MAX_BALLS` (3) launched and nothing moving for half a second calls `levelFailed()`, which stops the loop and shows its panel.
- "Nothing moving" is measured by displacement (`REST_DISTANCE`), not velocity, and `slowDown()` damps slow bounces and slow rolling. Both exist because Box2D leaves bodies hopping on the bouncy walls or rolling indefinitely, which made levels never end. Keep them in mind before changing restitution, gravity or the step.

Input: touch and mouse handlers on the canvas. The launch is a slingshot that is pulled anywhere on the screen: the shot depends on the vector from where the finger went down (`dragStartX/Y`) to where it is (`posXf/posYf`), not on where the launch point is. Players tend to grab the ball itself anyway, so two things go together: every launch point is at least 3 tiles (90 px) from every edge of the canvas (column 3 to 7, row 3 to 13 for the `-1` cell), and `MAX_PULL` (80 px) is shorter than that, so full power can be reached in any direction before the finger leaves the screen. Keep both when adding levels or tuning the pull. `launchVelocity()` turns that drag into a velocity opposite to the pull, up to `MAX_LAUNCH_SPEED` (30 tiles/s) at `MAX_PULL` canvas pixels; below `MIN_PULL` it returns null and nothing is launched (a tap, or a cancelled shot). On release `launchBall(vx, vy)` creates the ball at the launch point. Nothing can be launched once the three balls are used. `canvasPoint()` converts page coordinates to canvas pixels, which is required because the canvas is scaled by CSS.

The mechanic is a slingshot but it is deliberately not drawn as one (the owner did not want a picture of a slingshot): the launcher is abstract and drawn every frame with canvas paths, no images. `drawPad()` draws a glowing pad with a ring that breathes at the launch point; at rest (`drawLauncherAtRest()`) the next ball waits on it, breathing, while there are balls left. While dragging, `drawSling()` draws the ball pulled back (by at most `MAX_STRETCH` pixels, far less than the finger moves), an elastic strand in the ball's colour from the pad to the ball, the ring of the pad filling up with the power, and a dotted preview of the flight. Strand and ring go from yellow to orange with the power (`powerColour()`). The preview repeats Box2D's integration (`v += g·dt`, then `x += v·dt`) for `PREVIEW_STEPS` steps and stops at the first wall, floor or block. The levels were checked by simulation to be winnable with `MAX_LAUNCH_SPEED` = 30; lowering it can make levels impossible (some need full power).

### Layout

`fitStage()` sizes and centres `#stage` (the 44 px header plus the canvas) so the canvas keeps its 300:480 proportions on any screen. `HEAD_HEIGHT` in `game.js` must match the 44 px used for `#head` and `#canvasDebug` in the CSS. The body is fixed and the page blocks scrolling, pinch zoom and text selection so drags are not interpreted as browser gestures on iPhone.

### Rendering

Nothing static is redrawn per frame: once per level `createBackground()` paints the scenery (`drawScenery()`: sky, a glow for the sun and hills, which vary a little with the level) on `backgroundCanvas` and the static tiles (`group: "background"`), with a soft shadow, on `tilesCanvas`. Each frame `draw()` copies the scenery, draws the drifting clouds (`drawClouds()`), copies the tiles over them, then draws the slingshot and its dotted preview (`drawSling()`) and the dynamic bodies (`group: "object"` and the balls) at their Box2D position and angle. Images are loaded once at startup by `loadImages()`.

### The character

The ball is "Gota", a drop of jelly drawn by `drawGota()` with canvas paths (no image, no sprite sheet). For Box2D it is still a circle of half a tile that rolls; the drawing does not rotate with the body, it deforms: it stretches along its velocity when it flies, squashes on a bounce, leans a little when it rolls, blinks, and smiles for `HAPPY_STEPS` after collecting a star. `animateBall()` runs once per physics step for every ball and keeps that state in the body's user data (a bounce is a change of velocity above `BOUNCE_HIT` that gravity does not explain); `drawBall()` picks the face. The same function draws the ball waiting on the pad, the ball being pulled back, and the balls-left counter in the bar (`showBalls()`, small canvases).

### The blocks

The blocks are also drawn by code (`drawBlock()`), as a copy of the old `images/2.png`, so their faces can move. Unlike the character they rotate with their body. Moods, in order of priority: "ouch" (eyes shut, clenched teeth, for `OUCH_STEPS` after a hit), "dizzy" (spinning fast), "scared" (moving: big eyes and a scream), "happy" (the level is won: they laugh, hop and clap two little hands), "worried" (another block is moving, `fastestBlock()`: raised eyebrows, a small "oh", eyes fixed on it), "afraid" (a shot is being aimed: `draw()` puts the position of the ball that is pulled back and the power in `aiming`, and every block watches it, with wider eyes, a mouth that opens, shivers and, above half power, a drop of sweat, all growing with the power) and "idle" (the original grin, breathing, blinking, eyes wandering). When a ball is moving, every block follows it with its eyes (`fastestBall()`). They are also jelly to the eye only (for Box2D they stay rigid boxes): a knock above `JELLY_HIT` squashes the drawing along the direction of the blow, keeping its volume, and a damped spring (`JELLY_SPRING`, `JELLY_DAMPING`) makes it bounce back, overshoot and settle; the state is `squash`, `squashSpeed` and `squashAngle` in the user data. `animateBlock()` keeps the state per physics step, like `animateBall()`; `faceOffset` in the user data keeps the blocks out of sync with each other. Stars, walls and floors are drawn by code too (`drawStar()`, `drawWallTile()`, `drawFloorTile()`, copies of the old images), so nothing in a level is a bitmap and everything is sharp at any size.

### The bar

`#head` shows the balls (`showBalls()` always draws `MAX_BALLS` places, the used ones faded with the class `used`), the level and three round buttons with inline SVG icons (sound, restart, levels). The page background is the same gradient as the screens.

### The screens

The start screen (`#main`), the level menu (`#menuPanel`) and the cards shown when a level is passed, failed or the game is finished are `.panel` elements of `index.html` that cover the whole window, styled and animated with CSS (keyframes at the end of the panel rules; `prefers-reduced-motion` turns them off). `addSky()` fills every `.sky` with drifting stars once at startup. The character appears in them on small canvases animated by one loop, `screensFrame()`, which only draws the canvases that are on screen and does nothing while a level is being played (it does run for the card of a level that is won, which is shown over the running game): `drawHero()` is the scene of the start screen (`#heroCanvas`): a little film of how to play, in which a finger pulls the character back from the pad, the strand, the ring and the dotted line appear, and it flies along that line to a star (the `HERO_*` constants hold the timing and the parabola) and `drawMascot()` draws every `canvas.mascot` with the mood in its `data-mood` (`idle`, `happy`, `sad`). Stars and the padlock of locked levels are inline SVG built by `svgIcon()`; `fillStars()` draws a rating of three. `initMenu(page)` rebuilds `#menu` each time the menu is shown: one page of `PAGE_SIZE` (20) levels, two worlds, each a `.worldCard` that takes half of the free height (so the page fills any screen; the height left over goes to the banners). A card is a banner built by `worldHeading()` (a canvas with a picture of the world, drawn every frame by `drawWorldScene()` from `screensFrame()`: its sky, clouds and hills and the piece it brings, `WORLD_PIECES`; over it the name and the stars won, or the stars missing to open it) and a `.worldTiles` grid with its ten `.levelTile` buttons. `showPager()` builds the arrows and dots of `#pager`. Pages are turned with `turnPage()` (the new page slides in from its side): by the arrows and dots, by the arrow keys, and by a sideways swipe anywhere on the menu (`swipeStart/Move/End`: the page follows the finger and turns after `SWIPE_DISTANCE`; a drag that starts vertically is left to the list, which only scrolls on very short screens; `swipedAt` stops the click that could follow a swipe from opening a level). Without a page it opens at the page of the level being played.

Levels are numbered from 1 for the player (menu tiles and the `Level:` label of the bar) but are indexes from 0 everywhere in the code, in `localStorage` and in this file.

### Particles and other effects

`particles` holds the sparks of a collected star (`sparks()`) and other short effects; `moveParticles()` runs once per physics step and `drawParticles()` draws them over everything. They are drawing only, capped at `MAX_PARTICLES` and emptied when a level starts.

The confetti of a won level is apart (`papers`, `confetti()`, `moveConfetti()`, `drawConfetti()`), because it collides: it falls from under the ceiling, lands on tiles, blocks and the ball and piles up like snow (the owner asked for exactly that, and for it to stay inside the walls). It is not Box2D. The level is a grid of cells of `PAPER_CELL` pixels; a cell is taken by a static tile (`paperSolid`, worked out when the party starts and again in `wakeAll()`), by a moving body (`paperMoving`, every step, with `fixture.TestPoint()`) or by a settled piece (`paperRest`). A piece that finds the cell under it taken slides to one side if that is free, and otherwise settles; it falls again when its support goes, and is thrown up if a body moves into it. Pieces never move more than a cell per step, so one look ahead is enough (keep `PAPER_FALL` under `PAPER_CELL` × 60). A piece lying on a block remembers it (`on`) and hops with it (`blockHop()` repeats the hop of `drawBlock()`). It rains for `PAPER_RAIN_STEPS`, up to `PAPER_MAX` pieces. A fast ball leaves a trail (`data.trail`, kept by `animateBall()`), and the stars glow, breathe, rock and twinkle (in `draw()`); none of this touches the physics.

### Audio

Browsers, iPhone in particular, only allow sound to start from a touch or click. `unlockAudio()` runs on every one of them: it resumes the Web Audio context used for the star sound and starts the menu music if it is wanted (`musicWanted`). The music plays only while the menu is shown.

Apart from the music and the star (files), the sounds are short notes synthesised by `tone()`: clicks while pulling back (`playStretch()`, one per notch of power), a boing on release (`playLaunch()`), a bloop when the character bounces (`playBounce()`), a thud when a block is knocked hard (`playThud()`) and two little tunes (`playPassed()`, `playFailed()`). They are few and quiet on purpose (the owner asked for subtle, not a racket): bounces and thuds are limited to one every `BOUNCE_SOUND_GAP` / `THUD_SOUND_GAP` physics steps, counted with `soundStep`. Keep that restraint when adding sounds.

The speaker button (`.soundButton`, an inline SVG that appears twice in `index.html`: in the bar of the game and in the menu panel, because the panels cover the bar) calls `toggleSound()`. `soundOn` silences both the music and the star sound and is kept in `localStorage["sound"]` (`"off"` when muted); `showSound()` updates both buttons.

### Progress

`localStorage[levelIndex]` holds the best star rating of a completed level (3 if won with the first ball, 1 with the third). The levels that no single shot wins (none of the 216 of the measure; they are listed by index in `FOUR_BALLS`) get a fourth ball so that three stars can still be won there: `levelBalls` is the number of balls of the level being played (`ballsFor(level)`; use it, not `MAX_BALLS`, for anything about balls, `MAX_BALLS` is also the most stars of a level), and `ratingNow()` then gives 3 stars with the first or second ball, 2 with the third and 1 with the fourth. It was an idea of the owner's son. When a level is added or redrawn, check whether one of the 216 single shots wins it (the editor's measure says so, and plays the level with four balls from then on) and keep `FOUR_BALLS` right; that one quick check is wanted even for the levels the owner tests by hand. Index 62 had no winning pair either in a short search (it may need three balls, which would cap it at two stars). Access goes through `getScore()`/`setScore()`. A world is open when the player has `STARS_PER_WORLD` (12) stars for each world before it, counted over all of them (`worldUnlocked()`); inside an open world the first level is playable and each of the others needs a score of its own or of the previous one (`isUnlocked()`). When the next level is in a world that is still closed, `nextLevel()` shows the menu instead. `unlockAllLevels` overrides all this (see Running).

## Level editor

`editor.html` is a tool for making levels, not part of the game (it is not in the offline lists and nothing in the game links to it). It has no drawing or physics of its own: it shows the game in a frame (`index.html?test`) and calls a few functions that `scripts/game.js` keeps for it under "For the level editor": `drawTile(ctx, code)` draws any cell, `gameLevels()` gives the levels, `worldName(level)` the name of a level's world, `testLevel(grid, shots)` plays a grid (while `testing` is set the game plays only that level, saves no result, and the menu and next-level buttons restart it; `shots` are launched by `step()` itself, `autoShots`), and `simulateShots(grid, shots)` plays it without drawing, as fast as it can, and says whether it was won (`simulating` keeps the panels and the sound out of it). The editor's "Measure difficulty" is the measure used to order the levels: 216 single shots, and if none wins the six best first shots with every second shot. While it works the button is Stop, which ends it and says what was found so far. "Suggest small changes" is for a level that no single shot wins: `smallChanges()` lists every change of one piece that keeps the rules (a piece removed, a piece moved one cell, the launch point moved one cell, diagonals included), each is tried with half of the 216 shots and the best eight with all of them, and the ones that win with one ball are listed with a View button (`preview`: the change is drawn over the level with its cells marked and its winning shot is played in the game, without touching the level; anything else the user does ends it) and an Apply button (the button is Stop while it works; a slow level can take more than a minute). A shot shown with "Watch a winning shot" is launched at the same step as in the simulation, so it wins again; keep that if the flow of `step()` changes. The editor checks the rules for a level given under "Levels and tiles" (`problems()`); if those rules change, change them there too. The list at the top says which level of the game is on the table (`current`, with "(edited)" when the drawing differs from the game's) and the arrows at its sides, or Page Up and Page Down, go to the level before or after; what was on the table is replaced, and Undo brings it back. It keeps the level being edited in `localStorage["editorLevel"]` and its index in `localStorage["editorLevelIndex"]`.

## Icons

`images/icons/icon.svg` is the source of the app icon (the character on green) and `images/icons/favicon.svg` is the favicon (the character alone); both repeat by hand the shapes of `drawGota()`. `Icon.png` (128), `iPhoneIcon.png` (180, the home-screen icon on iPhone) and `Icon512.png` are made from `icon.svg` with `qlmanage -t -s 512 -o <dir> icon.svg` and `sips -z`. An iPhone keeps the icon it had when the game was added to the home screen; it has to be added again to get a new one.

## Pictures of the README

`docs/` holds the pictures of `README.md` and is not part of the game (it is not in the offline lists). The six screenshots (`start`, `levels`, `level`, `passed`, `worlds-5-6`, `worlds-7-8`) are 375×812 captures of the game. The others are animated PNGs (GitHub has no problem with them): `how-to-play.png` is `drawHero()` drawn frame by frame, and `gameplay.png` (level 12), `ice.png` (level 37), `bomb.png` (level 42) and `portal.png` (level 68) are real winning shots, played with the launch velocities of `tools/solutions.json`. They were recorded in the browser frame by frame, at 20 frames a second with the clock of the game slowed to match, each frame holding only the pixels that changed, and joined by a small script; the clouds were kept still and the confetti cut short because both make the files much bigger. They have to be recorded again if the look of the game or those levels change.

## Leftovers to be aware of

- `scripts/game copy.js` is an older copy of the game script and is not loaded by anything; edit `scripts/game.js`.
- `images/emotion.png`, `images/2.png`, `images/1.png`, `images/3.png` and `images/3.1_30x30.png` were the ball, the block, the wall, the star and the floor before they were drawn by code; they are still loaded or listed for offline use but the game does not draw them.
- `images/star_result_small.png` was the star of the old level menu; the menus now use inline SVG.
- `new_menu_music.mp3` (repo root) is an empty file; `css/animate.css` and `audio/ouch.mp3` are not used by the page.

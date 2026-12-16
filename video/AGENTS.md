# AGENTS.md — video/ (animations and short videos)

Instructions for Codex CLI (and any other coding agent) working in this folder.

## Scope
- Work only inside `video/`. Do not edit anything outside it: `scripts/`, `slides/` and the
  publishing scripts run the daily Instagram/Threads/Facebook posts.
- You may *read* shared assets from outside: `../scripts/Inter.woff2` (font) and `../scripts/avatar.jpg`.
- Never commit tokens or `.env` files. Rendered videos go in `out/` (git-ignored).

## How a video is made
1. Each video is one HTML file (a "scene"). Put new ones in `projects/YYYY-MM-DD-slug/scene.html`
   (copy `scenes/example-1-foiz.html` as a starting point). Reusable scenes live in `scenes/`.
2. The scene declares its size and length in a meta tag:
   `<meta name="video" content="width=1080,height=1920,duration=6,fps=30">`
3. Animate with CSS `@keyframes`/transitions or the Web Animations API. `render.js` pauses every
   animation and seeks it to each frame's time, so output is frame-exact (no real-time playback).
4. Anything driven by JS (counters, typing, canvas) goes in `window.renderFrame = (t) => {...}`,
   where `t` is seconds. It must be a pure function of `t` — no `setTimeout`, `requestAnimationFrame`
   or `Date.now()`.
5. Check a few stills first, then render once:
   ```sh
   node render.js projects/<name>/scene.html out/<name>-2.5s.jpg --still 2.5
   node render.js projects/<name>/scene.html out/<name>.mp4 [--audio music.mp3]
   ```

## Style (match the carousels)
- Include `<link rel="stylesheet" href="../../assets/brand.css">` (path relative to the scene; from
  `scenes/` it is `../assets/brand.css`). It sets Inter and the palette:
  green `#0F3D2E`, dark green `#0B2C21`, lime `#C9F26B` (accent), cream `#F5F1E8` (text).
- Format: 1080x1920 vertical (Reels / Shorts / TikTok), 30 fps, 5–30 s. Keep text inside a
  96 px side margin and away from the bottom 250 px (Reels UI covers it).
- Text in Uzbek (Latin), short lines, one idea per beat. End on the avatar + `@raxmatulloh_numonov`.
- No emoji (the render browser has no colour emoji font).

## Tools available here
- `npx codex` — Codex CLI (installed locally via `npm install` in this folder).
- `node render.js` — Playwright (Chromium) + ffmpeg renderer.
- `ffmpeg` — trimming, joining clips, adding audio.

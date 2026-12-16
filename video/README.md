# video/

Animations and short vertical videos for @raxmatulloh_numonov, built as HTML scenes and rendered to
MP4 with Playwright + ffmpeg. Separate from the carousel pipeline in `../scripts/`.

## Setup
```sh
cd video
npm install          # installs Codex CLI (@openai/codex) and Playwright locally
npx codex            # first run: choose "Sign in with ChatGPT" (or use an API key)
```
Requires Node 18+ and `ffmpeg` on PATH. If Playwright has no browser yet: `npx playwright install chromium`.

## Render
```sh
node render.js scenes/example-1-foiz.html out/example-1-foiz.mp4          # full video
node render.js scenes/example-1-foiz.html out/check.jpg --still 3          # one frame at 3s
node render.js projects/<name>/scene.html out/<name>.mp4 --audio track.mp3 # with music
```

## Layout
- `render.js` — scene → MP4 renderer (frame-exact, see `AGENTS.md` for the scene contract)
- `assets/brand.css` — shared font and colours (same as the carousels)
- `scenes/` — reusable scenes; `example-1-foiz.html` is a 6 s demo
- `projects/` — one folder per video (`YYYY-MM-DD-slug/scene.html` + its assets)
- `out/` — rendered files (git-ignored)
- `AGENTS.md` — instructions Codex reads automatically when run in this folder

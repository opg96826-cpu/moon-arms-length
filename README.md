# What If the Moon Was at Arm's Length?

A 9:16 low-poly 3D explainer rendered with the 3D Kaz studio. A 56.4 s Hinglish voiceover drives 12 shots from the Moon's normal orbit down to a metre above your head.

## Render

The video is split into 20 frame-range chunks and rendered in parallel on GitHub Actions.

- `project/shots.js` — the 12 shots
- `project/voice.wav` — the voiceover
- `studio/render-chunk.js` — renders one frame-range chunk
- `.github/workflows/render.yml` — 20-worker matrix + merge job

Run it from the Actions tab (`Render 3D Kaz video` → `Run workflow`). The final MP4 is uploaded as the `final-video` artifact.

## Local preview

```bash
cd studio
npm ci
npx playwright install chromium
node render.js ../project --stills --size 1080x1920
node render.js ../project --size 1080x1920 --audio ../project/voice.wav
```

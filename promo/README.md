# Promo video pipeline (Instagram Reels, 9:16, ~21s)

Real app footage, recorded from a phone viewport, composed into a 2.5D phone video with Remotion.

1. Build and start the app: `npm run build && npx next start -p 3100` (repo root).
2. Record footage (stand-in data mocked in `rec/mock.mjs`; listings are invented and the video labels them "example listings"):
   `cd promo/rec && npm i playwright && node record.mjs http://localhost:3100 ../video/public/footage`
   Shots: `hero`, `swipe`, `email`, `saved` (pass names to record only some).
3. Render: `cd promo/video && npm i remotion@4.0.549 @remotion/cli@4.0.549 react@19 react-dom@19 && npx remotion render src/index.ts Promo out/promo.mp4 --crf=16`
   Preview stills: `./still.sh 120 700` (writes `out/s<frame>.png`). Live editing: `npx remotion studio`.

Timing lives in `src/Promo.tsx` (`SCENES`, `CAPTIONS`, `Floats`) and the camera keyframes in `src/camera.ts`.
If the app's screens change, re-record, check the stamp times in the swipe clip, and adjust `swipeAt(...)`.
Fonts are the app's own (Fraunces, Manrope, IBM Plex Mono, SIL OFL).

## Audio (v2)
- Voice: VoiceStudio (local app on liam's Mac), male ~40, slightly British, podcast-mic style. Export one WAV take of `audio/script.json` lines, then `audio/split.py` cuts it at silences and places each line at its `at` time.
- Music and SFX are synthesized from scratch (`music.py`, `sfx.py`, cue times in `cues.json`), so no licence is needed.
- `mix2.sh` builds two masters at -14 LUFS / -1.5 dBTP: voice + music + sfx, and voice + sfx (for adding a trending sound in Instagram).

# anything2video — Agent Instructions

> v8.1 creates 30 fps explainers in 16:9 or 9:16 with Remotion, pluggable TTS, and procedural Python Foley.

## Stack & Layout

- **Core engine** at [template/src/core/](template/src/core/) uses Remotion 4.0.507, React 19, TypeScript 5.9, `hanzi-writer-data`, `hersheytext`, and `perfect-freehand`. The anatomy and diorama engines use `@remotion/three`. The war-chronicle engine uses `d3-geo`, `d3-interpolate`, `topojson-client`, and `world-atlas` for offline maps and camera motion.
- **Styles and demos** come from [styles/catalog.json](styles/catalog.json). Its 20 styles span `handcraft`, `eastern`, `toon-game`, `typo-retro`, `engineering-3d`, `real-cinema`, and `history-geo`. The four legacy IDs resolve as CLI aliases. Use the per-style `STYLE.md` and `DEMO.md`, engines in `template/src/styles/<id>/`, and demos in `template/src/demos/<id>/`.
- **Pipeline and audio** live in `scripts/a2v.mjs`, `scripts/lib/*.mjs`, and `scripts/*.py` (Python environment in `template/.venv`). Bundled Mixkit BGM and its static beat grids live in `assets/audio/bgm/`. [Audio attribution](assets/audio/ATTRIBUTION.md)
- **Authoring guides** are [SKILL.md](SKILL.md), [DIRECTOR.md](DIRECTOR.md), and [TECHNIQUE.md](TECHNIQUE.md).

## Commands

```bash
npm ci --prefix template
npm --prefix template run studio
uv sync --project template
node scripts/a2v.mjs doctor
node scripts/a2v.mjs <init|research|ingest|assets|generate-asset|check-script|voice|music|storyboard|render|patch-beat|check|stills|index|catalog>
npm --prefix template run typecheck
node --test tests/*.test.mjs
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py" -v
```

Studio uses all 20 bundled MP3s in `template/public/demo-audio/`. Normal production defaults to 16:9, 45–60 seconds, procedural scenes, and automatic music. Explicit options enable 9:16, 2–5 minute scripts, user audio, real or generated assets, storyboard approval, and beat-level edits. Automatic TTS selects MiniMax when its key is present and Edge otherwise. Explicit engines include Edge, MiniMax, OpenAI, ElevenLabs, and WhisperX-aligned user audio.

## Non-Obvious Invariants

1. **1-based frame clock.** `FilmView` sets `f = r + 1`. SRT uses `[(from - 1) / fps, to / fps)`. Foley uses `1..totalFrames`. Reliable beats and downbeats from `beat_grid.json` support deterministic music alignment without librosa for bundled tracks.
2. **Aspect-aware layout.** Landscape is 1920×1080 with `safeBottom = 910`. Portrait is 1080×1920 with `safeBottom = 1600`. Project text bounds into the selected aspect. Readable text needs `fontSize >= 40`.
3. **Chromium determinism.** Use HTML or `<foreignObject>` for lettering inside CSS-transformed SVG. Scale staged raster assets inside stateless `<svg><image>` rather than CSS-transformed `<img>` to avoid Blink `ImageQualityController` cold/warm drift. Three.js camera, lights and transforms use pure current-`frame` math with zero `useFrame` and zero `backdropFilter`. Render Three.js compositions with ANGLE.
4. **Catalog source of truth.** Update [styles/catalog.json](styles/catalog.json) and run `node scripts/a2v.mjs catalog` to regenerate README and the samples manifest and gallery.
5. **Acceptance.** The nine gates include richness `meanDiff >= 7.0`, motion quality (`192x108` 15-frame lag active 12x12 blocks `>= 15%` at `eps >= 2.5` without `>= 36` dead frames, plus no `2..15` frame blank flash `std < 4.0`), final AAC within −17 to −15 LUFS and at most −1.5 dBTP, a −2.0 dBTP master WAV target, and three-frame cold/warm pixel identity.
6. **Test contracts and git hygiene.** Changes to examples in `SKILL.md`, `TECHNIQUE.md`, and `styles/*/STYLE.md` must pass [tests/docs-examples.test.mjs](tests/docs-examples.test.mjs). `runs/` and `template/src/films/` are ignored. Keep `.audit/` untracked unless explicitly requested.

## Current State (2026-12-03)

Branch `main` carries the v8.1 release with 20 catalog styles across seven worlds (adding `history-geo`: `war-chronicle` and `archival-parallax`), backed by 143 Node tests and 25 Python tests. Studio and the sample gallery cover all 20 catalog styles.

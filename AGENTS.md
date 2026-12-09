# anything2video

Remotion 30 fps 16:9 / 9:16 explainer & story engine (`template/src/core/`, `template/src/styles/<id>/`, `scripts/a2v.mjs`).

## Commands

```bash
npm --prefix template run typecheck
node scripts/a2v.mjs lint --repo
node scripts/a2v.mjs lint --film <runDir> [--motion]
node scripts/a2v.mjs schema [script|contracts|foley|styles|aspect|readability|motion]
node --test tests/*.test.mjs
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py" -v
```

## Non-Static Invariants

1. `useFilm().frame` is 1-based (`remotionFrame + 1`); SRT uses `[(from-1)/30, to/30)`.
2. Scroll oversized SVG stages via `<g transform>` inside a viewport `<svg>`, never CSS-transform an oversized `<div>`; render Three.js purely from `frame` with ANGLE.
3. Keep scenes 100% procedural unless `--allow-real-assets`, `--assets-dir`, or `--allow-ai-images` is explicitly enabled.
4. Update `styles/catalog.json` + `node scripts/a2v.mjs catalog` together; keep `.audit/` untracked.
5. **Style Contract Extension Standard**: Every style in `styles/catalog.json` declares/inherits `contract` (`subtitleMode`, `narrationMode`, `defaultTts`, `defaultMusicMode`, `supportedSubtitleModes`, `supportedNarrationModes`) mirrored in `template/src/core/styleContracts.ts` and `styleIds.ts` (enforced by `a2v lint --repo`). Derive `safeBottom` and sampling bounds strictly via `getLayoutSpec(aspect, subtitleMode)` (`910/1600` for `'band'`, `1080/1920` for `'none'`). Use `PortalWindow` (`core/portal.tsx`) for cross-boundary morphing and `triggers.ts` for coordinate-triggered interaction & Foley. Visual-only beats use `durationSec` and optional `beat.score` (`synth:<era>` / `bgm:<mood>` / path) for Beat-anchored `beat-segments` scoring.
6. **Cinema Tension & `visual-only` Readability**: Shared tension primitives live in `template/src/core/narrative/{ma.ts,cinemaTension.tsx}` with style-native wrappers in `template/src/styles/{silhouette-cinema,storybook-life,sci-fi-chronicle,popup-book}/tension.tsx` (`MAX_NATIVE_MA_FRAMES = 35`, `MAX_BURST_SLASH_FRAMES = 5`; use high-contrast graphic Notan flashes rather than solid-color multi-frame flashes that fail `blankStd = 4.0`). `checkReadability` allows empty/pass-only `texts.json` only when `narrationMode === 'visual-only'`; `a2v check` attaches non-blocking `tension` telemetry (`scripts/telemetry_tension.py --summary-only`) to `report.json`.

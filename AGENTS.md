# anything2video

Remotion 30 fps 16:9 explainer & story engine (`template/src/core/`, `template/src/styles/<id>/`, `scripts/a2v.mjs`).

## Priority Hierarchy (Effect > Performance > Safety/Gates)

Applies to all new style expansions and existing style optimizations:

1. **Final Rendered Visual/Audio Quality First**: Visual craft, lighting/materials, composition, pacing, physics, and soundscape are the primary goal. Never compromise visual richness to satisfy a heuristic threshold, and never treat a green gate as proof of visual quality—verify rendered stills/MP4 (`contact.jpg`, `poster.jpg`, `stills`) with eyes.
2. **Performance Second**: Optimize render speed, SVG/Three.js cost, and incremental reuse only after final output quality meets the bar, without degrading visual fidelity. `a2v render` emits a non-blocking `speedWarning` in `render.meta.json` when exceeding `400 ms/frame` rather than discarding a rendered film.
3. **Safety, Contracts & Gates Third**: Default `a2v check` and `a2v lint --film` hard-block only the delivery integrity floor (corrupt streams, A/V sync, SRT sync, provenance, determinism, contract/type safety, safe-area overflow, broken/silent audio). Heuristic metrics (richness, Gate 9 motion/holds, silence/black intervals, stylistic readability thresholds, empty events) are recorded as non-blocking `advisories` / `warnings` by default; pass `--strict` to enforce them as hard blockers.

## Commands

```bash
npm --prefix template run typecheck
node scripts/a2v.mjs lint --repo
node scripts/a2v.mjs lint --film <runDir> [--motion]
node scripts/a2v.mjs lookdev --film <runDir>
node scripts/a2v.mjs schema [script|contracts|foley|styles|aspect|readability|motion|style <id>]
node --test tests/*.test.mjs
uv run --no-sync --project template python -B -m unittest discover -s tests -p "test_*.py" -v
```

For a presenter tutorial, run `node scripts/a2v.mjs studio guide` and follow the [production guide](styles/studio-host/TUTORIAL.md). Use `studio` commands with `--project` for the lesson. Keep private media outside the repository and review project art before importing it.

## Non-Static Invariants

1. `useFilm().frame` is 1-based (`remotionFrame + 1`); SRT uses `[(from-1)/30, to/30)`.
2. Scroll oversized SVG stages via `<g transform>` inside a viewport `<svg>`, never CSS-transform an oversized `<div>`; render Three.js purely from `frame` with ANGLE.
3. Keep scenes 100% procedural unless `--allow-real-assets`, `--assets-dir`, or `--allow-ai-images` is explicitly enabled.
4. Update `styles/catalog.json` + `node scripts/a2v.mjs catalog` together; keep new `.audit/` records untracked.
5. **Style Contract Extension Standard**: Every style in `styles/catalog.json` declares/inherits `contract` (`subtitleMode`, `narrationMode`, `defaultTts`, `defaultMusicMode`, `supportedSubtitleModes`, `supportedNarrationModes`) mirrored in `template/src/core/styleContracts.ts` and `styleIds.ts` (enforced by `a2v lint --repo`). Derive `safeBottom` and sampling bounds strictly via `getLayoutSpec(aspect, subtitleMode)` (`910` for `'band'`, full height for `'none'` and `'overlay'`). For `studio-host` overlays, reserve the face and caption regions in `STUDIO_LAYOUT` (`template/src/styles/studio-host/palette.ts`). Use `PortalWindow` (`core/portal.tsx`) for cross-boundary morphing and `triggers.ts` for coordinate-triggered interaction & Foley. Visual-only beats use `durationSec` and optional `beat.score` (`synth:<era>` / `bgm:<mood>` / path) for Beat-anchored `beat-segments` scoring.
6. **Cinema Tension & `visual-only` Readability**: Shared tension primitives live in `template/src/core/narrative/{ma.ts,cinemaTension.tsx}` with style-native wrappers in `template/src/styles/{silhouette-cinema,storybook-life,sci-fi-chronicle,popup-book}/tension.tsx` (`MAX_NATIVE_MA_FRAMES = 35`, `MAX_BURST_SLASH_FRAMES = 5`; use high-contrast graphic Notan flashes rather than solid-color multi-frame flashes that fail `blankStd = 4.0`). `checkReadability` allows empty/pass-only `texts.json` only when `narrationMode === 'visual-only'`; `a2v check` attaches non-blocking `tension` telemetry (`scripts/telemetry_tension.py --summary-only`) to `report.json`.

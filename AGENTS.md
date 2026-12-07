# anything2video

Remotion 30 fps 16:9 / 9:16 explainer & story engine (`template/src/core/`, `template/src/styles/<id>/`, `scripts/a2v.mjs`).

## Commands

```bash
npm --prefix template run typecheck
node scripts/a2v.mjs lint --repo
node scripts/a2v.mjs lint --film <runDir> [--motion]
node scripts/a2v.mjs schema [script|foley|styles|aspect|readability|motion]
node --test tests/*.test.mjs
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py" -v
```

## Non-Static Invariants

1. `useFilm().frame` is 1-based (`remotionFrame + 1`); SRT uses `[(from-1)/30, to/30)`.
2. Scroll oversized SVG stages via `<g transform>` inside a viewport `<svg>`, never CSS-transform an oversized `<div>`; render Three.js purely from `frame` with ANGLE.
3. Keep scenes 100% procedural unless `--allow-real-assets`, `--assets-dir`, or `--allow-ai-images` is explicitly enabled.
4. Update `styles/catalog.json` + `node scripts/a2v.mjs catalog` together; keep `.audit/` untracked.

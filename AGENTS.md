# anything2video — Agent Instructions

> Topic + physical style engine producing 1080p@30fps Chinese explainer videos via Remotion, MiniMax TTS, and procedural Python Foley.

## Stack & Layout

- **Core engine**: [template/src/core/](template/src/core/) (Remotion 4.0.507, React 19, TypeScript 5.9, `hanzi-writer-data`, `hersheytext`, `perfect-freehand`).
- **Styles & demos**: [styles/catalog.json](styles/catalog.json) (10 styles: `chalkboard`, `dark-tech`, `flat`, `guofeng`, `kinetic-type`, `paper-collage`, `print`, `retro-crt`, `sand`, `sketch`), per-style [STYLE.md](styles/README.md) & `DEMO.md`, engines in `template/src/styles/<id>/`, demos in `template/src/demos/<id>/`.
- **Pipeline & audio**: `scripts/a2v.mjs` (11 CLI subcommands), `scripts/lib/*.mjs`, `scripts/*.py` (`template/.venv`), bundled BGM in [assets/audio/ATTRIBUTION.md](assets/audio/ATTRIBUTION.md).
- **Authoring guides**: [SKILL.md](SKILL.md), [DIRECTOR.md](DIRECTOR.md), [TECHNIQUE.md](TECHNIQUE.md).

## Commands

```bash
npm ci --prefix template && uv sync --project template && node scripts/a2v.mjs doctor
node scripts/a2v.mjs <init|research|check-script|voice|music|render|check|stills|index|catalog>
npm --prefix template run studio      # Remotion Studio (uses template/public/demo-audio/*.mp3)
npm --prefix template run typecheck
node --test tests/*.test.mjs          # Includes Chromium determinism & docs-examples tests
./template/.venv/bin/python -m unittest discover -s tests -p "test_*.py" -v
```

## Non-Obvious Invariants

1. **1-based frame clock**: `FilmView` sets `f = r + 1`; `writeSrt` uses `[(from - 1) / fps, to / fps)`; `foley.py` uses `1..totalFrames`.
2. **Chromium determinism**: Never place raw `<text>` inside CSS-transformed `<svg>` elements—use HTML or `<foreignObject>` so cold stills match warm sequential renders.
3. **Catalog single source of truth**: Edit [styles/catalog.json](styles/catalog.json), then run `node scripts/a2v.mjs catalog` to regenerate [README.md](README.md), [samples/manifest.json](samples/manifest.json), and [samples/index.html](samples/index.html).
4. **Hardened gates**: 8 acceptance gates require readability (`y + height <= 910` above the 170px subtitle band, `fontSize >= 40`), richness (`meanDiff >= 7.0`), audio (`-17..-15 LUFS`, master WAV `-2.0 dBTP`, final AAC `<= -1.5 dBTP`), and 3-frame cold/warm pixel identity.
5. **Test contracts & git hygiene**: Any TSX/script sample changes in `SKILL.md`, `TECHNIQUE.md`, or `styles/*/STYLE.md` must pass [tests/docs-examples.test.mjs](tests/docs-examples.test.mjs). `runs/` and `template/src/films/` are gitignored; keep `.audit/` untracked unless explicitly asked.

## Current State (2026-12-02)

- Branch `refactor/topic-style`: PR 1–4 implemented, locally committed (`e62477c`), 10/10 showcase demos rendered & gate-checked (`blind-qa` verified); not yet pushed or merged to `origin/main`.

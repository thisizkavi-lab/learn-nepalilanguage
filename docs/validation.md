# Validation and review status

13 December 2026 · Branch: `improve/nepali-learning-foundation`

## Implemented scope

- More Writing: compact searchable pagination, 215 retained prompts, saved-draft view, a native-dialog editor, optional English assistance, export, and honest handling of failed storage.
- Reading: all 17 guided stories, an external shelf with six book/collection choices and one separate language-study reference, resume reading, optional illustrations, and session-only operation when storage fails.
- Lessons: real search, keyboard-accessible curriculum groups, mobile focus and inert navigation, one title, and reloadable section routes. All 106 rendered lesson links remain.
- Curriculum: six retitled chapters and narrow script, repetition-request, and railway corrections; no broad rewrite of the author's prose.
- Vocabulary: 22 original Artico actions mapped to 23 existing Nepali IDs, with replay and reduced-motion handling. All 64 entries in the pilot chapter remain; existing study preferences and progress are retained.
- Documentation: original-site audit, curriculum review, Artico provenance and mappings, and the multilingual product brief.

This branch does **not** contain complete new teaching-language editions, an imported full-text library, or the complete Artico illustration catalog. Those remain documented next stages. Existing Nepali translations have not received a comprehensive linguistic review.

## Checks completed

| Check | Result | What it establishes |
| --- | --- | --- |
| `npm ci --ignore-scripts --no-audit --no-fund` | Passed after repairing the existing inconsistent lockfile | A clean dependency install is reproducible. |
| `npm run test:flows` | 53 checks passed | Writing filters, pagination, numeric/Devanagari search, saved responses, reloads, cross-tab preservation, failed storage, mobile focus, skip links, lesson routes, and reading navigation/progress. |
| `npm run test:body` | 7 tests passed | Original asset provenance, all pilot IDs and mappings, retained preferences/notes/status, replay events, visibility cleanup, reduced motion, and bundle-load fallback. |
| `npm run build:body` | Passed | Rebuilds 22 scenes from hash-verified original Artico JSX/CSS without adding React to the browser runtime. |
| `npm run lint` | Passed | The repository's existing TypeScript configuration reports no errors. |
| `npm run build` | Passed with existing static-site limitations | The configured Vite entry builds; it does not validate a complete multipage deployment. |
| `git diff --check` | Passed | No whitespace errors in the patch. |
| Content comparison against `9b40cbbb80da8b59694e832281864e8b52210bac` | Passed | All 107 source course IDs and their order are retained, including all 96 numbered lessons. Exactly ten intended entries changed. |
| Original content comparison | Passed | `js/writing-prompts-data.js`, `js/practice.js`, `js/reading-stories.js`, and `js/vocabulary-data.js` remain byte-for-byte identical. |

The 53 flow checks run the actual page HTML and application scripts in jsdom. The seven body tests use the actual vocabulary page, data, and generated illustration bundle. Network and browser-only services are isolated. These checks do not render CSS or validate native-browser focus trapping, pronunciation, or visible animation timing.

The lockfile repair also adds pinned `jsdom` as a development-only dependency for these checks. Runtime pages still use ordinary static HTML, CSS, and JavaScript.

## Build and deployment distinction

The existing Pages workflow uploads the repository directly and deploys only on a push to `main` or a manual workflow dispatch. This branch keeps that deployment method. Vite currently builds the `index.html` entry and warns that the existing non-module `data.js` and `script.js` references cannot be bundled; it also reports the existing large map-related bundle. A successful Vite build is therefore **not** proof that its `dist/` folder is a complete replacement for the Pages artifact. This change does not propose deploying that folder.

## Visual verification still pending

The original public pages were inspected and captured in [the site audit](site-audit.md). The local preview URL was explicitly blocked by the browser's security policy. No alternate browser surface, tunnel, or URL was used to bypass that restriction. There are no verified screenshots of the new layout in this branch.

Before merging, review the changed pages in a permitted browser environment:

1. `index.html#lesson-01` and a copied lesson-section URL: desktop/mobile hierarchy, search, menu visibility, focus, and long Nepali text.
2. `practice.html#more` and `practice.html#more?id=1`: filters, draft reopening, native dialog/Escape/focus, text input helpers, export, and print layout.
3. `reading.html#library` and an existing story URL: library browsing, optional art, translation, progress, and an actual Nepali speech voice when available.
4. `vocabulary.html#lesson-14`, Study Nepali: all body actions, timing/replay, English toggle, status filtering, both themes, narrow widths, and reduced motion.

Native Nepali audio quality, visual layout, contrast, and print pagination remain review items. The existing 3D map's WebGL fallback also remains a separate issue recorded in the audit.

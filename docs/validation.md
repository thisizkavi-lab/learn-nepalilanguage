# Validation and review status

13 December 2026 · Branch: `improve/nepali-learning-foundation`

## Implemented scope

- More Writing: compact searchable pagination, 215 retained prompts, saved-draft view, a native-dialog editor, optional English assistance, export, and honest handling of failed storage.
- Reading: all 17 guided stories plus four published Nepal-authored readers (33 main-story paragraphs), searchable by title/creator/topic, with source-edition credits, exact source text, optional word help, completion, and last-opened state. The six external book/collection choices and one separate language reference remain.
- Saved reading words: selected forms keep their contextual meaning, exact paragraph, story link, and source credits. Vocabulary's separate saved collection offers search, romanization, 24-item pages, removal/Undo, and JSON export. Corrupt data is preserved; temporary records are clearly labelled and can be exported on the same page.
- Reader accessibility and audio: only glossed words are interactive; Nepali language tags and live word feedback are supplied. Mobile navigation is inert when closed, skip links preserve story routes, and browser audio requires an exact Nepali primary language tag. Source text is never replaced by audio or invented translations.
- Lessons: real search, keyboard-accessible curriculum groups, mobile focus and inert navigation, one title, and reloadable section routes. All 106 rendered lesson links remain.
- Curriculum: six retitled chapters and narrow script, repetition-request, and railway corrections; no broad rewrite of the author's prose.
- Vocabulary: 22 original Artico actions mapped to 23 existing Nepali IDs, with replay and reduced-motion handling. All 64 entries in the pilot chapter remain; existing study preferences and progress are retained.
- Teaching languages: five complete starter units in Japanese and Arabic, each with 223 teaching blocks and 37 shared UI strings. The selector supports real editions, preserves the active lesson/section, and explicitly labels draft coverage and English fallback.
- Multilingual content protection: current-source SHA-256 checks, exact block/placeholder validation, protected Nepali examples, language-independent section routes, Arabic prose with left-to-right charts, and asynchronous focus/selection protection.
- Source accuracy: a bounded review of the five starter units, including vowel signs, consonant clusters, realistic learning expectations, greeting register, and three repaired name-table cells. See [the editorial record](starter-edition-editorial.md).
- Documentation: original-site audit, curriculum review, Artico provenance and mappings, multilingual implementation guide, language review notes, and the product brief.

The Japanese and Arabic starter editions are complete **draft previews**, not translations of all 106 course entries. The other requested teaching languages, a broader range of published reading, and the complete Artico illustration catalog remain next stages. The four imported readings preserve published Nepali main-story text; their added English titles, reading notes, and 26 word glosses are draft assistance. Independent language review is pending, and the wider Nepali vocabulary has not received a comprehensive linguistic review.

## Checks completed

| Check | Result | What it establishes |
| --- | --- | --- |
| `npm ci --ignore-scripts --no-audit --no-fund` | Passed after repairing the existing inconsistent lockfile | A clean dependency install is reproducible. |
| `npm run test:flows` | 53 checks passed | Writing filters, pagination, numeric/Devanagari search, saved responses, reloads, cross-tab preservation, failed storage, mobile focus, skip links, lesson routes, and reading navigation/progress. |
| `npm run test:body` | 7 tests passed | Original asset provenance, all pilot IDs and mappings, retained preferences/notes/status, replay events, visibility cleanup, reduced motion, and bundle-load fallback. |
| `npm run test:teaching` | 38 tests passed | All ten real translated units, 223-block coverage in each edition, exact Nepali characters, SVG geometry, stable section URLs, source drift, malformed translations, storage/network failure, literal text rendering, language races, and retained keyboard focus. |
| `npm run test:reading` | 32 tests passed | Published text and rights metadata, exact paragraph rendering, search, selection, source-credit exports, persistence across pages, concurrent-tab preservation, corrupt/blocked storage, saved-word limits, catalog isolation, Undo/focus, mobile navigation, skip routes, and audio-language/state handling. |
| Source PDF comparison | Passed | All 33 main-story paragraphs were compared against source-page renderings, with a second in-session comparison. All four downloaded PDF hashes match the provenance records. No independent human editorial approval is implied. |
| CSS and JavaScript syntax | Passed | Both changed stylesheets parse with PostCSS; the reader, vocabulary application, shared store, and published data pass JavaScript syntax checks. |
| `npm run check:teaching` | Passed | The generated source manifest matches the canonical English lessons and their current revisions. |
| `npm run build:body` | Passed | Rebuilds 22 scenes from hash-verified original Artico JSX/CSS without adding React to the browser runtime. |
| `npm run lint` | Passed | The repository's existing TypeScript configuration reports no errors. |
| `npm run build` | Passed with existing static-site limitations | The configured Vite entry builds; it does not validate a complete multipage deployment. |
| `git diff --check` | Passed | No whitespace errors in the patch. |
| Content comparison against `9b40cbbb80da8b59694e832281864e8b52210bac` | Passed | All 107 source course IDs and their order are retained, including all 96 numbered lessons. Twelve intended entries changed in the first two stages; the published-reading stage does not modify the canonical course or teaching editions. |
| Original content comparison | Passed | `js/writing-prompts-data.js`, `js/practice.js`, `js/reading-stories.js`, and `js/vocabulary-data.js` remain byte-for-byte identical. |

The 53 flow checks run the actual page HTML and application scripts in jsdom. The seven body tests use the actual vocabulary page, data, and generated illustration bundle. The teaching suite combines 30 focused runtime checks with eight integration tests against the actual source files and index page. Its files remain unchanged in this reading stage. The new reading suite includes 13 reader/content integration tests and 19 store/Vocabulary tests. Network and browser-only services are isolated. A computed-display check confirms that author CSS does not expose hidden audio controls; it is not layout rendering. These checks do not validate native-browser focus trapping, pronunciation, Arabic shaping, or visible animation timing.

The lockfile repair also adds pinned `jsdom` as a development-only dependency for these checks. Runtime pages still use ordinary static HTML, CSS, and JavaScript.

## Build and deployment distinction

The existing Pages workflow uploads the repository directly and deploys only on a push to `main` or a manual workflow dispatch. This branch keeps that deployment method. Vite currently builds the `index.html` entry and warns that the non-module `data.js`, `course-language.js`, and `script.js` references cannot be bundled; it also reports the large map-related bundle. A successful Vite build is therefore **not** proof that its `dist/` folder is a complete replacement for the Pages artifact. This change does not propose deploying that folder.

## Visual verification still pending

The original public pages were inspected and captured in [the site audit](site-audit.md). The local preview URL was explicitly blocked by the browser's security policy. No alternate browser surface, tunnel, or URL was used to bypass that restriction. There are no verified screenshots of the new layout in this branch.

Before merging, review the changed pages in a permitted browser environment:

1. `index.html#lesson-01` and a copied lesson-section URL: desktop/mobile hierarchy, search, menu visibility, focus, and long Nepali text.
2. `practice.html#more` and `practice.html#more?id=1`: filters, draft reopening, native dialog/Escape/focus, text input helpers, export, and print layout.
3. `reading.html#library`, an existing story URL, and `reading.html#published-nepal-readers/published-muna-milan`: library search, published/guided hierarchy, Nepali text measure, source details, selected-word saving, optional art/translation, progress, and an actual Nepali speech voice when available.
4. `vocabulary.html#lesson-14`, Study Nepali: all body actions, timing/replay, English toggle, status filtering, both themes, narrow widths, and reduced motion.
5. `index.html?learn=ja#intro` and `index.html?learn=ar#intro`: all five starter units, language selection and reload, localized search, copied section URLs, long Arabic/Japanese lines, Nepali glyphs, chart order, focus, and the explicit English fallback on `#lesson-02`.
6. `vocabulary.html#saved-reading`: long source paragraphs, filters, romanization, pagination, removal/Undo, credits, and JSON export on desktop/mobile. Verify same-page export and honest temporary state when browser storage is unavailable.

Native Nepali audio quality, visual layout, contrast, and print pagination remain review items. Japanese and Arabic have received cross-checks within this implementation, not independent native-editor or Nepali-teacher signoff; both editions and every translated lesson remain marked `draft`. The existing 3D map's WebGL fallback also remains a separate issue recorded in the audit.

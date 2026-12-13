# Teaching-language editions

This is a **five-unit translation preview**, not a claim that the whole course is translated. English remains the complete authored course. The preview adds Japanese and Arabic explanations for these existing units:

| Unit ID | English source |
| --- | --- |
| `intro` | Intro |
| `script-basics` | 0.1 Script basics |
| `barakhari-matrix` | 0.2 The Barakhari Matrix |
| `checkpoint` | 0.3 Checkpoint |
| `lesson-01` | 01 Greetings |

The English source still lives in `js/data.js`. Translation does not change the lesson IDs, Nepali examples, pronunciation examples, alphabet charts, navigation sequence, or saved writing data. Other course units display their complete English version with an explanation in the selected teaching language.

## Files and URLs

- `content/teaching/source.json`: extracted source blocks, source hashes, UI source labels, and protected-node references.
- `content/teaching/ja.json` and `ar.json`: plain translated text and review metadata.
- `scripts/build_teaching_source.mjs`: regenerates the manifest from the authored source.
- `js/course-language.js`: loading, validation, safe rendering, selection, and status messages.
- `css/course-language.css`: compact controls, draft/fallback notices, and local writing direction.
- `js/script.js`: lesson routing and the asynchronous render guard.

Use `index.html?learn=ja#intro` or `index.html?learn=ar#lesson-01`. A valid `learn=en|ja|ar` query parameter takes precedence over the browser preference. An absent or invalid parameter falls back to a valid saved preference, then English. Selecting a language preserves other query parameters and the current lesson/section hash. Preference storage is optional; a blocked storage API does not prevent learning.

## Source and edition contracts

The source is versioned with `schemaVersion: 1`. Each lesson contains its original title, `sourceRevision`, `blocks`, and `protectedNodes`. `sourceRevision` is the lowercase hexadecimal SHA-256 of the exact UTF-8 string:

```text
original title + newline + original raw HTML content
```

Do not normalize whitespace or HTML before computing this hash.

A block contains:

- A stable opaque `id`, such as `lesson-01.b0001`.
- `path`: child-element indices from the parsed lesson fragment/body.
- `tag` and `sourceHtml`: the original element type and inner HTML snapshot.
- `template`: direct prose with numbered `{{0}}` placeholders.
- `slots`: original child elements or immutable Nepali text.
- `heading`: editorial metadata.

An element slot has `type: 'element'`, its index among **childNodes** (including text nodes), and its original `outerHTML` in `source`. A text slot has `type: 'text'` and the exact immutable text in `source`. Paths use child **elements**; element slots use child **nodes**. These are deliberately different.

An edition has `schemaVersion`, `locale`, `dir`, `reviewStatus`, `ui`, and `lessons`. Each translated lesson has `title`, the matching `sourceRevision`, `reviewStatus`, and a `blocks` object mapping every source block ID to one translated template string. Every placeholder must occur exactly once. The wording and placeholder order may change to suit the target language; their identities must remain intact.

UI values are plain strings. `CourseLanguage.ui(key, fallback)` accepts both the common runtime keys and additional keys from `source.uiSource`, including `part-0` and `category-1-0`. Count placeholders such as `{count}` are replaced by the caller.

## Runtime API

Load `js/course-language.js` before the main lesson script. The page supplies `#course-language-controls` and `#course-language-status`.

```js
const language = window.CourseLanguage;

// The selected locale is set synchronously, before any resource is awaited.
const initialLoad = language.init({ onChange: refreshCourse });
const selected = language.getLocale();

// The original lesson object must contain its unchanged id, title, and content.
const result = await language.resolveLesson(originalLesson);
```

`init()` does not call `onChange`; the page performs its own initial render. `setLocale('ja')` updates the preference and URL immediately, loads that edition, and calls `onChange` only if the selection is still current. Controls stay usable during loading.

`resolveLesson()` returns:

```js
{
  title,
  content,
  locale,           // Actual lesson language; 'en' for a fallback.
  dir,              // Direction of its explanatory prose.
  requestedLocale,  // The selection at the start of this request.
  status,           // translated | english | missing | stale | unavailable
  reviewStatus,     // draft | reviewed | original
  lessonId,
  reason            // Present for a fallback.
}
```

The page must reject outdated asynchronous results before replacing its lesson DOM. Check both a monotonically increasing render token and the current selected locale. The runtime does not render the main lesson or change its route.

After accepting a result, insert its title as **text**, insert its validated `content`, apply the actual lesson `lang`, and call `refreshStatus(result)`. The manager also accepts `refreshStatus({status: 'loading', requestedLocale})`. It ignores status updates for a locale that is no longer selected.

Other helpers:

- `getTitle(id, fallback)` supplies a navigation title from a loaded edition whose revision matches the loaded manifest. It is not a substitute for verifying the actual lesson through `resolveLesson()`. Known rejected lessons return the fallback title.
- `getStrings()` returns a fresh plain object of UI strings.
- `ui(key, fallback)` returns a translated UI string or its fallback.

## Validation and failure behavior

A non-English lesson is accepted only when:

1. The source and edition resources load with the expected schema and locale.
2. The lesson exists in both resources.
3. The edition revision matches the source manifest.
4. Web Crypto verifies the current original title and raw HTML against that revision.
5. Every source block has exactly one translation, with no extra block IDs.
6. Every source and translated template contains each numbered slot exactly once.
7. Every path, original inner HTML snapshot, and captured child element matches.
8. Every direct child element is retained through an element slot.

All source nodes and slots are captured **before** any block changes. This preserves nested references when a translated parent reorders its inline children. Translated prose is created with `document.createTextNode`; it is never parsed as HTML. Original embedded elements are reinserted as their original DOM nodes. Immutable Nepali text is inserted exactly, using a left-to-right language isolate where appropriate.

Any validation failure returns the complete original English lesson and original title. There is no partially translated lesson assembled from whichever blocks happened to succeed. The status distinguishes unavailable resources, units outside the preview, and source changes that make an edition stale. Network failures can be retried through the notice or by selecting the language again. After editing source or edition files, reload the page to replace its cached manifest.

Draft status is the default. A lesson displays as reviewed only when both the edition and lesson explicitly declare `reviewStatus: 'reviewed'`. A draft banner must remain visible until the translation has actually received the appropriate review.

## Direction and routing

The three-column page geometry stays left to right. Arabic applies to the local UI regions and explanatory blocks. Tables, charts, SVGs, and pronunciation examples retain their original ordering. Nepali remains left to right. Previous/next arrows mirror with the Arabic navigation direction.

Translated blocks receive `data-lesson-block`. They do **not** receive `data-block-id`, and the runtime does not rewrite heading IDs. The existing `lesson--section-N` routes continue to use the same heading order in every edition. The main renderer uses the English source to decide whether to remove a duplicate title, so a translated title cannot accidentally shift section numbering.

## Updating or extending an edition

1. Edit the authored English source deliberately; do not rewrite it merely to fit translation machinery.
2. Run `node scripts/build_teaching_source.mjs` and inspect the manifest diff. The extractor reuses existing block IDs where possible.
3. Update every affected translated lesson, including its revision and full block set. Keep draft status until review is complete.
4. Retain all placeholders, Nepali examples, pronunciation guidance, and chart structure. Check source-specific explanatory assumptions rather than translating English grammar mechanically.
5. Run the DOM regression checks and the multilingual checks added alongside the runtime. Confirm both the successful translation path and complete English fallback for a deliberately stale edition.
6. Inspect desktop/mobile layouts, Arabic text direction, native controls, and section-link reloads in an authorized browser before claiming visual verification.

Useful baseline commands:

```sh
node --check js/course-language.js
node --test scripts/test_teaching_runtime.mjs
npm run test:flows
npm run build
```

DOM tests can validate loading, hashes, placeholders, data preservation, and navigation. They do not prove visual layout, typography, pronunciation quality, or the correctness of the Japanese/Arabic wording. JSDOM tests that exercise successful verification need `window.crypto.subtle` from Node's `webcrypto` and a `TextEncoder` supplied to the test window.

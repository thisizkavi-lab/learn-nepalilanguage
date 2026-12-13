# Artico vocabulary reuse: body-action pilot

Implemented 13 December 2026.

## What learners can use

Open `vocabulary.html#lesson-14` and select **Study Nepali**. The chapter begins with short body-action demonstrations, using the existing Nepali labels, romanization, notes, audio controls, and progress IDs. English meanings can be hidden. Each demonstration plays once when it enters view and has a replay button; reduced-motion preferences keep the artwork still.

There are **22 original demonstrations attached to 23 existing entries**. The difference is intentional: the source has one “sweat / perspire” animation, while the Nepali vocabulary has separate entries for those two English headwords. All 64 chapter entries remain available once each as study cards. The earlier body-parts overview remains available below the demonstrations.

Fresh visitors start in Study Nepali. Existing saved choices of Book pages, Study Nepali, Practice, or Word list are preserved. The change does not clear notes, progress, or preferences.

## Exact source and provenance

The original source files are from `thisizkavi-lab/artico-web`, pinned to commit **`0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36`**:

- [VocabularyBodyMotion.jsx](https://github.com/thisizkavi-lab/artico-web/blob/0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36/src/web/VocabularyBodyMotion.jsx) — Git blob `6922a1908654290182e2f0a35de710e7e35d1791`.
- [vocabulary-body-motion.css](https://github.com/thisizkavi-lab/artico-web/blob/0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36/src/web/vocabulary-body-motion.css) — Git blob `c2269736fdc2a5aaa002d7fe0a17193f9c1c6164`.

Byte-for-byte copies are retained under `assets/artico-body-motion/source/`. The build verifies these Git blob hashes before producing output. The SVG paths, character geometry, colors, action choices, and keyframe animation CSS come from those files. They were not redrawn or approximated.

## How the port works

Run:

```sh
npm run build:body
```

The build uses the project's existing TypeScript development dependency to compile the original JSX. It calls only the pure SVG `Stage` component; calling any React hook is a build error. A small serializer writes the original SVG element tree, preserving SVG attribute names and escaping text. The build rejects unexpected elements and external SVG references.

Outputs include 22 standalone SVG files and `body-motion.json`, which contains the same SVG markup plus the source commit and verified entry mapping. The website loads this bundle only when matching vocabulary cards are rendered. Plain JavaScript replaces the original React visibility/replay wrapper. The original animation stylesheet is imported without modification. No React dependency is added to the website runtime.

The adapter is explicit about existing entry IDs and expected English senses. It verifies those against the generated bundle before displaying an action. A changed or mismatched sense fails closed instead of silently attaching the wrong visual. Nepali labels are read from `js/vocabulary-data.js`; this pilot introduces no new translations.

## Validation performed

The structural regression checks are preserved in `scripts/test_artico_body_motion.mjs` and can be rerun with `npm run test:body`. They use the actual page, application, and vocabulary data in jsdom; they do not simulate a visual browser approval.

- Verified both upstream source files against their recorded Git blob hashes.
- Rebuilt all 22 scenes successfully with the existing TypeScript installation.
- JavaScript syntax and whitespace checks passed.
- Exercised the actual vocabulary application and real data in a DOM harness: lesson 14 renders 64 unique study cards, including all 23 motion mappings, without duplicate entry IDs.
- Verified SVG namespace and action identity for every rendered demonstration.
- Verified replay works without opening the surrounding card's detail drawer, including keyboard event isolation.
- Verified the English toggle persists its preference, learning-status filtering applies, and an explicit saved Book pages preference survives.
- Verified reduced-motion mode does not start or replay animation.
- Simulated an unavailable illustration bundle: vocabulary labels and all 64 cards remain usable, with a clear illustration fallback.

Browser preview was blocked by the browser's security policy. Animation timing, responsive layout, and contrast therefore remain visually unverified; the DOM checks above establish behavior and structure, not a visual approval.

## Content review still needed

The existing vocabulary data sometimes combines a noun and a verb in one label, such as “cough” and “sweat.” Some romanization or audio preprocessing also needs review: the shiver entry contains alternatives separated by a slash, while the current generic audio helper takes the first alternative. This pilot preserves existing data and does not certify those translations or pronunciations.

“Shake your head” and “shrug” currently belong to the source's body-parts module. The new study layout groups their existing IDs with actions without changing the source module, progress keys, or translations. A later curriculum pass can correct the classification explicitly.

## Verified entry mapping

The Nepali text below is copied from the current vocabulary data for review, not newly translated.

| Existing ID | Existing English headword | Existing Nepali text | Original Artico action |
| --- | --- | --- | --- |
| L14-M003 | blink | आँखा झिम्क्याउनु | blink |
| L14-M004 | blush (action) | लाजले अनुहार रातो हुनु | blush (action) |
| L14-M006 | bow (gesture) | झुक्नु; शिर निहुराएर अभिवादन गर्नु | bow (gesture) |
| L14-M007 | breathe | सास फेर्नु | breathe |
| L14-M011 | clap | ताली बजाउनु | clap |
| L14-M012 | cough | खोकी; खोक्नु | cough |
| L14-M013 | cry | रुनु | cry |
| L14-M023 | frown | निधार खुम्च्याउनु; असन्तुष्ट भाव देखाउनु | frown |
| L14-M024 | grin | दाँत देखिने गरी हाँस्नु | grin |
| L14-M028 | hold your breath | सास रोक्नु | hold your breath |
| L14-M030 | laugh | हाँस्नु | laugh |
| L14-M032 | lick | चाट्नु | lick |
| L14-M036 | nod | टाउको हल्लाएर सहमति जनाउनु | nod |
| L14-M039 | perspire | पसिना आउनु; पसिना निकाल्नु | sweat / perspire (formal verb) |
| L14-M040 | shake your head | टाउको हल्लाउनु (प्रायः असहमति जनाउन) | shake your head |
| L14-M042 | shiver | जाडो/डरले काम्नु | shiver |
| L14-M044 | shrug | काँध उचाल्नु (थाहा नभएको/मतलब नभएको जनाउन) | shrug |
| L14-M045 | sigh | लामो सास फेर्नु; सुस्केरा हाल्नु | sigh |
| L14-M046 | smile | मुस्कुराउनु | smile |
| L14-M047 | sneeze | हाच्छिउँ गर्नु | sneeze |
| L14-M048 | snore | घुर्नु | snore |
| L14-M050 | suck | चुस्नु | suck |
| L14-M051 | sweat | पसिना; पसिना आउनु | sweat / perspire (formal verb) |

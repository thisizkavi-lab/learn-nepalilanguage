# Learn Nepali: handwriting system, not a glyph collection

## The actual scope

The app has 583 picker positions, 547 distinct strings. The 49 initial alphabet models are 13 vowel-shelf and 36 consonant-shelf items (33 simple consonants plus क्ष, त्र, ज्ञ); 36 repeat in the Barakhari table. The remaining distinct items are 396 marked Barakhari forms, 10 digits, 7 special signs/symbols, 45 consonant combinations, and 40 words. Names, arbitrary sentences and additional vocabulary form an open-ended input space. The 12-column legacy Barakhari is not the entire script: it omits ृ, present in वृक्ष and कृषि; chandrabindu is distinct from anusvara. Do not count displayed forms as demonstrated stroke motions.

## Principle

Separate **spelling**, **printed shape**, and **handwriting motion**. Unicode specifies an encoded sequence; a Nepali-localized shaping engine produces glyphs and ligatures; neither tells us where a human starts the pen or when it lifts. A single original model must determine animated ink, faint tracing, and the printable handwriting example. Retain direct original source references for shape and motion separately. When a model is not verified, show a correctly shaped printed reference and explain how the spelling fits together. Do not claim a stroke demonstration.

### Model structure

- Normalized Unicode text and language, original spelling, orthographic-syllable segmentation.
- Original directed paths for a base letter or named component, pen width, example style/version, baseline/headline, left/right/upper/lower attachment anchors and advance.
- Contextual recipe (component revision + explicit transform + ordered step IDs), or dedicated complete model where morphology changes or strokes cannot be safely composed.
- Shape source, stroke-order source, per-form review status, optional alternative gestures, and timing status (illustrative vs recorded). Keep source images out of the shipped application.
- Render the whole shaped text with the existing Nepali font as an independent reference. No tracing of individual Unicode codepoints through the displayed text. Dotted circle marks are instructional placeholders, not literal content. Use only reviewed directed paths for Watch.

## Build in stages, test before multiplying

1. **Alphabet**: already 49 reviewed original drawings, 226 stages. Refine geometry and joins with workbook exemplars, not an aesthetic font. Keep local clarity and handwritten variation.
2. **Numerals**: ०…९ are ten independent shapes, plus number-string spacing. Obtain Nepal-specific examples and stroke sequences; printed numeric glyphs alone cannot establish gestures.
3. **Barakhari**: workbook PDF p161 shows a complete क column and blank columns for learning transfer. Build 11 mark families and context-dependent exceptions; first validate six contrasting base rows (क, प, ट, र, झ, क्ष), 72 cells including their bare forms. ि visually extends before its whole cluster though encoded after it; ी/ा right, ु/ू lower and context-dependent, े/ै above, ो/ौ compound, ं above, ः right. रु and रू need their own reviewed recipes. Include ृ as an extension rather than silently altering the 12-column inventory.
4. **Special signs**: mark placement and shape have separate evidence; bind to an example letter, not the dotted-circle placeholder. Reuse verified ring/dot gestures only when the specific context fits; ॐ deserves its own source-checked model. Punctuation has spacing and baseline rules.
5. **Conjuncts**: the actual bundled Nepali font outputs 22 half+full pairs, 4 base+repha, and 19 fused glyphs for the 45 picker forms. This is a diagnostic for print shaping, not a handwriting verdict. Review half-form components, repha and rakar anchors, stacked/fused joins and exceptional recipes. Examples: स्त, र्क, क्र, श्र, ङ्ग and द्ध. Do not remove every right stem or overlay arbitrary full forms. Forty existing words contain 26 distinct consonant sequences, and 11 are absent even after counting क्ष त्र ज्ञ.
6. **Words and sentences**: segment into complete aksharas (orthographic syllables), never arbitrary codepoints. Teach how shapes connect, where a headline crosses, how vowel signs fit a cluster, and correct spacing. Work from actual examples: बि + रा + लो → बिरालो, त + रा + जु → तराजु, बुद्ध, शक्ति, रुचि, कृषि, हिँड्नु. Provide full printed trace and free writing whether or not every handwritten cluster has a reviewed sequence. Do not show an incomplete animation as an entire word demonstration.

## Interaction design

- Primary path: **Form letters → Build syllables → Use words and sentences**. Numbers are independently available. Keep a compact browse/search drawer for every reference item; show groups and base rows rather than 583 tiles.
- Each lesson: large printed form, one illustrated or contextual example, shared-geometry handwriting with numbered steps when reviewed, trace and memory writing. Optional real word examples lead directly to the existing word practice.
- For Barakhari show a consonant row and the selected form in context; for conjuncts separate spelling (constituents and halant) from final connected form and show a real word. Word workspace preserves the entire written word.
- The worksheet is an exit from the current lesson: an A4 letter/syllable/word page with appropriate practice, not one generic template. The revised alphabet page uses full page height with stroke order, letter-copy cells and four read/trace/write rows. For numbers, practice digits and values; for signs, use context and contrast; for words, use model, trace and memory writing lines.

## Acceptance gates

- Coverage inventory: displayable, reference-traceable, handwriting-shaped, stroke-order reviewed, actual recorded motion, and independently reviewed are separate statuses.
- Exact text roundtrip, no splitting conjuncts or combining marks, no clipped accent/below-base marks, accurate per-glyph headline and baseline, consistent pad/animation/worksheet geometry, no unintended crossings/counters or artificial disconnected joins.
- Compare original curves to clean source exemplars using normalized centerline discrepancy and topology; inspect numbered diagram separately because PDF raster placements have different aspect ratios. Measurements guide edits, not teacher certification.
- Hold out hard forms and real words: रु रू, त्रि त्रू, ज्ञि ज्ञौ, र्क क्र, द्ध, ङ्ग, श्र, क्ति, स्वा/स्थ्य, वृक्ष, संस्कृति. Native Nepali educator review is needed before advertising validated instruction for all contexts.
- Verify browser desktop/mobile, pointer and keyboard behavior, and one-page A4 output for every authored form. No generated animation is shipped before these gates.

## Primary references

- Nepal CEHRD grade 1 home-learning workbook, [p161 Barakhari](https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf#page=161), [p165 बिरालो](https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf#page=165), [p147 तराजु](https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf#page=147).
- CDC Mero Nepali grade 1, [p40 ऋ and ृ](https://learning.cehrd.gov.np/pluginfile.php/96/mod_resource/content/1/nepali%20g1.pdf#page=40).
- [Unicode 17, chapter 12 (Devanagari)](https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-12/); [Microsoft OpenType Devanagari shaping](https://learn.microsoft.com/en-us/typography/script-development/devanagari); [Unicode text segmentation](https://www.unicode.org/reports/tr29/). These specify writing-system and rendering behavior, not a universal handwritten stroke order.
- [Nepal basic grades 1–3 curriculum, p17](https://giwmscdnone.gov.np/media/pdf_upload/Basic%20Level%20%28Grade%201-%203%29%20Curriculum_vtgf727.pdf#page=17); [University of British Columbia Nepali conjuncts unit](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-6-conjunct-consonants/).
- Official [Grade 1 mathematics workbook, digit shapes pp40–44](https://learning.cehrd.gov.np/pluginfile.php/92/mod_resource/content/3/math%20g1.pdf#page=40), [pp46–49](https://learning.cehrd.gov.np/pluginfile.php/92/mod_resource/content/3/math%20g1.pdf#page=46), [zero p53](https://learning.cehrd.gov.np/pluginfile.php/92/mod_resource/content/3/math%20g1.pdf#page=53). All ten local handwriting-style models were visually inspected. No numbered direction arrows were found in the ten digit cards.

# Learn Nepali: product and multilingual build brief

13 December 2026 · Baseline reviewed: `9b40cbbb80da8b59694e832281864e8b52210bac`

## The intended product

An authored, culturally grounded Nepali course that a learner can understand through their own language. The existing English explanations are the editorial foundation: direct, concrete, lively, and interested in why Nepali works as it does. The work is to make that teaching easier to navigate, practice, and extend while keeping its voice.

The target language stays Nepali. The learner chooses the language of explanations and assistance. That distinction must hold in lessons, vocabulary, reading, writing, audio, and progress. A language picker is useful only when it describes content that actually exists.

This branch now contains the first interface improvements and a complete five-unit starter preview in Japanese and Arabic. It does not claim that the entire multilingual product has shipped. The two teaching editions remain marked as drafts. See the pull request and [validation record](validation.md) for the implemented scope; the future work below is a build brief.

## What the current project actually contains

| Surface | Observed baseline | Implication |
| --- | --- | --- |
| Course | 96 numbered lessons, four introductory/script units, six rendered About Nepal entries | Preserve IDs and links; organize and review the existing material before adding volume. |
| Writing | 215 prompts in 14 categories, plus character/word worksheets | The prompt collection needs a usable writing workflow, not more prompt cards. |
| Reading | 17 guided retellings in four collections | Keep useful practice, distinguish it from published originals, and add an external reading shelf. |
| Vocabulary | 4,210 stored entries across 78 lessons | These are entries, not a verified count of distinct concepts. Keep progress IDs during migration. |
| Artico | 76 per-topic vector modules; 22 body-action demonstrations; organized vocabulary, grouped study/practice UI | Reuse the working illustrations and interactions through a meaning-based adapter. |

Course and writing counts were checked in this repository. Artico was inspected in [thisizkavi-lab/artico-web](https://github.com/thisizkavi-lab/artico-web), especially `src/web/VocabularyTopicLesson.jsx`, `VocabularyBodyMotion.jsx`, `vocabularyVisual.js`, `vocabularyDedup.js`, and `vocab-svg/registry.js`. Its organized file has 3,952 lesson–term entries and 3,542 distinct English labels; its broader catalog reports different totals. Those are different datasets and should not be combined into a single marketing count.

## Preserve the author, improve the editing

The strongest explanations build an image or a social situation before naming the rule. Short sentences provide rhythm, not a substitute for reasoning. “Because language grows out of land” and the short-i explanation are useful editorial anchors.

Use the existing geography, script, checkpoint, and greetings passages as reference samples. Preserve their causal order, direct address, concrete examples, and deliberate humor. Preserve complete paragraphs when changing presentation. Avoid automatically turning everything into cards, summaries, motivational copy, or repeated “ultimate hacks.”

Accuracy and voice are separate responsibilities. A strong voice does not require absolute claims about every Nepali person, accent, or situation. Keep the selected Kathmandu-centered conversational variety explicit. State whether a form is a useful learner default, a formal convention, a regional usage, or common code-switching. The [curriculum audit](curriculum-audit.md) records narrow corrections and the remaining fact review.

## Experience structure

| Area | Primary task | Design direction |
| --- | --- | --- |
| Learn | Understand one lesson and continue | Comfortable text width, clear section hierarchy, one page title, searchable curriculum, dependable section links. |
| Words | Connect a meaning to a Nepali expression | Nepali label first, appropriate image or action, optional romanization/meaning, audio, example, recall and saved status. |
| Read | Read a complete text with help when needed | Text first; tap for meaning, reveal sentence help, optional illustration, useful next reading. Keep original and simplified versions distinct. |
| Write | Choose a task and compose | A compact prompt catalog, filters, a focused editor, saved drafts, export and handwriting practice. |
| Practice | Retrieve what the learner studied | Review selected words and lessons; connect reading/writing to the same underlying word and progress IDs. |

Use the existing white/neutral surfaces and restrained blue accent as the baseline. Color communicates state. Animation should demonstrate an action or relationship, with replay and reduced-motion support. More motion and more dashboard counters are not acceptance criteria.

## Multilingual content design

Keep four layers separate:

1. **Shared Nepali content:** examples, word senses, writing prompts, audio, illustrations, learning objectives, and stable identifiers.
2. **Teaching editions:** explanation paragraphs, useful comparisons, exercise instructions, captions, and meanings for a particular learner language.
3. **Interface language:** navigation, buttons, filters, dates, counts, and accessibility labels.
4. **Learner state:** progress, saved words, drafts, bookmarks, and preferences, keyed independently of translated wording.

The five-unit pilot now uses 223 explicit, language-independent teaching-block IDs. A generated source manifest records each block's original prose and protected inline elements, while Japanese and Arabic edition files supply plain-text explanations around those elements. The canonical English lesson HTML remains the source; Nepali examples, tables, videos, and illustration geometry are not duplicated into independent translated pages. The existing lesson-section URLs are preserved in every edition. Adding or removing whole sections in a future curriculum edit will need an intentional route-compatibility review.

Each implemented translation records its lesson and block IDs, locale, source revision, review status, and actual content. The renderer verifies the current English lesson's SHA-256 revision, complete block coverage, every protected slot, and original embedded elements before displaying an edition. A stale, incomplete, or unavailable edition falls back to the complete English lesson with a localized explanation. See [the teaching-edition implementation guide](teaching-editions.md) for the update workflow.

Translation is also a teaching task. An English spelling comparison may be unhelpful in Japanese or Chinese. A Hindi reader may need different script scaffolding. Japanese/Korean honorific familiarity can be useful, but their systems are not identical to Nepali. Arabic interface text can run right to left while Nepali examples remain explicitly left to right with `lang="ne"` and isolated direction. Romanization is a pronunciation aid, not a substitute for the Nepali text.

### Language coverage and rollout

The requested coverage includes English, Chinese, Japanese, Korean, Spanish, French, Arabic, German, and Italian. A broader candidate list adds Portuguese, Russian, Hindi, Bengali, Urdu, Indonesian, Vietnamese, Thai, and Turkish. This is a coverage proposal, not evidence of user demand or a promise of current availability. Chinese needs a deliberate Simplified/Traditional choice, and Portuguese needs a documented variant.

The branch implements the four introductory/script units and greetings in English, Japanese, and Arabic: introduction, script basics, Barakhari matrix, checkpoint, and greetings. Both new editions contain all 223 teaching blocks and 37 shared interface strings. Japanese explains sound distinctions without implying that katakana or Japanese vowel length supplies an exact model. Arabic distinguishes Devanagari vowel signs from commonly omitted Arabic diacritics and isolates Nepali examples left to right. Both remain draft previews; independent language review and visual verification are pending. Only these three real choices appear in the selector. Other lessons explicitly retain English.

After that review, expand by demand and available bilingual reviewers. The broader language list remains planned coverage, not currently available teaching editions.

AI can draft and compare translations, extract terminology, detect missing blocks, and flag inconsistencies. Publication requires a reviewed glossary, preserved source examples, and a fluent human check of the selected language pair. Do not treat a second AI's approval as proof of linguistic accuracy.

## Reusing Artico vocabulary

Reuse assets by meaning while retaining their original asset keys. Do not overwrite English strings that currently function as lookup keys. Artico already distinguishes senses such as a fruit/date, calendar/date, and romantic/date; extend that work rather than joining solely on text.

Proposed relationship:

`conceptId → Artico assetKey → existing Nepali entryId → Nepali expression/forms → audio/example → meanings by learner locale`

An illustration is not automatically culturally universal. A bow, greeting, family relationship, gesture, or food may require a different explanation. One English word may require several Nepali words or a phrase. A Nepali distinction may need more detail than the English catalog supplies. Keep ordinary Nepali usage, register, and useful phrases together with the translation.

This branch ports one bounded topic, preserving existing progress: 22 original Artico body-action scenes are attached to 23 existing Nepali entries in vocabulary lesson 14. All 64 entries in that chapter remain available. The [adapter and provenance record](artico-vocabulary-reuse.md) documents the exact mapping, pinned source files, replay behavior, reduced-motion support, and tests. Visual review remains pending. Expand the catalog after reviewing that pilot. Keep original artwork provenance and third-party attribution. The current English book spreads need their own provenance review; they should not define the primary Nepali study interface.

Audio is a separate asset. An English recording cannot be relabeled as Nepali. Prefer reviewed Nepali recordings; when using browser speech, detect whether a Nepali voice exists and clearly indicate when audio is unavailable. Never silently fall back to an unrelated voice.

## Authentic reading program

The first four published readers are now integrated: **जुनु र चुनु**, **नानी उठी**, **नैनाका बाजे बजै**, and **मुना र मिलनको खेल**. These Nepal-authored Room to Read / Curriculum Development Centre editions have their own CC BY 4.0 notices. Their 33 main-story paragraphs were checked against the published pages, with original spellings retained and transcription changes documented. Added English titles, notes, and 26 word glosses remain clearly separate draft study help. See the [edition and transcription record](reading-provenance.md).

The reading library keeps these editions separate from the 17 existing guided stories. Search covers titles, creators, and topics; readings retain stable routes, completion, and last-opened state. A selected word can be saved with its exact source paragraph, meaning, reading link, and credits, then revisited in Vocabulary’s **Saved from reading** collection. Contextual forms have their own IDs; they are not guessed into the 4,210-entry catalog or its learning status.

Expand toward 12–20 suitable short texts with verified item-level rights and a wider range of difficulty. Free access alone does not authorize reproducing or adapting a book. The external shelf still links to useful originals whose exact reuse terms have not been established.

| Source | Useful role | Reuse decision |
| --- | --- | --- |
| [RTI: Muna and Milan](https://shared.rti.org/content/nepal-big-book-muna-and-milan) | Short illustrated Nepali school reader | The linked PDF identifies CC BY 4.0. Preserve author, illustrator, publisher, and adaptation attribution. |
| [RTI: Naina's Grandparents](https://shared.rti.org/content/nepal-decodable-book-nainas-grandparents) | Early reader with ordinary family language | Imported main story text; the exact PDF confirms CC BY 4.0. Credits and source spelling are retained. |
| [StoryWeaver](https://storyweaver.org.in/) | Many illustrated books available in Nepali | [Pratham's publishing page](https://prathambooks.org/our-work/) describes CC BY 4.0; check book and media-specific notices. |
| [Let's Read](https://www.letsreadasia.org/) | Nepali folktales and locally created books | Check each edition's exact license. Nepali availability and Nepali origin are separate facts. |
| [E-Pustakalaya: कति वटा रोटी?](https://pustakalaya.org/documents/detail/3a0954ed-3e9a-4c3e-83cc-74c2b3093ed3/) | Discovery of Nepali authors and early readers | Library and item-page license statements differ. Link first; obtain unambiguous item-level terms. |
| [CDC: मेरो नेपाली, कक्षा १](https://learning.cehrd.gov.np/pluginfile.php/96/mod_resource/content/1/nepali%20g1.pdf) | Authentic school-textbook reference | Publisher reserves reproduction/adaptation rights. Link to the official copy. |
| [UBC: Introduction to the Nepali Language](https://pressbooks.bccampus.ca/nepali/) | Language and curriculum reference | CC BY-NC-SA 4.0 except otherwise noted; not a blanket source for a paid edition. |

Every integrated text needs a source URL, named creator/publisher, original language, exact license, edition, adaptation status, and review record. Label independently written learner retellings as retellings. Keep originals intact and identify any simplification. A children's grade is not a foreign-language proficiency level: a Nepali child already speaks the language.

## Next milestone after the implemented draft

- Independently review the complete starter path in the three pilot teaching languages, including naturalness, sound descriptions, and the author's intended voice.
- A reader can find, resume, and complete a lesson on a narrow screen using keyboard or touch.
- One Artico topic runs with checked Nepali mappings, real replay behavior, and no broken image/audio lookup.
- Reading offers clear originals versus adaptations, optional assistance, and persistent reading progress.
- A writing response survives closing, reopening, and page reload; failed storage never reports success.
- Nepali text remains legible and correctly ordered in every learner-language layout.
- Existing lesson URLs and saved work remain usable throughout the migration.

The deciding measure is whether a learner can understand and use more Nepali with less friction. Content volume, language count, and visual decoration are secondary.

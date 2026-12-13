# Arabic starter edition

`content/teaching/ar.json` contains a complete **draft** Arabic edition of the five starter units: Intro, Script basics, Barakhari, Checkpoint, and Greetings. It uses clear Modern Standard Arabic with the source author's direct, conversational teaching voice. It is not a machine-translated summary or a claim that the full course is available in Arabic.

## Coverage

| Item | Coverage |
| --- | --- |
| Teaching units | 5 of 5 starter units |
| Teaching blocks | 223 of 223 |
| Shared inline placeholders | 152 of 152, each appearing exactly once in its block |
| Interface strings | 37 of 37 source keys |
| Direction | `rtl` for Arabic explanations; protected Nepali examples and charts retain their original direction |
| Review status | `draft` at edition and unit level |

Every unit carries its exact current English `sourceRevision`. This includes the corrected checkpoint revision `eaed14686d8e62b4100cb688d84d61fd12bbb570466065d82b8c3c4158b58bb3`. The David example now describes a word-specific approximation, the Michael decomposition uses माइ, and the Chloe decomposition begins with क्. These protected examples come from the repaired source manifest rather than duplicated Arabic data.

## Teaching decisions

The Arabic follows the full sequence of explanations and exercises. It keeps the author's first-person perspective, short opening cadence, clothesline image, Lego comparison, own-name task, street-word checkpoint, and relationship-based greeting lesson. Idioms such as “skin in the game” become natural Arabic rather than literal English constructions. Blunt headings remain direct without importing English profanity mechanically.

The edition makes a few small learner-specific adaptations inside the existing blocks:

- **Direction and vowel signs:** Devanagari is explicitly read from left to right. Its vowel signs are part of normal spelling, not an optional Arabic-style layer of diacritics. The inherent `a` is explained before learners encounter unmarked consonants.
- **Written vowel length:** The इ/ई and उ/ऊ distinction is not presented as equivalent to Arabic short vowels versus long-vowel letters. The source's “usually” qualification is retained.
- **Aspiration:** `kh` is a `k` with extra breath; it is not the Arabic letter خ. The explanation does not add a separate `h` syllable.
- **Names:** The exercise starts from a person's pronunciation, whether the starting spelling is Arabic or English. Existing Western name examples are clearly identified as such and kept approximate; no guessed Arabic-name transliterations have been inserted.
- **Register:** The greeting comparison refers to Arabic situations the learner already knows. It does not identify formal Nepali with Arabic *fuṣḥā*, nor imply that Nepali and Arabic have the same social or grammatical system.
- **Exercises:** “Cover the right side” becomes “cover the meaning column,” so the instruction remains usable in a right-to-left interface with protected left-to-right teaching material.

## Terminology

| Concept | Arabic usage |
| --- | --- |
| Nepali | النيبالية |
| Devanagari | الديفاناغري |
| Barakhari | باراخاري |
| Consonant | حرف صامت |
| Vowel | صوت متحرك |
| Vowel sign / matra | علامة حركة / ماترا |
| Inherent vowel | الصوت المتحرك الملازم للحرف |
| Halant | هالانت، with its vowel-removing function explained |
| Conjunct | تركيب من حروف صامتة ملتحمة / حروف مركّبة |

Using “حرف صامت” avoids treating every consonant as if it already carried an Arabic sukūn. Roman pronunciation strings such as `Ke cha?`, `chau`, and `hunuhuncha` remain pronunciation aids, not untranslated explanatory prose. Their Arabic meanings appear in the corresponding teaching blocks. Twelve templates remain identical to the source because they consist only of protected examples, pronunciation strings, or a letter-building formula.

The phonological basis is documented in [starter-edition-editorial.md](starter-edition-editorial.md), including the primary Nepali phonology article and the authored UBC/BCcampus lessons. The Arabic additions explain the same distinctions from an Arabic learner's starting point; they do not introduce a new pronunciation system.

## Verification

- JSON parses; all edition, lesson, and UI keys match the current source.
- All 223 blocks contain nonempty strings, all 152 `{{N}}` tokens match the source exactly, and no token is repeated or omitted.
- UI parameters such as `{count}` are retained. Templates contain plain text rather than injected HTML.
- `npm run check:teaching` passes against the canonical English lessons.
- `npm run test:teaching` passes all **37 tests**, including both real editions, every starter lesson, preservation of Nepali text and chart structure, nested placeholders, Arabic direction, stable section URLs, revision rejection, fallback, and request ordering.
- `git diff --check` passes.

These checks validate content coverage and application behavior. They do not establish native editorial approval or visual quality. An Arabic-speaking reviewer and a Nepali teacher should still review the draft together, especially mixed-direction pronunciation examples and learner comprehension. Browser visual review remains unavailable because the environment explicitly blocked the local preview; no alternate browser route was attempted. Audio alignment and pronunciation recordings are outside this edition pass.

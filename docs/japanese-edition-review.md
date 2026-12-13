# Japanese starter edition — editorial review

Date: 2026-12-13

Status: **Draft; independent language review pending**

Edition: `content/teaching/ja.json`

Source: `content/teaching/source.json`

## Coverage

All 223 translation blocks in the five starter lessons are present: introduction (55), script basics (42), Barakhari matrix (37), checkpoint (43), and greetings (46). All 37 shared interface strings are translated. These are complete lesson translations, including headings, explanations, table labels, exercises, credits, and greeting meanings—not summaries. Each lesson records the current source revision.

## Teaching and voice decisions

- Use clear, conversational Japanese, mainly in です・ます form. Retain the author's short rhetorical turns and sequence of explanation. Render slang and profanity as direct Japanese teaching language rather than copying English insults literally.
- Preserve all placeholder slots exactly once. Nepali text, letter charts, embedded elements, and shared examples remain supplied by the source. No new katakana pronunciation guide is added; katakana is used for established language and script terminology, not as a claim of exact Nepali pronunciation.
- In `script-basics.b0011`, explicitly tell Japanese learners not to map the written इ/ई and उ/ऊ pairs directly onto Japanese short/long vowels. The paragraph retains the source's qualification about ordinary Nepali pronunciation and the role of the inherited romanization labels.
- In the consonant explanation, describe aspiration as the release of extra breath with a consonant, not another syllable. Explain the retroflex D through the tongue movement before describing a quick tap between vowels.
- Keep independent vowel letters, attached vowel signs, conjuncts, and the two final traditional chart entries distinct. The 432-cell chart is a practice pattern, not a claim to contain every written syllable.
- Retain the foreign-name exercise and its original names. “Saa-raa,” “Jo-n,” and the other pronunciation spellings are framed as examples and approximations; the person's own pronunciation remains the reference. The updated David explanation, माइ intermediate, and explicit क् in Chloe are inherited from the corrected source.
- In the greetings lesson, render the friend-directed question as 「何してる？」 and the elder-directed question as 「何をしていらっしゃいますか？」. This communicates the intended difference in respect without changing either Nepali expression.
- Preserve the source's distinction between the author's Kathmandu-centered experience and the many ways Nepali is spoken. The meal greeting remains a way to express care, with household variation, rather than a promise of a particular response.

## Intentionally unchanged teaching examples

The following eight blocks retain their source strings because the strings themselves are examples being taught, not untranslated explanatory prose:

| Block | Retained example |
| --- | --- |
| `checkpoint.b0021` | David |
| `checkpoint.b0022` | "Day - vid" |
| `checkpoint.b0024` | Sarah |
| `checkpoint.b0025` | Michael |
| `checkpoint.b0027` | Chloe |
| `lesson-01.b0017` | Hey / Hello |
| `lesson-01.b0035` | chau |
| `lesson-01.b0039` | hunuhuncha |

Romanized examples inside other paragraphs are likewise retained; their surrounding explanations are Japanese.

## Validation and remaining review

Local checks confirm valid JSON, all source UI and lesson keys, all 223 block IDs, matching lesson revisions, nonempty translations, exact placeholder coverage with no repeated slot, retained UI interpolation tokens, and plain-text translation templates without injected HTML.

This is an AI-authored, internally reviewed draft. It has not been independently reviewed by a Japanese-speaking Nepali teacher or a native Japanese language editor. Those reviews should check the naturalness of the instructional voice, sound descriptions, conventional Japanese names for script features, and pragmatic equivalents of greetings. No audio pronunciation accuracy or rendered desktop/mobile layout is claimed by this editorial review. The locale and every lesson remain marked `reviewStatus: "draft"`.

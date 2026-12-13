# Starter-edition source review

This is the English source pass for `intro`, `script-basics`, `barakhari-matrix`, `checkpoint`, and `lesson-01`, before Japanese and Arabic adaptation. It corrects the teaching claims that would otherwise be repeated in translation. It is not a rewrite of the course or a full linguistic review.

## What changed

| Unit | Before | After |
| --- | --- | --- |
| Intro | Unreferenced “around 30 million” speaker estimate | Describes first- and second-language speakers without introducing a replacement statistic. |
| Intro | Learning Nepali unlocks Hindi and access to “over a billion” people | Related languages can offer a head start; they remain different languages. |
| Intro | “Formal Nepali vs Real Nepali”; English mixing described as how everyone speaks | Formal and everyday speech are both legitimate; the author's own conversations provide the course's perspective. |
| Intro | Kathmandu speech described as a “neutral accent” | Kathmandu is explicitly one starting point among Nepal's varieties. |
| Script basics | All languages reduced to vowels and consonants; one- or two-day learning claim | Starts with this script's sounds and asks for repeated practice without a deadline. |
| Script basics | 36 “main consonants” | 33 basic consonants plus the conventional conjunct entries क्ष, त्र, ज्ञ. The existing grid stays intact. |
| Script basics | i/ee and u/oo labels without an explanation of spoken length | Briefly distinguishes written इ/ई and उ/ऊ from the ordinary spoken vowel-length system. Labels remain available for tracking spelling. |
| Script basics | Aspirated letter labels left unexplained | An `h` in a pair such as ka/kha means extra breath, not an additional syllable. |
| Script basics | Conjuncts caused by rapid speech; kya compared with “camera”; every half-form made by removing a stroke | Explains consonants without an intervening vowel, halant, and variable joined shapes. Preserves क, य, क्य. |
| Script basics | Everyone merges S sounds; B/V and D/R treated as freely exchangeable | Distinguishes variation, Roman spelling, and word-specific pronunciation. Removes universal interchangeability advice. |
| Both script units | Twelve chart columns called twelve vowels or vowel signs; 432 cells treated as the whole system; 90% reading promise | Separates the unmarked form, vowel signs, anusvara, and visarga. Explains 36 rows × 12 forms as this practice chart, not every written syllable. |
| Barakhari | One written combination called “one sound”; fixed shapes promised | Uses “one written syllable” and allows shape changes. Explains that a consonant cluster can itself take a vowel sign. |
| Checkpoint | One-week mastery expectation; “hard part is over”; perfect spelling implication | Recognition is a starting point. Foreign-name spellings are approximations based on the person's pronunciation. |
| Greetings | “50% local”; English has no register; informal speech assigned by age alone | Uses situation and relationship as the starting point. |
| Greetings | नमस्ते translated through a spiritual gloss; morning greetings prohibited | Gives नमस्ते its everyday function and explains the more formal register of morning expressions. |
| Greetings | One universal meal schedule and a phrase that instantly wins people over | Keeps the meal-time example while acknowledging household and conversational variation. |

## Evidence used

- **33 basic consonants; conventional conjuncts; aspiration:** Binod Shrestha, Salina Dolmo Lama, and Mark Turin, *Introduction to the Nepali Language*, [Unit 4 — Consonant Letters](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-4-consonant-letters/). Its chart and summary distinguish the basic inventory from common conjuncts and explain the extra air in aspirated consonants.
- **Inherent vowel, vowel signs, and written units:** the same authors, [Unit 1 — Devanagari Script](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-1-devanagari-script/) and [Unit 10 — Basic Rules of Pronunciation](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-10-basic-rules-of-pronunciation/). The earlier correction using नेपाल, pronounced *nepāl* rather than *nepāla*, is retained.
- **Consonant clusters and nonuniform half-forms:** [Unit 6 — Conjunct Consonants](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-6-conjunct-consonants/). Joining indicates the absence of an intervening vowel, not fast speech; letter shapes differ.
- **Vowel length and pronunciation variation:** Rajesh Khatiwada, “Nepali,” *Journal of the International Phonetic Association* 39(3), 2009, [DOI 10.1017/S0025100309990181](https://doi.org/10.1017/S0025100309990181), [primary article PDF](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/A887820E3B1293EFD43FBD3259D41F73/S0025100309990181a.pdf/div-class-title-nepali-div.pdf). The article distinguishes orthographic short/long i and u from ordinary spoken length, while allowing limited phonetic length effects. It also describes regional variation and retroflex stop/flap realizations. The source sentence deliberately says “usually,” not “never.”
- **Script sign categories:** [The Unicode Standard, Chapter 12: South and Central Asia I](https://unicode.org/versions/Unicode16.0.0/core-spec/chapter-12/). Anusvara and visarga are signs; chart inclusion does not turn them into independent vowels. Nasal realization depends on context.
- **Greeting function and register:** [Unit 1 — Key Vocabulary](https://pressbooks.bccampus.ca/nepali/chapter/chapter-2-unit-1-key-vocabulary/) and [Unit 2 — Cultural Insight](https://pressbooks.bccampus.ca/nepali/chapter/chapter-2-unit-2-cultural-insight/). These teach नमस्ते as an everyday greeting, नमस्कार as more formal, and शुभ प्रभात as an existing but less frequent everyday expression. This supports a register distinction, not a ban.

The removed population, learning-time, percentage, and Hindi-reach claims were unsupported in the course. No replacement statistics were added. The remarks on the author's own Nepanglish and the meal-time example remain a personal teaching perspective, not a census of Nepali behavior.

## Voice and structure preserved

The opening “language is access” sequence, short conversational paragraphs, direct address, clothesline image, Lego/matrix explanation, “Small i sits in the front, but speaks in the back,” own-name task, street-word checkpoint, and greeting progression are retained. Nepal at a Glance and every lesson outside the five starter units are untouched by this pass.

All source lesson IDs, titles, ordering, videos, alphabet grids, and exercises remain. A subsequent cross-language review identified three precise defects in the checkpoint's original name table; those were corrected before finalizing the editions:

- David: the note now identifies भ as the approximation used in this borrowed name, instead of asserting that v and b are freely interchangeable.
- Michael: `म + ा + इ` now correctly produces `माइ`; the earlier intermediate `माई` contradicted both its component letters and the final `माइकल`.
- Chloe: the first component is now `क्`, making the missing vowel explicit in `क् + ल + ो`, consistent with the final `क्लोई`.

The final cross-language review also changed the chandrabindu description from a dot “inside” the crescent to a crescent “with a dot,” avoiding a misleading placement instruction. The Arabic edition was corrected with it; Japanese already used the neutral shape description.

The remaining table cells are unchanged. No general transliteration or exercise redesign was attempted.

## Verification and remaining review

Executed JavaScript syntax checking and a comparison against the pre-pass snapshot. All 107 IDs remain in the same order; exactly the five assigned units changed. Tables were initially retained byte-for-byte; the three documented name-table corrections above are the only subsequent exceptions. `git diff --check` passes. This is source verification; browser visual review remains blocked by the environment's security policy.

The English name examples remain approximate and accent-dependent; the introduction tells learners to use a person's actual pronunciation. The labels i/ee, u/oo, and the matrix's inherited Roman labels still need a future course-wide transliteration policy, paired with reviewed audio. The rest of the course has not received this accuracy pass. Japanese and Arabic explanations must adapt English-specific analogies where needed, while keeping the Nepali examples and the source's practical voice.

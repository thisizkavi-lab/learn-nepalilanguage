# Curriculum and teaching-voice audit

Reviewed 13 December 2026. Scope: the actual course in `js/data.js` and the About Nepal overrides in `index.html`. This is a targeted first pass, not a native-speaker review of every Nepali sentence.

## What exists

There are 96 numbered language lessons across 11 themes, plus four introductory/script units. The source contains seven About Nepal entries; `index.html` selects six of them for display, renames several, and replaces the places/food entries. The resulting course has 106 displayed entries, drawn from 107 source entries.

| Theme | Numbered lessons |
| --- | --- |
| Conversation skills | 01–13 |
| Family and relationships | 14–19 |
| Eating and drinking | 20–25 |
| Free time and hobbies | 26–33 |
| Shops and services | 34–44 |
| Work and study | 45–55 |
| The home | 56–64 |
| Getting around | 65–71 |
| On holiday | 72–79 |
| Health and medicine | 80–87 |
| Media and communications | 88–96 |

The four introductory units are `intro`, `script-basics`, `barakhari-matrix`, and `checkpoint`. The writing material separately declares 215 prompts in 14 categories.

## Preserve the voice

The strongest passages explain a physical or social pattern before naming it. They address the learner directly, move in short causal steps, and use concrete situations. The geography chapter moves from plate collision to landscape to language. The script chapter makes the position of the short-i mark memorable. The checkpoint gives learners a realistic immediate task: slowly read a sign, menu, message, or their own name.

Keep these qualities:

- Short, connected explanations with an observable example.
- A conversational teacher who explains why a distinction matters.
- Selective humor and the author's intentional informal language.
- Useful relationships between speech, social setting, and meaning.
- Memorable lines that do explanatory work, such as “Because language grows out of land.”

Do not replace this with generic textbook prose. Also do not mistake repeated “ultimate hack,” “myth,” and “reality check” headings or universal claims about all Nepalis for the essence of the voice. The teaching works when its confidence is earned by the example.

## Navigation repairs made

These lessons already contained Nepal-specific examples. Their navigation labels still named the older setting. Each new title now matches the first body heading; lesson IDs and ordering are unchanged.

| ID | Previous navigation | Previous first body heading | New navigation and first body heading |
| --- | --- | --- | --- |
| `lesson-37` | 37 At the garden centre | 37 The Nursery & Rooftop Gardening | 37 Plants and rooftop gardening |
| `lesson-38` | 38 At the DIY store | 38 The Hardware Pasal & The "Mistri" Culture | 38 Tools, repairs, and hardware shops |
| `lesson-44` | 44 At the library | 44 Libraries, Bookstores & The Bag Counter | 44 Libraries and bookshops |
| `lesson-66` | 66 Buses and coaches | 66 The Night Bus, Crumpled Notes & Roadside Dal Bhat | 66 Buses and long-distance travel |
| `lesson-67` | 67 Train and metro travel | 67 The Train Myth, Cable Cars & Domestic Flights | 67 Cable cars and domestic flights |
| `lesson-77` | 77 At the beach | 77 The "Beach" Myth, Trishuli Riversides & White-Water | 77 Rivers, lakes, and boating |

Bars, cinemas, gyms, airports, camping, and bookshops are not inherently inappropriate settings for Nepal. Prioritize or group them by learner need; do not remove them simply because an English course also teaches them. Lessons 11 and 13 both cover weather but can serve different purposes: basic vocabulary versus conversational use. Check actual overlap before merging.

## Factual and consistency repairs made

### Script and pronunciation

The first script paragraph previously claimed that Nepali was “strictly phonetic,” with no silent letters and a perfect spelling-to-speech match. It now explains that the script gives a strong guide to sounds but that the inherent vowel can be absent in speech. The example is नेपाल, pronounced *nepāl*, rather than *nepāla*.

Two related passages were corrected so they do not reintroduce the same misconception: the Barakhari “Golden Rule” now distinguishes the written starting pattern from spoken words, and the name-writing checkpoint now asks learners to find the closest Nepali sounds instead of promising an exact phonetic match. The rest of the script lesson remains available for a more thorough language review.

Source: [Introduction to the Nepali Language — Unit 10: Basic Rules of Pronunciation](https://pressbooks.bccampus.ca/nepali/chapter/chapter-1-unit-10-basic-rules-of-pronunciation/). Its explanation and नेपाल example explicitly distinguish the inherent vowel in writing from its omission in ordinary pronunciation. The scholarly [spelling and pronunciation conventions in Axel Michaels's *Nepal: A History from the Earliest Times to the Present*](https://academic.oup.com/book/56088/chapter-abstract/442702592) independently describe the unpronounced final inherent vowel.

### Asking someone to repeat

Lesson 04 previously prohibited “Sorry?” and later endorsed it as common urban speech. Its introduction to हजुर now distinguishes two things: English “Sorry?” in a mixed-language conversation, and the useful Nepali default हजुर? when asking someone to repeat. It explains why a literal formal-apology translation misses that purpose. This resolves the internal contradiction while preserving the examples.

The same lesson's “Respect Pyramid from Day 6” reference now links to `#lesson-01`, labelled “Lesson 01: Greetings,” where that explanation actually appears.

### Railway premise

Lesson 67 previously claimed that Nepal's topography makes trains impossible and that asking for a station would sound like a joke. It now acknowledges the cross-border Jaynagar–Kurtha passenger line's 2022 opening, then states the lesson's actual scope: cable cars and domestic flights. “No Rails,” “Missing Trains,” and the dismissive vocabulary note were removed. The cable-car introduction now leads directly into ticket-price and journey-time questions.

Source: [Konkan Railway — Commencement of Train Operations on the Jaynagar–Kurtha Section, 2 April 2022](https://konkanrailway.com/en/node/4367). This supports the historical opening claim; the lesson does not present a current timetable, route inventory, or booking recommendation.

## Remaining review backlog

These items are recorded for a deliberate second pass. They were not silently rewritten in this patch.

| Area | What needs checking | Editorial direction |
| --- | --- | --- |
| Geography | “0.03% of the world's total landmass” appears to confuse total Earth surface with land area. Check the denominator and chosen Nepal area figure against a primary source. | Repair the number or denominator after verification; preserve the surrounding prose. |
| Geography | Everest height, regional area shares/elevation boundaries, population statements, and the explanation of Nepal Standard Time need a dated source pass. | Separate stable geography from measurements and conventions that need precise sourcing. |
| Script | “Every language” as vowels/consonants, learning-time promises, number of basic consonants versus conjuncts, and broad pronunciation shortcuts. | Keep plain language; avoid universal or numerical promises unsupported by a teaching source. |
| Conjuncts | Half letters are explained as fast speech, and *kya* is compared to the start of English *camera*. | Explain two consonants with no vowel between them; verify examples with a Nepali-language reviewer. |
| Romanization | Different files use different conventions, including *cha/chha*, long-vowel marks, and inconsistent nasal marks. | Adopt one documented learner convention while preserving distinctions that matter. |
| Name exercise | The remaining examples and explanations assume English spellings and Western names. | Adapt the explanatory comparisons for each teaching language instead of translating English scaffolding literally. |
| Greetings and politeness | “Do not use,” “everyone,” “nobody,” “100% authentic,” and descriptions of तँ as automatically aggressive flatten social differences. | Label relationship, setting, and variety; distinguish a safe learner default from the only acceptable form. |
| Kathmandu scope | The Intro explicitly centers Kathmandu and code-switching but calls its accent “neutral.” Later chapters often generalize urban habits to all Nepal. | State the selected variety clearly, then label regional or social variation where useful. |
| Transport | Absolute claims about flight delays, booking behavior, bus comfort, and queues remain. | Keep the practical vocabulary while qualifying or sourcing the surrounding claims. |
| Rivers and lakes | The beach comparison is overextended; snowmelt, swimming, rafting, and weekend-resort behavior are presented too broadly. | Teach real activities and necessary distinctions without presenting one lifestyle as universal. |
| Health lessons | Review practical examples and any treatment or service-access claims. | Keep language teaching distinct from medical advice; verify consequential claims separately. |
| Lesson duplication | Weather, travel, airport, pharmacy, and appointment topics sometimes overlap. | Compare learning objectives and examples before merging or cutting. |
| Reading provenance | Distinguish original graded stories, independently adapted retellings, and published originals. | Keep authorship, source, adaptation status, and reuse terms attached to each text. |

## Multilingual groundwork

The present course uses large HTML strings with English prose and inline styles. Preserve a reviewed English baseline before translating. Give lessons and semantic blocks stable IDs, with shared Nepali examples and locale-specific explanations. Track the source revision and review state of each translation so a correction can mark translations stale.

Teaching-language adaptation is necessary. “Forget English spelling” and the existing Western-name exercise are not suitable unchanged for Japanese, Chinese, Korean, or Arabic learners. Explain the same Nepali mechanism using comparisons that help each reader. Arabic interface direction must not reverse Nepali examples.

The original `renderTOC` derived anchors from heading text with an ASCII-only filter. Non-Latin translations require stable block anchors rather than translated-title slugs. That renderer is outside this file's ownership; its implementation is handled with the UI work.

## Validation

- JavaScript syntax check passed for `js/data.js`.
- Both the baseline and modified source were evaluated; all 107 source entries and all 96 numbered lessons remain in the same order with the same IDs.
- Exactly ten intended entries changed: the three script units, lesson 04, and the six renamed chapters.
- Each of the six renamed chapters has a matching navigation title and first body heading.
- Lesson 04 links to the existing `lesson-01` ID and no longer refers to Day 6.

## Exact before/after patch

The unified diff below records every changed line in `js/data.js` for this pass. Lines beginning with `-` are the prior text; lines beginning with `+` are the replacement.

```diff
diff --git a/js/data.js b/js/data.js
index fa4dd8a..1419183 100644
--- a/js/data.js
+++ b/js/data.js
@@ -1757,7 +1757,7 @@ const courseData = [
                         content: `
                             <h2>0.1 script basics</h2>
                             <p>Listen, every language on earth boils down to vowels and consonants. But the way Nepali puts them together is totally different—and honestly, way more efficient once you see the matrix.</p>
-                            <p>Nepali uses the Devanagari script. It hangs from a top line, like laundry on a clothesline, and you read left to right. It’s strictly phonetic. There are no silent letters, no weird "knight" or "receipt" bullshit. What you see is exactly what you say.</p>
+                            <p>Nepali uses the Devanagari script. It hangs from a top line, like laundry on a clothesline, and you read left to right. The letters give you a strong guide to the sounds, but spelling and speech do not match perfectly. A consonant usually carries a built-in "a" sound; in a word, that sound can disappear. Look at <span class="nepali-font" lang="ne">नेपाल</span>: we say "nepāl," not "nepāla." Learn the pattern, then listen to the word.</p>
                             <p>Here is the 10,000-foot view of how the system works.</p>
 
                             <div class="callout" style="background-color: var(--callout-bg); border-left: 4px solid var(--callout-border); padding: 1rem; margin: 1.5rem 0; border-radius: 4px;">
@@ -1927,7 +1927,7 @@ const courseData = [
                                 </table>
                             </div>
 
-                            <p><strong>The Golden Rule:</strong> Notice the first one. <span class="nepali-font">क</span> automatically means <span class="nepali-font">क</span> + <span class="nepali-font">अ</span>. There is no special sign for the "a" sound. It is built-in. If a letter has no extra markings, it naturally ends in a short "a". This one rule removes 90% of beginner confusion.</p>
+                            <p><strong>The Golden Rule:</strong> Notice the first one. <span class="nepali-font">क</span> automatically means <span class="nepali-font">क</span> + <span class="nepali-font">अ</span>. There is no special sign for the "a" sound. It is built-in. That is our starting point; in a word, the built-in vowel may be dropped when we speak. Start with the pattern, then listen for the vowels a word actually keeps.</p>
 
                             <hr class="section-divider">
 
@@ -1976,7 +1976,7 @@ const courseData = [
                             <hr class="section-divider">
 
                             <h3>Test 1: Own Your Name</h3>
-                            <p>You need to be able to write, read, and say your own name using the Nepali script. Since the script is entirely phonetic, you just sound out your English name and find the matching Nepali Lego blocks to build it.</p>
+                            <p>You need to be able to write, read, and say your own name using the Nepali script. Say your name out loud, then find the closest Nepali Lego blocks to build it. Some sounds will only be an approximation, and that’s fine.</p>
                             
                             <h4>Own Your Name (The Translation Hack)</h4>
                             <p>Here is the golden rule for writing a foreign name in Nepali: English spelling is absolute garbage. Ignore it completely. In English, you have silent letters, weird combinations, and letters that change their sound depending on their mood. Nepali doesn't play that game. We only care about how the name sounds coming out of your mouth.</p>
@@ -2568,8 +2568,8 @@ const courseData = [
                                 <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #1976d2;"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                 <h3 style="margin: 0;">2. The Magic Word: "Hajur?" (When you didn't hear them)</h3>
                             </div>
-                            <p>Let’s fix the biggest mistake foreigners make. When you didn't hear someone, do not apologize. We do not use "Sorry" or "Maaf garnuhos" just because the room was loud.</p>
-                            <p>We use one magic word: <strong><span class="nepali-font">हजुर</span> (Hajur)</strong>.</p>
+                            <p>When you didn't hear someone, you don't need a formal apology. The English "Sorry?" is common in mixed Nepali-English conversation, but translating it word for word as "Maaf garnuhos" misses what you are trying to do: ask them to repeat.</p>
+                            <p>A useful Nepali default is one magic word: <strong><span class="nepali-font">हजुर</span> (Hajur)</strong>.</p>
 
                             <div style="margin: 2rem 0; display: flex; justify-content: center; align-items: center; position: relative; height: 300px; background: #f8f9fa; border-radius: 12px; border: 1px solid var(--border-color);">
                                 <svg width="100%" height="100%" viewBox="0 0 400 300" style="max-width: 400px;">
@@ -2651,7 +2651,7 @@ const courseData = [
                                 <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #9c27b0;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                                 <h3 style="margin: 0;">4. The Hierarchy Warning (Tone Over Words)</h3>
                             </div>
-                            <p>Remember the Respect Pyramid from Day 6? It applies to asking questions, too. If you use the wrong verb ending, a simple question sounds like a major insult.</p>
+                            <p>Remember the Respect Pyramid from <a href="#lesson-01">Lesson 01: Greetings</a>? It applies to asking questions, too. If you use the wrong verb ending, a simple question sounds like a major insult.</p>
 
                             <div style="display: flex; flex-direction: column; gap: 1rem; margin: 1.5rem 0;">
                                 <div style="background: #ffebee; border-left: 4px solid #d32f2f; padding: 1rem; border-radius: 4px;">
@@ -8396,9 +8396,9 @@ const courseData = [
                     },
                     {
                         id: "lesson-37",
-                        title: "37 At the garden centre",
+                        title: "37 Plants and rooftop gardening",
                         content: `
-                            <h2>37 The Nursery & Rooftop Gardening</h2>
+                            <h2>37 Plants and rooftop gardening</h2>
                             <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>कौसी खेती (Kausi Kheti) — Plants, Pots & The Rooftop Farm</strong></p>
                             
                             <p>You won't find massive "garden centres" in Nepal selling ceramic birdbaths and robotic lawnmowers. If you want to grow a few plants on your balcony or start a rooftop vegetable garden, you head to a local <strong><span class="nepali-font">नर्सरी</span> (Nursery)</strong>.</p>
@@ -8533,9 +8533,9 @@ const courseData = [
                     },
                     {
                         id: "lesson-38",
-                        title: "38 At the DIY store",
+                        title: "38 Tools, repairs, and hardware shops",
                         content: `
-                            <h2>38 The Hardware Pasal & The "Mistri" Culture</h2>
+                            <h2>38 Tools, repairs, and hardware shops</h2>
                             <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>Tools, Fixes & The Jugaad Mentality</strong></p>
                             
                             <p>In Western countries, remodeling a house yourself is a weekend hobby. In Nepal, if you try to plaster your own walls, your neighbors will think you have gone crazy. For big jobs, you hire a <strong><span class="nepali-font">मिस्त्री</span> (Mistri - Handyman/Mason)</strong>.</p>
@@ -9457,9 +9457,9 @@ const courseData = [
                     },
                     {
                         id: "lesson-44",
-                        title: "44 At the library",
+                        title: "44 Libraries and bookshops",
                         content: `
-                            <h2>44 Libraries, Bookstores & The Bag Counter</h2>
+                            <h2>44 Libraries and bookshops</h2>
                             <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>Memberships, Tokens & The Lok Sewa Grind</strong></p>
                             
                             <p>In Nepal, the <strong><span class="nepali-font">पुस्तकालय</span> (Pustakalaya - Library)</strong> is a place for absolute silence and serious study, not casual browsing. Joining one requires actual physical paperwork, not just an email address. For everything else, you head to the local <strong><span class="nepali-font">पुस्तक पसल</span> (Pustak Pasal - Bookstore)</strong>.</p>
@@ -12370,9 +12370,9 @@ const courseData = [
                     },
                     {
                         id: "lesson-66",
-                        title: "66 Buses and coaches",
+                        title: "66 Buses and long-distance travel",
                         content: `
-                            <h2>66 The Night Bus, Crumpled Notes & Roadside Dal Bhat</h2>
+                            <h2>66 Buses and long-distance travel</h2>
                             <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>Local Fares, The Student Discount, Highway Pit Stops & The "Deluxe" Illusion</strong></p>
                             
                             <p>Western public transit is quiet, heavily regulated, and runs on digital tickets. In Nepal, the bus system is loud, physical, and runs entirely on cash, negotiation, and the iron will of the driver.</p>
@@ -12475,26 +12475,26 @@ const courseData = [
                     },
                     {
                         id: "lesson-67",
-                        title: "67 Train and metro travel",
+                        title: "67 Cable cars and domestic flights",
                         content: `
-                            <h2>67 The Train Myth, Cable Cars & Domestic Flights</h2>
-                            <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>No Rails, Aerial Temples, Weather Delays & The VIP Queue Jump</strong></p>
+                            <h2>67 Cable cars and domestic flights</h2>
+                            <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>Cable Cars, Domestic Flights & Weather Delays</strong></p>
                             
-                            <p>Western countries rely heavily on trains and underground metros to connect their cities. In Nepal, the topography makes this impossible. If you ask a local where the train station is, they will think you are joking.</p>
-                            <p>To travel comfortably between major cities like Kathmandu, Pokhara, or Chitwan, you rely on a massive network of small domestic flights. Here is the vocabulary you actually need when you want to skip the highway traffic.</p>
+                            <p>Nepal does have passenger trains: the cross-border Jaynagar–Kurtha line began operating in 2022. This lesson focuses on two other ways to travel: cable cars and domestic flights.</p>
+                            <p>For a longer journey, you may choose a domestic flight instead of the bus. Here is the vocabulary you need when your journey takes you above the road.</p>
 
                             <hr class="section-divider">
 
                             <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 1rem;">
                                 <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #6366f1;"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
-                                <h3 style="margin: 0;">1. The Missing Trains & The "Cable Car"</h3>
+                                <h3 style="margin: 0;">1. Taking a Cable Car</h3>
                             </div>
-                            <p>While there are no metros, Nepal does have an aerial transport system that people love: the <span class="nepali-font" style="font-weight: bold; color: #4f46e5;">केबुलकार</span> (Cable Car). These are mostly used to reach high-altitude Hindu temples without hiking for two days.</p>
+                            <p>A <span class="nepali-font" style="font-weight: bold; color: #4f46e5;">केबुलकार</span> (Cable Car) carries you up above the ground. Start with two practical questions: how much is the ticket, and how long does the ride take?</p>
 
                             <ul style="list-style-type: none; padding: 0;">
                                 <li style="margin-bottom: 0.75rem;">
                                     <strong><span class="nepali-font">रेल / ट्रेन</span> (Rail / Train)</strong><br>
-                                    <em>Train. (You will almost never use this word in Nepal).</em>
+                                    <em>Train. Keep this word handy when discussing rail travel, including cross-border journeys.</em>
                                 </li>
                                 <li style="margin-bottom: 0.75rem;">
                                     <strong><span class="nepali-font">केबुलकारको टिकट कति हो?</span></strong><br>
@@ -13674,9 +13674,9 @@ const courseData = [
                     },
                     {
                         id: "lesson-77",
-                        title: "77 At the beach",
+                        title: "77 Rivers, lakes, and boating",
                         content: `
-                            <h2>77 The "Beach" Myth, Trishuli Riversides & White-Water</h2>
+                            <h2>77 Rivers, lakes, and boating</h2>
                             <p style="font-size: 1.1rem; color: #475569; margin-bottom: 2rem;"><strong>Sandy Riverbanks, White-Water Rafting, Freezing Himalayan Water & The Riverside Resort</strong></p>
                             
                             <p>In the West, going to the beach means working on your tan and lazily floating in salt water. In Nepal, going to the water means driving down treacherous mountain highways to sit by a roaring river, eat spicy meat, and maybe strap yourself into a raft to fight class-4 rapids.</p>
```

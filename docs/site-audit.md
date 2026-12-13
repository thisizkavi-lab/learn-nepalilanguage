# Learn Nepali: interface and content audit

13 December 2026 · Original site inspected at commit `9b40cbbb80da8b59694e832281864e8b52210bac`.

## Judgment

The site's strongest asset is its authored teaching voice. Geography leads naturally into language; concrete sound and social examples make explanations memorable. A redesign should make that prose easier to use and retain. The most immediate interface problems are competing controls, repeated headings, very long prompt catalogs, and English reference pages taking priority over Nepali practice.

The screenshots below show the **original public site**, before this branch's changes. They are evidence for the audit, not previews of the proposed interface. Local visual verification was blocked by the browser's URL security policy; that limit was respected. See [validation.md](validation.md) for what was actually tested.

## Findings and response

| Priority | Observation | Effect on the learner | Response in this branch |
| --- | --- | --- | --- |
| High | More Writing presents 215 large cards, repeated category controls, and two random-prompt actions. | Choosing a prompt takes more attention than it should. | A compact list with 20 prompts per page, one category filter, search, draft view, and one random action. |
| High | Vocabulary opens on an English reference spread with several layers of controls. | The primary visual task is reading an English book, while the target language is Nepali. | New visitors start in Study Nepali. The body-action chapter reuses 22 original Artico demonstrations with 23 existing Nepali entries. Saved view choices remain respected. |
| High | The reading page opens the first story immediately, with a large illustration before the text. | Readers cannot first browse the collection, and an image displaces the reading task. | A library of all 17 existing stories, a sourced external shelf, resume reading, and an optional illustration in the reader. |
| Medium | A lesson title is repeated as the first body heading; the search icon is not connected to search. | Hierarchy and navigation consume space without helping the reader. | Remove only exact duplicate headings, implement lesson search, and make curriculum groups keyboard-accessible. |
| Medium | Section anchors are generated from English-style text slugs. | Translated headings can lose their anchors; a copied section URL may not reopen its owning lesson. | Canonical lesson-based section routes, preserving explicit content IDs and a path toward stable multilingual block IDs. |
| Medium | Reading collections are described as difficulty levels although they primarily group forms or genres. | The UI suggests a proficiency assessment that has not been established. | Label them guided collections; keep the original texts intact and distinguish the external sources. |
| Medium | Several course titles reflect generic English-course themes more than the actual lesson content. | Navigation understates existing Nepal-specific adaptation. | Retitle six chapters; narrowly correct demonstrable claims while preserving the explanatory voice. See the [curriculum audit](curriculum-audit.md). |
| Follow-up | The 3D Nepal map showed a WebGL failure in the inspected environment. | A learner without compatible graphics support sees an error in a prominent section. | Record the limitation. The map was not changed in this pass; a static accessible fallback needs a separate implementation and check. |

## Original screen evidence

### 1. Lesson: greetings

The page uses a useful prose-centered layout, but repeats the title and leaves a large curriculum permanently competing with the lesson. This supports an incremental navigation and hierarchy fix rather than rewriting the course.

![Original greetings lesson with curriculum and repeated title](audit/01-lesson.jpg)

### 2. Handwriting practice

Character and word worksheets already support a distinct learning task. The branch preserves their implementation and content while simplifying the shared writing-page controls.

![Original handwriting practice](audit/02-handwriting.jpg)

### 3. More Writing catalog

Large bilingual cards repeat their category and actions. A category selector and category chip row expose the same choice; two random-prompt actions compete with browsing. Search, a single category selector, and a compact list carry the same collection with less repeated interface.

![Original More Writing catalog with large cards and repeated controls](audit/03-more-writing.jpg)

### 4. Writing editor

The useful core is the prompt, writing area, saved response, and export. The branch keeps those functions, makes English assistance optional, and moves input helpers into an optional panel. Saved-draft failures are reported accurately instead of implying that unsaved work is safe.

![Original writing editor](audit/04-writing-editor.jpg)

### 5. Reading

The first story is immediately selected and a large illustration precedes the reading. The branch provides an actual library entrance and makes the illustration optional. The published-source shelf is explicitly external; it does not imply that those books have been imported or translated.

![Original reading page](audit/05-reading.jpg)

### 6. Vocabulary

The initial screen places an English book spread underneath several toolbars. The reusable Artico assets are a better foundation for demonstrating a Nepali meaning directly. The bounded body-action pilot verifies the adapter before a much larger catalog migration.

![Original vocabulary page with English reference spread](audit/06-vocabulary.jpg)

### 7. Nepal at a Glance

The prose is an editorial reference for future lessons and teaching-language editions. Keep its causal explanation and direct voice. Fact checking, regional nuance, and a map fallback can improve reliability without replacing that voice.

![Original Nepal at a Glance section](audit/07-nepal-at-a-glance.jpg)

## Review still required

The new layouts need visual checks at desktop and narrow mobile widths in both themes, including long Nepali lines, menu behavior, native-dialog focus, print output, and reduced-motion settings. Real Nepali audio and the Artico animation timing need device checks. None of the DOM regression checks establishes those visual or audio properties.

The [product brief](upgrade-brief.md) covers the larger multilingual architecture, editorial rules, reading rights, and rollout. It distinguishes work implemented in this branch from the next product milestones.

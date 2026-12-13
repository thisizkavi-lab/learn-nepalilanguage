# Published reading and saved vocabulary

## Learner flow

The reading library offers four published Nepali editions alongside the original 17 guided stories. Search finds on-site titles, authors, and topics. The external source shelf remains available independently of search results.

The reader opens with the Nepali text. Underlined words have a local glossary entry; other words remain ordinary text. Selecting a word reveals its meaning and optional romanization. **Save word** retains the exact form and source paragraph. English translations and questions appear only when the story actually has them. Published texts currently have draft word help and reading notes, not full English translations.

**Vocabulary → Saved from reading** provides search, optional romanization, 24-word pages, source links, removal with Undo, and a JSON export. The existing vocabulary catalog, modes, progress, notes, and Artico illustrations remain separate. A form such as `किनारमा` keeps its in-context meaning rather than being silently assigned to a guessed dictionary entry.

## Content and provenance

`js/reading-stories.js` remains the original authored collection. `js/reading-open-stories.js` adds published main-story text and per-edition source metadata. Both use the existing collection/story route pattern, but the library labels them separately. Published IDs have a `published-` prefix to avoid collisions with existing completion records.

Every imported text records its author, publisher, exact PDF, catalogue link, licence and evidence, source pages, edition, previous adaptation, and transcription changes. Hashes identify both the original PDF and the exact Unicode paragraphs. Source spellings are preserved even where a modern teaching text might choose another form. See [reading provenance](reading-provenance.md) for the individual works and the distinction between story text and omitted illustrations or teaching back matter.

Word meanings and reading notes are added study help. They are labelled draft and need fluent-speaker review before being treated as editorially approved. A school reader's grade is not a foreign-language proficiency rating.

## Saved-word contract

The shared `window.ReadingVocabulary` interface is loaded before the reader and vocabulary applications. Its versioned store is `nepali-reading-vocabulary-v1`; existing catalog keys are not migrated or rewritten.

A word record contains a deterministic ID from its story route and Nepali form, plus `word`, `meaning`, `roman`, `context`, `storyTitle`, `storyRoute`, and `savedAt`. Published-source attribution and licence links travel with the record and JSON export. Routes are restricted to an internal collection/story pattern; text is rendered as text, not HTML.

The interface supports `idFor`, `list`, `save`, `remove`, `has`, `getPersistenceStatus`, `subscribe`, and `exportJSON`. Mutations report whether they succeeded and whether browser storage actually persisted them. It reads current storage before mutations to preserve unrelated records added by another tab; storage events refresh open views. This is browser-local storage, not account synchronization or an atomic database.

When a write fails, the record remains on the current page and the interface explains that it will not survive leaving or reloading. The reader offers an export on that same page. Corrupt or unsupported saved data is left untouched; it is not replaced with an empty collection. Exports are portable JSON files; this stage does not include an import interface.

## Validation boundary

Automated checks exercise the actual page scripts, source preservation, routes, search, word selection, cross-page persistence, storage failures, text-safe rendering, catalog isolation, and removal/Undo. These are DOM and behavior checks. They do not certify visual layout, Nepali voice quality, screen-reader pronunciation, or native-browser behavior.

Browser audio is optional and synthetic. The reader requires a Nepali language tag, reports unavailable audio honestly, and stops playback when leaving a story. It does not claim to provide a recording of the author or a reviewed native speaker.

The changed layout still requires review in a permitted browser environment; the current environment blocked local-preview access. The source-PDF page checks were content research, not visual verification of the website.

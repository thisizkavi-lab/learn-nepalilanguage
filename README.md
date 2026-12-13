# नेपाली सिक्नुहोस् — Learn Nepali

A free, open-source tool for learning spoken Nepali — the way people actually talk, not textbook style.

**Live site →** [thisizkavi-lab.github.io/learn-nepalilanguage](https://thisizkavi-lab.github.io/learn-nepalilanguage/)

---

## Project Status

Learn Nepali is an early public project maintained as a free resource for learners, Nepali speakers, teachers, and contributors who want better open materials for everyday spoken Nepali.

The project code is open source under the MIT License. Published reading materials retain their own credited licences. Contributions are welcome through issues and pull requests, especially corrections from native/fluent speakers and practical examples from real conversations.

## Why This Exists

30 million people speak Nepali. Good free resources for learning it — especially for speaking and listening — are hard to find. Most material out there is either textbook grammar or scattered across random PDFs.

This project focuses on **real-life Nepali**: common words, everyday phrases, how people actually greet each other, order food, and have conversations. The goal is to use **multimedia** (audio, images, video, text) to make learning feel natural, not academic.

I'm one person starting this. I won't capture everything or get everything right. If you speak Nepali and something is off — a wrong translation, a phrase nobody actually says, or something important that's missing — **your suggestions are welcome**.

## What's Here

| Section | What It Does |
|---------|-------------|
| **Home** | Course lessons, script reference, and Japanese/Arabic draft teaching editions for five starter units |
| **Writing Practice** | Devanagari practice and 215 searchable writing prompts with saved drafts |
| **Reading Library** | 17 guided stories and four credited published Nepali readers, with selected word meanings and reading progress |
| **Vocabulary** | 4,210 catalog entries, visual study modes, and contextual words saved from reading |
| **Quiz** | Flashcards with flip + multiple choice, test both directions |

### Features

- 🔊 **Reading audio** — listen with a Nepali browser voice when one is available
- **Aa** **Romanization toggle** — show/hide transliteration under each word
- ✓ **Progress tracking** — mark words as learned, progress bar per level
- 🃏 **Flashcard quiz** — 3D flip cards with self-grading
- 📝 **Multiple choice quiz** — 4 options, streak tracking, configurable question count
- 🌙 **Dark/light theme** — saved across sessions

## Run Locally

```bash
git clone https://github.com/thisizkavi-lab/learn-nepalilanguage.git
cd learn-nepalilanguage
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

Run the behavior checks with `npm run test:flows`, `npm run test:body`, `npm run test:teaching`, and `npm run test:reading`. These tests do not replace visual or native-speaker review. See [validation notes](docs/validation.md) for the current scope and deployment limitations.

## Contributing

This is an open project. If you speak Nepali and want to help:

- **Fix something wrong** — open an [issue](https://github.com/thisizkavi-lab/learn-nepalilanguage/issues) or PR
- **Add content** — more words, phrases, real conversations, stories
- **Add media** — record audio clips, suggest images/videos that help explain concepts
- **Improve translations** — make things sound more natural, less textbook
- **Suggest features** — what would actually help someone learn Nepali?

No contribution is too small. Even pointing out "nobody says it like that" is useful.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup steps, content guidelines, and pull request expectations.

## Roadmap

- [ ] Tadoku-style illustrated stories (short stories with images)
- [ ] Real audio recordings (native speaker clips instead of TTS)
- [ ] Conversation practice (dialogue-based scenarios)
- [ ] More vocabulary themes (travel, food, family, work)
- [ ] Public lesson review checklist for native/fluent speaker feedback
- [ ] Accessibility pass for keyboard navigation and screen reader labels

## Tech

Plain HTML, CSS, JavaScript. Vite for dev server. No frameworks. Deployed on GitHub Pages.

## License

Project code is under the MIT License. Use it, fork it, make it better.

The four published Nepali readers in `js/reading-open-stories.js` are reproduced under **CC BY 4.0**, with each edition's authors, source, licence, and transcription changes recorded in [reading provenance](docs/reading-provenance.md) and displayed in the reader. Their text is not relicensed under MIT. Third-party illustrations and other source materials retain the terms recorded with their provenance; links to external books do not grant reuse rights.

/* Text-first Nepali reader. Published editions and authored learning stories remain separate. */
(() => {
'use strict';
const GUIDED_LEVELS = window.READING_STORY_LEVELS || [];
const PUBLISHED_LEVELS = window.READING_OPEN_COLLECTIONS || [];
const LEVELS = [...GUIDED_LEVELS, ...PUBLISHED_LEVELS];
const SOURCES = window.READING_SOURCES || [];
const REFERENCES = window.READING_REFERENCES || [];
const byId = id => document.getElementById(id);
const visitSettings = new Map();
let storageUnavailable = false;
let viewingLibrary = false;
let levelIndex = 0;
let storyIndex = 0;
let libraryQuery = '';
let selectedWord = null;
let activeUtterance = null;
let activeAudioButton = null;
let nepaliVoice = null;

function showStorageStatus() {
    const status = byId('reading-storage-status');
    if (status) status.hidden = !storageUnavailable;
}
function readSetting(key, fallback = null) {
    if (visitSettings.has(key)) return visitSettings.get(key);
    try { return localStorage.getItem(key) ?? fallback; }
    catch { storageUnavailable = true; showStorageStatus(); return fallback; }
}
function writeSetting(key, value) {
    visitSettings.set(key, value);
    try { localStorage.setItem(key, value); }
    catch { storageUnavailable = true; showStorageStatus(); }
}
const COMMON={
'र':['and','ra'],'म':['I','ma'],'उसले':['he/she (agent)','usle'],'उनी':['he/she','unī'],
'एक':['one','ek'],'एउटा':['one / a','euṭā'],'दुई':['two','duī'],'घर':['home','ghar'],
'गाउँ':['village','gāũ'],'गाउँमा':['in a village','gāũmā'],'थियो':['was','thiyo'],
'थिए':['were','thie'],'छ':['is','cha'],'छन्':['are','chan'],'तर':['but','tara'],
'त्यसपछि':['after that','tyaspachi'],'पछि':['after','pachi'],'धेरै':['very / many','dherai'],
'दिन':['day','din'],'एकदिन':['one day','ekdin'],'सानो':['small','sāno'],'ठूलो':['large','ṭhūlo'],
'सधैँ':['always','sadhaĩ'],'अब':['now','aba'],'राम्रो':['good','rāmro'],
'पानी':['water','pānī'],'साथी':['friend','sāthī'],'फेरि':['again','pheri'],
'भन्यो':['said','bhanyo'],'भनिन्':['said','bhanin'],'भने':['said','bhane'],
'आयो':['came','āyo'],'गयो':['went','gayo'],'खुसी':['happy','khusī'],
'कसरी':['how','kasarī'],'किन':['why','kina'],'के':['what','ke'],'पनि':['also','pani'],
'भयो':['happened','bhayo'],'आफ्नो':['own','āphno'],'सबै':['all','sabai']
};
let showRoman = readSetting('nepali-show-roman') !== 'false';
let completed;
try {
    const saved = JSON.parse(readSetting('nepali-reading-completed-v1', '[]'));
    completed = new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : []);
} catch { completed = new Set(); }

function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
}
function nepali(node) { node.lang = 'ne'; return node; }
function mixedText(tag, cls, value) {
    const node = el(tag, cls);
    String(value).split(/([\u0900-\u097f]+(?:[ \t]+[\u0900-\u097f]+)*)/u).forEach((part, index) => {
        if (part) node.appendChild(index % 2 ? nepali(el('span', '', part)) : document.createTextNode(part));
    });
    return node;
}
function safeURL(value, httpsOnly = false) {
    try {
        const url = new URL(value);
        return (httpsOnly ? url.protocol === 'https:' : ['https:', 'http:'].includes(url.protocol)) ? url.href : null;
    } catch { return null; }
}
function externalLink(label, url, className = '') {
    const href = safeURL(url);
    if (!href) return null;
    const link = el('a', className, label);
    link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
    return link;
}
function strip(word) { return word.replace(/^[“"‘'(\[]+|[।॥,?!:;”"’')\]]+$/g, ''); }
function glossInfo(value) {
    const meaning = Array.isArray(value) ? value[0] : value?.meaning;
    const roman = Array.isArray(value) ? value[1] : value?.roman;
    if (typeof meaning !== 'string' || !meaning.trim()) return null;
    return { meaning, roman: typeof roman === 'string' ? roman : '' };
}
function lookup(story, word) {
    const clean = strip(word);
    return glossInfo(story.glossary?.[clean]) || glossInfo(COMMON[clean]);
}
function currentRoute() { return '#' + LEVELS[levelIndex].id + '/' + LEVELS[levelIndex].stories[storyIndex].id; }
function wordStore() { return window.ReadingVocabulary || null; }
function contextFor(story, word) {
    return story.paragraphs.find(paragraph => paragraph.split(/\s+/).some(token => strip(token) === word)) || '';
}
function recordFor(story, word, info, context) {
    const provenance = story.provenance || {};
    const record = {
        word, meaning: info.meaning, roman: info.roman,
        context: context ?? contextFor(story, word),
        storyTitle: story.title, storyRoute: currentRoute()
    };
    const sourceUrl = safeURL(provenance.sourceUrl || story.source);
    if (sourceUrl) record.sourceUrl = sourceUrl;
    if (story.provenance) {
        const parts = [provenance.sourceTitle];
        if (provenance.author) parts.push('Author: ' + provenance.author);
        if (provenance.translator) parts.push('Translator: ' + provenance.translator);
        if (provenance.illustrator) parts.push('Illustrator: ' + provenance.illustrator);
        if (provenance.editor) parts.push('Editor: ' + provenance.editor);
        if (provenance.publisher) parts.push('Publisher: ' + provenance.publisher);
        if (provenance.edition) parts.push('Edition: ' + provenance.edition);
        if (provenance.adaptationNote) parts.push(provenance.adaptationNote);
        if (provenance.creditNote) parts.push(provenance.creditNote);
        if (provenance.publisherNotice) parts.push(provenance.publisherNotice);
        record.sourceAttribution = parts.filter(Boolean).join(' · ');
        if (provenance.license) record.sourceLicense = provenance.license;
        const licenseUrl = safeURL(provenance.licenseUrl, true);
        if (licenseUrl) record.sourceLicenseUrl = licenseUrl;
    }
    return record;
}
function savedButtonState(button) {
    const store = wordStore();
    const id = button.dataset.readingWordId;
    const saved = Boolean(store && id && store.has(id));
    const persistence = store?.getPersistenceStatus();
    const durable = saved && persistence?.available;
    const temporary = saved && persistence?.reason === 'blocked';
    button.textContent = durable ? 'Saved' : temporary ? 'Saved for this visit' : persistence?.reason === 'corrupt' ? 'Save unavailable' : 'Save word';
    button.classList.toggle('is-saved', Boolean(durable || temporary));
    button.setAttribute('aria-disabled', String(Boolean(durable)));
}
function updateSavedButtons() {
    document.querySelectorAll('[data-reading-word-id]').forEach(savedButtonState);
    const store = wordStore();
    const persistence = store?.getPersistenceStatus();
    const temporaryWords = persistence?.reason === 'blocked' && store.list().length > 0;
    document.querySelectorAll('.reading-export-words').forEach(button => { button.hidden = !temporaryWords; });
    if (persistence?.reason === 'corrupt' || persistence?.reason === 'blocked') {
        const message = persistence.reason === 'corrupt'
            ? 'Saved-word storage could not be read. Existing data has been left unchanged. Open Saved words to review it.'
            : 'Browser storage is unavailable. Words kept on this page can be exported before you leave.';
        document.querySelectorAll('.story-word-save-status, #vocab-save-status').forEach(status => {
            if (status.textContent && (persistence.reason === 'corrupt' || /saved in this browser/i.test(status.textContent))) status.textContent = message;
        });
        if (selectedWord && persistence.reason === 'corrupt') byId('vocab-save-status').textContent = message;
    }
}
function saveFeedback(result) {
    if (result.ok && result.persisted) return 'Saved in this browser. Find it in Saved words.';
    if (result.ok) return 'Saved for this page visit only. Browser storage is unavailable; export your words before leaving.';
    if (result.reason === 'corrupt') return 'Not saved: existing saved-word data could not be read. It has been left unchanged. Open Saved words to review it.';
    if (result.reason === 'limit') return 'The saved-word collection is full. Remove a word before adding another, and export your words if needed.';
    if (result.reason === 'invalid-record') return 'This word could not be saved with its full details. The original text has not been changed.';
    return 'Word saving is unavailable. You can still read the text and meanings.';
}
function saveRecord(record, status) {
    const store = wordStore();
    const id = store?.idFor(record.storyRoute, record.word);
    if (id && store.has(id) && store.getPersistenceStatus().available) {
        status.textContent = 'Already saved in this browser. Find it in Saved words.';
        return;
    }
    const result = store ? store.save(record) : { ok: false, reason: 'unavailable' };
    status.textContent = saveFeedback(result);
    updateSavedButtons();
}
function exportSavedWords(status) {
    const store = wordStore();
    if (!store || typeof URL.createObjectURL !== 'function') {
        status.textContent = 'Export is unavailable here. Keep this page open to retain words saved for this visit.';
        return;
    }
    let url = null, link = null;
    try {
        const blob = new Blob([store.exportJSON()], { type: 'application/json' });
        url = URL.createObjectURL(blob);
        link = el('a'); link.href = url; link.download = 'nepali-reading-words.json';
        document.body.appendChild(link); link.click();
        status.textContent = 'Saved-word export prepared. The JSON contains your words, context, and source credits.';
    } catch {
        status.textContent = 'The export could not be started. Your words are still available on this page; try again before leaving.';
    } finally {
        link?.remove();
        if (url) setTimeout(() => { try { URL.revokeObjectURL(url); } catch { /* No reading data is changed. */ } }, 1000);
    }
}
function resetVocab() {
    selectedWord = null;
    byId('vocab-display').replaceChildren(el('span', 'vocab-hint', 'Select an underlined word to see its meaning'));
    byId('vocab-save-word').hidden = true;
    byId('vocab-save-word').removeAttribute('data-reading-word-id');
    byId('vocab-save-status').textContent = '';
}
function selectWord(story, raw, info, context, button) {
    document.querySelectorAll('.hoverable-word.word-active').forEach(node => node.classList.remove('word-active'));
    if (button) button.classList.add('word-active');
    const word = strip(raw);
    selectedWord = recordFor(story, word, info, context);
    const display = byId('vocab-display');
    const roman = el('span', 'vocab-roman', info.roman);
    roman.lang = 'ne-Latn'; roman.translate = false;
    roman.hidden = !showRoman || !info.roman;
    roman.style.display = roman.hidden ? 'none' : '';
    display.replaceChildren(nepali(el('span', 'vocab-np', word)), roman, el('span', 'vocab-en', info.meaning));
    const save = byId('vocab-save-word');
    const id = wordStore()?.idFor(selectedWord.storyRoute, word);
    save.hidden = !id;
    if (id) { save.dataset.readingWordId = id; savedButtonState(save); }
    else save.removeAttribute('data-reading-word-id');
    byId('vocab-save-status').textContent = wordStore() ? '' : 'Word saving is unavailable. You can still read the text and meanings.';
    updateSavedButtons();
}
function appendReadingText(parent, story, paragraph) {
    // Keep every source character, including whitespace and punctuation.
    paragraph.split(/(\s+)/u).forEach(raw => {
        if (!raw) return;
        const info = /^\s+$/u.test(raw) ? null : lookup(story, raw);
        if (!info) { parent.appendChild(document.createTextNode(raw)); return; }
        const word = nepali(el('button', 'hoverable-word', raw));
        word.type = 'button'; word.setAttribute('aria-controls', 'vocab-display');
        word.addEventListener('click', () => selectWord(story, raw, info, paragraph, word));
        parent.appendChild(word);
    });
}

function stopAudio() {
    const button = activeAudioButton;
    activeUtterance = null; activeAudioButton = null;
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch { /* Text remains usable. */ } }
    if (button) { button.textContent = 'Listen'; button.classList.remove('speak-active'); button.setAttribute('aria-pressed', 'false'); }
}
function refreshVoiceAvailability() {
    try {
        nepaliVoice = typeof window.SpeechSynthesisUtterance === 'function' && window.speechSynthesis
            ? speechSynthesis.getVoices().find(voice => /^ne(?:-|$)/i.test(voice.lang)) || null : null;
    } catch { nepaliVoice = null; }
    document.querySelectorAll('.paragraph-audio').forEach(button => { button.hidden = !nepaliVoice; button.disabled = !nepaliVoice; });
    const status = byId('reading-audio-status');
    if (status && !activeUtterance) status.textContent = nepaliVoice
        ? 'Optional browser audio · a synthetic Nepali voice, not a recording of the author.'
        : 'Text is ready to read. This browser does not currently provide a Nepali voice.';
}
function speaker(text, number) {
    const button = el('button', 'speak-btn paragraph-audio', 'Listen');
    button.type = 'button'; button.lang = 'en';
    button.setAttribute('aria-label', 'Listen to paragraph ' + number + ' with a browser voice');
    button.setAttribute('aria-pressed', 'false');
    button.hidden = !nepaliVoice; button.disabled = !nepaliVoice;
    button.addEventListener('click', () => {
        const status = byId('reading-audio-status');
        if (activeAudioButton === button) { stopAudio(); status.textContent = 'Audio stopped.'; return; }
        stopAudio(); refreshVoiceAvailability();
        if (!nepaliVoice) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ne-NP'; utterance.rate = .85; utterance.voice = nepaliVoice;
        activeUtterance = utterance; activeAudioButton = button;
        button.textContent = 'Stop'; button.classList.add('speak-active'); button.setAttribute('aria-pressed', 'true');
        status.textContent = 'Starting paragraph ' + number + ' with a synthetic Nepali voice.';
        utterance.onstart = () => {
            if (activeUtterance === utterance) status.textContent = 'Playing paragraph ' + number + ' with a synthetic Nepali voice.';
        };
        const finish = error => {
            if (activeUtterance !== utterance) return;
            activeUtterance = null; activeAudioButton = null;
            button.textContent = 'Listen'; button.classList.remove('speak-active'); button.setAttribute('aria-pressed', 'false');
            status.textContent = error ? 'The browser could not play this paragraph. You can continue reading.' : 'Paragraph ' + number + ' finished.';
        };
        utterance.onend = () => finish(false); utterance.onerror = () => finish(true);
        try { speechSynthesis.speak(utterance); } catch { finish(true); }
    });
    return button;
}

function sidebar() {
    const libraryLink = byId('reading-library-link');
    libraryLink.classList.toggle('active', viewingLibrary);
    if (viewingLibrary) libraryLink.setAttribute('aria-current', 'page'); else libraryLink.removeAttribute('aria-current');
    const populate = (list, levels, offset) => {
        list.replaceChildren();
        levels.forEach((level, i) => {
            const li = el('li');
            const active = !viewingLibrary && i + offset === levelIndex;
            const button = el('button', 'level-item' + (active ? ' active' : ''));
            button.type = 'button'; button.dataset.level = level.id;
            if (active) button.setAttribute('aria-current', 'true');
            const info = el('div', 'level-info');
            const published = offset >= GUIDED_LEVELS.length;
            info.append(el('span', 'level-label', level.english), el('span', 'level-sublabel', level.stories.length + (published ? ' published readings' : ' guided stories')));
            button.append(nepali(el('span', 'level-icon', level.number)), info);
            button.addEventListener('click', () => setReading(i + offset, 0));
            li.appendChild(button); list.appendChild(li);
        });
    };
    populate(byId('level-list'), GUIDED_LEVELS, 0);
    populate(byId('published-level-list'), PUBLISHED_LEVELS, GUIDED_LEVELS.length);
    byId('published-navigation').hidden = !PUBLISHED_LEVELS.length;
}
function progress() {
    const stories = LEVELS[levelIndex].stories;
    const count = stories.filter(story => completed.has(story.id)).length;
    byId('progress-bar-container').hidden = false;
    byId('progress-label').textContent = count + ' / ' + stories.length + ' readings completed';
    byId('progress-fill').style.width = (stories.length ? count / stories.length * 100 : 0) + '%';
}
function routeFor(level, story) { return '#' + level.id + '/' + story.id; }
function parsedRoute(hash = location.hash) {
    try {
        const route = decodeURIComponent(hash.replace(/^#/, '')).split('/');
        const li = LEVELS.findIndex(level => level.id === route[0]);
        if (li === -1 || !LEVELS[li].stories.length) return null;
        const si = route[1] ? LEVELS[li].stories.findIndex(story => story.id === route[1]) : 0;
        return si === -1 ? null : [li, si];
    } catch { return null; }
}
function focusReadingTitle() {
    byId('reading-view-title')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
}
function setReading(li, si, modifyUrl = true) {
    const level = LEVELS[li], story = level?.stories[si];
    if (!story) { renderLibrary(); return; }
    stopAudio(); viewingLibrary = false; levelIndex = li; storyIndex = si;
    byId('vocab-bar').hidden = false; byId('reading-content').classList.remove('is-library');
    writeSetting('nepali-reading-last', level.id + '/' + story.id);
    const route = routeFor(level, story);
    if (modifyUrl && location.hash !== route) history.pushState(null, '', route);
    sidebar(); render(); closeMenu();
    if (modifyUrl) focusReadingTitle();
}
function provenanceBlock(story) {
    const provenance = story.provenance;
    if (!provenance) return null;
    const details = el('details', 'story-provenance');
    details.appendChild(el('summary', '', 'Source, credits & reuse'));
    const list = el('dl');
    const fields = [
        ['Edition', provenance.sourceTitle], ['Author', provenance.author],
        ['Nepali translator', provenance.translator], ['Illustrator of the source edition', provenance.illustrator],
        ['Publisher', provenance.publisher], ['Editor', provenance.editor], ['Edition information', provenance.edition],
        ['Original language', provenance.originalLanguage], ['Text status', provenance.adaptationStatus],
        ['Text pages in the source', provenance.sourcePages]
    ];
    fields.forEach(([label, value]) => {
        if (!value) return;
        const term = el('dt', '', label), description = mixedText('dd', '', Array.isArray(value) ? value.join(', ') : value);
        list.append(term, description);
    });
    if (provenance.license) {
        const description = el('dd');
        description.appendChild(externalLink(provenance.license, provenance.licenseUrl) || el('span', '', provenance.license));
        list.append(el('dt', '', 'License'), description);
    }
    details.appendChild(list);
    if (provenance.adaptationNote) details.appendChild(el('p', 'story-adaptation-note', provenance.adaptationNote));
    if (provenance.creditNote) details.appendChild(el('p', 'story-credit-note', provenance.creditNote));
    if (provenance.publisherNotice) details.appendChild(el('p', 'story-publisher-notice', provenance.publisherNotice));
    const source = externalLink('Open the published edition ↗', provenance.sourceUrl);
    if (source) details.appendChild(source);
    const catalogue = externalLink('Publisher catalogue ↗', provenance.catalogUrl, 'story-catalog-link');
    if (catalogue) { if (source) details.appendChild(document.createTextNode(' · ')); details.appendChild(catalogue); }
    return details;
}
function appendGlossary(block, story) {
    const entries = Object.entries(story.glossary || {}).map(([word, value]) => [word, glossInfo(value)]).filter(([, info]) => info);
    if (!entries.length) return;
    block.appendChild(el('h3', 'story-subhead', 'Useful words'));
    const glossary = el('div', 'story-glossary');
    entries.forEach(([word, info], index) => {
        const item = el('div', 'story-gloss-item');
        const roman = el('span', 'roman-sub', info.roman); roman.lang = 'ne-Latn'; roman.translate = false;
        roman.hidden = !showRoman || !info.roman; roman.style.display = roman.hidden ? 'none' : '';
        item.append(nepali(el('strong', '', word)), roman, el('span', 'story-gloss-en', info.meaning));
        const record = recordFor(story, word, info);
        const id = wordStore()?.idFor(record.storyRoute, word);
        if (id) {
            const save = el('button', 'story-word-save', 'Save word'); save.type = 'button'; save.dataset.readingWordId = id;
            const status = el('p', 'story-word-save-status'); status.id = 'word-save-status-' + index; status.setAttribute('role', 'status');
            save.setAttribute('aria-describedby', status.id);
            save.addEventListener('click', () => saveRecord(record, status)); savedButtonState(save);
            item.append(save, status);
        }
        glossary.appendChild(item);
    });
    block.appendChild(glossary);
}
function render() {
    const level = LEVELS[levelIndex], story = level.stories[storyIndex];
    const main = byId('reading-content'); main.replaceChildren(); resetVocab();
    document.title = story.title + ' · Learn Nepali';
    const header = el('header', 'content-header');
    const back = el('a', 'reading-back', '← Reading library'); back.href = '#library';
    header.append(back, el('p', 'content-kicker', level.english)); main.appendChild(header);
    const block = el('article', 'reading-block story-reading');
    const title = nepali(el('h2', 'reading-title', story.title)); title.id = 'reading-view-title'; title.tabIndex = -1;
    block.appendChild(title);
    if (story.englishTitle) block.appendChild(el('p', 'story-english-title', story.englishTitle));
    const metadata = el('div', 'story-meta');
    if (story.category) {
        const category = el('span', 'story-tag', story.category);
        if (/[\u0900-\u097f]/u.test(story.category)) category.lang = 'ne';
        metadata.appendChild(category);
    }
    metadata.appendChild(el('span', 'story-origin', story.provenance?.adaptationStatus || story.origin || 'Guided reading'));
    block.appendChild(metadata);
    if (story.provenance?.author) {
        const byline = el('p', 'story-byline', 'By ');
        const author = mixedText('span', '', story.provenance.author);
        byline.appendChild(author); block.appendChild(byline);
    }
    const credits = provenanceBlock(story); if (credits) block.appendChild(credits);
    if (story.supportNote) block.appendChild(el('p', 'story-support-note', story.supportNote));
    if (story.readingNote) block.appendChild(mixedText('p', 'story-reading-note', 'Reading note · ' + story.readingNote));
    if (story.illustration) {
        const figure = el('figure', 'story-illustration'), image = el('img');
        image.src = 'assets/reading/' + story.illustration + '.png'; image.alt = 'Illustration for ' + story.title;
        image.loading = 'lazy'; image.decoding = 'async'; figure.appendChild(image);
        const art = el('details', 'story-art'); art.append(el('summary', '', 'View illustration'), figure); block.appendChild(art);
    }
    const text = nepali(el('div', 'reading-text'));
    story.paragraphs.forEach((paragraph, index) => {
        const group = el('div', 'story-paragraph-group');
        const p = nepali(el('p', 'reading-paragraph')); p.id = 'reading-paragraph-' + (index + 1);
        appendReadingText(p, story, paragraph); group.append(p, speaker(paragraph, index + 1)); text.appendChild(group);
    });
    block.appendChild(text);
    const audioStatus = el('p', 'reading-audio-status'); audioStatus.id = 'reading-audio-status'; audioStatus.setAttribute('role', 'status');
    block.appendChild(audioStatus);
    if (Array.isArray(story.translation) && story.translation.length) {
        const label = story.provenance ? 'English study aid' : 'English translation';
        const toggle = el('button', 'translation-toggle', 'Show ' + label); toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls', 'story-translation');
        const translation = el('div', 'translation-text hidden'); translation.id = 'story-translation'; translation.lang = 'en';
        story.translation.forEach(paragraph => translation.appendChild(el('p', '', paragraph)));
        toggle.addEventListener('click', () => {
            const hidden = translation.classList.toggle('hidden');
            toggle.textContent = (hidden ? 'Show ' : 'Hide ') + label; toggle.setAttribute('aria-expanded', String(!hidden));
        });
        block.append(toggle, translation);
    }
    appendGlossary(block, story);
    if (Array.isArray(story.questions) && story.questions.length) {
        block.appendChild(el('h3', 'story-subhead', 'Check your understanding'));
        const questions = el('div', 'story-questions');
        story.questions.forEach((question, index) => {
            const details = el('details', 'story-question');
            const summary = el('summary', '', (index + 1) + '. ' + question.q), answer = el('p', 'story-answer', question.a);
            if (/[\u0900-\u097f]/u.test(question.q)) summary.lang = 'ne';
            if (/[\u0900-\u097f]/u.test(question.a)) answer.lang = 'ne';
            details.append(summary, answer); questions.appendChild(details);
        });
        block.appendChild(questions);
    }
    if (!story.provenance && story.source) {
        const source = externalLink('Story tradition / context ↗', story.source);
        if (source) { const credit = el('p', 'story-source'); credit.appendChild(source); block.appendChild(credit); }
    }
    const actions = el('div', 'story-actions');
    const mark = el('button', 'story-complete' + (completed.has(story.id) ? ' done' : ''), completed.has(story.id) ? '✓ Completed' : '✓ Mark as read');
    mark.type = 'button'; mark.setAttribute('aria-pressed', String(completed.has(story.id)));
    mark.addEventListener('click', () => {
        if (completed.has(story.id)) completed.delete(story.id); else completed.add(story.id);
        writeSetting('nepali-reading-completed-v1', JSON.stringify([...completed]));
        mark.classList.toggle('done', completed.has(story.id)); mark.setAttribute('aria-pressed', String(completed.has(story.id)));
        mark.textContent = completed.has(story.id) ? '✓ Completed' : '✓ Mark as read'; progress();
    });
    actions.appendChild(mark);
    if (storyIndex > 0) {
        const previous = el('button', 'story-nav', '← Previous'); previous.type = 'button';
        previous.addEventListener('click', () => setReading(levelIndex, storyIndex - 1)); actions.appendChild(previous);
    }
    if (storyIndex < level.stories.length - 1) {
        const next = el('button', 'story-nav', 'Next reading →'); next.type = 'button';
        next.addEventListener('click', () => setReading(levelIndex, storyIndex + 1)); actions.appendChild(next);
    }
    block.appendChild(actions); main.appendChild(block);
    const chooser = el('details', 'story-switcher'); chooser.appendChild(el('summary', '', 'Other readings in ' + level.english));
    const tabs = el('nav', 'item-tabs'); tabs.setAttribute('aria-label', 'Choose a reading');
    level.stories.forEach((item, index) => {
        const button = nepali(el('button', 'item-tab' + (storyIndex === index ? ' active' : ''), (index + 1) + '. ' + item.title));
        button.type = 'button'; if (storyIndex === index) button.setAttribute('aria-current', 'page');
        button.addEventListener('click', () => setReading(levelIndex, index)); tabs.appendChild(button);
    });
    chooser.appendChild(tabs); main.appendChild(chooser);
    progress(); refreshVoiceAvailability();
}

function closeMenu() {
    byId('reading-sidebar').classList.remove('open'); byId('reading-menu-toggle').setAttribute('aria-expanded', 'false');
    syncMenuAccessibility();
}
function syncMenuAccessibility() {
    const sidebar = byId('reading-sidebar'), menu = byId('reading-menu-toggle');
    const hidden = Boolean(window.matchMedia?.('(max-width: 900px)').matches && !sidebar.classList.contains('open'));
    if (hidden && sidebar.contains(document.activeElement)) menu.focus();
    sidebar.inert = hidden;
    if (hidden) sidebar.setAttribute('aria-hidden', 'true'); else sidebar.removeAttribute('aria-hidden');
    menu.setAttribute('aria-label', sidebar.classList.contains('open') ? 'Close reading navigation' : 'Open reading navigation');
}
function readingLink(level, story, className) {
    const link = el('a', className); link.href = routeFor(level, story);
    link.appendChild(nepali(el('span', 'library-story-title', story.title))); return link;
}
function sourceEntry(source) {
    const item = el('li', 'library-source'), header = el('div', 'source-heading'), titles = el('div');
    const title = el('h4', '', source.title); if (/[\u0900-\u097f]/u.test(source.title)) title.lang = 'ne';
    titles.appendChild(title);
    if (source.subtitle) titles.appendChild(el('span', 'source-subtitle', source.subtitle));
    titles.appendChild(el('p', 'source-publisher', source.publisher));
    const link = externalLink('Open source ↗', source.url, 'source-open');
    if (link) link.setAttribute('aria-label', 'Open ' + source.title + ' at its source (new tab)');
    header.appendChild(titles); if (link) header.appendChild(link);
    item.append(header, el('span', 'source-kind', source.kind), el('p', 'source-description', source.description));
    const details = el('details', 'source-details');
    details.append(el('summary', '', 'Credits & use'), el('p', '', source.authors), el('p', '', source.rights));
    const license = externalLink('License information ↗', source.licenseUrl); if (license) details.appendChild(license);
    item.appendChild(details); return item;
}
function librarySection(title, intro, id) {
    const section = el('section', 'library-section'); section.id = id;
    section.append(el('h3', '', title), el('p', 'library-section-intro', intro)); return section;
}
function searchText(level, story) {
    const provenance = story.provenance || {};
    return [story.title, story.englishTitle, story.category, story.origin, ...(story.topics || []),
        level.english, level.label, provenance.author, provenance.translator, provenance.sourceTitle, provenance.publisher]
        .filter(Boolean).join(' ').normalize('NFKC').toLocaleLowerCase();
}
function applySearch() {
    const query = libraryQuery.trim().normalize('NFKC').toLocaleLowerCase();
    const terms = query.split(/\s+/u).filter(Boolean); let count = 0;
    document.querySelectorAll('.library-reading-row').forEach(row => {
        const matches = terms.every(term => row.dataset.search.includes(term)); row.hidden = !matches;
        if (matches) count += 1;
    });
    document.querySelectorAll('.library-collection').forEach(collection => {
        collection.hidden = !Array.from(collection.querySelectorAll('.library-reading-row')).some(row => !row.hidden);
        if (query) {
            if (!('beforeSearch' in collection.dataset)) collection.dataset.beforeSearch = String(collection.open);
            collection.open = !collection.hidden;
        } else if ('beforeSearch' in collection.dataset) {
            collection.open = collection.dataset.beforeSearch === 'true'; delete collection.dataset.beforeSearch;
        }
    });
    const status = byId('reading-search-status');
    status.textContent = query ? (count ? count + (count === 1 ? ' reading found.' : ' readings found.') : 'No matching readings. Try a title, author, or topic.') : count + ' readings available on this site.';
    byId('reading-search-empty').hidden = count > 0;
}
function appendCollections(section, levels, published, savedLevel) {
    const collections = el('div', 'library-collections');
    levels.forEach((level, index) => {
        const details = el('details', 'library-collection'); details.open = savedLevel ? level.id === savedLevel.id : index === 0;
        const summary = el('summary'), label = el('span', 'collection-label');
        label.append(el('strong', '', level.english), nepali(el('span', '', level.label)));
        const count = level.stories.filter(story => completed.has(story.id)).length;
        summary.append(label, el('span', 'collection-count', count + ' / ' + level.stories.length + ' read')); details.appendChild(summary);
        const list = el('ol', 'library-story-list');
        level.stories.forEach(story => {
            const item = el('li', 'library-reading-row'); item.dataset.search = searchText(level, story);
            const link = readingLink(level, story, published ? 'published-story-link' : 'library-story-link');
            const text = el('span', 'library-story-text'); text.appendChild(link.firstChild);
            if (published && story.englishTitle) text.appendChild(el('span', 'library-story-subtitle', story.englishTitle));
            if (published && story.provenance?.author) {
                const author = mixedText('span', 'library-story-author', story.provenance.author);
                text.appendChild(author);
            }
            link.append(text, el('span', 'library-story-state', completed.has(story.id) ? 'Read ✓' : '→'));
            item.appendChild(link); list.appendChild(item);
        });
        details.appendChild(list); collections.appendChild(details);
    });
    section.appendChild(collections);
}
function renderLibrary() {
    stopAudio(); viewingLibrary = true; document.title = 'Reading Library · Learn Nepali';
    byId('vocab-bar').hidden = true; byId('progress-bar-container').hidden = true;
    const main = byId('reading-content'); main.classList.add('is-library'); main.replaceChildren();
    const header = el('header', 'library-header'), heading = el('h2', '', 'Read Nepali');
    heading.id = 'reading-view-title'; heading.tabIndex = -1;
    header.append(el('p', 'content-kicker', 'Reading library'), heading,
        el('p', 'library-intro', 'Read a published Nepali edition, or practise with an authored guided story. Word meanings are available for underlined words.'));
    const jumps = el('nav', 'library-jumps'); jumps.setAttribute('aria-label', 'On this page');
    const destinations = [];
    if (PUBLISHED_LEVELS.length) destinations.push(['Published editions', 'published-stories']);
    destinations.push(['Guided stories', 'guided-stories'], ['More books', 'source-books'], ['Study reference', 'study-reference']);
    destinations.forEach(([label, id]) => {
        const button = el('button', '', label); button.type = 'button';
        button.addEventListener('click', () => {
            const target = byId(id); target.tabIndex = -1; target.focus({ preventScroll: true });
            const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        }); jumps.appendChild(button);
    });
    const savedWords = el('a', 'reading-saved-link', 'Saved words ↗'); savedWords.href = 'vocabulary.html#saved-reading';
    const exportButton = el('button', 'reading-export-words', 'Export saved words'); exportButton.type = 'button'; exportButton.hidden = true;
    const exportStatus = el('p', 'reading-export-status'); exportStatus.setAttribute('role', 'status');
    exportButton.addEventListener('click', () => exportSavedWords(exportStatus));
    jumps.append(savedWords, exportButton); header.append(jumps, exportStatus); main.appendChild(header);
    const last = parsedRoute('#' + readSetting('nepali-reading-last', ''));
    const savedLevel = last ? LEVELS[last[0]] : null, savedStory = last ? savedLevel.stories[last[1]] : null;
    if (savedStory) {
        const resume = readingLink(savedLevel, savedStory, 'library-resume');
        resume.replaceChildren(el('span', 'resume-label', 'Last opened'), nepali(el('strong', '', savedStory.title)), el('span', 'resume-arrow', 'Read again →'));
        main.appendChild(resume);
    }
    const search = el('div', 'library-search');
    const label = el('label', '', 'Find a reading on this site'); label.htmlFor = 'reading-search';
    const input = el('input'); input.id = 'reading-search'; input.type = 'search'; input.placeholder = 'Title, author, or topic'; input.value = libraryQuery;
    input.setAttribute('aria-describedby', 'reading-search-status');
    input.addEventListener('input', () => { libraryQuery = input.value; applySearch(); });
    const status = el('p', 'reading-search-status'); status.id = 'reading-search-status'; status.setAttribute('role', 'status');
    const empty = el('p', 'reading-search-empty', 'No readings match this search. The source links below are still available.'); empty.id = 'reading-search-empty'; empty.hidden = true;
    search.append(label, input, status, empty); main.appendChild(search);
    if (PUBLISHED_LEVELS.length) {
        const published = librarySection('Published Nepali editions', 'Main story text from published editions, with author, edition, and reuse credits. Any added learning help is labelled separately.', 'published-stories');
        appendCollections(published, PUBLISHED_LEVELS, true, savedLevel); main.appendChild(published);
    }
    const total = GUIDED_LEVELS.reduce((sum, level) => sum + level.stories.length, 0);
    const guided = librarySection('Guided stories', total + ' authored learning stories and retellings, with word meanings, English translations, and questions.', 'guided-stories');
    appendCollections(guided, GUIDED_LEVELS, false, savedLevel); main.appendChild(guided);
    const books = librarySection('Books & stories', 'More published Nepali reading. Each link opens the original source in a new tab.', 'source-books');
    const bookList = el('ul', 'library-source-list'); SOURCES.forEach(source => bookList.appendChild(sourceEntry(source)));
    books.appendChild(bookList); main.appendChild(books);
    const reference = librarySection('Study reference', 'For the language questions that come up as you read.', 'study-reference');
    const referenceList = el('ul', 'library-source-list'); REFERENCES.forEach(source => referenceList.appendChild(sourceEntry(source)));
    reference.appendChild(referenceList); main.appendChild(reference);
    sidebar(); closeMenu(); applySearch(); updateSavedButtons();
}
function loadRoute(focus = false) {
    if (location.hash === '#reading-main' && byId('reading-content').childNodes.length) return;
    const route = parsedRoute();
    if (route) setReading(route[0], route[1], false); else renderLibrary();
    if (focus) focusReadingTitle();
}

document.addEventListener('DOMContentLoaded', () => {
    if (!LEVELS.length) return;
    showStorageStatus();
    const romanToggle = byId('roman-toggle'); romanToggle.checked = showRoman;
    romanToggle.addEventListener('change', () => {
        showRoman = romanToggle.checked; writeSetting('nepali-show-roman', String(showRoman));
        document.querySelectorAll('.roman-sub, .vocab-roman').forEach(node => {
            node.hidden = !showRoman || !node.textContent; node.style.display = node.hidden ? 'none' : '';
        });
    });
    byId('vocab-save-word').addEventListener('click', () => { if (selectedWord) saveRecord(selectedWord, byId('vocab-save-status')); });
    byId('vocab-bar').querySelector('.reading-export-words').addEventListener('click', () => exportSavedWords(byId('vocab-save-status')));
    if (wordStore()) wordStore().subscribe(updateSavedButtons);
    byId('theme-toggle').addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next); writeSetting('nepali-theme', next);
    });
    const menu = byId('reading-menu-toggle');
    menu.addEventListener('click', () => {
        const nav = byId('reading-sidebar'); nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(nav.classList.contains('open')));
        syncMenuAccessibility();
        if (nav.classList.contains('open')) byId('reading-library-link').focus();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && byId('reading-sidebar').classList.contains('open')) { closeMenu(); menu.focus(); }
    });
    document.querySelector('.reading-skip-link').addEventListener('click', event => {
        event.preventDefault(); closeMenu();
        const main = byId('reading-main'); main.focus({ preventScroll: true }); main.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    byId('reading-library-link').addEventListener('click', event => {
        if (location.hash === '#library') { event.preventDefault(); closeMenu(); focusReadingTitle(); }
    });
    window.speechSynthesis?.addEventListener?.('voiceschanged', refreshVoiceAvailability);
    window.matchMedia?.('(max-width: 900px)').addEventListener?.('change', closeMenu);
    window.addEventListener('pagehide', stopAudio);
    window.addEventListener('hashchange', () => loadRoute(true));
    loadRoute();
});
})();

/* Text-first Nepali reader. Published editions and authored learning stories remain separate. */
(() => {
'use strict';
const GUIDED_LEVELS = window.READING_STORY_LEVELS || [];
const PUBLISHED_LEVELS = window.READING_OPEN_COLLECTIONS || [];
const ILLUSTRATED = window.READING_ILLUSTRATED_LEVEL;
const LEVELS = [...GUIDED_LEVELS, ...PUBLISHED_LEVELS, ...(ILLUSTRATED ? [ILLUSTRATED] : [])];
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
let media = null;
let picturePage = 0;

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
let pictureLanguage = readSetting('nepali-picture-reader-language', 'en');
if (!['en','ja','ar'].includes(pictureLanguage)) pictureLanguage = 'en';
let pictureSpeed = Number(readSetting('nepali-picture-reader-speed', '1'));
if (![.75,1,1.15].includes(pictureSpeed)) pictureSpeed = 1;
let pictureSize = Number(readSetting('nepali-picture-reader-size', '1'));
if (![.9,1,1.15,1.3].includes(pictureSize)) pictureSize = 1;
let showPictureTranslation = readSetting('nepali-picture-reader-translation', 'false') === 'true';
let pictureMarks = new Set();
try {
    const saved = JSON.parse(readSetting('nepali-picture-reader-bookmarks', '[]'));
    if (Array.isArray(saved)) pictureMarks = new Set(saved.filter(value => [0,1,2].includes(value)));
} catch { /* Ignore malformed optional bookmark data. */ }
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
    return Object.assign({ meaning, roman: typeof roman === 'string' ? roman : '' }, Array.isArray(value) ? {} : { lemma: value?.lemma, ja: value?.ja, ar: value?.ar, clip: value?.clip });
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
    byId('reading-word-audio').hidden = true;
    byId('reading-word-audio').onclick = null;
    byId('reading-word-writing').hidden = true;
    byId('reading-word-context').replaceChildren();
    byId('vocab-bar').classList.remove('has-word');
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
    const localized = story.pages && pictureLanguage !== 'en' ? (info[pictureLanguage] || info.meaning) : info.meaning;
    const meaning = el('span', 'vocab-en', localized); meaning.dir = 'auto';
    meaning.lang = story.pages && info[pictureLanguage] ? pictureLanguage : 'en';
    display.replaceChildren(nepali(el('span', 'vocab-np', word)), roman, meaning);
    if (info.lemma && info.lemma !== word) {
        const root = el('span', 'word-lemma', 'Base form: ');
        root.append(nepali(el('span', '', info.lemma))); display.append(root);
    }
    const bar = byId('vocab-bar'), clip = byId('reading-word-audio'), why = byId('reading-word-context');
    bar.classList.add('has-word'); clip.hidden = !(story.audioBase && info.clip);
    clip.onclick = clip.hidden ? null : () => playRecording(story.audioBase + info.clip, clip, 'this word');
    byId('reading-word-writing').hidden = !story.pages;
    const explanation = story.notes?.[word]?.[['en','ja','ar'].indexOf(pictureLanguage)];
    if (explanation) {
        const note = el('p', '', explanation); note.dir = 'auto'; note.lang = pictureLanguage; why.replaceChildren(note);
    } else {
        why.replaceChildren();
    }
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
    if (media) { const previous = media; media = null; previous.pause(); }
    if (window.speechSynthesis) { try { speechSynthesis.cancel(); } catch { /* Text remains usable. */ } }
    if (button) { button.textContent = button.dataset.restingLabel || 'Listen'; button.classList.remove('speak-active'); button.setAttribute('aria-pressed', 'false'); }
}
function playRecording(url, button, label) {
    if (activeAudioButton === button) { stopAudio(); return; }
    stopAudio();
    const status = byId('reading-audio-status');
    const player = new Audio(url); media = player; activeAudioButton = button; player.playbackRate = pictureSpeed;
    button.dataset.restingLabel ||= button.textContent;
    button.textContent = 'Stop'; button.classList.add('speak-active'); button.setAttribute('aria-pressed', 'true');
    if (status) status.textContent = 'Playing ' + label + ' in Nepali · synthetic voice.';
    const settled = error => {
        if (media !== player) return;
        stopAudio();
        if (status) status.textContent = error ? 'The clip could not play. You can continue reading.' : 'Synthetic Nepali audio · Piper Chitwan.';
    };
    player.addEventListener('ended', () => settled(false), { once: true });
    player.addEventListener('error', () => settled(true), { once: true });
    try { Promise.resolve(player.play()).catch(() => settled(true)); } catch { settled(true); }
}
function refreshVoiceAvailability() {
    try {
        nepaliVoice = typeof window.SpeechSynthesisUtterance === 'function' && window.speechSynthesis
            ? speechSynthesis.getVoices().find(voice => /^ne(?:-|$)/i.test(voice.lang)) || null : null;
    } catch { nepaliVoice = null; }
    document.querySelectorAll('.paragraph-audio').forEach(button => { button.hidden = !nepaliVoice; button.disabled = !nepaliVoice; });
    const status = byId('reading-audio-status');
    if (status && status.dataset.kind !== 'local' && !activeUtterance) status.textContent = nepaliVoice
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
    const special = byId('illustrated-navigation'); special.hidden = !ILLUSTRATED;
    if (!ILLUSTRATED) return;
    const story = ILLUSTRATED.stories[0];
    const link = readingLink(ILLUSTRATED, story, 'illustrated-side-link');
    const img = el('img'); img.src = story.image; img.alt = ''; img.width = 72; img.height = 48;
    link.prepend(img);
    if (!viewingLibrary && LEVELS[levelIndex] === ILLUSTRATED) link.setAttribute('aria-current', 'page');
    const anchor = byId('illustrated-side-list'); anchor.replaceChildren(link);
    const marks = byId('reading-picture-marks'); marks.replaceChildren();
    [...pictureMarks].sort().forEach(index => {
        const a = el('a', '', 'Bookmark · Page ' + (index + 1));
        a.href = routeFor(ILLUSTRATED, story, index); marks.append(a);
    });
    marks.hidden = !pictureMarks.size;
}
function progress() {
    const stories = LEVELS[levelIndex].stories;
    const count = stories.filter(story => completed.has(story.id)).length;
    byId('progress-bar-container').hidden = false;
    byId('progress-label').textContent = count + ' / ' + stories.length + ' readings completed';
    byId('progress-fill').style.width = (stories.length ? count / stories.length * 100 : 0) + '%';
}
function routeFor(level, story, page = 0) { return '#' + level.id + '/' + story.id + (story.pages && page > 0 ? '/' + (page + 1) : ''); }
function parsedRoute(hash = location.hash) {
    try {
        const route = decodeURIComponent(hash.replace(/^#/, '')).split('/');
        const li = LEVELS.findIndex(level => level.id === route[0]);
        if (li === -1 || !LEVELS[li].stories.length) return null;
        const si = route[1] ? LEVELS[li].stories.findIndex(story => story.id === route[1]) : 0;
        if (si === -1) return null;
        const pages = LEVELS[li].stories[si].pages;
        if (!pages) return [li, si];
        const page = route[2] === undefined ? 0 : Number(route[2]) - 1;
        return [li, si, Number.isInteger(page) && page >= 0 && page < pages.length ? page : 0];
    } catch { return null; }
}
function focusReadingTitle() {
    byId('reading-view-title')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
}
function setReading(li, si, modifyUrl = true, page = 0) {
    const level = LEVELS[li], story = level?.stories[si];
    if (!story) { renderLibrary(); return; }
    stopAudio(); viewingLibrary = false; levelIndex = li; storyIndex = si;
    picturePage = story.pages && story.pages[page] ? page : 0;
    byId('reading-main').classList.add('reading-story-open');
    byId('reading-main').classList.toggle('reading-picture-open', !!story.pages);
    byId('vocab-bar').hidden = false; byId('reading-content').classList.remove('is-library');
    const route = routeFor(level, story, picturePage);
    writeSetting('nepali-reading-last', route.slice(1));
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
function pictureSelect(label, values, current, change) {
    const wrapper = el('label', 'picture-setting', label);
    const select = el('select');
    values.forEach(([value, name]) => {
        const option = el('option', '', name); option.value = value;
        option.selected = String(value) === String(current); select.append(option);
    });
    select.addEventListener('change', () => change(select.value));
    wrapper.append(select); return wrapper;
}

function renderPicturePage(block, story) {
    const page = story.pages[picturePage];
    const art = el('figure', 'picture-story-art'), image = el('img');
    image.src = story.image;
    image.alt = story.imageAlt; image.width = 1983; image.height = 793;
    image.decoding = 'async';
    art.append(image);
    const bar = el('div', 'picture-page-bar');
    const heading = el('span', 'picture-page-label', page.label);
    const counter = el('span', 'picture-page-count', 'Page ' + (picturePage + 1) + ' of ' + story.pages.length);
    const mark = el('button', 'reader-button');
    mark.type = 'button';
    const updateMark = () => {
        const saved = pictureMarks.has(picturePage);
        mark.textContent = saved ? 'Bookmarked' : 'Bookmark page';
        mark.setAttribute('aria-pressed', String(saved));
    };
    updateMark();
    mark.addEventListener('click', () => {
        if (pictureMarks.has(picturePage)) pictureMarks.delete(picturePage); else pictureMarks.add(picturePage);
        writeSetting('nepali-picture-reader-bookmarks', JSON.stringify([...pictureMarks]));
        updateMark(); sidebar();
    });
    bar.append(heading, counter, mark);
    const paper = el('section', 'picture-reading-paper');
    paper.style.setProperty('--reader-text-scale', String(pictureSize));
    paper.setAttribute('aria-label', page.label);
    const tools = el('div', 'picture-reading-tools');
    const listen = el('button', 'reader-button picture-listen', 'Listen to this page');
    listen.type = 'button'; listen.setAttribute('aria-pressed', 'false');
    listen.addEventListener('click', () => playRecording(story.audioBase + page.clip, listen, 'this page'));
    const settings = el('details', 'picture-settings');
    settings.append(el('summary', '', 'Reading settings'));
    const choices = el('div', 'picture-setting-list');
    const subtitles = block.querySelector('.story-english-title');
    const translate = el('button', 'reader-button picture-translate');
    translate.type = 'button'; translate.setAttribute('aria-controls', 'picture-translation');
    const translated = el('p', 'picture-translation'); translated.id = 'picture-translation'; translated.dir = 'auto';
    const updateTranslation = () => {
        const label = { en:'English', ja:'Japanese', ar:'Arabic' }[pictureLanguage];
        translate.textContent = (showPictureTranslation ? 'Hide ' : 'Show ') + label + ' translation';
        translate.setAttribute('aria-expanded', String(showPictureTranslation));
        translated.hidden = !showPictureTranslation;
        translated.lang = pictureLanguage;
        translated.textContent = page.translation[pictureLanguage];
        if (subtitles) {
            subtitles.textContent = story.titles?.[pictureLanguage] || story.englishTitle;
            subtitles.lang = pictureLanguage; subtitles.dir = 'auto';
        }
    };
    choices.append(
        pictureSelect('Translation', [['en','English'],['ja','Japanese'],['ar','Arabic']], pictureLanguage, value => {
            pictureLanguage = value; writeSetting('nepali-picture-reader-language', value); updateTranslation();
            const current = block.querySelector('.hoverable-word.word-active');
            const info = current && lookup(story, current.textContent);
            if (info) selectWord(story, current.textContent, info, current.closest('.reading-paragraph')?.textContent, current);
        }),
        pictureSelect('Text size', [[.9,'Compact'],[1,'Standard'],[1.15,'Large'],[1.3,'Extra large']], pictureSize, value => {
            pictureSize = Number(value); writeSetting('nepali-picture-reader-size', value);
            paper.style.setProperty('--reader-text-scale', value);
        }),
        pictureSelect('Audio speed', [[.75,'0.75×'],[1,'1×'],[1.15,'1.15×']], pictureSpeed, value => {
            pictureSpeed = Number(value); writeSetting('nepali-picture-reader-speed', value);
            if (media) media.playbackRate = pictureSpeed;
        })
    );
    settings.append(choices); tools.append(listen, settings);
    const text = nepali(el('div', 'reading-text picture-story-text'));
    page.paragraphs.forEach((paragraph, i) => {
        const sentence = nepali(el('p', 'reading-paragraph'));
        sentence.id = 'reading-paragraph-' + (i + 1);
        appendReadingText(sentence, story, paragraph.text);
        const roman = el('p', 'roman-sub picture-roman', paragraph.roman); roman.lang = 'ne-Latn'; roman.hidden = !showRoman;
        text.append(sentence, roman);
    });
    translate.addEventListener('click', () => {
        showPictureTranslation = !showPictureTranslation;
        writeSetting('nepali-picture-reader-translation', String(showPictureTranslation)); updateTranslation();
    });
    updateTranslation();
    const audioStatus = el('p', 'reading-audio-status', 'Synthetic Nepali audio · Piper Chitwan.');
    audioStatus.id = 'reading-audio-status'; audioStatus.dataset.kind = 'local'; audioStatus.setAttribute('role', 'status');
    paper.append(tools, text, translate, translated, audioStatus);
    const pages = el('nav', 'picture-pagination'); pages.setAttribute('aria-label', 'Story pages');
    const arrow = (label, next) => {
        const button = el('button', 'reader-button', label); button.type = 'button';
        button.disabled = next < 0 || next >= story.pages.length;
        button.addEventListener('click', () => setReading(levelIndex, storyIndex, true, next));
        return button;
    };
    pages.append(arrow('← Previous page', picturePage - 1), el('span', '', (picturePage + 1) + ' / ' + story.pages.length), arrow('Next page →', picturePage + 1));
    block.append(art, bar, paper, pages);
    if (picturePage === story.pages.length - 1) {
        const check = el('details', 'story-question picture-quiz');
        check.append(el('summary', '', 'Check reading'));
        const quiz = el('div', 'picture-quiz-body');
        quiz.append(el('p', '', 'What did the crow drop into the pitcher?'));
        const answers = el('div', 'picture-quiz-answers');
        const answer = el('p', 'story-answer'); answer.setAttribute('role', 'status');
        for (const [label, correct] of [['फूल',false],['ढुङ्गा',true],['पात',false]]) {
            const button = nepali(el('button', 'reader-button', label)); button.type = 'button';
            button.addEventListener('click', () => {
                answer.textContent = correct ? 'Yes. The stones raised the water high enough to drink.' : 'Try the word before हाल्यो in the first line.';
            }); answers.append(button);
        }
        quiz.append(answers, answer); check.append(quiz); block.append(check);
    }
    const credit = el('details', 'story-provenance picture-credit');
    credit.append(el('summary', '', 'About this illustrated edition'), el('p', '', story.licenseNote));
    const model = externalLink('Piper Chitwan voice and model card ↗', story.modelUrl);
    if (model) credit.append(model); block.append(credit);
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
    if (story.illustration && !story.pages) {
        const figure = el('figure', 'story-illustration'), image = el('img');
        image.src = 'assets/reading/' + story.illustration + '.png'; image.alt = 'Illustration for ' + story.title;
        image.loading = 'lazy'; image.decoding = 'async'; figure.appendChild(image);
        const art = el('details', 'story-art'); art.append(el('summary', '', 'View illustration'), figure); block.appendChild(art);
    }
    if (story.pages) renderPicturePage(block, story);
    else {
        const text = nepali(el('div', 'reading-text'));
        story.paragraphs.forEach((paragraph, index) => {
            const group = el('div', 'story-paragraph-group');
            const p = nepali(el('p', 'reading-paragraph')); p.id = 'reading-paragraph-' + (index + 1);
            appendReadingText(p, story, paragraph); group.append(p, speaker(paragraph, index + 1)); text.appendChild(group);
        });
        block.appendChild(text);
        const audioStatus = el('p', 'reading-audio-status'); audioStatus.id = 'reading-audio-status'; audioStatus.setAttribute('role', 'status');
        block.appendChild(audioStatus);
    }
    if (!story.pages && Array.isArray(story.translation) && story.translation.length) {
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
    if (story.pages) {
        const pageTerms = new Set(story.pages[picturePage].paragraphs.flatMap(p => p.text.split(/\s+/u).map(strip)));
        appendGlossary(block, { ...story, glossary: Object.fromEntries(Object.entries(story.glossary).filter(([word]) => pageTerms.has(word))) });
    } else appendGlossary(block, story);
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
    if (story.id === 'thirsty-crow' && ILLUSTRATED) {
        const alternate = readingLink(ILLUSTRATED, ILLUSTRATED.stories[0], 'picture-alternate-link');
        alternate.textContent = 'Open the short illustrated edition →'; block.append(alternate);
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
    chooser.appendChild(tabs); if (level.stories.length > 1) main.appendChild(chooser);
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
    byId('reading-main').classList.remove('reading-story-open', 'reading-picture-open');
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
        resume.href = routeFor(savedLevel, savedStory, last?.[2]);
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
    if (ILLUSTRATED) {
        const story = ILLUSTRATED.stories[0];
        const feature = el('section', 'library-illustrated library-reading-row');
        feature.dataset.search = searchText(ILLUSTRATED, story);
        const link = readingLink(ILLUSTRATED, story, 'illustrated-feature-link');
        const image = el('img'); image.src = story.image; image.alt = ''; image.width = 1983; image.height = 793;
        image.decoding = 'async';
        const caption = el('div', 'illustrated-feature-caption');
        caption.append(el('span', 'content-kicker', 'START HERE · ILLUSTRATED'), link.firstChild,
            el('span', 'illustrated-feature-english', story.englishTitle),
            el('span', 'illustrated-feature-detail', '3 short pages · Listen and tap a word'));
        link.append(image, caption, el('span', 'illustrated-feature-arrow', 'Read →'));
        feature.append(link); main.append(feature);
    }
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
    if (route) setReading(route[0], route[1], false, route[2]); else renderLibrary();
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
        const pages = !viewingLibrary && LEVELS[levelIndex]?.stories[storyIndex]?.pages;
        if (!pages || !['ArrowLeft','ArrowRight'].includes(event.key) || event.target?.closest?.('input,select,button,textarea,[contenteditable]')) return;
        const next = picturePage + (event.key === 'ArrowLeft' ? -1 : 1);
        if (next >= 0 && next < pages.length) { event.preventDefault(); setReading(levelIndex, storyIndex, true, next); }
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

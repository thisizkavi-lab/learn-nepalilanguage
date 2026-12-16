/** Published-reader and reading-to-vocabulary integration checks. No visual QA. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const strip = word => word.replace(/^[“"‘'(\[]+|[।,?!:;”"’')\]]+$/g, '');

async function boot(t, { hash = '#library', seed = {}, beforeScripts } = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error.message));
    const dom = new JSDOM(read('reading-archive.html'), {
        url: `https://example.test/learn-nepalilanguage/reading-archive.html${hash}`,
        runScripts: 'outside-only', virtualConsole,
    });
    t.after(() => dom.window.close());
    const w = dom.window;
    const d = w.document;
    await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, { once: true }));
    Object.defineProperty(d, 'readyState', { get: () => 'loading' });
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.requestAnimationFrame = () => 1;
    w.cancelAnimationFrame = () => {};
    w.URL.createObjectURL = () => 'blob:reading-test';
    w.URL.revokeObjectURL = () => {};
    Object.entries(seed).forEach(([key, value]) => w.localStorage.setItem(key, value));
    w.addEventListener('error', event => errors.push(event.error?.stack || event.message));
    beforeScripts?.(w);
    for (const script of d.querySelectorAll('script')) {
        if (script.type === 'module') continue;
        const src = script.getAttribute('src');
        if (src && /^https?:/.test(src)) continue;
        new vm.Script(src ? read(src.split('?')[0]) : script.textContent,
            { filename: src || 'reading-archive.html:inline' }).runInContext(dom.getInternalVMContext());
    }
    d.dispatchEvent(new w.Event('DOMContentLoaded'));
    assert.deepEqual(errors, [], 'Reader initializes without errors');
    return {
        w, d, errors,
        route(hash) {
            w.history.replaceState(null, '', hash);
            w.dispatchEvent(new w.HashChangeEvent('hashchange'));
        },
        input(id, value) {
            const node = d.getElementById(id);
            node.value = value;
            node.dispatchEvent(new w.Event('input', { bubbles: true }));
        },
        snapshot() {
            return Object.fromEntries(Array.from({ length: w.localStorage.length }, (_, i) => {
                const key = w.localStorage.key(i);
                return [key, w.localStorage.getItem(key)];
            }));
        },
    };
}

test('Existing authored stories and vocabulary remain byte-identical', () => {
    for (const [file, expected] of [
        ['js/reading-stories.js', '46c822b55dee66ec9f3a7be7080815e18668892c'],
        ['js/vocabulary-data.js', '5b059b459b3855328fe4f31e59c59d065df9e8f6'],
    ]) {
        const data = fs.readFileSync(path.join(root, file));
        const digest = crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
        assert.equal(digest, expected, file);
    }
});

test('Published texts have distinct routes, specific rights, and reproducible transcription hashes', async t => {
    const { w, d } = await boot(t);
    const original = w.READING_STORY_LEVELS.flatMap(level => level.stories);
    const published = w.READING_OPEN_COLLECTIONS.flatMap(level => level.stories);
    assert.equal(original.length, 17);
    assert.equal(published.length, 4);
    assert.equal(new Set([...original, ...published].map(story => story.id)).size, 21);
    assert.equal(d.querySelectorAll('.library-story-link').length, 17);
    assert.equal(d.querySelectorAll('.published-story-link').length, 4);
    for (const story of published) {
        const p = story.provenance;
        assert.ok(p.author && p.publisher && p.sourceTitle && p.adaptationNote, story.id);
        assert.equal(p.originalLanguage, 'Nepali');
        assert.equal(p.license, 'CC BY 4.0');
        assert.equal(p.licenseUrl, 'https://creativecommons.org/licenses/by/4.0/');
        assert.equal(new URL(p.catalogUrl).hostname, 'shared.rti.org');
        assert.equal(new URL(p.sourceUrl).protocol, 'https:');
        assert.match(new URL(p.sourceUrl).pathname, /\.pdf$/i);
        assert.equal(new URL(p.licenseEvidenceUrl).protocol, 'https:');
        assert.ok(p.sourcePages.length >= 1);
        assert.equal(p.textHash,
            crypto.createHash('sha256').update(story.paragraphs.join('\n\n')).digest('hex'));
        assert.ok(story.paragraphs.every(paragraph => /[\u0900-\u097f]/u.test(paragraph)));
    }
});

test('Library search finds published titles and creators without hiding external reading sources', async t => {
    const page = await boot(t);
    const visible = () => Array.from(page.d.querySelectorAll('.library-story-link, .published-story-link'))
        .filter(link => !link.closest('[hidden]'));
    page.input('reading-search', 'मुना र मिलनको खेल');
    assert.equal(visible().length, 1);
    assert.match(visible()[0].hash, /published-muna-milan$/);
    page.input('reading-search', 'अनुराधा');
    assert.equal(visible().length, 2);
    page.input('reading-search', 'no-matching-reading-qxq');
    assert.equal(visible().length, 0);
    assert.match(page.d.getElementById('reading-search-status').textContent, /no matching/i);
    assert.equal(page.d.querySelectorAll('#source-books .library-source').length, 6);
    assert.equal(page.d.getElementById('source-books').hidden, false);
    page.input('reading-search', '');
    assert.equal(visible().length, 21);
});

test('Reader presents every published paragraph exactly and shows credits separately', async t => {
    const page = await boot(t);
    for (const level of page.w.READING_OPEN_COLLECTIONS) {
        for (const story of level.stories) {
            page.route(`#${level.id}/${story.id}`);
            assert.deepEqual(Array.from(page.d.querySelectorAll('.reading-paragraph'), p => p.textContent),
                Array.from(story.paragraphs));
            assert.ok(page.d.querySelector('.reading-text[lang="ne"]'));
            const credits = page.d.querySelector('.story-provenance');
            assert.ok(credits.textContent.includes(story.provenance.author));
            assert.ok(credits.textContent.includes(story.provenance.license));
            assert.ok(Array.from(credits.querySelectorAll('a')).some(a => a.href === story.provenance.sourceUrl));
            assert.ok(page.d.querySelector('.story-support-note'));
            if (!story.translation?.length) assert.equal(page.d.querySelector('.translation-toggle'), null);
        }
    }
    assert.deepEqual(page.errors, []);
});

test('Only known words are interactive, and selecting a word is keyboard accessible', async t => {
    const { d, w } = await boot(t, { hash: '#children/monkey-crocodile' });
    const words = Array.from(d.querySelectorAll('.reading-text .hoverable-word'));
    const firstStory = w.READING_STORY_LEVELS[0].stories[0];
    assert.ok(words.length > 0);
    assert.ok(words.length < firstStory.paragraphs.join(' ').split(/\s+/u).length);
    const word = words.find(node => strip(node.textContent) === 'किनारमा');
    assert.ok(word);
    assert.ok(word.tagName === 'BUTTON' || (word.getAttribute('role') === 'button' && word.tabIndex === 0));
    // jsdom does not synthesize native button clicks from keyboard events.
    if (word.tagName === 'BUTTON') word.click();
    else word.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    assert.equal(d.querySelector('#vocab-display .vocab-np').textContent, 'किनारमा');
    assert.match(d.getElementById('vocab-display').getAttribute('aria-live') ||
        d.getElementById('vocab-display').closest('[aria-live]')?.getAttribute('aria-live') || '', /polite/);
    assert.equal(d.querySelector('.reading-text').getAttribute('lang'), 'ne');
});

test('Saving keeps the selected inflected word, exact context, and one record per story-word pair', async t => {
    const { d, w, errors } = await boot(t, { hash: '#children/monkey-crocodile' });
    const words = Array.from(d.querySelectorAll('.reading-text .hoverable-word'));
    const selected = words.find(node => strip(node.textContent) === 'किनारमा');
    selected.click();
    const save = d.getElementById('vocab-save-word');
    const previousMeaning = d.querySelector('.vocab-en').textContent;
    words.find(node => node !== selected).dispatchEvent(new w.MouseEvent('mouseenter'));
    assert.equal(d.querySelector('.vocab-en').textContent, previousMeaning, 'Hover does not silently change Save target');
    save.click();
    const record = w.ReadingVocabulary.list()[0];
    assert.equal(record.word, 'किनारमा');
    assert.equal(record.meaning, 'on the bank');
    assert.equal(record.storyRoute, '#children/monkey-crocodile');
    assert.equal(record.context, w.READING_STORY_LEVELS[0].stories[0].paragraphs[0]);
    assert.equal(w.ReadingVocabulary.list().length, 1);
    save.click();
    assert.equal(w.ReadingVocabulary.list().length, 1);
    assert.match(d.getElementById('vocab-save-status').textContent, /saved|already/i);
    assert.deepEqual(errors, []);
});

test('Romanization can be turned off, words changed, and then turned on again', async t => {
    const { d, w } = await boot(t, { hash: '#children/monkey-crocodile' });
    const words = Array.from(d.querySelectorAll('.reading-text .hoverable-word'));
    words[0].click();
    const toggle = d.getElementById('roman-toggle');
    toggle.checked = false;
    toggle.dispatchEvent(new w.Event('change'));
    words[1].click();
    let roman = d.querySelector('.vocab-roman');
    assert.ok(!roman || roman.hidden || roman.style.display === 'none');
    toggle.checked = true;
    toggle.dispatchEvent(new w.Event('change'));
    roman = d.querySelector('.vocab-roman');
    assert.ok(roman && !roman.hidden && roman.style.display !== 'none');
    assert.ok(Array.from(d.querySelectorAll('.roman-sub')).every(node => !node.hidden && node.style.display !== 'none'));
});

test('A published story can be marked read and resumed after reload without replacing guided-story progress', async t => {
    const page = await boot(t, { seed: { 'nepali-reading-completed-v1': '["monkey-crocodile"]' } });
    const route = page.d.querySelector('.published-story-link').hash;
    page.route(route);
    page.d.querySelector('.story-complete').click();
    const completed = JSON.parse(page.w.localStorage.getItem('nepali-reading-completed-v1'));
    assert.ok(completed.includes('monkey-crocodile'));
    assert.ok(completed.includes(route.split('/')[1]));
    const reload = await boot(t, { seed: page.snapshot() });
    assert.equal(reload.d.querySelector('.library-resume').hash, route);
    reload.route(route);
    assert.ok(reload.d.querySelector('.story-complete').classList.contains('done'));
});

test('A failed word save is visible and preserves the in-page record for export', async t => {
    const { d, w, errors } = await boot(t, {
        hash: '#children/monkey-crocodile',
        beforeScripts(window) {
            window.Storage.prototype.setItem = () => { throw new window.DOMException('Full', 'QuotaExceededError'); };
            window.URL.createObjectURL = () => { throw new Error('Downloads unavailable'); };
        },
    });
    d.querySelector('.reading-text .hoverable-word').click();
    d.getElementById('vocab-save-word').click();
    assert.equal(w.ReadingVocabulary.list().length, 1);
    assert.equal(w.ReadingVocabulary.getPersistenceStatus().available, false);
    assert.match(d.getElementById('vocab-save-status').textContent, /not saved|this page|temporary|until.*leave|export/i);
    const exportButton = d.querySelector('#vocab-bar .reading-export-words');
    assert.equal(exportButton.hidden, false, 'Temporary words can be exported before leaving this page');
    exportButton.click();
    assert.match(d.getElementById('vocab-save-status').textContent, /export|download/i);
    assert.equal(w.ReadingVocabulary.list().length, 1, 'Failed export does not discard the in-page record');
    assert.deepEqual(errors, []);
});

test('Published-word exports retain exact context, attribution, licence, and source notices', async t => {
    const page = await boot(t);
    for (const level of page.w.READING_OPEN_COLLECTIONS) {
        for (const story of level.stories) {
            page.route(`#${level.id}/${story.id}`);
            page.d.querySelector('.story-word-save').click();
            const record = page.w.ReadingVocabulary.list().find(item => item.storyRoute.endsWith('/' + story.id));
            assert.ok(record, story.id);
            assert.ok(story.paragraphs.includes(record.context));
            assert.equal(record.sourceUrl, story.provenance.sourceUrl);
            assert.equal(record.sourceLicense, 'CC BY 4.0');
            assert.equal(record.sourceLicenseUrl, story.provenance.licenseUrl);
            for (const text of [story.provenance.author, story.provenance.creditNote,
                story.provenance.adaptationNote, story.provenance.publisherNotice]) {
                assert.ok(record.sourceAttribution.includes(text), `Source credit retained: ${story.id}`);
            }
        }
    }
    const exported = JSON.parse(page.w.ReadingVocabulary.exportJSON());
    assert.equal(exported.records.length, 4);
    assert.deepEqual(page.errors, []);
});

test('Corruption after a successful save cannot leave a false saved label or overwrite stored data', async t => {
    const { w, d, errors } = await boot(t, { hash: '#children/monkey-crocodile' });
    d.querySelector('.reading-text .hoverable-word').click();
    d.getElementById('vocab-save-word').click();
    assert.equal(d.getElementById('vocab-save-word').textContent, 'Saved');
    d.querySelector('.story-word-save').click();
    w.localStorage.setItem('nepali-reading-vocabulary-v1', '{broken');
    w.dispatchEvent(new w.StorageEvent('storage', { key: 'nepali-reading-vocabulary-v1', newValue: '{broken' }));
    assert.doesNotMatch(d.getElementById('vocab-save-word').textContent, /^Saved/);
    assert.match(d.getElementById('vocab-save-status').textContent, /could not be read|unavailable/i);
    assert.ok(Array.from(d.querySelectorAll('.story-word-save-status'))
        .every(status => !/^Saved in this browser/.test(status.textContent)));
    d.getElementById('vocab-save-word').click();
    assert.equal(w.localStorage.getItem('nepali-reading-vocabulary-v1'), '{broken');
    assert.deepEqual(errors, []);
});

test('Mobile navigation excludes closed controls and the skip link preserves the story route', async t => {
    let mobile = true;
    const mediaListeners = [];
    const page = await boot(t, { hash: '#children/monkey-crocodile', beforeScripts(w) {
        w.matchMedia = query => ({
            get matches() { return query === '(max-width: 900px)' && mobile; },
            addEventListener(type, listener) { if (query === '(max-width: 900px)' && type === 'change') mediaListeners.push(listener); },
            removeEventListener() {},
        });
    } });
    const sidebar = page.d.getElementById('reading-sidebar');
    const menu = page.d.getElementById('reading-menu-toggle');
    assert.equal(sidebar.inert, true);
    assert.equal(sidebar.getAttribute('aria-hidden'), 'true');
    menu.click();
    assert.equal(sidebar.inert, false);
    assert.equal(menu.getAttribute('aria-expanded'), 'true');
    assert.equal(page.d.activeElement.id, 'reading-library-link');
    page.d.dispatchEvent(new page.w.KeyboardEvent('keydown', { key: 'Escape' }));
    assert.equal(sidebar.inert, true);
    assert.equal(page.d.activeElement, menu);
    menu.click();
    page.d.querySelector('#published-level-list button').click();
    assert.equal(sidebar.inert, true);
    assert.equal(page.d.activeElement.id, 'reading-view-title');
    const storyRoute = page.w.location.hash;
    page.d.querySelector('.reading-skip-link').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(page.w.location.hash, storyRoute);
    assert.equal(page.d.activeElement.id, 'reading-main');
    page.route('#library');
    menu.click();
    page.d.getElementById('reading-library-link').click();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(sidebar.inert, true, 'The current library link also closes the drawer');
    assert.equal(page.w.location.hash, '#library');
    mobile = false;
    mediaListeners.forEach(listener => listener({ matches: false }));
    assert.equal(sidebar.inert, false);
    assert.equal(sidebar.hasAttribute('aria-hidden'), false);
    assert.deepEqual(page.errors, []);
});

test('Audio requires a Nepali primary language tag and ignores stale utterance callbacks', async t => {
    const voices = [{ lang: 'new-NP', name: 'Newari' }, { lang: 'en-US', name: 'English' }];
    const spoken = [];
    const listeners = new Map();
    const page = await boot(t, { hash: '#children/monkey-crocodile', beforeScripts(w) {
        w.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
        w.speechSynthesis = {
            getVoices: () => voices,
            cancel() {},
            speak: utterance => spoken.push(utterance),
            addEventListener: (name, listener) => listeners.set(name, listener),
        };
    } });
    const style = page.d.createElement('style');
    style.textContent = read('css/reading.css');
    page.d.head.appendChild(style);
    const buttons = Array.from(page.d.querySelectorAll('.paragraph-audio'));
    assert.ok(buttons.length > 1);
    for (const button of buttons) {
        assert.equal(button.hidden, true);
        assert.equal(button.disabled, true);
        assert.equal(page.w.getComputedStyle(button).display, 'none', 'Author CSS must not expose unavailable controls');
    }
    assert.equal(spoken.length, 0);
    const voice = { lang: 'ne-NP', name: 'Nepali' };
    voices.push(voice);
    listeners.get('voiceschanged')();
    assert.equal(buttons[0].hidden, false);
    buttons[0].click();
    assert.equal(spoken[0].voice, voice);
    assert.equal(spoken[0].text, page.w.READING_STORY_LEVELS[0].stories[0].paragraphs[0]);
    assert.equal(buttons[0].getAttribute('aria-pressed'), 'true');
    buttons[1].click();
    spoken[0].onend();
    assert.equal(buttons[1].getAttribute('aria-pressed'), 'true');
    spoken[1].onend();
    assert.equal(buttons[1].getAttribute('aria-pressed'), 'false');
    assert.match(page.d.getElementById('reading-audio-status').textContent, /finished/i);
    assert.deepEqual(page.errors, []);
});

test('The additive illustrated reader has exact, working page routes, study controls, and contextual saves', async t => {
    const page = await boot(t, { hash: '#illustrated/crow-picture-reader/2' });
    const { w, d } = page;
    assert.equal(d.querySelector('#reading-view-title').textContent, 'तिर्खाएको काग');
    assert.equal(d.querySelector('.picture-page-count').textContent, 'Page 2 of 3');
    assert.equal(d.querySelector('.picture-story-art img').getAttribute('src'), 'assets/reading/illustrated-crow/crow.webp');
    assert.equal(d.querySelectorAll('.reading-paragraph').length, 2);
    const word = Array.from(d.querySelectorAll('.hoverable-word')).find(node => node.textContent === 'गाग्रोमा');
    word.click();
    assert.match(d.querySelector('#vocab-display').textContent, /गाग्रोमा.*water pitcher/s);
    assert.match(d.querySelector('#reading-word-context').textContent, /in the pot/);
    assert.equal(d.querySelector('#reading-word-audio').hidden, false);
    d.querySelector('#vocab-save-word').click();
    assert.equal(w.ReadingVocabulary.list()[0].word, 'गाग्रोमा');
    assert.equal(w.ReadingVocabulary.list()[0].storyRoute, '#illustrated/crow-picture-reader');
    assert.match(w.ReadingVocabulary.list()[0].context, /^गाग्रोमा थोरै पानी थियो/);
    const select = d.querySelector('.picture-setting select');
    select.value = 'ja'; select.dispatchEvent(new w.Event('change', { bubbles: true }));
    d.querySelector('.picture-translate').click();
    assert.equal(d.querySelector('#picture-translation').lang, 'ja');
    assert.match(d.querySelector('#picture-translation').textContent, /くちばし/);
    d.querySelector('.picture-page-bar button').click();
    assert.equal(d.querySelector('#reading-picture-marks a').hash, '#illustrated/crow-picture-reader/2');
    d.querySelector('.picture-pagination button:last-child').click();
    assert.equal(w.location.hash, '#illustrated/crow-picture-reader/3');
    assert.equal(d.querySelector('.picture-page-count').textContent, 'Page 3 of 3');
    assert.ok(d.querySelector('.picture-quiz'));
    page.route('#library');
    assert.equal(d.querySelector('.library-resume').hash, '#illustrated/crow-picture-reader/3');
    assert.ok(d.querySelector('.illustrated-feature-link'));
    page.route('#children/thirsty-crow');
    assert.equal(d.querySelector('.reading-title').textContent, 'तिर्खाएको काग');
    assert.ok(d.querySelector('.picture-alternate-link'));
    assert.equal(d.querySelectorAll('.reading-paragraph').length, 4);
    assert.deepEqual(page.errors, []);
});

test('Each illustrated page and word points to its own bundled nonempty source asset', async t => {
    const { w } = await boot(t);
    const story = w.READING_ILLUSTRATED_LEVEL.stories[0];
    assert.equal(story.pages.length, 3);
    const names = [...new Set([...story.pages.map(page => page.clip), ...Object.values(story.glossary).map(word => word.clip)])];
    assert.equal(names.length, 22);
    for (const name of names) assert.ok(fs.statSync(path.join(root, story.audioBase, name)).size > 450, name);
    assert.ok(fs.statSync(path.join(root, story.image)).size > 1000);
    assert.match(story.licenseNote, /synthetic Piper Chitwan voice/);
});

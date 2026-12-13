/** Storage and actual Vocabulary DOM checks; no browser, audio, or visual claims. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const storeSource = read('js/reading-vocabulary.js');
const KEY = 'nepali-reading-vocabulary-v1';
const STATUS_KEY = 'nepali_vocabulary_status_v1';
const NOTES_KEY = 'nepali_vocabulary_notes_v1';
const PREFS_KEY = 'nepali_vocabulary_prefs_v1';
const plain = value => JSON.parse(JSON.stringify(value));
const example = (overrides = {}) => ({
    word: 'पानी', meaning: 'water', roman: 'pānī',
    context: 'म पानी पिउँछु।', storyTitle: 'हाम्रो घर', storyRoute: '#children/our-home',
    sourceUrl: 'https://example.org/original-book.pdf',
    sourceAttribution: 'A Nepal-authored reader. Author A; translator B; publisher C.',
    sourceLicense: 'CC BY 4.0', sourceLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    ...overrides
});

async function boot(t, { app = false, backing = new Map(), blockedRead = false, blockedWrite = false, hash = '#saved-reading' } = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => {
        if (error.type !== 'not-implemented') errors.push(error.message);
    });
    const dom = new JSDOM(app ? read('vocabulary.html') : '<!doctype html><html><body></body></html>', {
        url: `https://example.test/learn-nepalilanguage/${app ? 'vocabulary' : 'reading'}.html${hash}`,
        runScripts: 'outside-only', virtualConsole, pretendToBeVisual: true
    });
    t.after(() => dom.window.close());
    const window = dom.window;
    const document = window.document;
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    const control = { blockedRead, blockedWrite, writes: [], spoken: [] };
    Object.defineProperty(window, 'localStorage', { configurable: true, value: {
        getItem(key) {
            if (control.blockedRead) throw new window.DOMException('Storage blocked', 'SecurityError');
            return backing.get(String(key)) ?? null;
        },
        setItem(key, value) {
            if (control.blockedWrite) throw new window.DOMException('Storage full', 'QuotaExceededError');
            control.writes.push(String(key)); backing.set(String(key), String(value));
        },
        removeItem(key) {
            if (control.blockedWrite) throw new window.DOMException('Storage blocked', 'SecurityError');
            backing.delete(String(key));
        }
    } });
    window.scrollTo = () => {};
    window.HTMLElement.prototype.scrollIntoView = () => {};
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    window.requestAnimationFrame = () => 1;
    window.cancelAnimationFrame = () => {};
    window.speechSynthesis = { getVoices: () => [], cancel() {}, speak(value) { control.spoken.push(value); } };
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    window.addEventListener('error', event => errors.push(event.error?.stack || event.message));
    if (app) {
        let ready = 'loading';
        Object.defineProperty(document, 'readyState', { configurable: true, get: () => ready });
        for (const script of document.querySelectorAll('script')) {
            const src = script.getAttribute('src');
            const code = src ? read(src.split('?')[0]) : script.textContent;
            new vm.Script(code, { filename: src || 'vocabulary.html:inline' }).runInContext(dom.getInternalVMContext());
        }
        document.dispatchEvent(new window.Event('DOMContentLoaded'));
        ready = 'complete';
    } else window.eval(storeSource);
    assert.deepEqual(errors, [], 'Initialization has no JavaScript errors');
    return { window, document, dom, backing, control, errors, store: window.ReadingVocabulary };
}

function navigate(fixture, hash) {
    fixture.window.history.replaceState(null, '', hash);
    fixture.window.dispatchEvent(new fixture.window.HashChangeEvent('hashchange'));
}

test('contextual identity is deterministic, preserves exact text, and distinguishes stories', async t => {
    const { store, backing } = await boot(t);
    const input = example();
    const first = store.save(input);
    assert.equal(first.ok, true);
    assert.equal(first.persisted, true);
    assert.equal(first.record.id, store.idFor(input.storyRoute, input.word));
    assert.deepEqual(plain(first.record), { id: first.record.id, ...input, savedAt: first.record.savedAt });
    const again = store.save(example({ meaning: 'water in this sentence' }));
    assert.equal(again.record.id, first.record.id);
    assert.equal(again.record.savedAt, first.record.savedAt);
    assert.equal(store.list().length, 1);
    store.save(example({ storyRoute: '#children/a-second-story' }));
    assert.equal(store.list().length, 2);
    assert.deepEqual(Array.from(backing.keys()), [KEY]);
});

test('invalid routes, mismatched identities, unsafe URLs, and broken Unicode never write', async t => {
    const { store, backing } = await boot(t);
    for (const storyRoute of ['https://evil.test/', '#//evil.test', '#a/../b', '#a/b?next=x', '#a/b#x', '#a/%2e%2e', '#a/b\n']) {
        assert.equal(store.save(example({ storyRoute })).ok, false, storyRoute);
        assert.equal(store.idFor(storyRoute, 'पानी'), null);
    }
    for (const input of [
        example({ id: 'another-record' }), example({ sourceUrl: 'javascript:alert(1)' }),
        example({ sourceLicenseUrl: 'http://example.org/license' }), example({ sourceUrl: 'https://user:pass@example.org/' }),
        example({ word: '\ud800' }), example({ word: ' पानी' }), example({ meaning: '' }), example({ context: 'a'.repeat(6001) })
    ]) assert.equal(store.save(input).reason, 'invalid-record');
    assert.equal(backing.has(KEY), false);
});

test('separate pages merge the latest stored records before saving or removing', async t => {
    const backing = new Map();
    const first = await boot(t, { backing });
    const second = await boot(t, { backing });
    assert.equal(first.store.list().length, 0);
    const water = first.store.save(example()).record;
    const home = second.store.save(example({ word: 'घर', meaning: 'home' })).record;
    assert.equal(first.store.list().length, 2);
    first.store.remove(water.id);
    assert.deepEqual(plain(second.store.list()).map(record => record.id), [home.id]);
    assert.deepEqual(Array.from(backing.keys()), [KEY]);
});

test('a corrupt or unsupported collection is never silently replaced', async t => {
    for (const raw of ['{bad json', '[]', '{"version":2,"records":[]}', '{"version":1,"records":[{"word":"पानी"}]}']) {
        const backing = new Map([[KEY, raw]]);
        const { store } = await boot(t, { backing });
        assert.equal(store.list().length, 0);
        assert.deepEqual(plain(store.getPersistenceStatus()), { available: false, reason: 'corrupt' });
        assert.equal(store.save(example()).reason, 'corrupt');
        assert.equal(store.remove('unknown').reason, 'corrupt');
        assert.equal(backing.get(KEY), raw);
    }
});

test('blocked storage is explicit and only retains changes in the current page', async t => {
    const backing = new Map();
    const fixture = await boot(t, { backing, blockedRead: true, blockedWrite: true });
    const result = fixture.store.save(example());
    assert.equal(result.ok, true);
    assert.equal(result.persisted, false);
    assert.equal(result.reason, 'blocked');
    assert.equal(fixture.store.has(result.record.id), true);
    assert.deepEqual(plain(fixture.store.getPersistenceStatus()), { available: false, reason: 'blocked' });
    assert.equal(fixture.control.writes.length, 0, 'Never overwrite storage whose current contents cannot be read');
    const reopened = await boot(t, { backing });
    assert.equal(reopened.store.list().length, 0);
});

test('a recovered write merges temporary words with another page’s additions', async t => {
    const backing = new Map();
    const first = await boot(t, { backing, blockedWrite: true });
    const temporary = first.store.save(example());
    assert.equal(temporary.persisted, false);
    const second = await boot(t, { backing });
    second.store.save(example({ word: 'घर', meaning: 'home' }));
    first.control.blockedWrite = false;
    assert.equal(first.store.save(example({ word: 'रुख', meaning: 'tree' })).persisted, true);
    assert.deepEqual(plain(second.store.list()).map(record => record.word).sort(), ['घर', 'पानी', 'रुख'].sort());
    assert.equal(first.store.getPersistenceStatus().available, true);
});

test('storage events notify subscribers with fresh data and can be unsubscribed', async t => {
    const backing = new Map();
    const first = await boot(t, { backing });
    const second = await boot(t, { backing });
    const updates = [];
    const unsubscribe = first.store.subscribe(snapshot => updates.push(plain(snapshot)));
    second.store.save(example());
    first.window.dispatchEvent(new first.window.StorageEvent('storage', { key: KEY }));
    assert.equal(updates.length, 1);
    assert.equal(updates[0].records[0].word, 'पानी');
    unsubscribe();
    first.window.dispatchEvent(new first.window.StorageEvent('storage', { key: KEY }));
    assert.equal(updates.length, 1);
});

test('the size limit refuses a new record without creating an unreadable collection', async t => {
    const fixture = await boot(t);
    const records = Array.from({ length: 10000 }, (_, index) => {
        const input = example({ word: `शब्द${index}` });
        return { ...input, id: fixture.store.idFor(input.storyRoute, input.word), savedAt: '2026-12-13T00:00:00.000Z' };
    });
    const original = JSON.stringify({ version: 1, records });
    fixture.backing.set(KEY, original);
    assert.equal(fixture.store.save(example()).reason, 'limit');
    assert.equal(fixture.backing.get(KEY), original);
    assert.equal(fixture.store.list().length, 10000);
    assert.equal(fixture.store.getPersistenceStatus().available, true);
});

test('saved-word JSON exports preserve exact context and full source credits', async t => {
    const { store } = await boot(t);
    const result = store.save(example());
    const exported = JSON.parse(store.exportJSON());
    assert.equal(exported.version, 1);
    assert.equal(exported.records.length, 1);
    assert.deepEqual(exported.records[0], plain(result.record));
    assert.equal(exported.records[0].sourceLicense, 'CC BY 4.0');
    assert.equal(exported.records[0].context, 'म पानी पिउँछु।');
});

test('a word saved on the reading page opens in the real Vocabulary saved collection', async t => {
    const backing = new Map();
    const readingPage = await boot(t, { backing });
    const saved = readingPage.store.save(example()).record;
    const vocabulary = await boot(t, { app: true, backing });
    const { document } = vocabulary;
    assert.equal(document.querySelector('#saved-reading-title').textContent, 'Saved from reading');
    assert.equal(document.querySelector('[data-reading-id]').dataset.readingId, saved.id);
    assert.equal(document.querySelector('.vocab-reading-word-heading h3').textContent, saved.word);
    assert.equal(document.querySelector('.vocab-reading-meaning').textContent, saved.meaning);
    assert.equal(document.querySelector('.vocab-reading-context').textContent, saved.context);
    assert.equal(document.querySelector('.vocab-reading-story').getAttribute('href'), 'reading.html#children/our-home');
    assert(document.querySelector('.vocab-reading-credits').textContent.includes(saved.sourceAttribution));
    assert.equal(document.querySelector('#vocab-saved-reading-link').getAttribute('aria-current'), 'page');
    assert.equal(document.querySelector('#vocab-saved-reading-count').textContent, '1');
    assert.equal(document.querySelector('.vocab-search-wrap').hidden, true);
    assert.equal(document.querySelector('#vocab-data-mgmt-btn').hidden, true);
});

test('stored markup is rendered as text and all story links remain internal', async t => {
    const backing = new Map();
    const source = await boot(t, { backing });
    const payload = '<img src=x onerror="window.injected=true">';
    source.store.save(example({ word: payload, meaning: payload, roman: payload, context: payload, storyTitle: payload, sourceAttribution: payload }));
    const { document, window } = await boot(t, { app: true, backing });
    assert.equal(document.querySelector('.vocab-reading-word-heading h3').textContent, payload);
    assert.equal(document.querySelectorAll('.vocab-reading-list img, .vocab-reading-list script').length, 0);
    assert.equal(window.injected, undefined);
    assert.equal(document.querySelector('.vocab-reading-story').origin, window.location.origin);
    assert.equal(document.querySelector('.vocab-reading-story').pathname, '/learn-nepalilanguage/reading.html');
});

test('saved words support search, optional romanization, removal and undo without losing focus', async t => {
    const backing = new Map();
    const source = await boot(t, { backing });
    const first = source.store.save(example()).record;
    source.store.save(example({ word: 'घर', meaning: 'home' }));
    const fixture = await boot(t, { app: true, backing });
    const { document, window } = fixture;
    const search = document.getElementById('vocab-reading-search');
    search.focus(); search.value = 'water'; search.dispatchEvent(new window.Event('input', { bubbles: true }));
    assert.equal(document.querySelectorAll('[data-reading-id]').length, 1);
    assert.equal(document.activeElement, search);
    const roman = document.getElementById('vocab-reading-roman');
    roman.checked = false; roman.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert.equal(document.querySelector('.vocab-reading-roman'), null);
    document.querySelector('[data-reading-remove]').click();
    assert.equal(fixture.store.has(first.id), false);
    assert.equal(document.querySelectorAll('[data-reading-id]').length, 0);
    assert.equal(document.activeElement.id, 'vocab-reading-message');
    document.querySelector('.vocab-reading-undo').click();
    assert.equal(fixture.store.has(first.id), true);
    assert.equal(document.querySelector('[data-reading-id]').dataset.readingId, first.id);
    assert.equal(document.activeElement.dataset.readingRemove, first.id);
    assert.equal(fixture.store.list().find(record => record.id === first.id).savedAt, first.savedAt);
    assert.equal(search.value, 'water');
});

test('saved pages are bounded, and changing a page moves focus to its count', async t => {
    const backing = new Map();
    const source = await boot(t, { backing });
    for (let index = 0; index < 26; index++) source.store.save(example({ word: `शब्द${index}`, meaning: `word ${index}` }));
    const { document } = await boot(t, { app: true, backing });
    assert.equal(document.querySelectorAll('[data-reading-id]').length, 24);
    const next = Array.from(document.querySelectorAll('.vocab-reading-pagination button')).find(button => button.textContent === 'Next');
    next.click();
    assert.equal(document.querySelectorAll('[data-reading-id]').length, 2);
    assert.equal(document.activeElement.id, 'vocab-reading-count');
    assert.match(document.getElementById('vocab-reading-count').textContent, /^25–26 of 26/);
});

test('all existing catalog modes, status, notes, and totals survive a saved-reading visit', async t => {
    for (const viewMode of ['modules', 'spread', 'practice', 'rows']) {
        const seeded = {
            [STATUS_KEY]: JSON.stringify({ 'L14-M003': 'known' }),
            [NOTES_KEY]: JSON.stringify({ 'L14-M003': 'My original note' }),
            [PREFS_KEY]: JSON.stringify({ viewMode, speed: 0.8, motionShowEnglish: false })
        };
        const backing = new Map(Object.entries(seeded));
        const fixture = await boot(t, { app: true, backing });
        fixture.store.save(example());
        navigate(fixture, '#lesson-1');
        assert(fixture.document.getElementById(`mode-${viewMode}-btn`).classList.contains('active'), viewMode);
        assert.equal(fixture.document.querySelector('.vocab-search-wrap').hidden, false);
        assert.equal(fixture.document.getElementById('vocab-data-mgmt-btn').hidden, false);
        assert.equal(fixture.document.activeElement.tagName, 'H2');
        assert.equal(fixture.document.querySelectorAll('.vocab-lesson-item').length, 78);
        const count = new vm.Script('VOCABULARY_DATA.lessons.reduce((sum, lesson) => sum + lesson.entries.length, 0)').runInContext(fixture.dom.getInternalVMContext());
        assert.equal(count, 4210);
        navigate(fixture, '#saved-reading');
        assert.equal(fixture.document.activeElement.id, 'saved-reading-title');
        for (const [key, value] of Object.entries(seeded)) assert.equal(backing.get(key), value, key);
        assert.deepEqual(fixture.errors, []);
    }
});

test('saved-view native controls do not trigger catalog keyboard audio or lesson navigation', async t => {
    const { document, window, control } = await boot(t, { app: true });
    const title = document.getElementById('saved-reading-title');
    title.focus();
    for (const key of ['ArrowLeft', 'ArrowRight', ' ']) {
        const event = new window.KeyboardEvent('keydown', { key, code: key === ' ' ? 'Space' : key, bubbles: true, cancelable: true });
        title.dispatchEvent(event);
        assert.equal(event.defaultPrevented, false);
    }
    assert.equal(window.location.hash, '#saved-reading');
    assert.equal(control.spoken.length, 0);
});

test('blocked storage and malformed saved data remain usable and honest in the real UI', async t => {
    const blocked = await boot(t, { app: true, blockedRead: true, blockedWrite: true });
    assert(blocked.document.querySelector('#saved-reading-title'));
    assert.match(blocked.document.getElementById('vocab-reading-message').textContent, /storage is unavailable/i);
    const result = blocked.store.save(example());
    assert.equal(result.persisted, false);
    assert.equal(blocked.document.querySelectorAll('[data-reading-id]').length, 1);
    assert.match(blocked.document.getElementById('vocab-reading-message').textContent, /this page only/i);
    assert.deepEqual(blocked.errors, []);
    const raw = '{unreadable';
    const corrupt = await boot(t, { app: true, backing: new Map([[KEY, raw]]) });
    assert.match(corrupt.document.getElementById('vocab-reading-message').textContent, /left unchanged/i);
    assert.match(corrupt.document.querySelector('.vocab-reading-empty').textContent, /unavailable/i);
    assert.equal(corrupt.backing.get(KEY), raw);
    assert.equal(corrupt.document.getElementById('vocab-reading-export').disabled, true);
});

test('the export action downloads only the contextual collection with credits', async t => {
    const fixture = await boot(t, { app: true });
    fixture.store.save(example());
    let blob, download;
    fixture.window.URL.createObjectURL = value => { blob = value; return 'blob:reading-export'; };
    fixture.window.URL.revokeObjectURL = () => {};
    fixture.window.HTMLAnchorElement.prototype.click = function () { download = this.download; };
    fixture.document.getElementById('vocab-reading-export').click();
    assert.equal(download, 'nepali-reading-words.json');
    assert.equal(blob.type, 'application/json;charset=utf-8');
    const reader = new fixture.window.FileReader();
    const content = new Promise((resolve, reject) => { reader.onload = () => resolve(reader.result); reader.onerror = reject; });
    reader.readAsText(blob);
    const exported = JSON.parse(await content);
    assert.equal(exported.records[0].sourceAttribution, example().sourceAttribution);
    assert.equal(exported.status, undefined);
    assert.match(fixture.document.getElementById('vocab-reading-message').textContent, /export download/);
});

test('live storage errors override an earlier success notice and never claim an empty collection', async t => {
    const fixture = await boot(t, { app: true });
    fixture.store.save(example());
    fixture.document.querySelector('[data-reading-remove]').click();
    fixture.document.querySelector('.vocab-reading-undo').click();
    assert.match(fixture.document.getElementById('vocab-reading-message').textContent, /Word restored/);
    fixture.backing.set(KEY, '{corrupt in another tab');
    fixture.window.dispatchEvent(new fixture.window.StorageEvent('storage', { key: KEY }));
    const message = fixture.document.getElementById('vocab-reading-message').textContent;
    assert.match(message, /could not be read.*left unchanged/i);
    assert.doesNotMatch(message, /Word restored/);
    const reopened = await boot(t, { app: true, backing: fixture.backing });
    assert.equal(reopened.document.getElementById('vocab-reading-count').textContent, 'Saved words unavailable');
    fixture.control.blockedRead = true;
    fixture.window.dispatchEvent(new fixture.window.StorageEvent('storage', { key: KEY }));
    assert.match(fixture.document.getElementById('vocab-reading-message').textContent, /storage is unavailable.*this page only/i);
});

test('theme restoration ignores unsupported values on the Vocabulary page', async t => {
    const { document } = await boot(t, { app: true, backing: new Map([['nepali-theme', 'unexpected-theme']]) });
    assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
});

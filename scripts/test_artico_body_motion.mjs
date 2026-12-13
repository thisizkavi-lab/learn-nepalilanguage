/** Real vocabulary HTML + application + data; structural checks, not visual/browser QA. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const html = read('vocabulary.html');
const vocabularySource = read('js/vocabulary-data.js');
const application = vocabularySource + '\n' + read('js/vocabulary.js');
const bundle = JSON.parse(read('assets/artico-body-motion/body-motion.json'));
const dataContext = {};
vm.runInNewContext(vocabularySource + ';this.data = VOCABULARY_DATA;', dataContext);
const bodyEntries = dataContext.data.lessons.find(lesson => lesson.number === 14).entries;
const expectedIds = Array.from(bodyEntries, entry => entry.id).sort();
const PREFS_KEY = 'nepali_vocabulary_prefs_v1';
const STATUS_KEY = 'nepali_vocabulary_status_v1';
const NOTES_KEY = 'nepali_vocabulary_notes_v1';

async function boot(t, { prefs, reduced = false, failBundle = false, seeded = {} } = {}) {
    const errors = [];
    const warnings = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => errors.push(error));
    virtualConsole.on('error', message => errors.push(message));
    virtualConsole.on('warn', message => warnings.push(message));
    const dom = new JSDOM(html, {
        url: 'https://example.test/learn-nepalilanguage/vocabulary.html#lesson-14',
        runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole
    });
    t.after(() => dom.window.close());
    const window = dom.window;
    const observers = [];
    const animationFrames = [];
    const requests = [];
    window.scrollTo = () => {};
    window.matchMedia = () => ({ matches: reduced, addEventListener() {}, removeEventListener() {} });
    window.requestAnimationFrame = callback => animationFrames.push(callback);
    window.fetch = async url => {
        requests.push(String(url));
        return { ok: !failBundle, json: async () => bundle };
    };
    window.IntersectionObserver = class {
        constructor(callback, options) {
            this.callback = callback;
            this.options = options;
            this.targets = new Set();
            observers.push(this);
        }
        observe(target) { this.targets.add(target); }
        unobserve(target) { this.targets.delete(target); }
        disconnect() { this.targets.clear(); }
    };
    if (prefs) window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    for (const [key, value] of Object.entries(seeded)) window.localStorage.setItem(key, JSON.stringify(value));
    const loaded = new Promise(resolve => window.addEventListener('load', resolve, { once: true }));
    window.eval(application);
    await loaded;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(errors.length, 0, 'The real application should start without runtime errors.');
    return {
        window, document: window.document, observers, warnings, requests,
        flushAnimationFrames() {
            while (animationFrames.length) animationFrames.shift()(0);
        }
    };
}

test('original Artico source and all 22 generated actions retain their provenance', () => {
    assert.equal(bundle.source.commit, '0eefeb5fdcaadcdb4df4ae3dcdc99ba0b2823d36');
    for (const [filename, expected] of Object.entries(bundle.source.gitBlobs)) {
        const bytes = fs.readFileSync(path.join(root, 'assets/artico-body-motion/source', filename));
        const actual = crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
        assert.equal(actual, expected, filename);
    }
    assert.equal(Object.keys(bundle.scenes).length, 22);
    assert.equal(Object.keys(bundle.entries).length, 23);
    for (const [term, filename] of Object.entries(bundle.files)) {
        assert.equal(read('assets/artico-body-motion/' + filename).trim(), bundle.scenes[term]);
    }
});

test('all 64 existing IDs render once, with every action attached to its verified sense', async t => {
    const { document, requests } = await boot(t);
    const cards = Array.from(document.querySelectorAll('#vocab-content-container .vocab-card'));
    assert.equal(cards.length, 64);
    assert.deepEqual(cards.map(card => card.dataset.entryId).sort(), expectedIds);
    const frames = document.querySelectorAll('[data-body-motion-id]');
    assert.equal(frames.length, 23);
    for (const frame of frames) {
        const id = frame.dataset.bodyMotionId;
        const entry = bodyEntries.find(item => item.id === id);
        const mapping = bundle.entries[id];
        assert.equal(mapping.english, entry.englishHeadword);
        assert.equal(frame.querySelector('svg').getAttribute('data-action'), mapping.term);
        assert.equal(frame.querySelector('svg').namespaceURI, 'http://www.w3.org/2000/svg');
        assert.equal(frame.closest('.vocab-card').querySelector('.vocab-nepali-anchor').textContent, entry.nepaliText);
        assert.equal(frame.querySelector('[data-motion-replay]').disabled, false);
    }
    assert.deepEqual(requests, ['https://example.test/learn-nepalilanguage/assets/artico-body-motion/body-motion.json']);
});

test('fresh preferences use Study Nepali while saved modes, progress, and notes survive', async t => {
    const fresh = await boot(t);
    assert(fresh.document.querySelector('#mode-modules-btn').classList.contains('active'));
    for (const viewMode of ['spread', 'modules', 'practice', 'rows']) {
        const status = { 'L14-M003': 'known' };
        const notes = { 'L14-M003': 'My existing note' };
        const saved = await boot(t, { prefs: { viewMode }, seeded: { [STATUS_KEY]: status, [NOTES_KEY]: notes } });
        assert(saved.document.querySelector(`#mode-${viewMode}-btn`).classList.contains('active'), viewMode);
        assert.deepEqual(JSON.parse(saved.window.localStorage.getItem(STATUS_KEY)), status);
        assert.deepEqual(JSON.parse(saved.window.localStorage.getItem(NOTES_KEY)), notes);
    }
});

test('replay is independent of the detail drawer and English visibility persists', async t => {
    const fixture = await boot(t);
    const { document, window } = fixture;
    const replay = document.querySelector('[data-motion-replay]');
    replay.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    assert(!document.querySelector('#vocab-detail-modal').classList.contains('active'));
    replay.click();
    fixture.flushAnimationFrames();
    assert(document.querySelector('.vocab-motion-frame .bm-scene.is-playing'));
    assert(!document.querySelector('#vocab-detail-modal').classList.contains('active'));
    const toggle = document.querySelector('#body-motion-english');
    toggle.checked = false;
    toggle.dispatchEvent(new window.Event('change', { bubbles: true }));
    assert(document.querySelector('.vocab-motion-section').classList.contains('is-english-hidden'));
    const prefs = JSON.parse(window.localStorage.getItem(PREFS_KEY));
    assert.equal(prefs.motionShowEnglish, false);
    const restored = await boot(t, { prefs });
    assert.equal(restored.document.querySelector('#body-motion-english').checked, false);
    assert(restored.document.querySelector('.vocab-motion-section').classList.contains('is-english-hidden'));
});

test('visibility starts one demonstration, completion stops it, and filtering cleans observers', async t => {
    const fixture = await boot(t);
    const observer = fixture.observers.at(-1);
    assert.equal(observer.targets.size, 23);
    const frame = Array.from(observer.targets)[0];
    observer.callback([{ target: frame, isIntersecting: true, intersectionRatio: .34 }]);
    fixture.flushAnimationFrames();
    assert(!frame.querySelector('.is-playing'));
    observer.callback([{ target: frame, isIntersecting: true, intersectionRatio: .35 }]);
    fixture.flushAnimationFrames();
    assert(frame.querySelector('.is-playing'));
    assert.equal(observer.targets.size, 22);
    const completion = new fixture.window.Event('animationend', { bubbles: true });
    Object.defineProperty(completion, 'animationName', { value: 'bm-complete' });
    frame.querySelector('.bm-scene').dispatchEvent(completion);
    assert(!frame.querySelector('.is-playing'));
    fixture.document.querySelector('[data-status="learning"]').click();
    assert.equal(observer.targets.size, 0);
    assert.equal(fixture.document.querySelectorAll('#vocab-content-container .vocab-card').length, 0);
});

test('reduced motion suppresses both automatic and requested playback', async t => {
    const fixture = await boot(t, { reduced: true });
    assert.equal(fixture.observers.length, 0);
    assert.equal(fixture.document.querySelectorAll('.bm-scene.is-playing').length, 0);
    fixture.document.querySelector('[data-motion-replay]').click();
    fixture.flushAnimationFrames();
    assert.equal(fixture.document.querySelectorAll('.bm-scene.is-playing').length, 0);
    assert.equal(fixture.document.querySelectorAll('.vocab-motion-frame > svg').length, 23);
});

test('an unavailable motion bundle leaves labels, IDs, notes, and study cards usable', async t => {
    const fixture = await boot(t, { failBundle: true });
    const cards = Array.from(fixture.document.querySelectorAll('#vocab-content-container .vocab-card'));
    assert.deepEqual(cards.map(card => card.dataset.entryId).sort(), expectedIds);
    const placeholders = Array.from(fixture.document.querySelectorAll('.vocab-motion-placeholder'));
    assert.equal(placeholders.length, 23);
    assert(placeholders.every(item => item.textContent === 'Demonstration unavailable.'));
    assert(Array.from(fixture.document.querySelectorAll('[data-motion-replay]')).every(button => button.hidden));
    assert.equal(fixture.warnings.length, 1);
    assert.equal(fixture.document.querySelectorAll('[data-writeon-id]').length, 64);
});

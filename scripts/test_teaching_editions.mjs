/** Integration checks for real teaching editions; no browser rendering is implied. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'content/teaching/source.json'), 'utf8'));
const editions = Object.fromEntries(['ja', 'ar'].map(locale => [locale,
    JSON.parse(fs.readFileSync(path.join(root, `content/teaching/${locale}.json`), 'utf8'))]));
const sourceContext = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8') + ';this.lessons=courseData.flatMap(p=>p.categories.flatMap(c=>c.lessons));', sourceContext);
const sourceLessons = sourceContext.lessons;
const normalize = text => text.replace(/\s+/g, ' ').trim();
const nepaliCharacters = text => Array.from(text).filter(character => /[\u0900-\u097f]/u.test(character)).sort().join('');
const shapeMarkup = document => Array.from(document.querySelectorAll('svg path,svg rect,svg circle,svg ellipse,svg line,svg polygon,svg polyline')).map(node => node.outerHTML);
const tokens = text => (text.match(/\{\{\d+\}\}/g) || []).sort();

async function until(predicate, message) {
    const deadline = Date.now() + 3000;
    while (!predicate()) {
        if (Date.now() > deadline) throw new Error(message);
        await new Promise(resolve => setTimeout(resolve, 5));
    }
}

async function openCourse({ locale = 'en', hash = '#intro', seed = {}, blockedStorage = false, resourceTransform, resourceGate } = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => { if (error.type !== 'not-implemented') errors.push(error.message); });
    const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), {
        url: `https://example.test/learn-nepalilanguage/index.html?learn=${locale}${hash}`,
        runScripts: 'outside-only', virtualConsole,
    });
    const w = dom.window;
    const d = w.document;
    await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, { once: true }));
    let ready = 'loading';
    Object.defineProperty(d, 'readyState', { get: () => ready });
    Object.defineProperty(w.crypto, 'subtle', { value: webcrypto.subtle });
    w.TextEncoder = TextEncoder;
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.requestAnimationFrame = () => 1;
    w.cancelAnimationFrame = () => {};
    Object.entries(seed).forEach(([key, value]) => w.localStorage.setItem(key, value));
    if (blockedStorage) {
        w.Storage.prototype.getItem = () => { throw new w.DOMException('Storage blocked', 'SecurityError'); };
        w.Storage.prototype.setItem = () => { throw new w.DOMException('Storage blocked', 'SecurityError'); };
    }
    const requests = [];
    w.fetch = async input => {
        const url = new URL(String(input));
        const name = url.pathname.split('/').at(-1);
        assert.ok(['source.json', 'ja.json', 'ar.json'].includes(name), `Unexpected request: ${url}`);
        requests.push(name);
        await resourceGate?.(name);
        let data = JSON.parse(fs.readFileSync(path.join(root, 'content/teaching', name), 'utf8'));
        data = resourceTransform ? resourceTransform(name, data) : data;
        return { ok: true, json: async () => data };
    };
    w.addEventListener('error', event => errors.push(event.error?.stack || event.message));
    for (const script of d.querySelectorAll('script')) {
        if (script.type === 'module') continue;
        const src = script.getAttribute('src');
        if (src && /^https?:/.test(src)) continue;
        const code = src ? fs.readFileSync(path.join(root, src.split('?')[0]), 'utf8') : script.textContent;
        new vm.Script(code, { filename: src || 'index.html:inline' }).runInContext(dom.getInternalVMContext());
    }
    d.dispatchEvent(new w.Event('DOMContentLoaded'));
    ready = 'complete';
    const main = d.getElementById('main-content-inner');
    async function settled() {
        await until(() => main.getAttribute('aria-busy') === 'false', `Lesson did not settle: ${w.location.href}`);
        assert.deepEqual(errors, [], 'Page initialization and routing remain error-free');
    }
    async function route(id) {
        w.history.replaceState(null, '', `?learn=${w.CourseLanguage.getLocale()}#${id}`);
        w.dispatchEvent(new w.HashChangeEvent('hashchange'));
        await settled();
    }
    return { dom, w, d, main, requests, errors, settled, route };
}

test('both real editions cover every source block, shared slot, UI label, and current revision', () => {
    assert.equal(Object.keys(manifest.lessons).length, 5);
    assert.equal(Object.values(manifest.lessons).reduce((sum, lesson) => sum + lesson.blocks.length, 0), 223);
    for (const [locale, edition] of Object.entries(editions)) {
        assert.equal(edition.locale, locale);
        assert.equal(edition.reviewStatus, 'draft');
        assert.deepEqual(Object.keys(edition.lessons).sort(), Object.keys(manifest.lessons).sort());
        for (const key of Object.keys(manifest.uiSource)) {
            assert.ok(typeof edition.ui[key] === 'string' && edition.ui[key].trim(), `${locale} UI: ${key}`);
            if (manifest.uiSource[key].includes('{count}')) assert.ok(edition.ui[key].includes('{count}'));
        }
        for (const [id, source] of Object.entries(manifest.lessons)) {
            const lesson = edition.lessons[id];
            assert.equal(lesson.sourceRevision, source.sourceRevision, `${locale} ${id} current source`);
            assert.equal(lesson.reviewStatus, 'draft');
            assert.deepEqual(Object.keys(lesson.blocks).sort(), source.blocks.map(block => block.id).sort());
            for (const block of source.blocks) {
                assert.ok(lesson.blocks[block.id].trim(), `${locale} ${block.id} is not empty`);
                assert.deepEqual(tokens(lesson.blocks[block.id]), tokens(block.template), `${locale} ${block.id} preserves all slots once`);
            }
        }
    }
});

test('all five lessons render in both editions with unchanged Nepali characters, chart geometry, and section URLs', async () => {
    const english = await openCourse();
    const routes = {};
    try {
        for (const id of manifest.lessonOrder) {
            await english.route(id);
            routes[id] = Array.from(english.d.querySelectorAll('#toc-links a'), link => link.hash);
        }
    } finally { english.dom.window.close(); }
    for (const locale of ['ja', 'ar']) {
        const page = await openCourse({ locale });
        try {
            await page.settled();
            for (const id of manifest.lessonOrder) {
                await page.route(id);
                const original = sourceLessons.find(lesson => lesson.id === id);
                const sourceDOM = new JSDOM(original.content);
                assert.equal(page.main.dataset.teachingLocale, locale, `${locale} ${id} resolves fully`);
                assert.equal(page.main.lang, locale);
                assert.equal(page.main.dir, locale === 'ar' ? 'rtl' : 'ltr');
                assert.equal(page.d.documentElement.dir, 'ltr', 'Page geometry stays independent of prose');
                assert.equal(page.d.title, `${editions[locale].lessons[id].title} — Learn Nepali`);
                assert.equal(page.main.querySelectorAll('[data-lesson-block]').length,
                    manifest.lessons[id].blocks.length - Number(['intro', 'script-basics', 'checkpoint', 'lesson-01'].includes(id)));
                assert.equal(nepaliCharacters(page.main.textContent), nepaliCharacters(sourceDOM.window.document.body.textContent), `${locale} ${id} keeps every Nepali character`);
                assert.deepEqual(shapeMarkup(page.main), shapeMarkup(sourceDOM.window.document), `${locale} ${id} keeps illustration geometry`);
                assert.deepEqual(Array.from(page.d.querySelectorAll('#toc-links a'), link => link.hash), routes[id], `${locale} ${id} keeps English section routes`);
                assert.equal(page.d.getElementById('course-language-status').dataset.state, 'translated');
                assert.ok(!page.d.getElementById('course-language-status').hidden);
                for (const table of page.main.querySelectorAll('table')) assert.equal(table.dir, 'ltr');
                for (const example of page.main.querySelectorAll('.course-nepali-token')) assert.equal(example.dir, 'ltr');
                sourceDOM.window.close();
            }
            assert.equal(page.requests.filter(name => name === `${locale}.json`).length, 1, 'Edition is loaded once during navigation');
        } finally { page.dom.window.close(); }
    }
});

test('Japanese search works with either title language, and language selection preserves the active section', async () => {
    const page = await openCourse({ locale: 'ja', hash: '#lesson-01' });
    try {
        await page.settled();
        const search = page.d.getElementById('lesson-search');
        for (const query of ['Greetings', editions.ja.lessons['lesson-01'].title]) {
            search.value = query;
            search.dispatchEvent(new page.w.Event('input', { bubbles: true }));
            assert.ok(!page.d.querySelector('[data-id="lesson-01"]').closest('li').hidden);
        }
        const section = page.d.querySelectorAll('#toc-links a')[1];
        section.click();
        const originalHash = page.w.location.hash;
        await page.w.CourseLanguage.setLocale('ar');
        await page.settled();
        assert.equal(page.w.location.hash, originalHash);
        assert.equal(page.w.location.search, '?learn=ar');
        assert.equal(page.main.lang, 'ar');
        assert.equal(page.w.localStorage.getItem('nepali-teaching-language-v1'), 'ar');
        assert.ok(page.d.querySelector(`#toc-links a[href="${originalHash}"]`));
    } finally { page.dom.window.close(); }
});

test('an untranslated lesson clearly shows English while the chosen teaching interface remains Japanese', async () => {
    const page = await openCourse({ locale: 'ja', hash: '#lesson-02' });
    try {
        await page.settled();
        assert.equal(page.main.lang, 'en');
        assert.equal(page.main.dir, 'ltr');
        assert.equal(page.d.documentElement.lang, 'ja');
        assert.equal(page.d.getElementById('course-language-status').dataset.state, 'missing');
        assert.equal(page.main.querySelector('h1').textContent, sourceLessons.find(lesson => lesson.id === 'lesson-02').title);
        assert.equal(page.w.CourseLanguage.getLocale(), 'ja');
    } finally { page.dom.window.close(); }
});

test('a stale edition falls back as a whole lesson instead of mixing outdated and current teaching', async () => {
    const page = await openCourse({ locale: 'ja', resourceTransform(name, data) {
        if (name === 'ja.json') data.lessons.intro.sourceRevision = '0'.repeat(64);
        return data;
    } });
    try {
        await page.settled();
        assert.equal(page.main.lang, 'en');
        assert.equal(page.main.querySelectorAll('[data-lesson-block]').length, 0);
        assert.equal(page.d.getElementById('course-language-status').dataset.state, 'stale');
        assert.equal(page.main.querySelector('h1').textContent, 'Intro');
    } finally { page.dom.window.close(); }
});

test('an explicit edition URL works without storage and without a hash', async () => {
    const page = await openCourse({ locale: 'ar', hash: '', blockedStorage: true });
    try {
        await page.settled();
        assert.equal(page.main.dataset.lessonId, 'intro');
        assert.equal(page.main.lang, 'ar');
        await page.w.CourseLanguage.setLocale('ja');
        await page.settled();
        assert.equal(page.main.lang, 'ja');
        assert.deepEqual(page.errors, []);
    } finally { page.dom.window.close(); }
});

test('the latest locale and lesson win when earlier translation requests finish later', async () => {
    let releaseJapanese;
    const gate = new Promise(resolve => { releaseJapanese = resolve; });
    const page = await openCourse({ resourceGate: name => name === 'ja.json' ? gate : undefined });
    try {
        const oldSelection = page.w.CourseLanguage.setLocale('ja');
        await page.w.CourseLanguage.setLocale('ar');
        await page.route('lesson-01');
        releaseJapanese();
        await oldSelection;
        await page.settled();
        assert.equal(page.main.lang, 'ar');
        assert.equal(page.main.dataset.lessonId, 'lesson-01');
        assert.equal(page.w.CourseLanguage.getLocale(), 'ar');
        assert.equal(page.d.getElementById('course-language-select').value, 'ar');
    } finally { releaseJapanese(); page.dom.window.close(); }
});

test('finishing a translation preserves keyboard focus in the sidebar, table of contents, and pager', async () => {
    const cases = [
        { selector: '#nav-left-container [data-id="intro"]', attribute: 'data-id' },
        { selector: '#nav-left-container button[aria-controls="course-part-1"]', attribute: 'aria-controls' },
        { selector: '#toc-links a', attribute: 'href' },
        { selector: '#page-navigation a', attribute: 'href' },
    ];
    for (const item of cases) {
        let release;
        const gate = new Promise(resolve => { release = resolve; });
        const page = await openCourse({ locale: 'ja', resourceGate: name => name === 'ja.json' ? gate : undefined });
        try {
            const focused = page.d.querySelector(item.selector);
            focused.focus();
            const identity = focused.getAttribute(item.attribute);
            release();
            await page.settled();
            assert.equal(page.d.activeElement.getAttribute(item.attribute), identity, item.selector);
            assert.notEqual(page.d.activeElement, page.d.body);
        } finally { release(); page.dom.window.close(); }
    }
});

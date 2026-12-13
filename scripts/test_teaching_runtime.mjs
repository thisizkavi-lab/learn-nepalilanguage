/** Runtime integrity checks; no browser rendering or translation-quality claim. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runtime = fs.readFileSync(path.join(root, 'js/course-language.js'), 'utf8');
const preference = 'nepali-teaching-language-v1';
const lesson = {
    id: 'pilot', title: 'Greetings',
    content: '<h2 id="legacy-heading">Say hello</h2><p>Use <strong>respect</strong> with नमस्ते.</p><table><tbody><tr><td>Word</td></tr></tbody></table><div><svg viewBox="0 0 30 30"><path d="M2 3L20 25"/><text x="2" y="10">क</text></svg></div>'
};
const revision = createHash('sha256').update(lesson.title + '\n' + lesson.content).digest('hex');

function makeSource() {
    const dom = new JSDOM('<body>' + lesson.content + '</body>');
    const paths = [[0], [1], [1, 0], [2, 0, 0, 0]];
    const templates = ['Say hello', 'Use {{0}} with {{1}}.', 'respect', 'Word'];
    const blocks = paths.map((indices, index) => {
        let node = dom.window.document.body;
        for (const child of indices) node = node.children[child];
        return {
            id: `b${index}`, path: indices, tag: node.tagName.toLowerCase(),
            sourceHtml: node.innerHTML, heading: index === 0, template: templates[index],
            slots: index === 1 ? [
                { type: 'element', childIndex: 1, source: node.childNodes[1].outerHTML },
                { type: 'text', source: 'नमस्ते' }
            ] : []
        };
    });
    dom.window.close();
    return { schemaVersion: 1, locales: ['en', 'ja', 'ar'], lessons: { pilot: { title: lesson.title, sourceRevision: revision, blocks } } };
}

function makeEdition(locale) {
    return {
        schemaVersion: 1, locale, dir: locale === 'ar' ? 'rtl' : 'ltr', reviewStatus: 'draft', ui: {},
        lessons: { pilot: {
            title: locale === 'ar' ? 'التحيات' : 'あいさつ', sourceRevision: revision, reviewStatus: 'draft',
            blocks: locale === 'ar'
                ? { b0: 'قل مرحبًا', b1: 'استخدم {{0}} مع {{1}}.', b2: 'الاحترام', b3: 'كلمة' }
                : { b0: 'あいさつをする', b1: '{{1}}では{{0}}を使います。', b2: '敬意', b3: '言葉' }
        } }
    };
}

function setup(t, { query = '?learn=ar&keep=1#pilot--section-2', saved, mutate, failFetch = false, waitFor, beforeRuntime, resources } = {}) {
    const dom = new JSDOM('<div id="course-language-controls"></div><div id="course-language-status"></div>', {
        url: 'https://example.test/course/index.html' + query, runScripts: 'outside-only'
    });
    t.after(() => dom.window.close());
    const w = dom.window;
    Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
    w.TextEncoder = TextEncoder;
    if (saved !== undefined) w.localStorage.setItem(preference, saved);
    const data = resources || { 'source.json': makeSource(), 'ja.json': makeEdition('ja'), 'ar.json': makeEdition('ar') };
    mutate?.(data);
    const calls = [];
    w.fetch = async url => {
        calls.push(String(url));
        if (waitFor) await waitFor(String(url));
        return { ok: !failFetch, json: async () => structuredClone(data[new URL(url).pathname.split('/').at(-1)]) };
    };
    beforeRuntime?.(w);
    w.eval(runtime);
    return { dom, w, api: w.CourseLanguage, calls };
}

function assertEnglishFallback(result, status, original = lesson) {
    assert.equal(result.status, status);
    assert.equal(result.locale, 'en');
    assert.equal(result.dir, 'ltr');
    assert.equal(result.title, original.title);
    assert.equal(result.content, original.content);
}

test('query selection is synchronous, valid query wins, and init does not invoke refresh', async t => {
    const env = setup(t, { saved: 'ja' });
    const changes = [];
    const pending = env.api.init({ onChange: locale => changes.push(locale) });
    assert.equal(env.api.getLocale(), 'ar');
    await pending;
    assert.deepEqual(changes, []);
});

test('invalid query falls back to a valid stored language', async t => {
    const env = setup(t, { query: '?learn=unsupported', saved: 'ja' });
    await env.api.init();
    assert.equal(env.api.getLocale(), 'ja');
});

test('blocked preference storage does not prevent selection or change the URL hash', async t => {
    const env = setup(t, {
        query: '?keep=1#pilot--section-2',
        beforeRuntime(w) {
            w.Storage.prototype.getItem = () => { throw new Error('Storage blocked'); };
            w.Storage.prototype.setItem = () => { throw new Error('Storage blocked'); };
        }
    });
    await env.api.init();
    assert.equal(env.api.getLocale(), 'en');
    await env.api.setLocale('ar');
    assert.equal(env.api.getLocale(), 'ar');
    assert.equal(env.w.location.hash, '#pilot--section-2');
    assert.equal(new URL(env.w.location.href).searchParams.get('keep'), '1');
    assert.equal(new URL(env.w.location.href).searchParams.get('learn'), 'ar');
});

test('English is byte-for-byte unchanged and does not fetch translation resources', async t => {
    const env = setup(t, { query: '?learn=en' });
    await env.api.init();
    assertEnglishFallback(await env.api.resolveLesson(lesson), 'english');
    assert.equal(env.calls.length, 0);
});

test('complete Arabic preserves nested elements, Nepali, heading IDs, and chart geometry', async t => {
    const env = setup(t);
    await env.api.init();
    const result = await env.api.resolveLesson(lesson);
    assert.equal(result.status, 'translated');
    assert.equal(result.reviewStatus, 'draft');
    const rendered = new JSDOM('<body>' + result.content + '</body>');
    t.after(() => rendered.window.close());
    const d = rendered.window.document;
    assert.equal(d.querySelector('h2').id, 'legacy-heading');
    assert.equal(d.querySelector('p strong').textContent, 'الاحترام');
    assert.equal(d.querySelector('bdi').textContent, 'नमस्ते');
    assert.equal(d.querySelector('bdi').lang, 'ne');
    assert.equal(d.querySelector('bdi').dir, 'ltr');
    assert.equal(d.querySelector('table').dir, 'ltr');
    assert.equal(d.querySelector('td').dir, 'rtl');
    assert.equal(d.querySelector('svg').getAttribute('viewBox'), '0 0 30 30');
    assert.equal(d.querySelector('svg path').getAttribute('d'), 'M2 3L20 25');
    assert.equal(d.querySelector('svg text').textContent, 'क');
    assert.equal(d.querySelectorAll('strong').length, 1);
    assert.equal(d.querySelectorAll('[data-lesson-block]').length, 4);
    env.api.refreshStatus(result);
    assert.match(env.w.document.getElementById('course-language-status').textContent, /مسودة/);
});

test('target grammar can reorder original inline slots without losing their descendants', async t => {
    const env = setup(t, { query: '?learn=ja' });
    await env.api.init();
    const result = await env.api.resolveLesson(lesson);
    assert.equal(result.status, 'translated');
    const rendered = new JSDOM(result.content);
    t.after(() => rendered.window.close());
    assert.equal(rendered.window.document.querySelector('p').textContent, 'नमस्तेでは敬意を使います。');
});

test('HTML-looking translated prose is rendered as inert text', async t => {
    const env = setup(t, { mutate: data => { data['ar.json'].lessons.pilot.blocks.b0 = '<img src=x onerror=alert(1)>'; } });
    await env.api.init();
    const result = await env.api.resolveLesson(lesson);
    assert.equal(result.status, 'translated');
    const rendered = new JSDOM(result.content);
    t.after(() => rendered.window.close());
    assert.equal(rendered.window.document.querySelector('img'), null);
    assert.equal(rendered.window.document.querySelector('h2').textContent, '<img src=x onerror=alert(1)>');
});

const invalidCases = [
    ['missing blocks', data => { delete data['ar.json'].lessons.pilot.blocks.b2; }],
    ['extra blocks', data => { data['ar.json'].lessons.pilot.blocks.extra = 'extra'; }],
    ['empty translated prose', data => { data['ar.json'].lessons.pilot.blocks.b2 = ''; }],
    ['missing placeholders', data => { data['ar.json'].lessons.pilot.blocks.b1 = '{{0}}'; }],
    ['repeated placeholders', data => { data['ar.json'].lessons.pilot.blocks.b1 = '{{0}} {{0}} {{1}}'; }],
    ['unknown placeholders', data => { data['ar.json'].lessons.pilot.blocks.b1 = '{{0}} {{2}}'; }],
    ['malformed placeholders', data => { data['ar.json'].lessons.pilot.blocks.b1 = '{{0}} {{word}}'; }],
    ['changed source snapshots', data => { data['source.json'].lessons.pilot.blocks[1].sourceHtml = 'changed'; }],
    ['changed immutable Nepali slots', data => { data['source.json'].lessons.pilot.blocks[1].slots[1].source = 'गलत'; }],
    ['changed child-element slots', data => { data['source.json'].lessons.pilot.blocks[1].slots[0].source = '<strong>different</strong>'; }],
    ['incorrect source node paths', data => { data['source.json'].lessons.pilot.blocks[1].path = [99]; }],
    ['missing source snapshots', data => { delete data['source.json'].lessons.pilot.blocks[1].sourceHtml; }],
    ['wrong edition locale', data => { data['ar.json'].locale = 'ja'; }],
    ['unsupported resource schema', data => { data['source.json'].schemaVersion = 99; }],
    ['missing translated title', data => { delete data['ar.json'].lessons.pilot.title; }]
];
for (const [description, mutate] of invalidCases) {
    test(`${description} returns the whole English lesson`, async t => {
        const env = setup(t, { mutate });
        await env.api.init();
        assertEnglishFallback(await env.api.resolveLesson(lesson), 'unavailable');
    });
}

test('edition revision mismatch rejects a stale translation', async t => {
    const env = setup(t, { mutate: data => { data['ar.json'].lessons.pilot.sourceRevision = '0'.repeat(64); } });
    await env.api.init();
    assertEnglishFallback(await env.api.resolveLesson(lesson), 'stale');
});

test('current raw-source changes reject a translation even when edition and manifest agree', async t => {
    const env = setup(t);
    await env.api.init();
    const changed = { ...lesson, content: lesson.content + '<p>Updated source.</p>' };
    assertEnglishFallback(await env.api.resolveLesson(changed), 'stale', changed);
});

test('units outside the preview keep their complete English text and title', async t => {
    const env = setup(t);
    await env.api.init();
    const outside = { ...lesson, id: 'not-in-preview' };
    assertEnglishFallback(await env.api.resolveLesson(outside), 'missing', outside);
});

test('network failure keeps English and offers a localized retry', async t => {
    const env = setup(t, { failFetch: true });
    await env.api.init();
    const result = await env.api.resolveLesson(lesson);
    assertEnglishFallback(result, 'unavailable');
    env.api.refreshStatus(result);
    assert.equal(env.w.document.querySelector('.course-language-retry').textContent, 'حاول مجددًا');
});

test('unavailable source verification cannot silently accept a translation', async t => {
    const env = setup(t, { beforeRuntime(w) { Object.defineProperty(w, 'crypto', { value: {} }); } });
    await env.api.init();
    assertEnglishFallback(await env.api.resolveLesson(lesson), 'unavailable');
});

test('rapid selections refresh only the latest language and keep controls usable', async t => {
    let release;
    const held = new Promise(resolve => { release = resolve; });
    const env = setup(t, { query: '?learn=en#pilot', waitFor: url => url.endsWith('ja.json') ? held : Promise.resolve() });
    const changes = [];
    await env.api.init({ onChange: selected => changes.push(selected) });
    const slow = env.api.setLocale('ja');
    assert.equal(env.w.document.getElementById('course-language-select').disabled, false);
    await env.api.setLocale('ar');
    release();
    await slow;
    assert.deepEqual(changes, ['ar']);
    assert.equal(env.api.getLocale(), 'ar');
});

test('a completed request for an old locale cannot replace the current status message', async t => {
    const env = setup(t);
    await env.api.init();
    const old = await env.api.resolveLesson(lesson);
    await env.api.setLocale('en');
    env.api.refreshStatus(old);
    assert.equal(env.w.document.getElementById('course-language-status').hidden, true);
});

test('all 223 actual pilot blocks can apply without changing Nepali or dropping chart elements', async t => {
    const source = JSON.parse(fs.readFileSync(path.join(root, 'content/teaching/source.json'), 'utf8'));
    const context = {};
    vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8') + ';this.lessons=courseData.flatMap(p=>p.categories.flatMap(c=>c.lessons));', context);
    // Synthetic strings exist only in memory to test the exact production manifest.
    const edition = {
        schemaVersion: 1, locale: 'ar', dir: 'rtl', reviewStatus: 'draft',
        lessons: Object.fromEntries(Object.entries(source.lessons).map(([id, item]) => [id, {
            title: 'اختبار ' + item.title, sourceRevision: item.sourceRevision, reviewStatus: 'draft',
            blocks: Object.fromEntries(item.blocks.map(block => [block.id, 'اختبار ' + block.template]))
        }]))
    };
    const env = setup(t, { resources: { 'source.json': source, 'ar.json': edition } });
    await env.api.init();
    let count = 0;
    for (const id of source.lessonOrder) {
        const original = context.lessons.find(item => item.id === id);
        const result = await env.api.resolveLesson(original);
        assert.equal(result.status, 'translated', `${id}: ${result.reason || result.status}`);
        const before = new JSDOM(original.content);
        const after = new JSDOM(result.content);
        const sourceDoc = before.window.document;
        const targetDoc = after.window.document;
        assert.equal(targetDoc.querySelectorAll('[data-lesson-block]').length, source.lessons[id].blocks.length);
        for (const tag of ['svg', 'table', 'iframe', 'img', 'audio']) {
            assert.equal(targetDoc.querySelectorAll(tag).length, sourceDoc.querySelectorAll(tag).length, `${id}: ${tag}`);
        }
        const devanagari = text => (text.match(/[\u0900-\u097f]+/g) || []).sort();
        assert.deepEqual(devanagari(targetDoc.body.textContent), devanagari(sourceDoc.body.textContent), `${id}: immutable Nepali`);
        before.window.close(); after.window.close();
        count += source.lessons[id].blocks.length;
    }
    assert.equal(count, 223);
});

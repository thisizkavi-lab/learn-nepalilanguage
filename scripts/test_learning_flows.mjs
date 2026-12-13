// DOM regression checks. These do not render CSS, audio, animation, or native dialogs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0;
function check(description, actual, expected = true) {
    assert.deepEqual(actual, expected, description);
    checks++;
    console.log(`PASS ${description}`);
}

async function loadPage(file, { hash = '', seed = {}, width = 1280, beforeScripts } = {}) {
    const errors = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on('jsdomError', error => {
        if (error.type !== 'not-implemented') errors.push(error.message);
    });
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), {
        url: `https://example.test/learn-nepalilanguage/${file}${hash}`,
        runScripts: 'outside-only',
        virtualConsole,
    });
    const w = dom.window;
    const d = w.document;
    await new Promise(resolve => d.addEventListener('DOMContentLoaded', resolve, { once: true }));
    let ready = 'loading';
    Object.defineProperty(d, 'readyState', { get: () => ready });
    Object.defineProperty(w, 'innerWidth', { value: width });
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.requestAnimationFrame = () => 1;
    w.cancelAnimationFrame = () => {};
    w.confirm = () => true;
    w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
    const storageControl = { failWrites: false };
    const setItem = w.Storage.prototype.setItem;
    Object.entries(seed).forEach(([key, value]) => w.localStorage.setItem(key, value));
    w.Storage.prototype.setItem = function (...args) {
        if (storageControl.failWrites) throw new w.DOMException('Storage full', 'QuotaExceededError');
        return setItem.apply(this, args);
    };
    w.addEventListener('error', event => errors.push(event.error?.stack || event.message));
    beforeScripts?.(w);
    for (const script of d.querySelectorAll('script')) {
        if (script.type === 'module') continue;
        const src = script.getAttribute('src');
        if (src && /^https?:/.test(src)) continue;
        const code = src ? fs.readFileSync(path.join(root, src.split('?')[0]), 'utf8') : script.textContent;
        new vm.Script(code, { filename: src || `${file}:inline` }).runInContext(dom.getInternalVMContext());
    }
    d.dispatchEvent(new w.Event('DOMContentLoaded'));
    ready = 'complete';
    assert.deepEqual(errors, [], `${file} initializes without JavaScript errors`);
    const input = (id, value) => {
        d.getElementById(id).value = value;
        d.getElementById(id).dispatchEvent(new w.Event('input', { bubbles: true }));
    };
    const click = id => d.getElementById(id).click();
    return { dom, w, d, errors, storageControl, input, click };
}

const draftsKey = 'nepali_writing_prompts_drafts_v1';
const writing = await loadPage('practice.html', { hash: '#more', seed: { [draftsKey]: JSON.stringify({ 215: 'पुरानो लेख' }) } });
const { d: wd, w: ww } = writing;
check('All 215 original prompts remain available', ww.WRITING_PROMPTS_DATA.categories.reduce((n, c) => n + c.prompts.length, 0), 215);
check('Writing opens with 20 prompts rather than 215 cards', wd.querySelectorAll('.prompt-card').length, 20);
check('Initial prompt count is accurate', wd.getElementById('prompts-matched-count').textContent, '1–20 of 215 prompts');
writing.click('prompts-page-next');
check('Next page starts at prompt 21', wd.querySelector('.prompt-card').id, 'prompt-card-21');
writing.input('prompts-search-input', '#२१५');
check('Devanagari numeric search finds the exact prompt', wd.querySelector('.prompt-card').id, 'prompt-card-215');
check('A single search result hides pagination', wd.getElementById('prompts-pagination').hidden);
writing.input('prompts-search-input', '#1');
let opener = wd.querySelector('.prompt-btn-write');
opener.focus(); opener.click();
check('The editor opens with the selected prompt', wd.getElementById('drawer-prompt-num').textContent, '#1');
writing.input('drawer-textarea', 'मेरो नाम कवी हो।');
check('A response uses the existing numeric draft key', JSON.parse(ww.localStorage.getItem(draftsKey))['1'], 'मेरो नाम कवी हो।');
check('Saving retains previously stored responses', JSON.parse(ww.localStorage.getItem(draftsKey))['215'], 'पुरानो लेख');
ww.localStorage.setItem(draftsKey, JSON.stringify({ ...JSON.parse(ww.localStorage.getItem(draftsKey)), 99: 'अर्को ट्याब' }));
writing.input('drawer-textarea', 'मेरो नाम कवी हो। म नेपाली सिक्छु।');
check('Saving merges responses written by another tab', JSON.parse(ww.localStorage.getItem(draftsKey))['99'], 'अर्को ट्याब');
writing.click('drawer-toggle-english');
check('English assistance can be hidden', wd.getElementById('drawer-prompt-english').hidden);
writing.click('drawer-close-btn');
check('Closing returns focus to the current prompt action', wd.activeElement.dataset.num, '1');
wd.querySelector('.prompt-btn-write').click();
check('Closing and reopening preserves the response', wd.getElementById('drawer-textarea').value, 'मेरो नाम कवी हो। म नेपाली सिक्छु।');
writing.storageControl.failWrites = true;
writing.input('drawer-textarea', 'सुरक्षित हुन बाँकी लेख');
check('Failed storage reports failure instead of success', wd.getElementById('drawer-save-status').textContent.includes('Not saved'));
writing.click('drawer-close-btn');
wd.querySelector('.prompt-btn-write').click();
check('Failed storage retains the response for this session', wd.getElementById('drawer-textarea').value, 'सुरक्षित हुन बाँकी लेख');
check('Failed writes do not destroy the previous saved response', JSON.parse(ww.localStorage.getItem(draftsKey))['1'], 'मेरो नाम कवी हो। म नेपाली सिक्छु।');
writing.storageControl.failWrites = false;
writing.input('drawer-textarea', 'नयाँ सुरक्षित लेख');
writing.click('drawer-close-btn');
writing.click('prompts-reset-filters');
writing.click('prompts-view-drafts');
check('My drafts lists all saved responses', wd.querySelectorAll('.prompt-card').length, 3);
const persisted = ww.localStorage.getItem(draftsKey);
writing.dom.window.close();
const reloaded = await loadPage('practice.html', { hash: '#more?id=1', seed: { [draftsKey]: persisted } });
check('Direct prompt link restores writing after a page reload', reloaded.d.getElementById('drawer-textarea').value, 'नयाँ सुरक्षित लेख');
reloaded.dom.window.close();
const malformed = await loadPage('practice.html', { hash: '#more?id=1', seed: { [draftsKey]: '{broken' } });
malformed.input('drawer-textarea', 'Do not overwrite existing data.');
check('Malformed saved collections are left intact', malformed.w.localStorage.getItem(draftsKey), '{broken');
check('Malformed saved collections do not claim a successful save', malformed.d.getElementById('drawer-save-status').textContent.includes('Not saved'));
malformed.dom.window.close();

const lessons = await loadPage('index.html', { hash: '#lesson-01', width: 390 });
const { d: ld, w: lw } = lessons;
check('Only one greetings title is rendered', Array.from(ld.querySelectorAll('#main-content-inner h1, #main-content-inner h2')).filter(h => h.textContent.trim() === '01 Greetings').length, 1);
check('All 106 published course links remain', ld.querySelectorAll('[data-course-part] .nav-links a').length, 106);
check('Closed mobile navigation is inert', ld.getElementById('sidebar-left').hasAttribute('inert'));
ld.querySelector('.skip-link').click();
check('Skipping to the lesson preserves its URL', lw.location.hash, '#lesson-01');
check('Skipping to the lesson moves keyboard focus', ld.activeElement.id, 'main-content-inner');
lessons.click('lesson-search-toggle');
check('Mobile search stays open after the click bubbles', ld.getElementById('sidebar-left').classList.contains('open'));
check('Open mobile navigation is interactive', !ld.getElementById('sidebar-left').hasAttribute('inert'));
check('Mobile search receives focus', ld.activeElement.id, 'lesson-search');
lessons.input('lesson-search', 'boating');
check('Renamed river lesson is found by search', ld.getElementById('lesson-search-status').textContent, '1 lesson found');
const group = Array.from(ld.querySelectorAll('[data-course-part]')).find(node => !node.hidden);
group.querySelector('button.nav-category').click();
check('Filtered groups collapse on the first click', group.querySelector('.nav-part-content').style.display, 'none');
ld.dispatchEvent(new lw.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
check('Escape closes the mobile sidebar', !ld.getElementById('sidebar-left').classList.contains('open'));
check('Escape restores the menu button focus', ld.activeElement.id, 'menu-toggle');
lessons.click('lesson-search-toggle');
lessons.input('lesson-search', 'boating');
const boatingResult = ld.querySelector('[data-id="lesson-77"]');
const routeChanged = new Promise(resolve => lw.addEventListener('hashchange', resolve, { once: true }));
boatingResult.focus(); boatingResult.click();
await routeChanged;
check('Selecting a mobile search result opens the lesson', ld.getElementById('main-content-inner').dataset.lessonId, 'lesson-77');
check('Selecting a mobile search result moves focus into the lesson', ld.activeElement.id, 'main-content-inner');
check('Navigation becomes inert again after choosing a lesson', ld.getElementById('sidebar-left').hasAttribute('inert'));
lessons.dom.window.close();
const oldSkipHash = await loadPage('index.html', { hash: '#main-content-inner' });
check('An old skip-link URL still renders a lesson', Boolean(oldSkipHash.d.querySelector('#main-content-inner h1')));
oldSkipHash.dom.window.close();
const government = await loadPage('index.html', { hash: '#government-structure' });
const headings = Array.from(government.d.querySelectorAll('#main-content-inner h2, #main-content-inner h3'));
check('Explicit heading IDs receive canonical lesson routes', headings.every(h => h.dataset.routeId.startsWith('government-structure--')));
const route = headings[0].dataset.routeId;
government.d.querySelector(`.toc-links a[href="#${route}"]`).click();
check('TOC navigation writes a reloadable route', government.w.location.hash, `#${route}`);
government.dom.window.close();
const sectionReload = await loadPage('index.html', { hash: `#${route}` });
check('A cold section URL restores the correct lesson', sectionReload.d.getElementById('main-content-inner').dataset.lessonId, 'government-structure');
sectionReload.dom.window.close();

const reading = await loadPage('reading.html', { hash: '#library' });
const { d: rd, w: rw } = reading;
check('Reading starts with its library', rd.querySelector('.library-header h2').textContent, 'Read Nepali');
check('Every existing guided story remains in the library', rd.querySelectorAll('.library-story-link').length, 17);
check('Six sourced reading choices are listed', rd.querySelectorAll('#source-books .library-source').length, 6);
check('The language textbook is a separate study reference', rd.querySelectorAll('#study-reference .library-source').length, 1);
const storyHash = rd.querySelector('.library-story-link').hash;
rw.history.replaceState(null, '', storyHash);
rw.dispatchEvent(new rw.HashChangeEvent('hashchange'));
check('Existing story routes still open a story', Boolean(rd.querySelector('.story-reading')));
check('Illustrations no longer displace text by default', rd.querySelector('.story-art').open, false);
rd.querySelector('.translation-toggle').click();
check('Story translation can be revealed', rd.querySelector('.translation-toggle').getAttribute('aria-expanded'), 'true');
rd.querySelector('.story-complete').click();
check('Completion uses the existing persistent key', JSON.parse(rw.localStorage.getItem('nepali-reading-completed-v1')).length, 1);
rw.history.replaceState(null, '', '#library');
rw.dispatchEvent(new rw.HashChangeEvent('hashchange'));
check('The library offers the last opened story', Boolean(rd.querySelector('.library-resume')));
check('Reading interactions do not throw', reading.errors.length, 0);
reading.dom.window.close();
const temporaryReading = await loadPage('reading.html', { hash: '#library', beforeScripts(w) {
    w.Storage.prototype.getItem = () => { throw new w.DOMException('Storage blocked', 'SecurityError'); };
    w.Storage.prototype.setItem = () => { throw new w.DOMException('Storage blocked', 'SecurityError'); };
} });
check('Reading still opens when browser storage is blocked', Boolean(temporaryReading.d.querySelector('.library-header')));
const temporaryStory = temporaryReading.d.querySelector('.library-story-link').hash;
temporaryReading.w.history.replaceState(null, '', temporaryStory);
temporaryReading.w.dispatchEvent(new temporaryReading.w.HashChangeEvent('hashchange'));
temporaryReading.d.querySelector('.story-complete').click();
check('Reading storage failure is visible', !temporaryReading.d.getElementById('reading-storage-status').hidden);
temporaryReading.w.history.replaceState(null, '', '#library');
temporaryReading.w.dispatchEvent(new temporaryReading.w.HashChangeEvent('hashchange'));
check('Reading can resume during the visit without persistent storage', Boolean(temporaryReading.d.querySelector('.library-resume')));
check('Blocked reading storage does not cause JavaScript errors', temporaryReading.errors.length, 0);
temporaryReading.dom.window.close();
console.log(`\n${checks} interaction and persistence checks passed. No visual, native-dialog, or audio verification is implied.`);

/** Extract reviewable teaching blocks while retaining the canonical lesson markup. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'content/teaching/source.json');
const ids = ['intro', 'script-basics', 'barakhari-matrix', 'checkpoint', 'lesson-01'];
const context = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8') + ';this.data=courseData;', context);
const course = context.data;
const all = course.flatMap(part => part.categories.flatMap(category => category.lessons));
const previous = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output, 'utf8')) : { lessons: {} };
const sha256 = text => crypto.createHash('sha256').update(text, 'utf8').digest('hex');
const normalize = value => value.replace(/\s+/g, ' ').trim();
const nepali = /[\u0900-\u097f][\u0900-\u097f\u200c\u200d]*(?:[ \t]+[\u0900-\u097f][\u0900-\u097f\u200c\u200d]*)*/gu;
const phonetic = new Set(('a aa i ee u oo ri e ai o au am an ah ka kha ga gha nga cha chha ja jha nya ta tha da dha na pa pha ba bha ma ya ra la wa sha sa ha ksha tra gya kaa ki kee ku koo ke kai ko kau kan kah ga gi gee gu goo ge gai go gau gan gah naa ni nee nu noo ne nai no nau nan nah de bhi d saa raa mai kal klo chi yaa paa n m l').split(' '));
const skippedTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'NOSCRIPT', 'CODE', 'PRE']);

function protection(element) {
    if (skippedTags.has(element.tagName)) return 'embedded-content';
    if (element.matches('.nepali-font, [lang="ne"], [lang="ne-Latn"]')) return 'target-language';
    if (element.closest('.alphabet-grid')) return 'alphabet-example';
    const text = normalize(element.textContent).replace(nepali, '').replace(/[0-9.,:;"'()|+\-–—=\s]/g, ' ').trim();
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length && words.every(word => phonetic.has(word))) return 'pronunciation-example';
    return null;
}

function extract(lesson) {
    const dom = new JSDOM(`<body>${lesson.content}</body>`);
    const body = dom.window.document.body;
    const blocks = [];
    const protectedNodes = [];
    function visit(element, elementPath) {
        const protectedReason = protection(element);
        if (protectedReason) {
            protectedNodes.push({ path: elementPath, reason: protectedReason });
            return;
        }
        const directProse = Array.from(element.childNodes)
            .filter(node => node.nodeType === 3).map(node => node.textContent).join('');
        if (/[a-z]/i.test(directProse)) {
            const slots = [];
            let template = '';
            Array.from(element.childNodes).forEach((node, childIndex) => {
                if (node.nodeType === 1) {
                    template += `{{${slots.length}}}`;
                    slots.push({ type: 'element', childIndex, source: node.outerHTML });
                } else if (node.nodeType === 3) {
                    template += node.textContent.replace(nepali, source => {
                        const token = `{{${slots.length}}}`;
                        slots.push({ type: 'text', source });
                        return token;
                    });
                }
            });
            blocks.push({
                id: '', tag: element.tagName.toLowerCase(), path: elementPath,
                template: normalize(template), slots, heading: /^H[1-6]$/.test(element.tagName),
                sourceHtml: element.innerHTML,
            });
        }
        Array.from(element.children).forEach((child, index) => visit(child, [...elementPath, index]));
    }
    Array.from(body.children).forEach((element, index) => visit(element, [index]));

    // Preserve assigned IDs on repeat builds, even when an unchanged block moves.
    const old = previous.lessons?.[lesson.id]?.blocks || [];
    const used = new Set();
    const samePath = (a, b) => JSON.stringify(a.path) === JSON.stringify(b.path);
    for (const block of blocks) {
        const matches = old.filter(candidate => !used.has(candidate.id)
            && candidate.tag === block.tag && candidate.sourceHtml === block.sourceHtml);
        const existing = matches.find(candidate => samePath(candidate, block)) || matches[0];
        if (existing) { block.id = existing.id; used.add(existing.id); }
    }
    for (const block of blocks.filter(item => !item.id)) {
        const existing = old.find(candidate => !used.has(candidate.id)
            && candidate.tag === block.tag && samePath(candidate, block));
        if (existing) { block.id = existing.id; used.add(existing.id); }
    }
    let sequence = Math.max(0, ...old.map(block => Number(block.id.split('.b')[1]) || 0));
    for (const block of blocks.filter(item => !item.id)) block.id = `${lesson.id}.b${String(++sequence).padStart(4, '0')}`;
    dom.window.close();
    return {
        title: lesson.title,
        sourceRevision: sha256(`${lesson.title}\n${lesson.content}`),
        blocks,
        protectedNodes,
    };
}

const uiSource = {
    learnFrom: 'Learn through', lessons: 'Lessons', findLesson: 'Find a lesson',
    lessonSearchPlaceholder: 'Topic or lesson number', searchResults: '{count} lessons found',
    searchResult: '1 lesson found', searchNoResults: 'No matching lessons. Try another topic.',
    previous: 'Previous', next: 'Next', onThisPage: 'On this page', writing: 'Writing',
    reading: 'Reading', vocabulary: 'Vocabulary', toggleLessonMenu: 'Toggle lesson menu',
    openLessonSearch: 'Find a lesson', skipLesson: 'Skip to lesson', vocabularyLibrary: 'Vocabulary library',
    vocabularyBuilder: '78-lesson vocabulary', vocabularyCount: '4,210 entries',
    themeToggle: 'Switch theme', reportIssue: 'Report an issue', englishOnly: 'English',
};
course.forEach((part, i) => {
    uiSource[`part-${i}`] = part.part;
    part.categories.forEach((category, j) => { uiSource[`category-${i}-${j}`] = category.title; });
});
const source = {
    schemaVersion: 1,
    locales: ['en', 'ja', 'ar'],
    lessonOrder: ids,
    uiSource,
    lessons: Object.fromEntries(ids.map(id => {
        const lesson = all.find(item => item.id === id);
        if (!lesson) throw new Error(`Missing starter lesson: ${id}`);
        return [id, extract(lesson)];
    })),
};
const serialized = JSON.stringify(source, null, 2) + '\n';
if (process.argv.includes('--check')) {
    if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== serialized) {
        throw new Error('Teaching source is stale. Run npm run build:teaching, then review affected editions.');
    }
    console.log('Teaching source matches the canonical English lessons.');
} else {
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, serialized);
    console.log(`Extracted ${Object.keys(source.lessons).length} lessons and ${Object.values(source.lessons).reduce((sum, lesson) => sum + lesson.blocks.length, 0)} teaching blocks.`);
}

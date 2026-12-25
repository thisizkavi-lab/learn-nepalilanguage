import { InkPad } from './writing-ink.js';
import { renderFontGuide } from './writing-font-guide.js';
import { handMasters } from './writing-hand-master.js';
import { paperGeometry } from './writing-geometry.js';
import { writingExampleWords, writingArtworkKeys } from './writing-example-words.js';
import { renderLetterWorksheet } from './writing-letter-worksheet.js';
import { practiceWordsFor } from './writing-practice-words.js';
import { renderHandGuide, stopHandGuide } from './writing-hand-renderer.js';
import { mountTextStudio } from './writing-text-studio.js';
import { verifiedGuides } from './writing-guides.js';
import { extraGuides } from './writing-guides-extra.js';
import { splitAksharas, transliterateText, romanizeAkshara } from './writing-transliterate.js';
const guides = { ...extraGuides, ...verifiedGuides };
const byId = (id) => {
    const node = document.getElementById(id);
    if (!node)
        throw new Error('Missing writing control: ' + id);
    return node;
};
const svg = (tag, attrs = {}, text) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs))
        n.setAttribute(k, String(v));
    if (text !== undefined)
        n.textContent = text;
    return n;
};
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const speak = (text) => { if (!('speechSynthesis' in window))
    return; const u = new SpeechSynthesisUtterance(text); u.lang = 'ne-NP'; u.rate = .85; speechSynthesis.cancel(); speechSynthesis.speak(u); };
const addPaperGrid = (stage, letter) => {
    const paper = paperGeometry(handMasters[letter]);
    // The paper and the 300-unit master share the identical headline and baseline.
    for (const [y, role] of [[paper.headline / 3, 'headline'], [paper.midline / 3, 'midline'], [paper.baseline / 3, 'baseline']]) {
        stage.append(svg('line', { x1: 7, y1: y, x2: 93, y2: y, stroke: role === 'midline' ? '#dce3e2' : '#bfcbd0', 'stroke-width': role === 'midline' ? .23 : .36, 'stroke-dasharray': role === 'midline' ? '1 2.4' : '2.5 2.1', 'data-paper-line': role }));
    }
    stage.append(svg('line', { x1: 50, y1: 7, x2: 50, y2: 93, stroke: '#dce3e2', 'stroke-width': .23, 'stroke-dasharray': '1 2.4', 'data-paper-line': 'center' }));
};
function drawGuide(stage, letter, mode, index, animate) {
    stopHandGuide(stage);
    stage.replaceChildren();
    addPaperGrid(stage, letter);
    if (mode === 'write')
        return 'blank';
    if (handMasters[letter])
        return renderHandGuide(stage, letter, index, animate, mode);
    return renderFontGuide(stage, letter, [], 0, false);
}
const safeRead = () => {
    try {
        const parsed = JSON.parse(localStorage.getItem('nepali_writing_ink_v1') || '{}');
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    }
    catch {
        return {};
    }
};
function start() {
    const stage = document.querySelector('#stroke-studio-svg');
    const canvas = byId('stroke-studio-canvas');
    let letter = { char: 'अ', roman: 'a', group: 'Vowels' }, mode = 'watch', index = 0;
    let playing = false, sequenceTimer;
    const playAll = byId('nw-play-all');
    function stopSequence() { stopHandGuide(stage); playing = false; if (sequenceTimer !== undefined)
        window.clearTimeout(sequenceTimer); sequenceTimer = undefined; playAll.textContent = 'Play all'; playAll.setAttribute('aria-pressed', 'false'); }
    function playSequence() { const g = handMasters[letter.char]; if (!g)
        return; if (playing) {
        stopSequence();
        return;
    } mode = 'watch'; index = 0; playing = true; playAll.textContent = 'Stop'; playAll.setAttribute('aria-pressed', 'true'); const tick = () => { if (!playing)
        return; update(true); sequenceTimer = window.setTimeout(() => { if (!playing)
        return; if (index >= g.strokes.length - 1) {
        stopSequence();
        return;
    } index++; tick(); }, reduced() ? 1800 : 1250); }; tick(); }
    const saved = safeRead();
    const inSession = new Map(Object.entries(saved));
    const pad = new InkPad(canvas, { onChange: (strokes) => { inSession.set(letter.char, strokes); syncInk(); } });
    const status = (msg) => { byId('nw-source-note').textContent = msg; };
    function syncInk() { byId('stroke-undo-btn').disabled = mode === 'watch' || !pad.canUndo; byId('nw-redo').disabled = mode === 'watch' || !pad.canRedo; byId('stroke-clear-btn').disabled = mode === 'watch' || pad.isEmpty; byId('nw-save').disabled = mode === 'watch' || pad.isEmpty; }
    const strip = byId('nw-step-strip');
    function buildStepStrip() {
        const model = handMasters[letter.char];
        strip.replaceChildren();
        strip.hidden = !model;
        if (!model)
            return;
        model.strokes.forEach((step, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'nw-step-chip';
            b.dataset.step = String(i);
            b.setAttribute('aria-label', 'Stroke ' + (i + 1) + ': ' + step.label);
            b.title = step.label;
            const mini = svg('svg', { viewBox: '0 0 300 300', 'aria-hidden': 'true' });
            for (let j = 0; j <= i; j++) {
                const stroke = model.strokes[j], color = j === i ? 'currentColor' : '#abb8bd';
                if (stroke.kind === 'dot' && stroke.dot)
                    mini.append(svg('circle', { cx: stroke.dot.x, cy: stroke.dot.y, r: stroke.width / 2, fill: color }));
                else
                    mini.append(svg('path', { d: stroke.d, stroke: color, 'stroke-width': stroke.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }));
            }
            const number = document.createElement('span');
            number.textContent = String(i + 1);
            b.append(mini, number);
            b.onclick = () => { stopSequence(); mode = 'watch'; index = i; update(true); };
            strip.append(b);
        });
    }
    let lessonKey = '';
    function syncLetterLesson() {
        if (lessonKey === letter.char)
            return;
        lessonKey = letter.char;
        buildStepStrip();
        const example = writingExampleWords[letter.char], box = byId('nw-word-example'), picture = byId('nw-example-picture');
        box.hidden = !example;
        picture.replaceChildren();
        if (example) {
            if (example.artKey && writingArtworkKeys.has(example.artKey)) {
                const img = document.createElement('img');
                img.src = 'assets/visuals/writing/' + example.artKey + '.svg';
                img.alt = '';
                img.onerror = () => { picture.textContent = example.illustration || ''; };
                picture.append(img);
            }
            else
                picture.textContent = example.illustration || '';
            byId('nw-example-word').textContent = example.word;
            byId('nw-example-reading').textContent = [example.roman, example.gloss].filter(Boolean).join(' · ');
            box.title = example.note || 'Example word';
            const details = byId('nw-example-reading');
            if (example.relation !== 'initial')
                details.textContent += ' · ' + (example.relation === 'mark' ? 'contains the sign ' + example.highlight : example.relation === 'conjunct' ? 'contains joined ' + example.highlight : 'contains ' + example.highlight);
        }
        const more = practiceWordsFor(letter.char), wordSection = byId('nw-word-practice'), list = byId('nw-word-practice-list');
        wordSection.hidden = more.length === 0;
        list.replaceChildren();
        for (const word of more) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'nw-word-practice-item';
            const nepali = document.createElement('strong');
            nepali.lang = 'ne';
            nepali.textContent = word.nepali;
            const detail = document.createElement('small');
            detail.textContent = word.roman + ' · ' + word.english;
            b.title = 'Practise writing ' + word.nepali;
            b.append(nepali, detail);
            b.onclick = () => {
                byId('tab-btn-name').click();
                textStudio.selectText(word.nepali, { reading: word.roman, meaning: word.english, remember: true, shareable: true });
                byId('name-nepali-output').focus({ preventScroll: true });
                byId('section-name-studio').scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
            };
            list.append(b);
        }
        renderLetterWorksheet(byId('nw-letter-sheet'), letter.char, letter.roman, handMasters[letter.char], example);
    }
    function printLetter() {
        if (document.body.classList.contains('nw-printing-letter'))
            return;
        let host = document.getElementById('nw-letter-sheet-print-host');
        if (!host) {
            host = document.createElement('div');
            host.id = 'nw-letter-sheet-print-host';
            host.hidden = true;
            document.body.append(host);
        }
        const source = byId('nw-letter-sheet').firstElementChild;
        if (!source)
            return;
        host.replaceChildren(source.cloneNode(true));
        host.hidden = false;
        document.body.classList.add('nw-printing-letter');
        const finish = () => { document.body.classList.remove('nw-printing-letter'); host.hidden = true; host.replaceChildren(); };
        window.addEventListener('afterprint', finish, { once: true });
        // All artwork is local. Wait briefly for cloned pictures/font before opening print.
        const images = Array.from(host.querySelectorAll('img')).map(img => img.decode().catch(() => { }));
        Promise.race([Promise.all([document.fonts.ready, ...images]), new Promise(resolve => setTimeout(resolve, 1000))]).then(() => { try {
            window.print();
        }
        catch {
            finish();
        } });
    }
    byId('nw-print-letter').onclick = printLetter;
    byId('nw-print-letter-bottom').onclick = printLetter;
    function update(animate = false) {
        const guide = handMasters[letter.char];
        syncLetterLesson();
        byId('stroke-char-title').textContent = letter.char;
        byId('stroke-char-roman').textContent = letter.roman;
        byId('stroke-char-tag').textContent = letter.group;
        for (const m of ['watch', 'trace', 'write']) {
            const b = byId('nw-' + m);
            b.setAttribute('aria-pressed', String(mode === m));
            b.disabled = m === 'watch' && !guide;
        }
        const watch = mode === 'watch';
        canvas.style.pointerEvents = watch ? 'none' : '';
        canvas.style.visibility = watch ? 'hidden' : '';
        canvas.setAttribute('aria-label', mode === 'write' ? 'Write ' + letter.char + ' without a guide' : 'Trace ' + letter.char);
        byId('nw-guide-actions').hidden = !guide || mode === 'write';
        strip.hidden = !guide || mode === 'write';
        for (const b of strip.querySelectorAll('button')) {
            b.setAttribute('aria-pressed', String(Number(b.dataset.step) === index));
        }
        const src = byId('nw-source');
        src.hidden = !guide;
        if (guide) {
            src.href = guide.source;
            src.title = guide.note;
            index = Math.max(0, Math.min(index, guide.strokes.length - 1));
            status(letter.char === 'अं' && index === guide.strokes.length - 1 ? 'A small dot is also common in handwriting.' : letter.char === 'ड' ? 'Workbook labels repeat a step number; this guide finishes with the headline.' : "One model from Nepal’s Grade 1 workbook.");
            byId('nw-step').textContent = 'Step ' + (index + 1) + ' of ' + guide.strokes.length;
            byId('nw-instruction').textContent = guide.strokes[index].label;
        }
        else {
            src.removeAttribute('href');
            status(mode === 'write' ? 'Write from memory.' : 'Printed letter for tracing. Handwriting demonstration not yet available.');
        }
        byId('nw-prev').disabled = index === 0;
        byId('nw-next').disabled = !guide || index >= guide.strokes.length - 1;
        drawGuide(stage, letter.char, mode, index, animate);
        syncInk();
        for (const b of document.querySelectorAll('#nw-picker .nw-letter'))
            b.setAttribute('aria-pressed', String(b.dataset.char === letter.char));
    }
    function load(next, fromSaved = false) { stopSequence(); if (next.char === letter.char && !fromSaved) {
        letter = next;
        update();
        return;
    } inSession.set(letter.char, pad.getStrokes()); letter = next; index = 0; if (fromSaved || (mode === 'watch' && !handMasters[letter.char]))
        mode = 'trace'; pad.setStrokes((fromSaved ? saved[letter.char] : inSession.get(letter.char)) || []); update(mode === 'watch'); }
    const groups = {};
    for (const section of document.querySelectorAll('#practice-sidebar .sidebar-section')) {
        const title = section.querySelector('h3')?.textContent || 'Other';
        const key = title.match(/\(([^)]+)\)/)?.[1] || title;
        groups[key] = Array.from(section.querySelectorAll('.char-btn'), b => {
            const char = b.textContent?.trim() || '';
            // The worksheet inventory supplies "roman (meaning)"; definitions can themselves contain parentheses.
            const split = b.title.indexOf(' (');
            return { char, roman: (split < 0 ? b.title : b.title.slice(0, split)) || romanizeAkshara(char),
                meaning: split < 0 ? '' : b.title.slice(split + 2).replace(/\)$/, ''), word: b.dataset.type === 'word', group: title,
                base: b.closest('.barakhari-row')?.querySelector('.barakhari-base')?.textContent?.trim() };
        }).filter(x => x.char);
    }
    let category = 'Vowels', baseChar = 'क';
    const picker = byId('nw-picker'), summary = picker.querySelector('summary');
    const tabs = byId('nw-picker-tabs'), grid = byId('nw-picker-body'), baseSelect = byId('nw-base');
    const narrowPicker = matchMedia('(max-width:760px)');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Practice categories');
    // The character picker and full-word practice share inventory, not navigation.
    // Retain the complete original inventory for worksheet generation and old saved-ink routes.
    const visibleCategories = Object.keys(groups).filter(key => key !== 'Words');
    baseSelect.onchange = () => { baseChar = baseSelect.value; renderLetters(); };
    function installGridKeys(container) {
        container.addEventListener('keydown', e => {
            if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.isComposing)
                return;
            const options = Array.from(container.querySelectorAll('.nw-letter')), i = options.indexOf(e.target);
            if (i < 0)
                return;
            const cols = Math.max(1, getComputedStyle(container).gridTemplateColumns.trim().split(/\s+/).length);
            const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' ? i + cols : e.key === 'ArrowUp' ? i - cols :
                e.key === 'Home' ? 0 : e.key === 'End' ? options.length - 1 : null;
            if (next !== null) {
                e.preventDefault();
                options[Math.min(options.length - 1, Math.max(0, next))]?.focus();
            }
        });
    }
    installGridKeys(grid);
    function renderPicker() {
        tabs.replaceChildren();
        for (const key of visibleCategories) {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = key;
            b.dataset.group = key;
            b.setAttribute('aria-controls', grid.id);
            b.setAttribute('aria-pressed', String(category === key));
            b.onclick = () => {
                category = key;
                renderPicker();
                Array.from(tabs.querySelectorAll('button')).find(btn => btn.dataset.group === key)?.focus({ preventScroll: true });
            };
            tabs.append(b);
        }
        const isBarakhari = category === 'Barakhari';
        byId('nw-base-label').hidden = !isBarakhari;
        if (isBarakhari) {
            const bases = [...new Set(groups[category].map(x => x.base).filter((x) => !!x))];
            baseSelect.replaceChildren(...bases.map(b => new Option(b, b)));
            if (!bases.includes(baseChar))
                baseChar = bases[0] || '';
            baseSelect.value = baseChar;
        }
        grid.dataset.pickerKind = isBarakhari || category === 'Conjuncts' ? 'compounds' : 'characters';
        grid.setAttribute('role', 'group');
        grid.setAttribute('aria-label', category);
        grid.lang = 'ne';
        renderLetters();
    }
    function pickerButton(item) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'nw-letter';
        b.dataset.char = item.char;
        b.setAttribute('aria-pressed', String(item.char === letter.char));
        if (item.word) {
            b.classList.add('nw-picker-word');
            const label = document.createElement('span');
            label.className = 'nw-picker-option-label';
            label.lang = 'ne';
            label.textContent = item.char;
            const meta = document.createElement('span');
            meta.className = 'nw-picker-option-meta';
            meta.lang = 'en';
            meta.textContent = [item.roman, item.meaning].filter(Boolean).join(' · ');
            b.append(label, ' ', meta);
        }
        else {
            b.lang = 'ne';
            b.textContent = item.char;
            b.title = item.roman;
            b.setAttribute('aria-label', item.char + ' ' + item.roman);
        }
        return b;
    }
    function finishPick(item, fromSaved = false) {
        load(item, fromSaved);
        if (narrowPicker.matches) {
            picker.open = false;
            summary.focus({ preventScroll: true });
            byId('stroke-studio-host').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'instant' : 'smooth' });
        }
    }
    function renderLetters() {
        grid.replaceChildren();
        grid.scrollTop = 0;
        for (const item of groups[category].filter(x => category !== 'Barakhari' || x.base === baseChar)) {
            const b = pickerButton(item);
            b.onclick = () => finishPick(item);
            grid.append(b);
        }
    }
    function renderSaved() {
        const list = byId('nw-saved-list');
        list.replaceChildren();
        const entries = Object.keys(saved).filter(c => Array.isArray(saved[c]) && saved[c].length > 0);
        if (!entries.length) {
            const p = document.createElement('small');
            p.textContent = 'Saved handwriting appears here.';
            list.append(p);
            return;
        }
        for (const char of entries) {
            const found = Object.entries(groups).map(([category, items]) => ({ category, item: items.find(x => x.char === char) })).find(x => x.item);
            const item = found?.item || { char, roman: romanizeAkshara(char), group: 'Saved', word: splitAksharas(char).length > 1 };
            const b = pickerButton(item);
            b.title = 'Open saved ' + char;
            b.onclick = () => { if (found && !item.word) {
                category = found.category;
                if (item.base)
                    baseChar = item.base;
                renderPicker();
            } finishPick(item, true); };
            list.append(b);
        }
    }
    for (const m of ['watch', 'trace', 'write'])
        byId('nw-' + m).onclick = () => { stopSequence(); mode = m; update(m === 'watch'); };
    byId('nw-prev').onclick = () => { stopSequence(); index = Math.max(0, index - 1); update(mode === 'watch'); };
    byId('nw-next').onclick = () => { stopSequence(); index++; update(mode === 'watch'); };
    byId('nw-replay').onclick = () => { stopSequence(); update(true); };
    playAll.onclick = playSequence;
    document.addEventListener('visibilitychange', () => { if (document.hidden)
        stopSequence(); });
    byId('stroke-undo-btn').onclick = () => pad.undo();
    byId('nw-redo').onclick = () => pad.redo();
    byId('stroke-clear-btn').onclick = () => pad.clear();
    byId('nw-save').onclick = () => { saved[letter.char] = pad.getStrokes(); try {
        localStorage.setItem('nepali_writing_ink_v1', JSON.stringify(saved));
        renderSaved();
        status('Practice saved in this browser.');
    }
    catch {
        status('Storage is unavailable; your practice remains open.');
    } };
    const sheet = byId('nw-worksheet-panel'), sheetToggle = byId('nw-sheet-toggle');
    const writingShell = document.querySelector('.nw-shell');
    const setSheet = (open) => { sheet.hidden = !open; writingShell.hidden = open; sheetToggle.setAttribute('aria-expanded', String(open)); sheetToggle.textContent = open ? 'Close worksheet' : 'Worksheet'; if (open)
        sheet.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
    else
        sheetToggle.focus(); };
    sheetToggle.onclick = () => setSheet(sheet.hidden);
    byId('nw-sheet-close').onclick = () => setSheet(false);
    const sheetPrint = byId('nw-sheet-print');
    sheetPrint.onclick = () => window.print();
    new MutationObserver(() => { sheetPrint.disabled = !document.querySelector('#worksheet .practice-block'); }).observe(byId('worksheet'), { childList: true });
    byId('print-btn').addEventListener('click', event => { if (document.body.dataset.writingMode === 'characters' && !document.querySelector('#worksheet .practice-block')) {
        event.stopImmediatePropagation();
        event.preventDefault();
        setSheet(true);
    } }, true);
    if (narrowPicker.matches)
        picker.open = false;
    pad.setStrokes(saved[letter.char] || []);
    renderPicker();
    renderSaved();
    update();
    const textStudio = mountTextStudio(groups.Words || []);
    // Old character bookmarks keep any saved word ink on its original square/paper.
    // Without old ink, replace the bookmark in place with the exact full-width word.
    function openHash() {
        const hash = location.hash;
        if (hash === '#name' || hash.startsWith('#name?')) {
            textStudio.openHash(hash);
            return;
        }
        const match = hash.match(/(?:^#|[?&])char=([^&]+)/);
        if (!match)
            return;
        let ch;
        try {
            ch = decodeURIComponent(match[1]);
        }
        catch {
            return;
        }
        for (const [name, letters] of Object.entries(groups)) {
            const item = letters.find(x => x.char === ch);
            if (!item)
                continue;
            if (item.word) {
                if (saved[ch]?.length) {
                    load(item, true);
                    return;
                }
                location.replace('#name?word=' + encodeURIComponent(ch));
                return;
            }
            category = name;
            if (item.base)
                baseChar = item.base;
            renderPicker();
            load(item);
            const selected = grid.querySelector('[aria-pressed="true"]');
            if (selected && picker.open) {
                const top = selected.getBoundingClientRect().top - grid.getBoundingClientRect().top;
                if (top + selected.offsetHeight > grid.clientHeight)
                    grid.scrollTop += top;
            }
            return;
        }
        load({ char: ch, roman: romanizeAkshara(ch), group: 'Selected character' });
    }
    window.addEventListener('hashchange', openHash);
    openHash();
    window.addEventListener('nepali:writing-mode-change', () => { stopSequence(); if (document.body.dataset.writingMode !== 'name')
        update(); });
}
Object.assign(window, { NepaliStrokeEngine: { getStrokesForChar: (char) => guides[char]?.strokes || [], transliterateText, splitAksharas } });
if (document.readyState !== 'complete')
    document.addEventListener('DOMContentLoaded', start, { once: true });
else
    start();

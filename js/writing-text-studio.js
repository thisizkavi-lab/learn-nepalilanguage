/** A copybook, not a composition form. The model, the active writing line and the
 * worksheet use intact Devanagari. We do not animate type outlines as handwriting. */
import { InkPad } from './writing-ink.js';
import { textLessons } from './writing-text-lessons.js';
import { planTextLines, renderTextLine } from './writing-text-sheet.js';
import { openPassageWorksheet } from './writing-passage-worksheet.js';
import { writingArtworkKeys, writingExampleWords } from './writing-example-words.js';
import { handMasters } from './writing-hand-master.js';
import { romanToNepaliText } from './writing-transliterate.js';
const groupNames = { basic: 'Basic words', difficult: 'Difficult words', short: 'Short sentences', long: 'Long sentences', paragraph: 'Short paragraphs' };
const singleNames = { basic: 'Basic word', difficult: 'Difficult word', short: 'Short sentence', long: 'Long sentence', paragraph: 'Short paragraph' };
const unit = (k) => k === 'paragraph' ? 'paragraph' : k === 'short' || k === 'long' ? 'sentence' : 'word';
const el = (k, txt) => { const e = document.createElement(k); if (txt)
    e.textContent = txt; return e; };
const btn = (s) => { const b = el('button', s); b.type = 'button'; return b; };
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().trim();
const safeText = (s) => s.replace(/\r\n?/g, '\n').trim().normalize('NFC');
const parts = (s) => s.trim().split(/\s+/u);
function preview(s, count = 7) { const words = parts(s); return words.slice(0, count).join(' ') + (words.length > count ? '…' : ''); }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const storage = 'nepali_text_copybook_v1';
function readSaved() {
    try {
        const a = JSON.parse(localStorage.getItem(storage) || '{}');
        return a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    }
    catch {
        return {};
    }
}
export function mountTextStudio(legacy) {
    const get = (id) => document.getElementById(id);
    const section = get('section-name-studio'), picker = get('nw-text-picker'), summary = picker.querySelector('summary');
    const search = get('nw-practice-word-search'), list = get('nw-practice-word-list'), groups = get('nw-text-kinds');
    const title = get('name-nepali-output'), gloss = get('nw-text-gloss'), picture = get('nw-text-picture');
    const paper = get('nw-text-paper'), canvas = get('name-wide-canvas'), svg = section.querySelector('#name-wide-svg');
    const note = get('nw-text-note'), cues = get('nw-text-focus-terms'), links = get('nw-text-letter-links'), status = get('nw-text-announcement');
    const print = get('nw-text-worksheet'), custom = get('name-studio-input');
    const narrow = matchMedia('(max-width:759px)');
    const records = textLessons, saved = readSaved(), sessions = new Map();
    const byText = new Map(records.map(x => [safeText(x.text), x])), byId = new Map(records.map(x => [x.id, x]));
    const additional = new Map();
    function modelFor(s, opts = {}) {
        const text = safeText(s), known = byText.get(text);
        if (known)
            return known;
        const old = legacy.find(x => x.char === text), cached = additional.get(text);
        if (cached && !opts.meaning && !opts.reading)
            return cached;
        const count = parts(text).length;
        const kind = count === 1 ? 'difficult' : text.includes('\n') || /[।!?].+?[।!?]/u.test(text) ? 'paragraph' : count > 7 ? 'long' : 'short';
        const m = { id: 'text:' + text, text, kind, reading: opts.reading || old?.roman || '', meaning: opts.meaning || (old?.char === 'छँ' ? '' : old?.meaning) || '',
            focus: [], note: count > 1 ? 'Keep each word intact, leave a little space before the next, and copy the punctuation.' : 'Compare the complete shape before tracing it. Look above and below the headline for attached marks.', custom: true };
        additional.set(text, m);
        return m;
    }
    const legacyExtras = legacy.filter(l => !byText.has(safeText(l.char))).map(l => modelFor(l.char));
    const base = byText.get('घर') || records.find(x => x.kind === 'basic') || records[0];
    if (!base)
        throw new Error('No text models are available.');
    let active = base, group = base.kind, mode = 'study', lines = [], lineIndex = 0, rev = 0, load = Promise.resolve(), pad = null, cueIndex = 0;
    const storedKey = (m) => 'model:' + m.id;
    const state = (m) => { let rec = sessions.get(storedKey(m)); if (!rec) {
        const old = saved[storedKey(m)];
        rec = old?.text === m.text && old?.ink && typeof old.ink === 'object' ? { ...old.ink } : {};
        sessions.set(storedKey(m), rec);
    } return rec; };
    function stash() { if (pad && lines[lineIndex])
        state(active)[lines[lineIndex].key] = pad.getStrokes(); }
    function announce(text = '') { status.textContent = text; }
    function updateInk() {
        const no = !pad;
        get('name-wide-undo').disabled = no || !pad.canUndo;
        get('nw-text-redo').disabled = no || !pad.canRedo;
        get('name-wide-clear').disabled = no || pad.isEmpty;
        get('nw-text-save').disabled = no || (!Object.values(state(active)).some(x => x?.length) && (!pad || pad.isEmpty) && !saved[storedKey(active)]);
    }
    function focusOnLine(term, line) {
        const start = term ? active.text.indexOf(term) : -1;
        if (start < 0)
            return null;
        // The line planner retains all wrap whitespace, so these are indices
        // into the same unmodified string (also for quotes, reph and matras).
        let offset = 0;
        for (let i = 0; i < line.index; i++)
            offset += lines[i].text.length + lines[i].after.length;
        const lo = Math.max(0, start - offset), hi = Math.min(line.text.length, start + term.length - offset);
        return hi > lo ? [lo, hi] : null;
    }
    function updateCue() {
        const terms = active.focus.filter(x => x && active.text.includes(x));
        cues.replaceChildren();
        const term = terms[cueIndex] || '';
        for (const [i, t] of terms.entries()) {
            const b = btn(t);
            b.lang = 'ne';
            b.setAttribute('aria-pressed', String(i === cueIndex));
            b.setAttribute('aria-label', 'Look at ' + t);
            b.onclick = () => { cueIndex = i; const match = lines.findIndex(l => focusOnLine(t, l) !== null); if (match >= 0 && match !== lineIndex)
                setLine(match);
            else {
                updateCue();
                paint();
            } cues.querySelectorAll('button')[i]?.focus({ preventScroll: true }); };
            cues.append(b);
        }
        note.textContent = active.note;
        links.replaceChildren();
        const source = term || lines[lineIndex]?.text || active.text;
        // Names the *isolated* source letter. A matra or half-form is not a
        // separate demonstration just because one constituent is in our inventory.
        const units = [...new Set(Array.from(source).filter(ch => !!handMasters[ch]))].slice(0, 3);
        if (units.length) {
            const text = el('span', 'Individual letter strokes: ');
            links.append(text);
            for (const ch of units) {
                const a = el('a', ch);
                a.lang = 'ne';
                a.href = '#char=' + encodeURIComponent(ch);
                a.setAttribute('aria-label', 'Watch the isolated letter ' + ch);
                links.append(a);
            }
        }
    }
    function markStudyWord(line) {
        if (mode !== 'study')
            return;
        const term = active.focus.filter(x => x && active.text.includes(x))[cueIndex];
        if (!term)
            return;
        const range = focusOnLine(term, line);
        if (!range)
            return;
        // A highlight under an intact shaped run. No inline spans through a conjunct.
        const run = [...svg.querySelectorAll('text')].find(n => n.textContent === line.text);
        if (!run)
            return;
        // SVG returns the same glyph extent for characters sharing a shaped
        // cluster. Union the selected range without changing the text run.
        const [first, last] = range;
        let left = Infinity, right = -Infinity;
        try {
            for (let i = first; i < last && i < run.getNumberOfChars(); i++) {
                const r = run.getExtentOfChar(i);
                left = Math.min(left, r.x);
                right = Math.max(right, r.x + r.width);
            }
        }
        catch {
            return;
        }
        if (!(right > left))
            return;
        const underline = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        // A quiet band under the characters, behind the ink: not a pen path
        // or a detached decoration down at the bottom of the font's em box.
        const y = line.baseline + Math.min(5, line.fontSize * .06);
        for (const [k, v] of Object.entries({ x1: left, x2: right, y1: y, y2: y, stroke: '#96b4d7', 'stroke-width': Math.max(2, line.fontSize * .06), 'stroke-linecap': 'round' }))
            underline.setAttribute(k, String(v));
        underline.dataset.studyFocus = term;
        svg.insertBefore(underline, run);
    }
    function paint() {
        const line = lines[lineIndex];
        section.dataset.textMode = mode;
        paper.dataset.mode = mode;
        for (const m of ['study', 'trace', 'write'])
            get('nw-text-' + m).setAttribute('aria-pressed', String(mode === m));
        get('nw-text-ink').hidden = mode === 'study';
        canvas.style.visibility = mode === 'study' ? 'hidden' : 'visible';
        canvas.style.pointerEvents = mode === 'study' ? 'none' : '';
        get('nw-text-mode-note').textContent = mode === 'study' ? (line?.fontStyle === 'handwriting' ? 'Handwriting-style model · not a stroke recording' : 'Printed model · not a stroke recording') : mode === 'trace' ? 'Trace over the light guide.' : 'Write on the blank rules.';
        const copy = get('nw-text-write-model');
        copy.hidden = mode !== 'write' || lines.length < 2;
        copy.textContent = copy.hidden ? '' : line?.text || '';
        if (!line)
            return;
        renderTextLine(svg, line, mode === 'study' ? 'model' : mode);
        markStudyWord(line);
        get('nw-text-lines').hidden = lines.length < 2;
        get('nw-text-line-status').textContent = 'Line ' + (lineIndex + 1) + ' of ' + lines.length;
        get('nw-text-prev').disabled = lineIndex === 0;
        get('nw-text-next').disabled = lineIndex === lines.length - 1;
        canvas.setAttribute('aria-label', (mode === 'trace' ? 'Trace' : 'Write') + ' line ' + (lineIndex + 1) + ': ' + line.text);
        updateInk();
    }
    function mountLine() {
        const l = lines[lineIndex];
        if (!l)
            return;
        paper.style.aspectRatio = l.width + ' / ' + l.height;
        paper.style.minWidth = Math.ceil(l.minimumDisplayWidth) + 'px';
        get('nw-text-paper-window').scrollLeft = 0;
        pad = new InkPad(canvas, { viewBox: [0, 0, l.width, l.height], onChange: (s) => { state(active)[l.key] = s; updateInk(); announce(); } });
        pad.setStrokes(state(active)[l.key] || []);
        paper.setAttribute('aria-busy', 'false');
        paint();
        updateCue();
    }
    function setLine(i) { if (i < 0 || i >= lines.length || i === lineIndex)
        return; stash(); pad?.destroy(); pad = null; lineIndex = i; mountLine(); }
    const modes = section.querySelector('.nw-text-modes');
    // Three stages of the same handwritten mark: inspect, follow, make.
    // The icon never substitutes for the visible action name.
    const marks = {
        study: ['M2.5 4.5q3.4-1.4 6.5.3 3-1.7 6.5-.3v9q-3.5-.9-6.5.8-3-1.7-6.5-.8z', 'M9 5v9', 'M4.5 7.4q1.3-.2 2.5.5M11 8q1.2-.6 2.5-.5'],
        trace: ['M2.5 13c1.8-2.5 3.5-3.6 5.1-2.8 1.2.7.7 2.1-.8 2.8', 'M10 10.8 12 6l2.8 1.6-3.1 4.2-2.3.9z', 'M12.7 4.9l.7-1.1q.5-.7 1.1-.4l1.4.8q.6.5.2 1.1l-.7 1.1'],
        write: ['M2.1 13.8c2.5-3.2 4.1-3.3 5-2.2.8 1-1.6 2.4-.5 2.7 1 .2 2.6-.9 4.3-1.9', 'M9.5 10.3 11.7 4l3.2 1.8-4.3 5.2-2.1.7z', 'M12 4.2l.7-1.1q.4-.6 1-.4l2 1.2q.6.3.2 1l-.7 1.1']
    };
    const modeOrder = ['study', 'trace', 'write'];
    for (const m of modeOrder) {
        const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        glyph.setAttribute('aria-hidden', 'true');
        glyph.setAttribute('viewBox', '0 0 18 18');
        glyph.setAttribute('focusable', 'false');
        for (const [i, d] of marks[m].entries()) {
            const p = document.createElementNS(glyph.namespaceURI, 'path');
            p.setAttribute('d', d);
            if (m === 'trace' && !i)
                p.setAttribute('stroke-dasharray', '1.2 2.3');
            glyph.append(p);
        }
        get('nw-text-' + m).prepend(glyph);
    }
    modes.onkeydown = e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing)
            return;
        const position = modeOrder.findIndex(m => 'nw-text-' + m === e.target.id);
        if (position < 0)
            return;
        const index = e.key === 'ArrowRight' ? (position + 1) % 3 : e.key === 'ArrowLeft' ? (position + 2) % 3 : e.key === 'Home' ? 0 : e.key === 'End' ? 2 : -1;
        if (index < 0)
            return;
        e.preventDefault();
        const b = get('nw-text-' + modeOrder[index]);
        b.click();
        b.focus({ preventScroll: true });
    };
    function exposeActive() {
        if (!picker.open || !list.getClientRects().length)
            return;
        const chosen = list.querySelector('[aria-pressed=true]');
        if (!chosen)
            return;
        const item = chosen.getBoundingClientRect(), box = list.getBoundingClientRect();
        // Only the picker moves. scrollIntoView would also yank the learner's
        // paper and its saved hand position out of the viewport.
        if (item.bottom > box.bottom - 2)
            list.scrollTop += item.bottom - box.bottom + 2;
        else if (item.top < box.top + 2)
            list.scrollTop += item.top - box.top - 2;
    }
    function option(m) {
        const b = btn('');
        b.className = 'nw-text-option';
        b.dataset.lessonId = m.id;
        b.dataset.char = m.text;
        b.setAttribute('aria-pressed', String(m.id === active.id));
        const ne = el('span', preview(m.text, 6));
        ne.lang = 'ne';
        ne.className = 'nw-text-option-ne';
        b.append(ne);
        const meta = el('small', preview(m.meaning || m.reading || 'Printed model', 8));
        b.append(meta);
        b.onclick = () => {
            select(m, true, true);
            if (narrow.matches) {
                picker.open = false;
                summary.focus({ preventScroll: true });
                const top = summary.getBoundingClientRect().top, bar = document.querySelector('.writing-subnav')?.getBoundingClientRect().bottom || 0;
                if (top < bar || top >= innerHeight - 40)
                    section.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' });
            }
            else
                [...list.querySelectorAll('button')].find(x => x.dataset.lessonId === m.id)?.focus({ preventScroll: true });
        };
        return b;
    }
    function renderPicker(selected = false) {
        const oldScroll = list.scrollTop;
        const query = fold(search.value);
        const options = query ? [...records, ...legacyExtras].filter(m => fold([m.text, m.reading, m.meaning].join(' ')).includes(query)) : records.filter(m => m.kind === group);
        for (const b of groups.querySelectorAll('button'))
            b.setAttribute('aria-pressed', String(!query && b.dataset.kind === group));
        list.replaceChildren(...options.map(option));
        list.scrollTop = selected ? oldScroll : 0;
        if (selected)
            exposeActive();
        get('nw-text-count').textContent = (query ? 'All practice · ' : '') + options.length + (options.length === 1 ? ' model' : ' models');
        if (!options.length) {
            const empty = el('p', 'No matching practice. '), clear = btn('Clear search');
            clear.onclick = () => { search.value = ''; renderPicker(); search.focus(); };
            empty.append(clear);
            list.append(empty);
        }
    }
    function renderSaved() {
        const box = get('nw-text-saved-list');
        box.replaceChildren();
        for (const rec of Object.values(saved)) {
            if (!rec || typeof rec.text !== 'string' || !rec.ink || !Object.values(rec.ink).some(v => v?.length))
                continue;
            const m = modelFor(rec.text, { reading: rec.reading, meaning: rec.meaning });
            const b = option(m);
            b.title = 'Open saved practice';
            box.append(b);
        }
        if (!box.childElementCount)
            box.append(el('small', 'Saved handwriting appears here.'));
    }
    function select(m, remember = false, clearSearch = false, shareable = false) {
        stash();
        pad?.destroy();
        pad = null;
        const ticket = ++rev;
        active = m;
        lines = [];
        lineIndex = 0;
        cueIndex = 0;
        group = m.kind;
        if (clearSearch)
            search.value = '';
        title.textContent = m.text;
        section.dataset.textKind = m.kind;
        get('nw-text-kind').textContent = m.custom ? 'Your practice' : singleNames[m.kind];
        gloss.textContent = [m.reading, m.meaning].filter(Boolean).join(' · ');
        const lengthy = (m.kind === 'paragraph' || m.kind === 'long');
        gloss.hidden = !gloss.textContent || lengthy;
        const language = get('nw-text-language');
        language.hidden = !lengthy || !gloss.textContent;
        language.open = false;
        language.querySelector('p').textContent = gloss.textContent;
        get('nw-text-next-model').hidden = !!m.custom;
        const im = Object.values(writingExampleWords).find(e => e.word === m.text && e.artKey && writingArtworkKeys.has(e.artKey));
        picture.hidden = !im;
        if (im)
            picture.src = 'assets/visuals/writing/' + im.artKey + '.svg';
        else
            picture.removeAttribute('src');
        announce();
        svg.replaceChildren();
        canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.visibility = 'hidden';
        paper.setAttribute('aria-busy', 'true');
        get('nw-text-lines').hidden = true;
        print.disabled = true;
        get('nw-text-top-worksheet').disabled = true;
        updateCue();
        renderPicker(true);
        if (remember) {
            const isLegacy = legacy.some(x => x.char === m.text);
            const hash = (isLegacy || shareable) ? '#name?word=' + encodeURIComponent(m.text) : m.custom ? '#name' : '#name?lesson=' + encodeURIComponent(m.id);
            history.replaceState(history.state, '', hash);
        }
        load = planTextLines(m.text, unit(m.kind)).then(rows => { if (ticket !== rev)
            return; lines = rows; mountLine(); print.disabled = !lines.length; get('nw-text-top-worksheet').disabled = print.disabled; });
        load = load.catch(() => { if (ticket === rev) {
            paper.setAttribute('aria-busy', 'false');
            announce('The lined model could not load. Choose it again to retry.');
        } });
    }
    for (const [key, label] of Object.entries(groupNames)) {
        const b = btn(label);
        b.dataset.kind = key;
        b.onclick = () => { group = key; search.value = ''; renderPicker(); };
        groups.append(b);
    }
    search.oninput = () => renderPicker();
    search.onkeydown = e => {
        if (e.isComposing)
            return;
        if (e.key === 'Escape' && search.value) {
            e.preventDefault();
            search.value = '';
            renderPicker();
        }
        if (e.key === 'ArrowDown') {
            const first = list.querySelector('button');
            if (first) {
                e.preventDefault();
                first.focus();
            }
        }
    };
    list.onkeydown = e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing)
            return;
        const bs = Array.from(list.querySelectorAll('.nw-text-option')), i = bs.indexOf(e.target);
        if (i < 0)
            return;
        const cols = Math.max(1, getComputedStyle(list).gridTemplateColumns.trim().split(/\s+/).length);
        const next = e.key === 'ArrowDown' ? i + cols : e.key === 'ArrowUp' ? i - cols : e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : null;
        if (next !== null) {
            e.preventDefault();
            bs[Math.min(bs.length - 1, Math.max(0, next))].focus();
        }
    };
    if (legacyExtras.length) {
        const d = el('details');
        d.id = 'nw-practice-words';
        const s = el('summary', 'Earlier word list');
        d.append(s);
        const b = el('div');
        b.append(...legacy.map(l => option(modelFor(l.char))));
        d.append(b);
        get('nw-text-saved').before(d);
    }
    for (const m of ['study', 'trace', 'write'])
        get('nw-text-' + m).onclick = () => { mode = m; paint(); announce(); };
    get('nw-text-prev').onclick = () => setLine(lineIndex - 1);
    get('nw-text-next').onclick = () => setLine(lineIndex + 1);
    get('name-wide-undo').onclick = () => pad?.undo();
    get('nw-text-redo').onclick = () => pad?.redo();
    get('name-wide-clear').onclick = () => pad?.clear();
    get('nw-text-save').onclick = () => {
        stash();
        const ink = { ...state(active) }, key = storedKey(active);
        const old = saved[key];
        if (Object.values(ink).some(a => a?.length))
            saved[key] = { text: active.text, kind: active.kind, reading: active.reading, meaning: active.meaning, ink };
        else
            delete saved[key];
        try {
            localStorage.setItem(storage, JSON.stringify(saved));
            renderSaved();
            announce(saved[key] ? 'Practice saved in this browser.' : 'Saved practice cleared.');
        }
        catch {
            if (old)
                saved[key] = old;
            else
                delete saved[key];
            announce('Storage is unavailable. Your writing is still open.');
        }
        updateInk();
    };
    print.onclick = async () => { await load; if (!lines.length)
        return; try {
        await openPassageWorksheet({ id: active.id, kind: unit(active.kind), text: active.text, english: active.meaning, roman: active.reading, focus: active.focus, lines });
    }
    catch {
        announce('The worksheet could not open. Please try again.');
    } };
    get('nw-text-next-model').onclick = () => { const family = records.filter(m => m.kind === active.kind), i = family.findIndex(x => x.id === active.id); if (family.length)
        select(family[(i + 1) % family.length], true, true); };
    get('nw-text-top-worksheet').onclick = () => { if (!print.disabled)
        print.click(); };
    function useCustom() {
        const raw = safeText(custom.value);
        if (!raw) {
            custom.focus();
            return;
        }
        if (raw.length > 800) {
            announce('Use up to 800 characters per practice.');
            custom.focus();
            return;
        }
        const text = safeText(/[A-Za-z]/u.test(raw) ? romanToNepaliText(raw) : raw);
        if (!text)
            return;
        select(modelFor(text), true, true);
        if (narrow.matches)
            picker.open = false;
        title.focus({ preventScroll: true });
    }
    get('nw-text-use-custom').onclick = useCustom;
    custom.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) {
        e.preventDefault();
        useCustom();
    } };
    if (narrow.matches)
        picker.open = false;
    narrow.addEventListener('change', e => { if (!e.matches)
        picker.open = true;
    else if (!picker.contains(document.activeElement))
        picker.open = false; });
    // A focused picker field is never collapsed out from under someone typing.
    summary.setAttribute('aria-controls', 'nw-text-kinds nw-practice-word-list');
    picker.addEventListener('toggle', () => { if (picker.open && !search.value)
        exposeActive(); });
    window.addEventListener('nepali:writing-mode-change', () => { if (document.body.dataset.writingMode === 'name')
        requestAnimationFrame(() => { if (lines.length)
            paint(); exposeActive(); }); });
    renderSaved();
    select(base);
    return {
        selectText(text, opts = {}) { if (text.trim())
            select(modelFor(text, opts), !!opts.remember, true, !!opts.shareable); },
        openHash(hash) {
            const params = new URLSearchParams(hash.split('?')[1] || ''), word = params.get('word'), lesson = params.get('lesson');
            if (lesson && byId.has(lesson)) {
                const m = byId.get(lesson);
                if (m.id !== active.id)
                    select(m, false, true);
            }
            else if (word && word.length <= 800) {
                const m = modelFor(word);
                if (m.id !== active.id)
                    select(m, false, true);
            }
        }
    };
}

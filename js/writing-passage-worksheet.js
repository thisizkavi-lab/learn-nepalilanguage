/** Printable words and passages. The learn-to-write alphabet and private prompt
 * notebooks own their own sheets. This renderer receives only the selected model,
 * not a saved response, canvas, notebook, or storage. */
import { planTextLines, renderTextLine } from './writing-text-sheet.js';
const ns = 'http://www.w3.org/2000/svg';
const el = (tag, c = '', t = '') => { const n = document.createElement(tag); if (c)
    n.className = 'npw-' + c; if (t)
    n.textContent = t; return n; };
const names = { word: 'Word', sentence: 'Sentence', paragraph: 'Paragraph' };
const pxmm = 96 / 25.4;
let openDialog = null, ticket = 0;
function modelSVG(line, mode) {
    const svg = document.createElementNS(ns, 'svg');
    renderTextLine(svg, line, mode);
    // Preserve the exact native script rendering, margins, and relative headline
    // positions used by the practice canvas. Never split into individual glyphs.
    svg.classList.add('npw-line-svg');
    svg.setAttribute('preserveAspectRatio', 'xMinYMid meet');
    svg.setAttribute('width', String(line.width));
    svg.setAttribute('height', String(line.height));
    if (mode === 'write')
        svg.setAttribute('aria-hidden', 'true');
    return svg;
}
function top(p, number) {
    const block = el('div', 'top'), mast = el('div', 'mast');
    mast.append(el('strong', 'brand', 'learn nepali.'), el('span', 'imprint', 'लेखन  /  Writing practice'));
    const label = el('div', 'label');
    label.append(el('span', 'eyebrow', names[p.kind] + ' worksheet'), el('span', 'smalltag', 'A4'));
    const heading = el('h1', 'title', (p.title || '').trim() || names[p.kind] + ' practice');
    if (/[\u0900-\u097F]/u.test(heading.textContent || ''))
        heading.lang = 'ne';
    block.append(mast);
    if (number === 1) {
        block.append(label, heading);
        const meaning = (p.english || p.meaning || '').trim();
        if (meaning) {
            const note = el('p', 'meaning', meaning);
            note.lang = 'en';
            block.append(note);
        }
        if (p.kind === 'word' && p.roman) {
            const roman = el('p', 'reading', p.roman);
            roman.lang = 'ne-Latn';
            block.append(roman);
        }
        const marks = [...new Set((p.focus || []).filter(v => v.trim() && p.text.includes(v)))];
        if (marks.length) {
            const line = el('div', 'notice');
            line.append(el('span', '', 'Notice'));
            for (const mark of marks.slice(0, 3)) {
                const item = el('b', '', '' + mark);
                item.lang = 'ne';
                line.append(item);
            }
            block.append(line);
        }
    }
    else {
        const running = el('div', 'running');
        running.append(el('span', '', '' + (p.title || names[p.kind] + ' practice')), el('span', '', 'Continued'));
        block.append(running);
    }
    return block;
}
function newPage(container, p, number) {
    const sheet = el('article', 'page');
    sheet.dataset.kind = p.kind;
    sheet.dataset.page = String(number);
    sheet.setAttribute('aria-label', 'Worksheet page ' + number);
    const main = el('div', 'main'), foot = el('div', 'foot');
    const signature = el('div', 'signature');
    signature.append(el('span', '', 'Name'), el('i', 'name-rule'), el('span', '', 'Date'), el('i', 'date-rule'));
    const num = el('span', 'page-number');
    foot.append(signature, num);
    sheet.append(top(p, number), main, foot);
    container.append(sheet);
    return { sheet, main, foot: num, number };
}
function pairHead(cont) {
    const head = el('div', 'pair-head');
    const label = (n, t, h) => { const a = el('div', 'section-heading'); a.append(el('span', 'num', n), el('strong', 'section-title', t), el('span', 'hint', h)); return a; };
    head.append(label('01', 'Model', cont ? 'continued' : 'Read the line'), label('02', 'Trace', cont ? 'continued' : 'Follow the pale letters'));
    return head;
}
function pair(line, index) {
    const row = el('div', 'pair');
    row.dataset.lineIndex = String(index);
    row.setAttribute('aria-label', 'Line ' + (index + 1));
    const dark = el('div', 'model'), trace = el('div', 'trace');
    dark.append(modelSVG(line, 'model'));
    trace.append(modelSVG(line, 'trace'));
    row.append(dark, trace);
    return row;
}
function copyHead(p, cont) {
    const head = el('div', 'copy-head');
    head.append(el('span', 'num', '03'), el('strong', 'section-title', 'Write independently'), el('span', 'hint', cont ? 'Continued' : p.kind === 'word' ? 'Repeat the word, then try it from memory.' : p.kind === 'sentence' ? 'Copy the whole sentence, including its punctuation.' : 'Copy the paragraph in order, leaving spaces between words.'));
    return head;
}
function blankRow(line, main) {
    const row = el('div', 'blank-row');
    // Two equal side-by-side columns determine the physical letter size above.
    // Extend only the empty baselines across the page; never stretch letters.
    const svg = modelSVG(line, 'write');
    svg.classList.add('npw-blank-svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    const colWidth = (main.clientWidth - 6 * pxmm) / 2;
    row.style.height = (colWidth * line.height / line.width) + 'px';
    row.append(svg);
    return row;
}
function extraWordTrace(line) {
    const row = el('div', 'pair');
    row.classList.add('npw-repeat');
    row.setAttribute('aria-label', 'One more trace, then a copy');
    const trace = el('div', 'trace'), empty = el('div', 'empty');
    trace.append(modelSVG(line, 'trace'));
    empty.append(modelSVG(line, 'write'));
    row.append(trace, empty);
    return row;
}
const full = (p) => p.main.scrollHeight > p.main.clientHeight + 1;
function makePages(p, lines, measure) {
    const pages = [];
    const create = () => { const created = newPage(measure, p, pages.length + 1); pages.push(created); return created; };
    let pg = create(), head = pairHead(false);
    if (Math.abs(pg.sheet.getBoundingClientRect().height / pxmm - 296.5) > 2 || pg.main.clientHeight < 100)
        throw new Error('The worksheet styles have not loaded.');
    pg.main.append(head);
    lines.forEach((line, i) => {
        const row = pair(line, i);
        pg.main.append(row);
        if (full(pg) && i > 0) {
            row.remove();
            pg = create();
            head = pairHead(true);
            pg.main.append(head, row);
        }
    });
    if (p.kind === 'word' && lines.length === 1) {
        const repeat = extraWordTrace(lines[0]);
        pg.main.append(repeat);
        if (full(pg))
            repeat.remove();
    }
    const unit = lines[lines.length - 1];
    let copy = copyHead(p, false);
    pg.main.append(copy);
    let completed = 0;
    const add = () => { const r = blankRow(unit, pg.main); pg.main.append(r); if (full(pg)) {
        r.remove();
        return false;
    } return true; };
    // A full-width writing line fits about two model-column lines at the same
    // scale. Guarantee enough space for a whole independent copy, not one token.
    const needed = p.kind === 'word' ? 4 : Math.max(3, Math.ceil(lines.length / 2));
    while (completed < needed) {
        if (add()) {
            completed++;
            continue;
        }
        if (!copy.nextElementSibling)
            copy.remove();
        pg = create();
        copy = copyHead(p, completed > 0);
        pg.main.append(copy);
        if (!add())
            throw new Error('Worksheet page has insufficient writing space.');
        completed++;
    }
    // Use the remaining sheet for real writing, rather than a large empty margin.
    for (let i = 0; i < 36 && add(); i++) { /* bounded even if a stylesheet is externally overridden */ }
    pages.forEach((page, i) => { page.foot.textContent = (i + 1) + ' / ' + pages.length; });
    return pages;
}
export async function openPassageWorksheet(p) {
    if (!p?.text?.trim() || !Object.hasOwn(names, p.kind))
        return;
    const token = ++ticket;
    openDialog?.close();
    await document.fonts.ready;
    const lines = p.lines?.length ? p.lines : await planTextLines(p.text, p.kind);
    if (token !== ticket || !lines.length)
        return;
    if (lines.some(line => !Number.isFinite(line.width) || line.width <= 0 || !Number.isFinite(line.height) || line.height <= 0))
        throw new Error('Invalid writing line.');
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const measure = el('div', 'measure');
    measure.setAttribute('aria-hidden', 'true');
    document.body.append(measure);
    let pages;
    try {
        pages = makePages(p, lines, measure);
    }
    finally {
        measure.remove();
    }
    const d = el('dialog', 'dialog');
    openDialog = d;
    d.id = 'nw-passage-worksheet';
    d.setAttribute('aria-labelledby', 'nw-passage-worksheet-title');
    const toolbar = el('div', 'toolbar'), titleGroup = el('div', 'toolbar-title'), h = el('h2', '', 'Worksheet');
    h.id = 'nw-passage-worksheet-title';
    titleGroup.append(h, el('p', '', 'A4 · ' + pages.length + (pages.length === 1 ? ' page' : ' pages')));
    const actions = el('div', 'actions'), print = el('button', 'print', 'Print / Save PDF'), back = el('button', 'back', 'Close');
    print.type = back.type = 'button';
    print.id = 'nw-passage-sheet-print';
    back.id = 'nw-passage-sheet-close';
    actions.append(print, back);
    toolbar.append(titleGroup, actions);
    const preview = el('div', 'preview');
    const wrappers = pages.map(pg => { const w = el('div', 'wrap'); w.append(pg.sheet); preview.append(w); return w; });
    d.append(toolbar, preview);
    document.body.append(d);
    d.showModal();
    back.focus({ preventScroll: true });
    const fit = () => { const available = preview.clientWidth - 2 * (parseFloat(getComputedStyle(preview).paddingLeft) || 0), scale = Math.min(1, Math.max(.15, available / (210 * pxmm))); for (const w of wrappers) {
        w.style.width = (210 * pxmm * scale) + 'px';
        w.style.height = (296.5 * pxmm * scale) + 'px';
        w.style.setProperty('--npw-scale', String(scale));
    } };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(preview);
    let host = null;
    const clear = () => { host?.remove(); host = null; delete document.body.dataset.nwPassagePrint; };
    const prepare = () => { if (!d.open || host?.isConnected)
        return; host = el('div', 'print-host'); host.id = 'nw-passage-sheet-print-host'; host.setAttribute('aria-hidden', 'true'); for (const pg of pages)
        host.append(pg.sheet.cloneNode(true)); document.body.append(host); document.body.dataset.nwPassagePrint = 'true'; };
    const runPrint = () => { prepare(); try {
        window.print();
    }
    catch {
        clear();
    } };
    window.addEventListener('beforeprint', prepare);
    window.addEventListener('afterprint', clear);
    print.onclick = runPrint;
    back.onclick = () => d.close();
    d.addEventListener('close', () => { clear(); ro.disconnect(); window.removeEventListener('beforeprint', prepare); window.removeEventListener('afterprint', clear); d.remove(); if (openDialog === d)
        openDialog = null; if (before?.isConnected && before.getClientRects().length)
        before.focus({ preventScroll: true }); }, { once: true });
}

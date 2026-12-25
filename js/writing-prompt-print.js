// Rows register to the editor's 4:3 handwriting plane; physical pitches are for
// typed/blank sheets, where there is no handwritten coordinate system to preserve.
const papers = {
    'plain': { label: 'Freeform', mm: 0, rows: 0 }, 'ruled': { label: 'Lined', mm: 8, rows: 8 },
    'wide-ruled': { label: 'Wide lined', mm: 11, rows: 5 }, 'dotted': { label: 'Dotted lines', mm: 8, rows: 8 },
    'dot-grid': { label: 'Dot grid', mm: 5, rows: 16 }, 'grid': { label: 'Grid', mm: 5, rows: 8 },
    'wide-grid': { label: 'Large grid', mm: 10, rows: 5 }, 'practice': { label: 'Handwriting guide', mm: 15, rows: 6 }
};
const options = Object.keys(papers);
const q = (id) => document.getElementById(id);
const el = (tag, cls = '', v = '') => { const a = document.createElement(tag); a.className = cls; if (v)
    a.textContent = v; return a; };
const sv = (tag, atts) => { const a = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.entries(atts).forEach(([k, v]) => a.setAttribute(k, String(v))); return a; };
const clamp = (n, l = 0, h = 1) => Math.max(l, Math.min(h, n));
function active() {
    if (!q('prompt-drawer-modal')?.open || document.body.dataset.writingMode !== 'prompts')
        return null;
    const num = Number(q('drawer-prompt-num')?.textContent?.match(/\d+/)?.[0]);
    if (!num)
        return null;
    const detail = { num, result: null };
    window.dispatchEvent(new CustomEvent('nepali:writing-entry-snapshot', { detail }));
    const node = document.querySelector('.nw-compose-editor[data-paper]');
    const snap = detail.result || { mode: 'type', paper: (node?.dataset.paper || 'ruled'), strokes: [], text: q('drawer-textarea')?.value || '' };
    const en = (q('drawer-toggle-english')?.getAttribute('aria-expanded') !== 'false' && q('prompts-show-english')?.checked !== false) ? q('drawer-prompt-english')?.textContent || '' : '';
    return { num, ne: q('drawer-prompt-nepali')?.textContent || '', en, title: q('nw-focus-title')?.textContent || 'लेखन अभ्यास', topic: q('drawer-prompt-category')?.textContent || '', snap };
}
let host = null, requested = null;
function clear() { host?.remove(); host = null; delete document.body.dataset.nwpPrint; }
function guideTile(pattern, paper, step, x = 0, y = 0) {
    pattern.replaceChildren();
    pattern.setAttribute('width', String(step));
    pattern.setAttribute('height', String(step));
    pattern.setAttribute('x', String(x % step));
    pattern.setAttribute('y', String(y % step));
    const path = (d, color = '#a4ada6', w = .7, dash) => { const p = sv('path', { d, stroke: color, 'stroke-width': w, fill: 'none' }); if (dash) {
        p.setAttribute('stroke-dasharray', dash);
        p.setAttribute('stroke-linecap', 'butt');
    } pattern.append(p); };
    const line = (at, color, w, dash) => path('M0 ' + at + 'H' + step, color, w, dash);
    const dot = (cx, cy, r) => pattern.append(sv('circle', { cx, cy, r, fill: '#919c94' }));
    if (paper === 'dot-grid') {
        // Match the center of the screen/PNG dot tile in both axes.
        dot(step * .5, step * .5, .8);
    }
    else if (paper === 'dotted') {
        for (let k = 0; k < 8; k++)
            dot((k + .5) * step / 8, step - .62, .62);
    }
    else if (paper === 'grid' || paper === 'wide-grid') {
        path('M0 .35H' + step + ' M.35 0V' + step, '#b2bcb5', .68);
    }
    else if (paper === 'practice') {
        line(step * .18, '#9daa9f', .78);
        line(step * .48, '#adb7ae', .55, (step * .06) + ' ' + (step * .04));
        line(step * .78, '#929f96', .84);
    }
    else
        line(step - .5);
}
function sheetPaper(paper, id) {
    const svg = sv('svg', { class: 'nwp-guide', 'aria-hidden': 'true', width: '100%', height: '100%', focusable: 'false' });
    if (paper === 'plain')
        return svg;
    // SVG graphics print when browser background printing is disabled. A square tile
    // uses one common step in x and y, not independent percentages of sheet dimensions.
    const defs = sv('defs', {}), pat = sv('pattern', { id, patternUnits: 'userSpaceOnUse' });
    guideTile(pat, paper, papers[paper].mm * 96 / 25.4);
    defs.append(pat);
    svg.append(defs, sv('rect', { width: '100%', height: '100%', fill: 'url(#' + id + ')' }));
    return svg;
}
function inks(strokes) {
    const out = sv('svg', { class: 'nwp-ink', role: 'img', 'aria-label': 'Handwritten response', viewBox: '0 0 400 300', preserveAspectRatio: 'xMidYMin meet' });
    const f = (n) => +n.toFixed(3);
    for (const s of strokes) {
        const ps = (s.points || []).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
        if (!ps.length)
            continue;
        const x = (i) => f(clamp(ps[i].x) * 400), y = (i) => f(clamp(ps[i].y) * 300), w = (i) => 4.2 * (.52 + .96 * clamp(Number.isFinite(ps[i].p) ? ps[i].p : .5));
        out.append(sv('circle', { cx: x(0), cy: y(0), r: f(w(0) / 2), fill: '#253128' }));
        let a = x(0), b = y(0), d = '', width = -1;
        const emit = () => { if (d)
            out.append(sv('path', { d, stroke: '#253128', fill: 'none', 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); d = ''; };
        for (let i = 1; i < ps.length; i++) {
            const last = i === ps.length - 1, ex = last ? x(i) : f((x(i) + x(i - 1)) / 2), ey = last ? y(i) : f((y(i) + y(i - 1)) / 2), next = Math.round((w(i) + w(i - 1)) * 4) / 8;
            if (next !== width) {
                emit();
                width = next;
            }
            if (!d)
                d = 'M' + a + ' ' + b;
            d += 'Q' + x(i - 1) + ' ' + y(i - 1) + ' ' + ex + ' ' + ey + ' ';
            a = ex;
            b = ey;
        }
        emit();
    }
    return out;
}
function pageFor(p, n, format, paper) {
    const page = el('article', 'nwp-sheet');
    page.dataset.paper = paper;
    page.dataset.content = format;
    page.dataset.page = String(n);
    const mast = el('div', 'nwp-mast');
    mast.append(el('strong', '', 'learn nepali.'), el('span', '', 'Writing practice  /  ' + String(p.num).padStart(3, '0')));
    page.append(mast);
    const title = el('div', 'nwp-title');
    if (n === 1) {
        const name = el('h1', '', p.title);
        name.lang = 'ne';
        title.append(name);
        const ne = el('p', 'nwp-ne', p.ne);
        ne.lang = 'ne';
        title.append(ne);
        if (p.en) {
            const en = el('p', 'nwp-en', p.en);
            en.lang = 'en';
            title.append(en);
        }
    }
    else {
        const v = el('div', 'nwp-cont', p.title);
        v.lang = 'ne';
        title.append(v);
    }
    page.append(title);
    const meta = el('div', 'nwp-meta');
    meta.append(el('span', '', n === 1 ? 'Name  __________________________' : 'Writing continued'), el('span', '', n === 1 ? 'Date  __________________' : 'Prompt ' + p.num));
    page.append(meta);
    const room = el('div', 'nwp-room'), area = el('div', 'nwp-area'), body = el('div', 'nwp-answer');
    body.lang = 'ne';
    area.append(sheetPaper(paper, 'nwp-guide-' + p.num + '-' + n), body);
    room.append(area);
    page.append(room);
    const footer = el('div', 'nwp-foot');
    footer.append(el('span', '', 'लेखन  /  Learn Nepali'), el('span', '', ''));
    page.append(footer);
    host.append(page);
    return { page, room, area, body, footer };
}
function splitFitting(text, node, h) {
    node.textContent = text;
    if (node.getBoundingClientRect().height <= h + 0.5)
        return [text, ''];
    // A DOM Range gives the last visible coordinate in O(log n), without repeatedly laying
    // out the long text. Intl.Segmenter prevents a page break inside a Devanagari cluster.
    const t = node.firstChild, range = document.createRange(), y = node.getBoundingClientRect().top + h;
    let lo = 0, hi = text.length;
    while (lo < hi) {
        const i = (lo + hi + 1) >> 1;
        range.setStart(t, i - 1);
        range.setEnd(t, i);
        const b = range.getBoundingClientRect();
        if (b.height && b.bottom <= y - 1)
            lo = i;
        else
            hi = i - 1;
    }
    const seg = Intl.Segmenter;
    let end = Math.max(1, lo);
    if (seg && end < text.length)
        end = Math.max(1, new seg('ne', { granularity: 'grapheme' }).segment(text).containing(end)?.index ?? end);
    else if (end < text.length && /[\uDC00-\uDFFF]/.test(text[end]))
        end--;
    // Prefer a natural word break near the last fitting line; do not lose whitespace.
    const tail = text.slice(Math.max(0, end - 38), end), j = tail.search(/\s+\S*$/u);
    if (j >= 0)
        end -= tail.length - j - 1;
    const a = text.slice(0, Math.max(1, end));
    node.textContent = a;
    return [a, text.slice(a.length)];
}
function prepare(p, format, paper) {
    clear();
    host = el('div', '');
    host.id = 'nw-prompt-print-host';
    host.setAttribute('aria-hidden', 'true');
    document.body.append(host);
    // Measure in screen or print media using the same physical dimensions and fonts.
    document.body.dataset.nwpPrint = '1';
    const pages = [], next = () => { const pg = pageFor(p, pages.length + 1, format, paper); pages.push(pg); return pg; };
    let pg = next(), text = format === 'response' ? p.snap.text || '' : '', strokes = format === 'response' && Array.isArray(p.snap.strokes) ? p.snap.strokes : [];
    if (!text.trim())
        text = '';
    while (text) {
        // Match physical ruling for the typed portion, even on a mixed text/ink page.
        if (paper === 'wide-ruled' || paper === 'practice' || paper === 'ruled' || paper === 'dotted') {
            const mm = papers[paper].mm, probe = el('i', '');
            probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
            pg.body.style.lineHeight = mm + 'mm';
            pg.body.append(document.createTextNode('क'), probe);
            const observed = probe.getBoundingClientRect().top - pg.body.getBoundingClientRect().top, target = (paper === 'practice' ? mm * .78 : mm) * 96 / 25.4 - .8;
            pg.body.style.paddingTop = Math.max(0, target - observed) + 'px';
            pg.body.replaceChildren();
        }
        const h = pg.area.clientHeight - 4;
        const pair = splitFitting(text, pg.body, Math.max(40, h));
        text = pair[1];
        if (text)
            pg = next();
    }
    if (strokes.some(s => s.points?.length)) {
        const available = () => pg.area.clientHeight - pg.body.getBoundingClientRect().height;
        if (available() < 200)
            pg = next();
        const ink = inks(strokes), inkHeight = Math.max(55, Math.min(pg.area.clientWidth * .75, available() - 3)), width = pg.area.clientWidth;
        // The original ink still has exactly the on-screen horizontal/vertical pitch.
        // Extend its registered writing paper over the surrounding writable area.
        let guide = pg.area.querySelector('.nwp-guide');
        const typedHeight = pg.body.getBoundingClientRect().height;
        if (pg.body.textContent && paper !== 'plain') {
            guide.style.height = typedHeight + 'px';
            guide = sheetPaper(paper, 'nwp-hand-guides-' + pages.length);
            guide.style.top = typedHeight + 'px';
            guide.style.height = 'calc(100% - ' + typedHeight + 'px)';
            pg.area.insertBefore(guide, pg.body);
        }
        const pattern = guide.querySelector('pattern');
        if (pattern && papers[paper].rows) {
            guideTile(pattern, paper, inkHeight / papers[paper].rows, Math.max(0, (width - inkHeight * 4 / 3) / 2));
        }
        ink.style.height = inkHeight + 'px';
        pg.area.append(ink);
    }
    pages.forEach((pg, i) => { pg.footer.lastElementChild.textContent = (i + 1) + ' / ' + pages.length; });
    return host;
}
let dialog = null;
function openOptions() {
    const p = active();
    if (!p)
        return;
    const launcher = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : q('drawer-print-text');
    dialog?.remove();
    const d = el('dialog', 'nwp-options');
    dialog = d;
    d.id = 'nw-prompt-print-options';
    d.setAttribute('aria-labelledby', 'nwp-options-title');
    const form = el('form', '');
    form.method = 'dialog';
    const h = el('h2', '', 'Print worksheet');
    h.id = 'nwp-options-title';
    const head = el('div', 'nwp-options-head'), intro = el('div', 'nwp-options-intro');
    intro.append(el('span', 'nwp-options-kicker', 'A4 · Portrait'), h, el('p', 'nwp-hint', 'Print on paper or choose Save as PDF in the next dialog.'));
    const sample = el('div', 'nwp-paper-sample');
    sample.setAttribute('aria-hidden', 'true');
    const sampleHeader = el('div', 'nwp-sample-heading'), sampleLines = el('div', 'nwp-sample-lines');
    sampleHeader.append(el('i', ''), el('i', ''));
    sample.append(sampleHeader, sampleLines);
    head.append(intro, sample);
    form.append(head);
    const field = (id, label, items) => { const lb = el('label', '', label); lb.htmlFor = id; const select = el('select', ''); select.id = id; items.forEach(([v, l]) => { const opt = el('option', '', l); opt.value = v; select.append(opt); }); form.append(lb, select); return select; };
    const has = !!p.snap.text?.trim() || p.snap.strokes?.some(s => s.points.length);
    const fmt = field('nw-print-content', 'Include', [['response', 'My response'], ['blank', 'Blank practice sheet']]);
    fmt.value = has ? 'response' : 'blank';
    if (!has)
        fmt.options[0].disabled = true;
    const paper = field('nw-print-paper', 'Paper', options.map(k => [k, papers[k].label]));
    paper.value = options.includes(p.snap.paper) ? p.snap.paper : 'ruled';
    // A small paper specimen previews the selection without copying private text or ink.
    const updateSpecimen = () => {
        const key = paper.value;
        const specimen = sheetPaper(key, 'nwp-paper-specimen');
        // Zoom the sample to keep fine marks visible at short viewing distance.
        const pattern = specimen.querySelector('pattern');
        if (pattern) {
            const pitch = key === 'wide-ruled' || key === 'wide-grid' ? 12 : key === 'practice' ? 14 : key === 'dot-grid' ? 5 : 8;
            guideTile(pattern, key, pitch);
        }
        sampleLines.replaceChildren(specimen);
        sample.dataset.paper = key;
    };
    paper.addEventListener('change', updateSpecimen);
    updateSpecimen();
    const buttons = el('div', 'nwp-option-actions'), cancel = el('button', '', 'Cancel'), go = el('button', '', 'Print / Save PDF');
    cancel.type = 'button';
    go.type = 'submit';
    go.id = 'nw-prompt-print-go';
    buttons.append(cancel, go);
    form.append(buttons);
    d.append(form);
    document.body.append(d);
    d.showModal();
    // Consume Escape in the upper dialog so Chromium does not dismiss both nested
    // top-layer dialogs with the same key gesture, including a repeated keydown.
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
    } });
    d.addEventListener('keyup', e => { if (e.key === 'Escape' && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        d.close();
    } });
    d.addEventListener('cancel', e => { e.preventDefault(); e.stopPropagation(); d.close(); });
    cancel.onclick = () => d.close();
    d.addEventListener('close', () => {
        d.remove();
        if (dialog !== d)
            return;
        dialog = null;
        // Some browsers restore BODY after a modal above another modal. Do not steal
        // focus from a different prompt or a newer dialog while returning to the editor.
        if (launcher?.isConnected && q('prompt-drawer-modal')?.open && Number(q('drawer-prompt-num')?.textContent?.match(/\d+/)?.[0]) === p.num && launcher.getClientRects().length)
            launcher.focus({ preventScroll: true });
    }, { once: true });
    form.onsubmit = async (e) => {
        e.preventDefault();
        const now = active();
        if (!now || now.num !== p.num) {
            d.close();
            return;
        }
        const fmtChoice = fmt.value, paperChoice = paper.value;
        d.close();
        try {
            await document.fonts.ready;
        }
        catch { /* System font fallback still prints. */ }
        requested = { n: now.num, format: fmtChoice, paper: paperChoice };
        prepare(now, fmtChoice, paperChoice);
        try {
            window.print();
        }
        catch {
            clear();
            requested = null;
        }
    };
}
window.addEventListener('nepali:prompt-print', openOptions);
window.addEventListener('beforeprint', () => {
    const p = active();
    if (!p) {
        clear();
        return;
    }
    const r = requested?.n === p.num ? requested : null;
    if (r && host?.isConnected)
        return;
    prepare(p, r?.format || 'response', r?.paper || (options.includes(p.snap.paper) ? p.snap.paper : 'ruled'));
});
window.addEventListener('afterprint', () => { requested = null; clear(); });
export {};

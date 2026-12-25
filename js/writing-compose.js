/** Optional tools for the existing response editor. Never move, replace, or save
 * the learner's response on their behalf. The original prompt module still owns
 * all 215 IDs, text autosave, draft filtering, navigation, and print/export. */
import { InkPad } from './writing-ink.js';
import * as lexicon from './writing-lexicon.js';
const paperNames = { plain: 'Freeform', ruled: 'Lined', 'wide-ruled': 'Wide lined', dotted: 'Dotted lines', 'dot-grid': 'Dot grid', grid: 'Grid', 'wide-grid': 'Large grid', practice: 'Handwriting guide' };
const paperKinds = Object.keys(paperNames);
const prefix = 'nepali_writing_compose_v1:';
const make = (tag, cls = '', text) => {
    const el = document.createElement(tag);
    if (cls)
        el.className = cls;
    if (text !== undefined)
        el.textContent = text;
    return el;
};
const button = (text, cls = '', label) => {
    const el = make('button', cls, text);
    el.type = 'button';
    if (label)
        el.setAttribute('aria-label', label);
    return el;
};
// Drawn for this editing desk: a baseline/caret, an ink nib with a trailing
// stroke, and a branching note margin. Labels remain the accessible names.
function deskMark(lines) {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'nw-desk-mark');
    for (const [key, val] of Object.entries({ fill: 'none', stroke: 'currentColor', 'stroke-width': '1.55', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))
        svg.setAttribute(key, val);
    for (const d of lines) {
        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', d);
        svg.append(path);
    }
    return svg;
}
const marks = {
    type: ['M3 6.5h10m-5 0v11m-2.7 0h5.4', 'M16 5.2h3.2m-1.6 0v13.6M16 18.8h3.2'],
    ink: ['m4 17.6 2-5 9.2-9.1a1.5 1.5 0 0 1 2.1 0l2.1 2.1a1.5 1.5 0 0 1 0 2.1l-9.2 9.1-5 1.7.8-.9Zm9.3-12.2 4.1 4.1', 'M8 19.6c2.5-1.9 4.2 1.6 7.1-.1 1.5-.9 2.6-1.1 5.2-.8'],
    outline: ['M5 4.5v12.4c0 .9.5 1.4 1.5 1.4H9M5 10.3h4', 'M11.5 5h8M11.5 10.3h5.4M11.5 18.3h7'],
    print: ['M7 8V3.7h9.7v4.4', 'M6.4 16H4.6A1.6 1.6 0 0 1 3 14.4v-4.1C3 8.9 3.8 8 5.4 8h13.2c1.6 0 2.4.9 2.4 2.3v4.1a1.6 1.6 0 0 1-1.6 1.6h-1.6', 'M7 13.8h10v6.4H7zM14 16.9H9.5m7.7-6.2h.8'],
    more: ['M3.4 12h1.5m6.4 0h1.5m6.4 0h1.5'],
    copy: ['M8 7.6h10v12H8z', 'M5 16.5V4.1h10'],
    download: ['M12 3.5v10m-3.5-3.3 3.5 3.5 3.5-3.5M4.4 15.3v3.8h15.2v-3.8'],
    clear: ['m4.7 12.8 8.5-8.5 6.4 6.4-8.4 8.4H9.6l-4.9-4.9a1 1 0 0 1 0-1.4ZM8.9 8.7l6.2 6.2M11.2 19.1h9'],
    undo: ['M7.1 6.1 3.5 9.7l3.6 3.6M4.1 9.7h10.8a4.2 4.2 0 0 1 0 8.4h-2.2'],
    redo: ['m16.9 6.1 3.6 3.6-3.6 3.6m3-3.6H9.1a4.2 4.2 0 0 0 0 8.4h2.2']
};
const mark = (el, key) => el.prepend(deskMark([...marks[key]]));
function download(blob, name) {
    const link = make('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function compact(strokes) {
    // Preserve geometry and nib width, not identifying pen cadence.
    return strokes.map(s => ({ points: s.points.map(({ x, y, p }) => ({ x: +Math.max(0, Math.min(1, x)).toFixed(4), y: +Math.max(0, Math.min(1, y)).toFixed(4), p: +Math.max(0, Math.min(1, Number.isFinite(p) ? p : .5)).toFixed(2), t: 0 })) }));
}
const outlines = {
    own: { title: 'Freeform', steps: [] },
    theme: { title: 'Outline for this theme', steps: [] },
    scene: { title: 'Tell a small story', steps: ['Where did it happen?', 'What happened next?', 'What stayed with you?'] },
    point: { title: 'Make a point', steps: ['What do you want to say?', 'Which example helps explain it?', 'What do you want the reader to take away?'] }
};
function mount() {
    const dialog = document.querySelector('#prompt-drawer-modal');
    const body = dialog?.querySelector('.drawer-body');
    const textarea = document.querySelector('#drawer-textarea');
    const number = document.getElementById('drawer-prompt-num');
    if (!dialog || !body || !textarea || !number || body.classList.contains('nw-compose'))
        return;
    const editor = make('div', 'nw-compose-editor');
    while (body.firstChild)
        editor.append(body.firstChild);
    body.classList.add('nw-compose');
    const toolbar = make('div', 'nw-compose-toolbar');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', 'Writing controls');
    const modeGroup = make('div', 'nw-entry-modes');
    modeGroup.setAttribute('role', 'group');
    modeGroup.setAttribute('aria-label', 'Response mode');
    const typed = button('Type'), hand = button('Handwrite');
    typed.id = 'nw-entry-type';
    hand.id = 'nw-entry-handwrite';
    hand.dataset.tool = 'sketch';
    mark(typed, 'type');
    mark(hand, 'ink');
    typed.setAttribute('aria-controls', textarea.id);
    hand.setAttribute('aria-controls', 'nw-entry-ink');
    modeGroup.append(typed, hand);
    const paperLabel = make('div', 'nw-entry-paper-control');
    paperLabel.dataset.open = 'false';
    const paperToggle = button('', 'nw-entry-paper-toggle');
    paperToggle.id = 'nw-entry-paper-toggle';
    const triggerSwatch = make('span', 'nw-paper-swatch nw-paper-trigger-swatch');
    triggerSwatch.setAttribute('aria-hidden', 'true');
    const triggerLabel = make('span', 'nw-paper-trigger-label', 'Paper'), triggerValue = make('span', 'nw-paper-trigger-value');
    paperToggle.append(triggerSwatch, triggerLabel, triggerValue);
    const menu = make('div', 'nw-paper-menu');
    menu.id = 'nw-paper-menu';
    menu.hidden = true;
    menu.setAttribute('role', 'group');
    menu.setAttribute('aria-label', 'Paper style');
    paperToggle.setAttribute('aria-controls', menu.id);
    paperToggle.setAttribute('aria-expanded', 'false');
    const paperChoice = make('select', 'nw-entry-paper-select');
    paperChoice.id = 'nw-entry-paper';
    paperChoice.hidden = true;
    paperChoice.setAttribute('aria-label', 'Paper style');
    paperChoice.tabIndex = -1;
    const caption = make('span', 'nw-paper-menu-caption', 'Paper style');
    caption.setAttribute('aria-hidden', 'true');
    menu.append(caption);
    const radios = new Map();
    for (const id of paperKinds) {
        const o = make('option', '', paperNames[id]);
        o.value = id;
        paperChoice.append(o);
        const label = make('label', 'nw-paper-option'), radio = make('input'), swatch = make('span', 'nw-paper-swatch'), name = make('span', 'nw-paper-option-name', paperNames[id]);
        label.dataset.paper = id;
        radio.type = 'radio';
        radio.name = 'nw-paper-style';
        radio.value = id;
        radio.dataset.paper = id;
        swatch.dataset.paper = id;
        swatch.setAttribute('aria-hidden', 'true');
        label.append(radio, swatch, name);
        menu.append(label);
        radios.set(id, radio);
        label.addEventListener('click', e => {
            // Label backgrounds and thumbnail spans are as actionable as the native
            // radio. Do not wait for label forwarding after the popover has closed.
            if (e.target !== radio)
                e.preventDefault();
            setPaper(id, true);
            closePaper(true);
        });
    }
    paperLabel.append(paperToggle, menu, paperChoice);
    function closePaper(refocus = false) {
        if (menu.hidden)
            return;
        menu.hidden = true;
        paperLabel.dataset.open = 'false';
        paperToggle.setAttribute('aria-expanded', 'false');
        if (refocus)
            paperToggle.focus({ preventScroll: true });
    }
    function focusPaper(id) {
        const radio = radios.get(id);
        if (!radio)
            return;
        radio.focus({ preventScroll: true });
        // Scroll only the bounded chooser, never the editor or page underneath.
        const option = radio.parentElement.getBoundingClientRect(), box = menu.getBoundingClientRect();
        const top = box.top + menu.clientTop, bottom = top + menu.clientHeight;
        if (option.top < top)
            menu.scrollTop += option.top - top;
        else if (option.bottom > bottom)
            menu.scrollTop += option.bottom - bottom;
    }
    function openPaper() {
        menu.hidden = false;
        paperLabel.dataset.open = 'true';
        paperToggle.setAttribute('aria-expanded', 'true');
        focusPaper(paper);
    }
    paperToggle.addEventListener('click', () => menu.hidden ? openPaper() : closePaper(true));
    paperToggle.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && menu.hidden) {
        e.preventDefault();
        openPaper();
    } });
    paperLabel.addEventListener('keydown', e => {
        if (menu.hidden || e.isComposing)
            return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            closePaper(true);
            return;
        }
        if (e.key === 'Tab') {
            requestAnimationFrame(() => { if (!menu.contains(document.activeElement))
                closePaper(); });
            return;
        }
        const target = e.target;
        if (!(target instanceof HTMLInputElement) || !menu.contains(target))
            return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            setPaper(target.value, true);
            closePaper(true);
            return;
        }
        const i = paperKinds.indexOf(target.value), n = paperKinds.length;
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : ['ArrowRight', 'ArrowDown'].includes(e.key) ? (i + 1) % n : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? (i + n - 1) % n : -1;
        if (next < 0)
            return;
        e.preventDefault();
        e.stopPropagation();
        const id = paperKinds[next];
        setPaper(id, true);
        focusPaper(id);
    });
    document.addEventListener('pointerdown', e => { if (!menu.hidden && e.target instanceof Node && !paperLabel.contains(e.target))
        closePaper(); });
    // Tab and outside pointerdown own dismissal. A label press can briefly focus
    // the surrounding dialog before its click; focusout dismissal would swallow it.
    const outlineToggle = button('Outline');
    outlineToggle.id = 'nw-outline-toggle';
    outlineToggle.dataset.tool = 'outline';
    mark(outlineToggle, 'outline');
    const printButton = dialog.querySelector('#drawer-print-text');
    if (printButton)
        mark(printButton, 'print');
    const more = dialog.querySelector('.nw-note-more');
    if (more) {
        const disclosure = more.querySelector('summary');
        if (disclosure) {
            mark(disclosure, 'more');
            disclosure.title = 'More note actions';
        }
        for (const [id, icon] of [['drawer-download-text', 'download'], ['drawer-copy-text', 'copy'], ['drawer-clear-text', 'clear']]) {
            const item = more.querySelector('#' + id);
            if (item)
                mark(item, icon);
        }
        document.addEventListener('pointerdown', e => { if (more.open && e.target instanceof Node && !more.contains(e.target))
            more.open = false; });
        more.addEventListener('focusout', () => requestAnimationFrame(() => { if (more.open && !more.contains(document.activeElement))
            more.open = false; }));
        more.addEventListener('click', e => { if (e.target instanceof Element && e.target.closest('button')) {
            const returnToMore = more.contains(document.activeElement);
            more.open = false;
            if (returnToMore)
                disclosure?.focus({ preventScroll: true });
        } });
    }
    const workspace = make('div', 'nw-compose-workspace');
    const drawer = make('aside', 'nw-compose-drawer');
    drawer.id = 'nw-compose-drawer';
    drawer.hidden = true;
    drawer.setAttribute('aria-labelledby', 'nw-compose-title');
    const sidehead = make('div', 'nw-compose-sidehead'), title = make('h4', '', 'Outline');
    title.id = 'nw-compose-title';
    title.tabIndex = -1;
    const close = button('Close', 'nw-compose-close', 'Close outline');
    sidehead.append(title, close);
    const note = make('p', 'nw-compose-notice');
    note.setAttribute('role', 'status');
    const say = (message) => { note.textContent = message; };
    const outline = make('section', 'nw-compose-panel');
    outline.dataset.panel = 'outline';
    outline.setAttribute('aria-label', 'Outline');
    const ink = make('section', 'nw-entry-ink');
    ink.id = 'nw-entry-ink';
    ink.dataset.panel = 'sketch';
    ink.setAttribute('aria-label', 'Handwritten response');
    ink.hidden = true;
    textarea.after(ink);
    let activeId = 0, theme = 0, mode = 'type', paper = 'plain';
    const modes = new Map(), papers = new Map();
    const catalog = window.WRITING_PROMPTS_DATA;
    const byNumber = new Map();
    catalog?.categories.forEach(cat => cat.prompts.forEach(prompt => byNumber.set(prompt.num, cat.id)));
    const support = () => {
        const overrides = lexicon.promptOverrides;
        return overrides?.[activeId] ?? lexicon.promptSupport[theme] ?? { phrases: [], outline: [] };
    };
    const setOutline = (on, focus = false) => {
        drawer.hidden = !on;
        outline.hidden = !on;
        workspace.dataset.tool = on ? 'outline' : 'none';
        outlineToggle.setAttribute('aria-expanded', String(on));
        outlineToggle.setAttribute('aria-pressed', String(on));
        if (focus)
            (on ? title : outlineToggle).focus({ preventScroll: true });
    };
    outlineToggle.setAttribute('aria-controls', drawer.id);
    outlineToggle.addEventListener('click', () => setOutline(drawer.hidden, true));
    close.addEventListener('click', () => setOutline(false, true));
    const roman = editor.querySelector('#nw-roman-host');
    const symbols = editor.querySelector('.drawer-symbols');
    const symbolSummary = symbols?.querySelector('summary');
    const hint = make('small', 'nw-symbol-reference-label', 'Reference');
    hint.hidden = true;
    hint.setAttribute('aria-hidden', 'true');
    if (symbolSummary)
        symbolSummary.append(' ', hint);
    const symbolOriginal = new WeakMap();
    function syncSymbols() {
        if (!symbols)
            return;
        const focus = dialog.dataset.writingFocus === 'true', ref = focus && mode === 'ink';
        symbols.hidden = mode === 'ink' && !focus;
        symbols.dataset.symbolMode = ref ? 'reference' : 'insert';
        hint.hidden = !ref;
        if (ref) {
            symbolSummary?.setAttribute('aria-label', 'Devanagari symbols, handwriting reference');
        }
        else
            symbolSummary?.removeAttribute('aria-label');
        for (const key of symbols.querySelectorAll('button[data-char]')) {
            if (ref) {
                if (!symbolOriginal.has(key))
                    symbolOriginal.set(key, { disabled: key.disabled, label: key.getAttribute('aria-label') });
                key.disabled = true;
                key.setAttribute('aria-label', key.title || key.textContent || 'Symbol');
            }
            else {
                const old = symbolOriginal.get(key);
                if (!old)
                    continue;
                key.disabled = old.disabled;
                if (old.label === null)
                    key.removeAttribute('aria-label');
                else
                    key.setAttribute('aria-label', old.label);
                symbolOriginal.delete(key);
            }
        }
    }
    new MutationObserver(() => {
        if (dialog.dataset.writingFocus === 'true')
            closePaper();
        syncSymbols(); // Focus is purely presentation: no reload of answer, ink or plan.
    }).observe(dialog, { attributes: true, attributeFilter: ['data-writing-focus'] });
    const setMode = (next, remember = false) => {
        mode = next;
        modeGroup.dataset.mode = next;
        if (activeId && remember)
            modes.set(activeId, next);
        workspace.dataset.entryMode = editor.dataset.entryMode = next;
        typed.setAttribute('aria-pressed', String(next === 'type'));
        hand.setAttribute('aria-pressed', String(next === 'ink'));
        textarea.hidden = next !== 'type';
        ink.hidden = next !== 'ink';
        if (roman)
            roman.hidden = next === 'ink';
        for (const el of editor.querySelectorAll('#nw-roman-host,#drawer-word-count,.drawer-writing-heading>label'))
            el.hidden = next === 'ink';
        syncSymbols();
        if (next === 'ink')
            updateSketch();
    };
    typed.addEventListener('click', () => setMode('type', true));
    hand.addEventListener('click', () => setMode('ink', true));
    drawer.append(sidehead, outline);
    toolbar.append(modeGroup, paperLabel);
    if (roman)
        toolbar.append(roman);
    toolbar.append(outlineToggle);
    workspace.append(editor, drawer);
    body.append(toolbar, workspace, note);
    // The paper is presentation, not an answer. Merely switching it never creates a draft.
    const stampedPaper = new Set();
    function rememberPaper(force = false) {
        if (!activeId || (!force && stampedPaper.has(activeId)))
            return;
        papers.set(activeId, paper);
        try {
            localStorage.setItem(prefix + 'paper:' + activeId, paper);
            stampedPaper.add(activeId);
        }
        catch { /* keep it for this session */ }
    }
    function setPaper(next, persist = false) {
        paper = next;
        paperChoice.value = next;
        editor.dataset.paper = sheet.dataset.paper = next;
        triggerValue.textContent = paperNames[next];
        triggerSwatch.dataset.paper = next;
        paperToggle.setAttribute('aria-label', 'Paper: ' + paperNames[next]);
        for (const [id, radio] of radios) {
            radio.checked = id === next;
            radio.tabIndex = id === next ? 0 : -1;
            radio.parentElement.dataset.selected = String(id === next);
        }
        if (persist)
            rememberPaper(true);
    }
    // Mark the current default only when work first exists. A new Freeform response
    // must not turn into legacy Lined on reload just because it now contains text.
    textarea.addEventListener('input', () => { if (textarea.value.trim())
        rememberPaper(); });
    paperChoice.addEventListener('change', () => { if (paperKinds.includes(paperChoice.value))
        setPaper(paperChoice.value, true); });
    // Planning scaffolds are prompts to think with, never sample answers to paste.
    const selectLabel = make('label', '', 'Starting point');
    selectLabel.htmlFor = 'nw-compose-template';
    const select = make('select', 'nw-compose-template');
    select.id = selectLabel.htmlFor;
    Object.entries(outlines).forEach(([value, { title }]) => { const option = make('option', '', title); option.value = value; select.append(option); });
    const list = make('ol', 'nw-compose-outline');
    const notesLabel = make('label', '', 'My plan');
    notesLabel.htmlFor = 'nw-compose-plan';
    const plan = make('textarea', 'nw-compose-plan');
    plan.id = notesLabel.htmlFor;
    plan.rows = 4;
    plan.placeholder = 'A few thoughts, in any language…';
    const planHint = make('small', 'nw-compose-hint', 'Private notes for this prompt. Not part of your response.');
    outline.append(selectLabel, select, list, notesLabel, plan, planHint);
    const plans = new Map(), dirtyPlans = new Set(), blockedPlans = new Set();
    function loadPlan(id) {
        let value = plans.get(id);
        if (!value) {
            try {
                const raw = localStorage.getItem(prefix + 'plan:' + id);
                const obj = raw ? JSON.parse(raw) : null;
                if (obj && (!Object.hasOwn(outlines, obj.template) || typeof obj.notes !== 'string'))
                    throw Error();
                value = obj || { template: 'own', notes: '' };
            }
            catch {
                value = { template: 'own', notes: '' };
                blockedPlans.add(id);
            }
            plans.set(id, value);
        }
        select.value = value.template;
        plan.value = value.notes;
        drawOutline();
    }
    function drawOutline() {
        const steps = select.value === 'theme' ? support().outline : outlines[select.value]?.steps || [];
        list.replaceChildren(...steps.map(text => make('li', '', text)));
        list.hidden = !steps.length;
    }
    function shelf(kind, stored) {
        window.dispatchEvent(new CustomEvent('nepali:writing-side-saved', { detail: { num: activeId, kind, stored } }));
    }
    function savePlan() {
        if (!activeId)
            return;
        const v = { template: select.value, notes: plan.value };
        plans.set(activeId, v);
        if (v.notes.trim() || v.template !== 'own')
            rememberPaper();
        try {
            if (blockedPlans.has(activeId))
                throw Error();
            if (!v.notes.trim() && v.template === 'own')
                localStorage.removeItem(prefix + 'plan:' + activeId);
            else
                localStorage.setItem(prefix + 'plan:' + activeId, JSON.stringify(v));
            shelf('plan', !!v.notes.trim() || v.template !== 'own');
            dirtyPlans.delete(activeId);
            if (note.textContent)
                say('');
        }
        catch {
            dirtyPlans.add(activeId);
            say('Plan is available for this session only. Copy it before leaving.');
        }
        window.dispatchEvent(new CustomEvent('nepali:writing-plan-health', { detail: { num: activeId, available: !dirtyPlans.has(activeId) } }));
    }
    select.addEventListener('change', () => { drawOutline(); savePlan(); });
    plan.addEventListener('input', savePlan);
    const legacy = make('div', 'nw-legacy-ink');
    legacy.hidden = true;
    const legacyText = make('span', '', 'Private planning sketch. Not included in your response.');
    const adopt = button('Include in response');
    adopt.id = 'nw-adopt-legacy-ink';
    legacy.append(legacyText, adopt);
    const sheet = make('div', 'nw-compose-paper'), canvas = make('canvas');
    canvas.id = 'nw-entry-canvas';
    canvas.setAttribute('aria-label', 'Handwrite your response with a pen, mouse, or finger. Choose Type for keyboard input.');
    // Insets/ratio must match historical saved normalized coordinates on every device.
    sheet.style.position = 'relative';
    sheet.style.aspectRatio = '4 / 3';
    sheet.style.width = '100%';
    sheet.style.maxWidth = 'none';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    sheet.append(canvas);
    const controls = make('div', 'nw-compose-actions nw-entry-ink-actions');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Handwriting tools');
    const undo = button('Undo'), redo = button('Redo'), clear = button('Clear'), image = button('Download PNG');
    clear.setAttribute('aria-label', 'Clear handwriting; undo is available');
    mark(undo, 'undo');
    mark(redo, 'redo');
    mark(clear, 'clear');
    mark(image, 'download');
    controls.append(undo, redo, clear, image);
    ink.append(legacy, sheet, controls);
    // Pre-existing drawings were private planning sketches. They remain intact and
    // are never implicitly exported as an answer simply because their UI has moved.
    const privateInk = new Set();
    adopt.addEventListener('click', () => {
        if (!activeId)
            return;
        privateInk.delete(activeId);
        try {
            localStorage.setItem(prefix + 'response-ink:' + activeId, '1');
        }
        catch {
            say('Included for this session only.');
        }
        updateSketch();
    });
    let pad = null;
    const sketches = new Map(), unsaved = new Set(), blockedInk = new Set();
    const inkNotBackedUp = new Set();
    function signalInk(hasInk, edited) {
        window.dispatchEvent(new CustomEvent('nepali:writing-sketch-draft', { detail: { num: activeId, hasInk, edited, available: !inkNotBackedUp.has(activeId) } }));
    }
    function openInk(id) {
        if (!sketches.has(id)) {
            try {
                const backup = localStorage.getItem(prefix + 'sketch-draft:' + id);
                const raw = backup ?? localStorage.getItem(prefix + 'sketch:' + id);
                const data = raw ? JSON.parse(raw) : [];
                if (backup !== null)
                    unsaved.add(id);
                if (!Array.isArray(data) || data.some(s => !s || !Array.isArray(s.points) || s.points.some((p) => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))))
                    throw Error();
                sketches.set(id, data);
                if (data.some(s => s.points?.length) && localStorage.getItem(prefix + 'response-ink:' + id) !== '1')
                    privateInk.add(id);
            }
            catch {
                blockedInk.add(id);
                sketches.set(id, []);
            }
        }
        pad?.setStrokes(sketches.get(id));
        updateSketch();
    }
    function updateSketch() {
        legacy.hidden = !privateInk.has(activeId) || !sketches.get(activeId)?.length;
        if (!pad && !ink.hidden) {
            try {
                pad = new InkPad(canvas, { viewBox: [0, 0, 4, 3], onChange: strokes => {
                        if (!activeId)
                            return;
                        sketches.set(activeId, strokes);
                        unsaved.add(activeId);
                        if (strokes.length)
                            rememberPaper();
                        try {
                            if (blockedInk.has(activeId))
                                throw Error();
                            if (strokes.length || localStorage.getItem(prefix + 'sketch:' + activeId))
                                localStorage.setItem(prefix + 'sketch-draft:' + activeId, JSON.stringify(compact(strokes)));
                            else
                                localStorage.removeItem(prefix + 'sketch-draft:' + activeId);
                            if (strokes.length && !privateInk.has(activeId))
                                localStorage.setItem(prefix + 'response-ink:' + activeId, '1');
                            inkNotBackedUp.delete(activeId);
                        }
                        catch {
                            inkNotBackedUp.add(activeId);
                        }
                        signalInk(!!strokes.length, true);
                        updateSketch();
                    } });
                pad.setStrokes(sketches.get(activeId) || []);
            }
            catch {
                say('Drawing is unavailable in this browser. Choose Type to write a response.');
            }
        }
        undo.disabled = !pad?.canUndo;
        redo.disabled = !pad?.canRedo;
        clear.disabled = image.disabled = !pad || pad.isEmpty;
        if (!ink.hidden && pad) {
            if (blockedInk.has(activeId))
                say('Saved sketch could not be opened. Download new work as PNG.');
            else if (inkNotBackedUp.has(activeId))
                say('Sketch is only in this tab. Download a PNG before leaving.');
            else if (unsaved.has(activeId))
                say('Sketch draft kept in this browser.');
        }
    }
    undo.addEventListener('click', () => pad?.undo());
    redo.addEventListener('click', () => pad?.redo());
    clear.addEventListener('click', () => pad?.clear());
    function saveInk() {
        if (!activeId || blockedInk.has(activeId))
            return false;
        if (!unsaved.has(activeId))
            return true;
        try {
            const strokes = sketches.get(activeId) || [];
            if (strokes.length)
                localStorage.setItem(prefix + 'sketch:' + activeId, JSON.stringify(compact(strokes)));
            else
                localStorage.removeItem(prefix + 'sketch:' + activeId);
            localStorage.removeItem(prefix + 'sketch-draft:' + activeId);
            inkNotBackedUp.delete(activeId);
            unsaved.delete(activeId);
            shelf('sketch', !!strokes.length);
            signalInk(false, false);
            updateSketch();
            say(strokes.length ? 'Sketch saved with this note.' : 'Saved sketch removed.');
            return true;
        }
        catch {
            say('Sketch could not be saved. Download a PNG before leaving.');
            return false;
        }
    }
    window.addEventListener('nepali:writing-commit-tools', event => {
        const result = event.detail;
        if (!activeId)
            return;
        if (dirtyPlans.has(activeId))
            savePlan();
        if (dirtyPlans.has(activeId) || (unsaved.has(activeId) && !saveInk()))
            result.ok = false;
    });
    image.addEventListener('click', () => {
        if (!pad || pad.isEmpty)
            return;
        const id = activeId;
        const png = make('canvas');
        png.width = canvas.width;
        png.height = canvas.height;
        const ctx = png.getContext('2d');
        if (!ctx)
            return;
        ctx.fillStyle = '#fffefb';
        ctx.fillRect(0, 0, png.width, png.height);
        // Match the visible page when exporting ink: guides are CSS on screen and
        // would otherwise disappear from a PNG of the transparent canvas alone.
        const scale = png.width / Math.max(1, canvas.getBoundingClientRect().width), w = png.width, h = png.height;
        const line = (x, y, ex, ey, color = '#dce0da', dash = []) => {
            ctx.strokeStyle = color;
            ctx.lineWidth = scale;
            ctx.setLineDash(dash);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        };
        const dot = (x, y, rad) => { ctx.moveTo(x + rad, y); ctx.arc(x, y, rad, 0, Math.PI * 2); };
        if (paper === 'practice') {
            const step = h / 6;
            for (let row = 0; row < 6; row++) {
                const y = row * step;
                line(0, y + step * .18, w, y + step * .18, '#cad3cd');
                line(0, y + step * .48, w, y + step * .48, '#d5dcd6', [step * .06, step * .04]);
                line(0, y + step * .78, w, y + step * .78, '#bac7bf');
            }
        }
        else if (paper === 'dot-grid' || paper === 'dotted') {
            const step = paper === 'dot-grid' ? h / 16 : h / 8, xstep = paper === 'dot-grid' ? step : h / 64;
            ctx.fillStyle = '#b6c2bb';
            ctx.beginPath();
            for (let y = paper === 'dot-grid' ? step / 2 : step - scale / 2; y < h; y += step)
                for (let x = xstep / 2; x < w; x += xstep)
                    dot(x, y, scale);
            ctx.fill();
        }
        else if (paper !== 'plain') {
            const step = h / (paper === 'wide-ruled' || paper === 'wide-grid' ? 5 : 8);
            for (let y = step - scale / 2; y < h; y += step)
                line(0, y, w, y);
            if (paper === 'grid' || paper === 'wide-grid')
                for (let x = step - scale / 2; x < w; x += step)
                    line(x, 0, x, h);
        }
        ctx.drawImage(canvas, 0, 0);
        png.toBlob(blob => { if (blob)
            download(blob, 'nepali-prompt-' + id + '-sketch.png');
        else
            say('This sketch could not be exported.'); }, 'image/png');
    });
    // Synchronous snapshot for the selected prompt only; no access to other notes,
    // private planning drawings, outlines or private browser storage for printing.
    window.addEventListener('nepali:writing-entry-snapshot', event => {
        const data = event.detail;
        if (!dialog.open || !activeId || !data || data.num !== activeId)
            return;
        const old = privateInk.has(activeId) && !!sketches.get(activeId)?.length;
        data.result = { mode, paper, viewBox: [0, 0, 4, 3], text: textarea.value, hasLegacySketch: old,
            strokes: old ? [] : compact(sketches.get(activeId) || []) };
    });
    function sync() {
        if (!dialog.open) {
            closePaper();
            activeId = 0;
            setOutline(false);
            setMode('type');
            return;
        }
        const id = Number(number.textContent?.match(/\d+/)?.[0]);
        if (!id || id === activeId || !byNumber.has(id))
            return;
        closePaper();
        activeId = id;
        theme = byNumber.get(id);
        setOutline(false);
        setMode('type');
        say('');
        loadPlan(id);
        openInk(id);
        let page = papers.get(id);
        if (!page) {
            const old = !!(textarea.value.trim() || sketches.get(id)?.length || plans.get(id)?.notes.trim() || select.value !== 'own');
            page = old ? 'ruled' : 'plain';
            try {
                const v = localStorage.getItem(prefix + 'paper:' + id);
                if (v && paperKinds.includes(v)) {
                    page = v;
                    stampedPaper.add(id);
                }
            }
            catch { /* use the restored work to choose a compatible default */ }
            papers.set(id, page);
        }
        setPaper(page);
        const prior = modes.get(id);
        setMode(prior || (!textarea.value.trim() && sketches.get(id)?.length ? 'ink' : 'type'));
    }
    window.addEventListener('nepali:writing-open-tool', event => {
        const detail = event.detail;
        if (!detail || !['outline', 'sketch'].includes(detail.panel))
            return;
        sync();
        if (!dialog.open || detail.num !== activeId)
            return;
        if (detail.panel === 'outline')
            setOutline(true);
        else
            setMode('ink');
    });
    window.addEventListener('nepali:writing-prompt-open', sync);
    const watch = new MutationObserver(sync);
    watch.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    watch.observe(number, { childList: true, characterData: true, subtree: true });
    window.addEventListener('beforeunload', e => { if (inkNotBackedUp.size || dirtyPlans.size) {
        e.preventDefault();
        e.returnValue = '';
    } });
    setOutline(false);
    setPaper('plain');
    setMode('type');
    sync();
    if (dialog.open && activeId && !textarea.value.trim() && !sketches.get(activeId)?.length && (plans.get(activeId)?.notes.trim() || select.value !== 'own'))
        setOutline(true);
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', mount, { once: true });
else
    mount();

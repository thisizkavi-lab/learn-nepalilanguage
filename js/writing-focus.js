/** Distraction-free view of the existing note. The editor, canvas, undo
 * buffers, paper, outline, and autosave are never copied or recreated. */
function mountWritingFocus() {
    const dialog = document.querySelector('#prompt-drawer-modal');
    const section = document.querySelector('#section-prompts');
    const toolbar = dialog?.querySelector('.nw-compose-toolbar');
    const content = dialog?.querySelector('.prompt-drawer-content');
    const question = document.querySelector('#nw-question-details');
    const symbols = dialog?.querySelector('.drawer-symbols');
    const response = document.querySelector('#drawer-textarea');
    if (!dialog || !section || !toolbar || !content || !question || !symbols || !response || document.getElementById('nw-focus-toggle'))
        return;
    const editor = symbols.closest('.nw-compose-editor');
    if (!editor)
        return;
    // The real disclosure travels, not a second keyboard. The marker restores its
    // original place even when a note changes while Focus is open.
    const home = document.createComment('symbols home');
    symbols.before(home);
    const rail = document.createElement('aside');
    rail.id = 'nw-focus-symbols-rail';
    rail.setAttribute('aria-label', 'Writing symbols');
    const summary = symbols.querySelector('summary');
    // Original editorial marks: a manuscript line framed for study, a real
    // chandrabindu over a dotted carrier, and the return stroke out of a frame.
    const ns = 'http://www.w3.org/2000/svg';
    function mark(kind) {
        const root = document.createElementNS(ns, 'svg');
        root.setAttribute('viewBox', '0 0 24 24');
        root.setAttribute('aria-hidden', 'true');
        root.setAttribute('focusable', 'false');
        root.classList.add('nw-focus-mark', 'nw-focus-mark-' + kind);
        const part = (name, attrs) => { const n = document.createElementNS(ns, name); for (const [k, v] of Object.entries(attrs))
            n.setAttribute(k, v); root.append(n); };
        root.setAttribute('fill', 'none');
        root.setAttribute('stroke', 'currentColor');
        root.setAttribute('stroke-width', '1.65');
        root.setAttribute('stroke-linecap', 'round');
        root.setAttribute('stroke-linejoin', 'round');
        if (kind === 'symbol') {
            part('circle', { cx: '12', cy: '16.1', r: '5.7', 'stroke-dasharray': '1.05 3.1', 'stroke-width': '1.5' });
            part('path', { d: 'M6.7 4.4c2.25 4.1 8.35 4.1 10.6 0', 'stroke-width': '1.8' });
            part('circle', { cx: '12', cy: '3.05', r: '1.16', fill: 'currentColor', stroke: 'none' });
        }
        else if (kind === 'focus') {
            part('path', { d: 'M8.4 3.8H5.8a2 2 0 0 0-2 2v3.1m11.8 11.3h2.6a2 2 0 0 0 2-2v-3.1' });
            part('path', { d: 'M7.1 11.4c1.35-2.15 2.3-2.1 2.6-.8.28 1.23.64 2.04 1.75.54l.75-.99c.72-.93 1.27-.66 1.55.12l.25.72c.26.72.84.84 1.45.26l1.5-1.36M7 15.5h9.7', 'stroke-width': '1.45' });
        }
        else {
            part('path', { d: 'M14.8 4.8h3.1a1.7 1.7 0 0 1 1.7 1.7v9a1.7 1.7 0 0 1-1.7 1.7h-3.1M4.1 11.1h10.6M8 7.3l-4 3.8 4 3.8' });
        }
        return root;
    }
    const badge = document.createElement('span');
    badge.className = 'nw-focus-symbol-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.append(mark('symbol'));
    const label = document.createElement('span');
    label.className = 'nw-focus-symbol-label';
    label.setAttribute('aria-hidden', 'true');
    label.textContent = 'Symbols';
    const panel = document.getElementById('devanagari-helpers');
    if (panel)
        summary.setAttribute('aria-controls', panel.id);
    const phone = matchMedia('(max-width:959px)');
    function putSymbolsBesidePaper() { editor.append(rail); rail.append(symbols); summary.append(badge, label); }
    function restoreSymbols() { badge.remove(); label.remove(); home.after(symbols); rail.remove(); }
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.id = 'nw-focus-toggle';
    trigger.className = 'nw-focus-trigger';
    trigger.textContent = 'Focus';
    trigger.setAttribute('aria-label', 'Enter focus mode');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.prepend(mark('focus'));
    toolbar.append(trigger);
    const bar = document.createElement('div');
    bar.className = 'nw-focus-bar';
    bar.hidden = true;
    const title = document.createElement('span');
    title.className = 'nw-focus-mode-label';
    title.textContent = 'Focus mode';
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.id = 'nw-focus-exit';
    exit.textContent = 'Exit focus';
    title.prepend(mark('focus'));
    exit.prepend(mark('return'));
    const esc = document.createElement('kbd');
    esc.className = 'nw-focus-keycap';
    esc.textContent = 'esc';
    esc.setAttribute('aria-hidden', 'true');
    exit.append(esc);
    exit.setAttribute('aria-label', 'Exit focus');
    exit.setAttribute('aria-keyshortcuts', 'Escape');
    const saveWarning = document.createElement('span');
    saveWarning.id = 'nw-focus-save-warning';
    saveWarning.setAttribute('role', 'status');
    saveWarning.hidden = true;
    bar.append(title, saveWarning, exit);
    content.prepend(bar);
    const saveStatus = document.getElementById('drawer-save-status'), composeNotice = dialog.querySelector('.nw-compose-notice');
    function syncStatus() {
        const error = saveStatus?.dataset.state === 'error';
        saveWarning.hidden = !error;
        saveWarning.textContent = error ? (saveStatus?.textContent || 'Your draft could not be saved.') : '';
        if (composeNotice)
            composeNotice.dataset.focusQuiet = String(/^(?:Sketch draft kept in this browser\.|Sketch saved with this note\.|Saved sketch removed\.|)$/u.test(composeNotice.textContent || ''));
    }
    const noticeObserver = new MutationObserver(syncStatus);
    if (saveStatus)
        noticeObserver.observe(saveStatus, { attributes: true, attributeFilter: ['data-state'], childList: true, characterData: true, subtree: true });
    if (composeNotice)
        noticeObserver.observe(composeNotice, { childList: true, characterData: true, subtree: true });
    syncStatus();
    let active = false, scrollY = 0, scrollX = 0, originalQuestion = false, originalSymbols = false, previousAria = null, noteKey = '';
    let previousTrigger = null, originalDialogTop = 0;
    const inertStates = new Map();
    // Handwriting reference keys are intentionally disabled. One named tab stop
    // on their scroll pane makes lower rows reachable without adding 36 actions.
    const priorRegion = panel ? ['tabindex', 'role', 'aria-label'].map(a => [a, panel.getAttribute(a)]) : [];
    function syncReferenceRegion() {
        if (!panel)
            return;
        if (active && symbols.dataset.symbolMode === 'reference') {
            panel.tabIndex = 0;
            panel.setAttribute('role', 'region');
            panel.setAttribute('aria-label', 'Devanagari symbols reference');
        }
        else
            for (const [name, value] of priorRegion) {
                if (value === null)
                    panel.removeAttribute(name);
                else
                    panel.setAttribute(name, value);
            }
    }
    new MutationObserver(syncReferenceRegion).observe(symbols, { attributes: true, attributeFilter: ['data-symbol-mode'] });
    // Chromium can retain the former textarea as its keyboard-scroll target on repeat entry.
    if (panel)
        panel.addEventListener('keydown', e => {
            if (!active || !symbols.open || symbols.dataset.symbolMode !== 'reference' || e.target !== panel || e.isComposing || e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)
                return;
            const page = Math.max(40, panel.clientHeight - 28), y = panel.scrollTop;
            const move = { ArrowUp: y - 40, ArrowDown: y + 40, PageUp: y - page, PageDown: y + page, Home: 0, End: panel.scrollHeight };
            if (!Object.hasOwn(move, e.key))
                return;
            e.preventDefault();
            panel.scrollTop = move[e.key];
        });
    // Arrow keys navigate actual insertion keys without stealing plain Tab,
    // assistive technology chords, or the caret in the learner's response.
    if (panel)
        panel.addEventListener('keydown', e => {
            if (!active || !symbols.open || symbols.dataset.symbolMode === 'reference' || e.isComposing || e.keyCode === 229 || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)
                return;
            const here = e.target instanceof HTMLButtonElement ? e.target : null, grid = here?.closest('.nw-symbol-buttons');
            if (!here?.dataset.char || !grid)
                return;
            const groups = Array.from(panel.querySelectorAll('.nw-symbol-buttons')), g = groups.indexOf(grid);
            const keys = (box) => Array.from(box.querySelectorAll('button[data-char]:not([disabled])'));
            const local = keys(grid), all = groups.flatMap(keys), i = local.indexOf(here), j = all.indexOf(here);
            const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').length), col = i % cols;
            let target;
            if (e.key === 'ArrowLeft')
                target = all[Math.max(0, j - 1)];
            else if (e.key === 'ArrowRight')
                target = all[Math.min(all.length - 1, j + 1)];
            else if (e.key === 'Home')
                target = all[0];
            else if (e.key === 'End')
                target = all.at(-1);
            else if (e.key === 'ArrowDown')
                target = local[i + cols] || (groups[g + 1] && keys(groups[g + 1])[Math.min(col, keys(groups[g + 1]).length - 1)]) || local.at(-1);
            else if (e.key === 'ArrowUp') {
                const prior = g ? keys(groups[g - 1]) : [];
                target = local[i - cols] || (prior.length ? prior[Math.min(prior.length - 1, Math.floor((prior.length - 1) / cols) * cols + col)] : local[0]);
            }
            else
                return;
            if (!target)
                return;
            e.preventDefault();
            target.focus({ preventScroll: true });
            const b = target.getBoundingClientRect(), p = panel.getBoundingClientRect();
            if (b.top < p.top + 3)
                panel.scrollTop += b.top - p.top - 3;
            else if (b.bottom > p.bottom - 3)
                panel.scrollTop += b.bottom - p.bottom + 3;
        });
    let fitFrame = 0;
    function fitSymbols() {
        fitFrame = 0;
        if (!active || !symbols.open)
            return;
        const box = dialog.getBoundingClientRect(), tab = summary.getBoundingClientRect(), v = window.visualViewport;
        const visibleBottom = Math.min(box.bottom, (v?.offsetTop || 0) + (v?.height || innerHeight)) - 9;
        const visibleTop = Math.max(box.top, bar.getBoundingClientRect().bottom, v?.offsetTop || 0) + 9;
        const below = visibleBottom - tab.bottom - 5, above = tab.top - 5 - visibleTop;
        // Prefer a legible, taller drawer above the tool on a short keyboard viewport.
        const preferred = phone.matches ? Math.min(260, Math.max(160, (v?.height || innerHeight) * .38)) : 165;
        const up = below < preferred && above > below + 16;
        rail.dataset.placement = up ? 'above' : 'below';
        const size = Math.max(36, Math.floor(up ? above : below)) + 'px';
        if (rail.style.getPropertyValue('--nw-symbols-room') !== size)
            rail.style.setProperty('--nw-symbols-room', size);
    }
    function scheduleFit() { if (active && symbols.open && !fitFrame)
        fitFrame = requestAnimationFrame(fitSymbols); }
    symbols.addEventListener('toggle', () => { if (symbols.open) {
        fitSymbols();
        scheduleFit();
    } });
    dialog.addEventListener('scroll', () => { if (!active)
        return; bar.toggleAttribute('data-scrolled', dialog.scrollTop > 4); scheduleFit(); }, { passive: true });
    if (typeof ResizeObserver !== 'undefined')
        new ResizeObserver(scheduleFit).observe(dialog);
    function printOpen() { return !!document.querySelector('#nw-prompt-print-options[open]'); }
    function setViewport() {
        if (!active)
            return;
        const vv = window.visualViewport;
        // A touch keyboard can shrink the visible viewport without changing layout.
        // Unlike a body position hack this also leaves browser printing intact.
        dialog.style.setProperty('--nw-focus-viewport-height', (vv?.height || window.innerHeight) + 'px');
        dialog.style.setProperty('--nw-focus-viewport-width', (vv?.width || window.innerWidth) + 'px');
        dialog.style.setProperty('--nw-focus-viewport-left', (vv?.offsetLeft || 0) + 'px');
        dialog.style.setProperty('--nw-focus-viewport-top', (vv?.offsetTop || 0) + 'px');
        scheduleFit();
    }
    function disableOutside() {
        let child = dialog;
        while (child.parentElement) {
            const parent = child.parentElement;
            for (const sibling of Array.from(parent.children)) {
                if (sibling === child || !(sibling instanceof HTMLElement) || sibling.matches('script,style,link,template'))
                    continue;
                if (!inertStates.has(sibling))
                    inertStates.set(sibling, sibling.inert);
                sibling.inert = true;
            }
            if (parent === document.body)
                break;
            child = parent;
        }
    }
    function enableOutside() { for (const [el, was] of inertStates)
        el.inert = was; inertStates.clear(); }
    function eligible(el) {
        const closed = el.closest('details:not([open])');
        if (closed && el !== closed.querySelector(':scope > summary'))
            return false;
        return !el.matches(':disabled') && !el.closest('[hidden],[inert]') && el.tabIndex >= 0 &&
            el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    }
    function stops() {
        // Stable visual groups: sticky Exit never changes its place in the cycle
        // when the user scrolls an expanded symbols panel on a small phone.
        const group = (el) => el.closest('.nw-focus-bar') ? 0 : el.closest('.drawer-header') ? 1 : el.closest('.drawer-symbols') ? 2 : 3;
        return Array.from(dialog.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex],[contenteditable=true]')).filter(eligible).map((el, i) => ({ el, i, g: group(el) })).sort((a, b) => a.g - b.g || a.i - b.i).map(x => x.el);
    }
    function currentKey() { return document.getElementById('drawer-prompt-num')?.textContent?.trim() || ''; }
    function isNote() { return dialog.open && section.dataset.pane === 'editor' && document.body.dataset.writingMode === 'prompts'; }
    function enter() {
        if (active || !isNote())
            return;
        active = true;
        noteKey = currentKey();
        scrollY = window.scrollY;
        scrollX = window.scrollX;
        originalDialogTop = dialog.scrollTop;
        previousTrigger = trigger;
        originalQuestion = question.open;
        originalSymbols = symbols.open;
        previousAria = dialog.getAttribute('aria-modal');
        // Close other open controls without changing their settings.
        dialog.querySelector('.nw-note-more[open]')?.removeAttribute('open');
        const paper = document.getElementById('nw-entry-paper-toggle');
        if (paper?.getAttribute('aria-expanded') === 'true')
            paper.click();
        document.body.dataset.writingFocus = 'true';
        dialog.classList.add('nw-writing-focus');
        dialog.dataset.writingFocus = 'true';
        dialog.setAttribute('aria-modal', 'true');
        bar.hidden = false;
        bar.removeAttribute('data-scrolled');
        syncStatus();
        question.open = true;
        putSymbolsBesidePaper();
        // Keep symbols easy to find but not permanently expanded over the page.
        symbols.open = false;
        disableOutside();
        setViewport();
        dialog.scrollTop = 0;
        exit.focus({ preventScroll: true });
    }
    function leave(restore = true) {
        if (!active)
            return;
        active = false;
        enableOutside();
        delete document.body.dataset.writingFocus;
        dialog.classList.remove('nw-writing-focus');
        delete dialog.dataset.writingFocus;
        for (const part of ['height', 'width', 'top', 'left'])
            dialog.style.removeProperty('--nw-focus-viewport-' + part);
        if (previousAria === null)
            dialog.removeAttribute('aria-modal');
        else
            dialog.setAttribute('aria-modal', previousAria);
        bar.hidden = true;
        syncReferenceRegion();
        restoreSymbols();
        symbols.open = originalSymbols;
        if (restore && isNote() && currentKey() === noteKey) {
            question.open = originalQuestion;
            symbols.open = originalSymbols;
            dialog.scrollTop = originalDialogTop;
            window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
            const destination = previousTrigger?.isConnected && eligible(previousTrigger) ? previousTrigger : trigger;
            destination.focus({ preventScroll: true });
        }
    }
    trigger.addEventListener('click', enter);
    exit.addEventListener('click', () => leave());
    document.addEventListener('keydown', e => {
        if (!active || printOpen())
            return;
        if (e.key === 'Escape') {
            if (e.isComposing || e.keyCode === 229) {
                e.stopImmediatePropagation();
                return;
            }
            e.preventDefault();
            e.stopImmediatePropagation();
            leave();
            return;
        }
        if (e.key !== 'Tab' || e.isComposing)
            return;
        const focusables = stops(), cur = document.activeElement;
        e.preventDefault();
        e.stopPropagation();
        if (!focusables.length) {
            exit.focus({ preventScroll: true });
            return;
        }
        const index = focusables.indexOf(cur);
        const next = index < 0 ? (e.shiftKey ? focusables.length - 1 : 0) : (index + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length;
        focusables[next].focus();
    }, true);
    document.addEventListener('pointerdown', e => {
        if (active && symbols.open && e.target instanceof Node && !rail.contains(e.target))
            symbols.open = false;
    }, true);
    // A narrow drawer is a non-modal popover. Never leave a keyboard user
    // editing behind it; the desktop reference can remain open across inserts.
    dialog.addEventListener('focusin', e => {
        if (active && phone.matches && symbols.open && e.target instanceof Node && !rail.contains(e.target))
            symbols.open = false;
    });
    document.addEventListener('focusin', e => { if (active && !printOpen() && e.target instanceof Node && !dialog.contains(e.target))
        exit.focus({ preventScroll: true }); }, true);
    dialog.addEventListener('cancel', e => { if (active) {
        e.preventDefault();
        leave();
    } });
    const routeCheck = () => { if (active && (!isNote() || currentKey() !== noteKey))
        leave(false); };
    window.addEventListener('nepali:writing-prompt-open', routeCheck);
    window.addEventListener('hashchange', routeCheck);
    const observer = new MutationObserver(routeCheck);
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
    observer.observe(section, { attributes: true, attributeFilter: ['data-pane'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-writing-mode'] });
    window.visualViewport?.addEventListener('resize', setViewport);
    window.visualViewport?.addEventListener('scroll', setViewport);
    window.addEventListener('resize', setViewport);
    window.addEventListener('pagehide', () => leave(false));
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', mountWritingFocus, { once: true });
else
    mountWritingFocus();
export {};

import * as spelling from './writing-transliterate.js';
// The full converter owns spelling and punctuation. The legacy fallback keeps an older
// cached converter usable during a static site update, without sacrificing separators.
const convert = (raw) => {
    const engine = spelling.romanToNepaliText;
    if (engine)
        return engine(raw);
    return raw.replace(/[a-z]+|\|\|?|\.$/gi, run => {
        if (run === '|' || run === '.')
            return '।';
        if (run === '||')
            return '॥';
        const value = spelling.transliterateText(run);
        return /^[\u0900-\u097f]+$/u.test(value) ? value : run;
    });
};
export const previewRomanNepali = (text) => text.split(/(\s+)/u).map(part => !part || /^\s+$/u.test(part) ? part : convert(part)).join('');
const mounted = new WeakSet();
const romanInput = /[\p{Script=Latin}0-9.|]/u;
const segments = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ne', { granularity: 'grapheme' }) : null;
function nativeSelectionFits(text, start, end) {
    // Native editing snaps a partial emoji/akshara selection to a larger cluster.
    // For programmatic UTF-16 selections use the exact range rather than delete surrounding marks.
    if (!segments)
        return true;
    const units = segments.segment(text);
    return [start, end].every(i => i === 0 || i === text.length || units.containing(i)?.index === i);
}
export function mountRomanInput(host, response) {
    if (mounted.has(host) || host.querySelector('#nw-roman-input'))
        return;
    mounted.add(host);
    const box = document.createElement('div');
    box.id = 'nw-roman-input';
    box.className = 'nw-roman-input nw-roman-inline';
    const toggle = document.createElement('button');
    toggle.id = 'nw-roman-toggle';
    toggle.type = 'button';
    toggle.textContent = 'Roman Nepali';
    toggle.setAttribute('aria-controls', response.id);
    toggle.setAttribute('aria-pressed', 'false');
    toggle.title = 'Type Nepali sounds with Latin letters in your response';
    const hint = document.createElement('span');
    hint.id = 'nw-roman-help';
    hint.className = 'nw-roman-hint';
    hint.hidden = true;
    hint.textContent = 'namaste → नमस्ते · period → ।';
    toggle.setAttribute('aria-describedby', hint.id);
    box.append(toggle, hint);
    host.append(box);
    const dialog = response.closest('dialog'), promptNumber = document.getElementById('drawer-prompt-num');
    const context = () => dialog ? (dialog.open ? (promptNumber?.textContent?.trim() || '') : '') : 'standalone';
    const originalCaps = response.getAttribute('autocapitalize'), originalCorrect = response.getAttribute('autocorrect');
    let key = '', on = false, composing = false, committing = false, nativeOnly = false, paperTrip = false, carry = null;
    let echo = null;
    let fallback = null;
    function reset() { carry = null; fallback = null; paperTrip = false; }
    function sync() { const next = context(); if (next !== key) {
        key = next;
        reset();
        composing = false;
    } host.hidden = !key || response.closest('[data-entry-mode]')?.dataset.entryMode === 'ink'; }
    function setMode(enabled) {
        reset();
        on = enabled;
        toggle.setAttribute('aria-pressed', String(on));
        box.dataset.active = String(on);
        hint.hidden = !on;
        for (const [attr, original] of [['autocapitalize', originalCaps], ['autocorrect', originalCorrect]]) {
            if (enabled)
                response.setAttribute(attr, 'off');
            else if (original === null)
                response.removeAttribute(attr);
            else
                response.setAttribute(attr, original);
        }
    }
    function editable() { return !!key && key === context() && !response.disabled && !response.readOnly; }
    function currentRun() {
        const c = carry, pos = response.selectionStart;
        return c && c.key === key && c.doc === response.value && pos === response.selectionEnd && pos === c.from + c.ink.length
            && response.value.slice(c.from, pos) === c.ink ? c : null;
    }
    function planFor(data, back = false) {
        const run = currentRun(), start = response.selectionStart, end = response.selectionEnd;
        if (back && !run)
            return null;
        if (!back && !romanInput.test(data) && (!run || /[\p{Letter}\p{Mark}]/u.test(data) || /^\s+$/u.test(data)))
            return null;
        const raw = back ? Array.from(run.raw).slice(0, -1).join('') : (run?.raw || '') + data;
        return { start: run?.from ?? start, end, raw, out: previewRomanNepali(raw) };
    }
    function remember(plan) {
        paperTrip = false;
        const tail = plan.raw.match(/\S+$/u)?.[0];
        if (!tail || !romanInput.test(tail)) {
            carry = null;
            return;
        }
        const ink = convert(tail);
        carry = plan.out.endsWith(ink) ? { key, raw: tail, ink, from: plan.start + plan.out.length - ink.length, doc: response.value } : null;
    }
    function allowed(plan) {
        return response.maxLength < 0 || response.value.length - plan.end + plan.start + plan.out.length <= response.maxLength;
    }
    function apply(plan) {
        const before = response.value, expected = before.slice(0, plan.start) + plan.out + before.slice(plan.end);
        if (!editable() || !allowed(plan))
            return false;
        const y = response.scrollTop, x = response.scrollLeft;
        let notified = false, nativeEdit = false;
        const notify = () => { notified = true; };
        committing = true;
        try {
            response.focus({ preventScroll: true });
            response.setSelectionRange(plan.start, plan.end);
            response.addEventListener('input', notify);
            // Preserve the browser undo stack where supported. Do not double-dispatch to autosave.
            if (before !== expected) {
                if (nativeSelectionFits(before, plan.start, plan.end)) {
                    try {
                        document.execCommand(plan.out ? 'insertText' : 'delete', false, plan.out);
                    }
                    catch { /* Local fallback below. */ }
                }
                nativeEdit = response.value === expected;
                if (response.value === before)
                    response.setRangeText(plan.out, plan.start, plan.end, 'end');
            }
            if (response.value !== expected) {
                reset();
                return false;
            }
            response.setSelectionRange(plan.start + plan.out.length, plan.start + plan.out.length);
            if (!notified && expected !== before) {
                if (nativeEdit) {
                    // Chromium queues the native input until the outer beforeinput finishes.
                    // Let autosave receive that single event without treating it as another edit.
                    const token = echo = { value: expected, key };
                    setTimeout(() => {
                        if (echo !== token)
                            return;
                        echo = null;
                        if (key !== token.key || response.value !== token.value)
                            return;
                        committing = true;
                        try {
                            response.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                        finally {
                            committing = false;
                        }
                    }, 0);
                }
                else
                    response.dispatchEvent(new Event('input', { bubbles: true }));
            }
            return true;
        }
        finally {
            committing = false;
            response.removeEventListener('input', notify);
            response.scrollTop = y;
            response.scrollLeft = x;
        }
    }
    window.addEventListener('nepali:writing-prompt-open', sync);
    window.addEventListener('nepali:writing-mode-change', () => { reset(); sync(); });
    if (dialog) {
        const o = new MutationObserver(sync);
        o.observe(dialog, { attributes: true, attributeFilter: ['open'] });
        if (promptNumber)
            o.observe(promptNumber, { childList: true, subtree: true, characterData: true });
    }
    toggle.addEventListener('click', () => { if (!editable() || composing)
        return; setMode(!on); response.focus({ preventScroll: true }); });
    // Changing paper changes presentation, not the unfinished Roman word. Keep its raw
    // spelling through that one toolbar excursion. currentRun() still requires the same
    // note, identical document, exact ink range and an unchanged insertion position.
    const paperControl = (target) => target instanceof Element && !!target.closest('.nw-entry-paper-control');
    response.addEventListener('blur', e => { if (carry && paperControl(e.relatedTarget)) {
        paperTrip = true;
        fallback = null;
    }
    else
        reset(); });
    response.addEventListener('pointerdown', () => { if (!paperTrip)
        reset(); });
    document.addEventListener('pointerdown', e => { if (paperTrip && e.target !== response && !paperControl(e.target))
        reset(); }, true);
    response.addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || /^(Arrow|Home|End|Page|Escape)/u.test(e.key))
            reset();
    });
    response.addEventListener('compositionstart', () => { composing = true; reset(); });
    response.addEventListener('compositionend', () => { composing = false; reset(); nativeOnly = true; setTimeout(() => { nativeOnly = false; }, 0); });
    for (const type of ['paste', 'drop', 'cut'])
        response.addEventListener(type, () => { reset(); nativeOnly = true; setTimeout(() => { nativeOnly = false; }, 0); });
    response.addEventListener('beforeinput', e => {
        if (committing)
            return;
        fallback = null;
        if (!editable() || !on || composing || nativeOnly || e.isComposing) {
            reset();
            return;
        }
        const back = e.inputType === 'deleteContentBackward';
        if (!back && (e.inputType !== 'insertText' || !e.data)) {
            reset();
            return;
        }
        const plan = planFor(e.data || '', back);
        if (!plan) {
            reset();
            return;
        }
        if (!allowed(plan)) {
            if (e.cancelable)
                e.preventDefault();
            reset();
            return;
        }
        if (e.cancelable) {
            e.preventDefault();
            if (apply(plan))
                remember(plan);
        }
        else if (!back && e.data) {
            // Some mobile keyboards issue a non-cancelable edit. Reconcile ONLY
            // that exact native edit, before the normal input/autosave event bubbles.
            const start = response.selectionStart, end = response.selectionEnd;
            fallback = { plan, nativeValue: response.value.slice(0, start) + e.data + response.value.slice(end), rawEnd: start + e.data.length };
        }
        else
            reset();
    });
    response.addEventListener('input', e => {
        if (committing)
            return;
        if (echo && echo.key === key && response.value === echo.value && ['insertText', 'deleteContentBackward', 'deleteContentForward'].includes(e.inputType)) {
            echo = null;
            return;
        }
        const pending = fallback;
        fallback = null;
        if (pending && on && !composing && !e.isComposing && editable() && response.value === pending.nativeValue) {
            response.setRangeText(pending.plan.out, pending.plan.start, pending.rawEnd, 'end');
            remember(pending.plan);
            return;
        }
        reset(); // native undo/redo, ordinary typing, paste, assistive edits, and external editors
    }, true);
    sync();
    setMode(false);
}
function start() {
    const host = document.getElementById('nw-roman-host'), response = document.querySelector('#drawer-textarea');
    if (host && response)
        mountRomanInput(host, response);
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', start, { once: true });
else
    start();

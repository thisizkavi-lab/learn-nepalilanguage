/** Progressive enhancement of the *existing* gallery select. It remains the source
 * of truth for filtering, native events, saved groups and URL history. */
export function setupGalleryThemePicker() {
    const home = document.querySelector('.nw-gallery-home'), select = home?.querySelector('#prompts-category-dropdown');
    if (!home || !select || home.dataset.galleryFinish === 'true')
        return;
    const get = (s) => home.querySelector(s);
    const bar = get('.prompts-filter-bar'), english = get('.prompts-english-toggle'), count = get('#prompts-matched-count'), clear = get('#prompts-reset-filters'), random = get('#prompts-random-btn');
    if (!bar || !english || !count || !clear || !random)
        return;
    home.dataset.galleryFinish = 'true';
    const node = (t, cl) => { const n = document.createElement(t); n.className = cl; return n; };
    const controls = node('div', 'nw-gallery-tools'), utility = node('div', 'nw-gallery-utilities'), foot = node('div', 'nw-gallery-summary');
    bar.before(controls);
    controls.append(bar, utility);
    utility.append(english, random);
    foot.append(count, clear);
    get('.nw-gallery-heading').append(foot);
    const parent = node('div', 'nw-gallery-theme-control'), trigger = node('button', 'nw-gallery-theme-button'), menu = node('div', 'nw-gallery-theme-menu');
    const emblem = (id) => { const e = node('span', 'nw-gallery-stamp'); e.dataset.id = /^(?:[1-9]|1[0-4])$/.test(id) ? id : 'all'; e.setAttribute('aria-hidden', 'true'); return e; };
    const title = node('span', 'nw-gallery-theme-button-label'), arrow = node('span', 'nw-gallery-theme-chevron');
    arrow.setAttribute('aria-hidden', 'true');
    const icon = emblem('all');
    select.before(parent);
    parent.append(select, trigger, menu);
    trigger.type = 'button';
    trigger.id = 'nw-prompt-theme-toggle';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    menu.id = 'nw-prompt-theme-menu';
    menu.setAttribute('role', 'listbox');
    menu.setAttribute('aria-label', 'Filter by theme');
    trigger.setAttribute('aria-controls', menu.id);
    trigger.append(icon, title, arrow);
    menu.hidden = true;
    select.hidden = true;
    const split = (opt) => { const [a, b] = opt.textContent.split(/\s+·\s+/u); return { value: opt.value, en: b || a || 'All themes', ne: b ? a : '' }; };
    let previous = '', list = [], search = '', lastKey = 0, frame = 0;
    const target = (value) => list.find(b => b.dataset.value === value);
    function refresh() {
        const opts = Array.from(select.options).map(split), current = opts.find(x => x.value === select.value) || opts[0], key = opts.map(x => x.value + ':' + x.en + ':' + x.ne).join('|');
        if (!current)
            return;
        if (key !== previous) {
            previous = key;
            list = opts.map(o => { const b = node('button', 'nw-gallery-theme-option'); b.type = 'button'; b.tabIndex = -1; b.dataset.value = o.value; b.setAttribute('role', 'option'); const labels = node('span', 'nw-gallery-theme-labels'), en = node('span', 'nw-gallery-theme-english'); en.textContent = o.en; en.lang = 'en'; labels.append(en); if (o.ne) {
                const ne = node('span', 'nw-gallery-theme-nepali');
                ne.lang = 'ne';
                ne.textContent = o.ne;
                labels.append(ne);
            } const check = node('span', 'nw-gallery-theme-check'); check.setAttribute('aria-hidden', 'true'); b.append(emblem(o.value), labels, check); b.onclick = () => { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); refresh(); close(true); }; return b; });
            menu.replaceChildren(...list);
        }
        for (const b of list)
            b.setAttribute('aria-selected', String(b.dataset.value === current.value));
        const label = current.value === 'all' ? 'All themes' : current.en;
        title.textContent = label;
        icon.dataset.id = current.value;
        trigger.title = label;
        trigger.setAttribute('aria-label', 'Filter by theme: ' + label);
    }
    const fit = () => {
        if (menu.hidden)
            return;
        const r = trigger.getBoundingClientRect(), vv = window.visualViewport, w = vv?.width || innerWidth, h = vv?.height || innerHeight, vx = vv?.offsetLeft || 0, vy = vv?.offsetTop || 0;
        const gap = 6, edge = 10, above = r.top - vy - edge - gap, below = vy + h - r.bottom - edge - gap, up = below < Math.min(230, above);
        const width = Math.max(1, Math.min(410, Math.max(310, r.width), w - edge * 2)), left = Math.max(vx + edge, Math.min(r.left, vx + w - edge - width));
        menu.style.width = width + 'px';
        menu.style.left = left + 'px';
        menu.style.maxHeight = Math.max(1, Math.min(410, up ? above : below)) + 'px';
        menu.style.top = (up ? Math.max(vy + edge, r.top - gap - menu.offsetHeight) : r.bottom + gap) + 'px';
        menu.dataset.direction = up ? 'up' : 'down';
    };
    function queueFit() { if (!menu.hidden && !frame)
        frame = requestAnimationFrame(() => { frame = 0; fit(); }); }
    function setFocus(b) { if (!b)
        return; b.focus({ preventScroll: true }); const rb = b.getBoundingClientRect(), rm = menu.getBoundingClientRect(); if (rb.bottom > rm.bottom - 4)
        menu.scrollTop += rb.bottom - rm.bottom + 4;
    else if (rb.top < rm.top + 4)
        menu.scrollTop -= rm.top - rb.top + 4; }
    function close(focus = false) { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); search = ''; if (focus)
        trigger.focus({ preventScroll: true }); }
    function open(from) { refresh(); if (!list.length)
        return; menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); fit(); setFocus(from === 'first' ? list[0] : from === 'last' ? list[list.length - 1] : target(select.value)); }
    trigger.onclick = () => menu.hidden ? open() : close(true);
    trigger.onkeydown = e => { if (e.isComposing)
        return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        open();
    } };
    menu.onkeydown = e => {
        if (e.isComposing)
            return;
        const n = list.indexOf(document.activeElement);
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close(true);
            return;
        }
        if (e.key === 'Tab') {
            close(true);
            return;
        }
        const ix = e.key === 'ArrowDown' ? Math.min(n + 1, list.length - 1) : e.key === 'ArrowUp' ? Math.max(0, n - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -1;
        if (ix >= 0) {
            e.preventDefault();
            setFocus(list[ix]);
            return;
        }
        if (e.key.length === 1 && e.key !== ' ' && !e.altKey && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            const t = performance.now();
            search = t - lastKey < 650 ? search + e.key.toLowerCase() : e.key.toLowerCase();
            lastKey = t;
            const ordered = [...list.slice(n + 1), ...list.slice(0, n + 1)], b = ordered.find(b => Array.from(b.querySelectorAll('[lang]')).some(n => n.textContent.toLowerCase().startsWith(search)));
            if (b)
                setFocus(b);
        }
    };
    document.addEventListener('pointerdown', e => { if (!menu.hidden && !parent.contains(e.target))
        close(); }, { passive: true });
    document.addEventListener('focusin', e => { if (!menu.hidden && !parent.contains(e.target))
        close(); });
    document.addEventListener('scroll', e => { if (e.target !== menu)
        queueFit(); }, { capture: true, passive: true });
    window.addEventListener('resize', queueFit, { passive: true });
    window.visualViewport?.addEventListener('resize', queueFit, { passive: true });
    // App-driven filter resets and back/forward assign select.value without firing change.
    select.addEventListener('change', refresh);
    new MutationObserver(refresh).observe(select, { childList: true, subtree: true });
    new MutationObserver(refresh).observe(get('#prompts-list-container'), { childList: true });
    window.addEventListener('hashchange', () => { close(); queueMicrotask(refresh); });
    refresh();
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', setupGalleryThemePicker, { once: true });
else
    setupGalleryThemePicker();

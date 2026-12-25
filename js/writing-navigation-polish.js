/** Shared writing navigation: one moving underline, measured against the real
 * selected tab, rather than separately flashing three indicators. Native tab
 * state, semantics and routing remain owned by the existing writing controller. */
function mountWritingNavigation() {
    const bar = document.querySelector('.writing-subnav .writing-mode-switcher');
    if (!bar || bar.dataset.navIndicator === 'ready')
        return;
    const tabs = Array.from(bar.querySelectorAll('[role=tab]'));
    if (!tabs.length)
        return;
    let frame = 0, lastWidth = -1, lastX = -1;
    const measure = () => {
        frame = 0;
        const tab = tabs.find(t => t.getAttribute('aria-selected') === 'true');
        if (!tab || !bar.clientWidth)
            return;
        const r = tab.getBoundingClientRect(), b = bar.getBoundingClientRect();
        const x = Math.round((r.left - b.left + bar.scrollLeft) * 100) / 100, w = Math.round(r.width * 100) / 100;
        if (!w)
            return;
        if (x !== lastX) {
            bar.style.setProperty('--writing-nav-x', `${x}px`);
            lastX = x;
        }
        if (w !== lastWidth) {
            bar.style.setProperty('--writing-nav-w', `${w}px`);
            lastWidth = w;
        }
        bar.dataset.navIndicator = 'ready';
    };
    const schedule = () => { if (!frame)
        frame = requestAnimationFrame(measure); };
    for (const tab of tabs)
        new MutationObserver(schedule).observe(tab, { attributes: true, attributeFilter: ['aria-selected'] });
    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(schedule);
        ro.observe(bar);
        for (const tab of tabs)
            ro.observe(tab);
    }
    window.addEventListener('resize', schedule, { passive: true });
    document.fonts?.ready.then(schedule);
    measure();
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', mountWritingNavigation, { once: true });
else
    mountWritingNavigation();
export {};

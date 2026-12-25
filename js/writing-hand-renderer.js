/**
 * One piece of paper. The faint whole letter, previously demonstrated strokes,
 * and the live pen use the same source geometry. No printed glyph underneath,
 * inferred pen movement, snapping, or off-page direction diagram.
 * Master coordinates are 0..300; Writing Studio's letter stage is 0..100.
 */
import { handMasters } from './writing-hand-master.js';
const runs = new WeakMap();
const svg = (tag, attrs) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs))
        n.setAttribute(key, String(value));
    return n;
};
const ghost = '#dce1df', already = '#263944', active = '#196393', tracing = '#7395a6', paper = '#fffdf8';
function shape(s, color, index) {
    const common = { 'data-hand-stroke': index, 'data-hand-kind': s.kind };
    if (s.kind === 'dot' && s.dot)
        return svg('circle', { ...common, cx: s.dot.x, cy: s.dot.y, r: s.width / 2, fill: color });
    return svg('path', { ...common, d: s.d, fill: 'none', stroke: color, 'stroke-width': s.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
}
/** Pause the visible pen without touching learner ink or replacing the stage. */
export function stopHandGuide(stage) {
    const run = runs.get(stage);
    if (run?.frame) {
        cancelAnimationFrame(run.frame);
        run.frame = 0;
        run.group.dataset.playing = 'false';
    }
}
/** Append to an existing letter grid. A missing master returns reference and
 * paints nothing: the caller may offer an explicitly static printed form. */
export function renderHandGuide(stage, letter, index, animate = false, mode = 'trace') {
    stopHandGuide(stage);
    runs.get(stage)?.group.remove();
    runs.delete(stage);
    if (mode === 'write')
        return 'blank';
    const model = handMasters[letter];
    if (!model?.strokes.length)
        return 'reference';
    const i = Math.max(0, Math.min(model.strokes.length - 1, Number.isFinite(index) ? Math.trunc(index) : 0));
    const s = model.strokes[i], aColor = mode === 'watch' || animate ? active : tracing;
    const group = svg('g', { transform: 'scale(0.3333333333333333)', 'data-hand-guide': letter, 'data-hand-mode': mode, 'data-hand-index': i,
        'aria-hidden': 'true', 'pointer-events': 'none' });
    const run = { group, frame: 0 };
    runs.set(stage, run);
    stage.append(group);
    const background = svg('g', { 'data-hand-layer': 'ghost' }), written = svg('g', { 'data-hand-layer': 'completed' }), focus = svg('g', { 'data-hand-layer': 'active' }), guide = svg('g', { 'data-hand-layer': 'direction' });
    group.append(background, written, focus, guide);
    for (const [j, stroke] of model.strokes.entries()) {
        background.append(shape(stroke, ghost, j));
        if (j < i)
            written.append(shape(stroke, mode === 'watch' ? already : '#a9baba', j));
    }
    const live = shape(s, aColor, i);
    focus.append(live);
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const shouldPlay = animate && !motion?.matches;
    // The cursor is separate from the ink and always uses current-stroke
    // coordinates. It never leaves a line during a pen lift.
    const w = s.width;
    const settle = () => {
        if (mode !== 'watch' || !animate || i !== model.strokes.length - 1)
            return;
        guide.replaceChildren();
        live.removeAttribute('data-pen-tip');
        live.setAttribute(s.kind === 'dot' ? 'fill' : 'stroke', already);
        group.dataset.finished = 'true';
    };
    const origin = (cx, cy, r) => svg('circle', { cx, cy, r, fill: 'none', stroke: aColor,
        'stroke-width': Math.max(1.6, w * .19), 'data-start-dot': '' });
    const play = (duration, update, done) => {
        const start = performance.now();
        group.dataset.playing = 'true';
        function frame(now) {
            if (!group.isConnected || runs.get(stage) !== run) {
                run.frame = 0;
                return;
            }
            const p = motion?.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
            update(p);
            if (p < 1)
                run.frame = requestAnimationFrame(frame);
            else {
                run.frame = 0;
                group.dataset.playing = 'false';
                done();
            }
        }
        update(0);
        run.frame = requestAnimationFrame(frame);
    };
    group.dataset.playing = 'false';
    if (s.kind === 'dot' && s.dot) {
        const { x, y } = s.dot, halo = origin(x, y, w * .91);
        halo.setAttribute('data-mark-cue', 'tap');
        guide.append(halo);
        if (shouldPlay) {
            live.setAttribute('data-pen-tip', 'press');
            play(440, p => {
                const press = Math.min(1, p / .60);
                live.setAttribute('opacity', String(press));
                live.setAttribute('r', String(w / 2 * (.15 + .85 * press)));
                halo.setAttribute('r', String(w * (1.24 - .33 * press)));
            }, () => { live.setAttribute('r', String(w / 2)); live.removeAttribute('data-pen-tip'); settle(); });
        }
        else
            settle();
        return 'handwriting';
    }
    if (!(live instanceof SVGPathElement))
        return 'handwriting';
    const length = live.getTotalLength();
    if (!Number.isFinite(length) || length < .01)
        return 'handwriting';
    const first = live.getPointAtLength(0);
    guide.append(origin(first.x, first.y, w * .58));
    // An in-stroke chevron conveys direction in a still diagram without an
    // arrow extending past the actual letter. Its tip is exactly on the model.
    const cue = svg('path', { d: `M ${-w * .54} ${-w * .42} L ${w * .08} 0 L ${-w * .54} ${w * .42}`,
        fill: 'none', stroke: paper, 'stroke-width': Math.max(1.4, w * .20), 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        'data-direction-arrow': '' });
    const setCue = (n) => {
        const pt = live.getPointAtLength(n), v0 = live.getPointAtLength(Math.max(0, n - 2)), v1 = live.getPointAtLength(Math.min(length, n + 2));
        cue.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${Math.atan2(v1.y - v0.y, v1.x - v0.x) * 180 / Math.PI})`);
    };
    setCue(Math.min(length * .60, Math.max(length * .34, w * 1.8)));
    guide.append(cue);
    if (!shouldPlay) {
        settle();
        return 'handwriting';
    }
    cue.setAttribute('visibility', 'hidden');
    const tip = svg('circle', { r: w * .40, fill: active, stroke: paper, 'stroke-width': Math.max(1.25, w * .15), 'data-pen-tip': 'line' });
    guide.append(tip);
    live.setAttribute('stroke-dasharray', `${length} ${length + 1}`);
    // Match the control's 1.25s beat without making a tiny mark or short bridge
    // travel at the same speed as a whole bowl. At most .97s, then a pen lift.
    play(Math.min(970, Math.max(390, 285 + length * 3.55)), p => {
        const at = length * (p * p * (3 - 2 * p)), pt = live.getPointAtLength(at);
        live.setAttribute('stroke-dashoffset', String(length - at));
        live.setAttribute('opacity', p === 0 ? '0' : '1');
        tip.setAttribute('cx', String(pt.x));
        tip.setAttribute('cy', String(pt.y));
        group.dataset.progress = p === 1 ? '1' : String(+p.toFixed(3));
    }, () => {
        live.removeAttribute('stroke-dasharray');
        live.removeAttribute('stroke-dashoffset');
        tip.remove();
        cue.removeAttribute('visibility');
        settle();
    });
    return 'handwriting';
}

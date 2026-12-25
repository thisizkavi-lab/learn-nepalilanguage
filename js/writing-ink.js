const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
function copy(strokes) {
    return strokes.map(s => ({ points: s.points.map(p => ({ ...p })) }));
}
function validated(strokes) {
    if (!Array.isArray(strokes))
        return [];
    return strokes.flatMap(s => {
        if (!s || !Array.isArray(s.points))
            return [];
        let t = 0;
        const points = s.points.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))
            .map(p => ({ x: clamp(p.x), y: clamp(p.y), p: clamp(Number.isFinite(p.p) ? p.p : .5),
            t: (t = Math.max(t, Number.isFinite(p.t) ? p.t : 0)) }));
        return points.length ? [{ points }] : [];
    });
}
export class InkPad {
    canvas;
    ctx;
    cache;
    cacheCtx;
    ratio;
    color;
    notify;
    observer;
    controller = new AbortController();
    strokes = [];
    past = [];
    future = [];
    active = null;
    rect = { x: 0, y: 0, w: 1, h: 1, left: 0, top: 0 };
    frame = 0;
    replayFrame = 0;
    dpr = 1;
    sx = 1;
    sy = 1;
    resizeMedia;
    originalTouch;
    constructor(canvas, options = {}) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        this.cache = document.createElement('canvas');
        const cacheCtx = this.cache.getContext('2d');
        if (!ctx || !cacheCtx)
            throw new Error('Drawing requires a 2D canvas.');
        this.ctx = ctx;
        this.cacheCtx = cacheCtx;
        const [, , w, h] = options.viewBox ?? [0, 0, 100, 100];
        this.ratio = Number.isFinite(w / h) && w / h > 0 ? w / h : 1;
        this.color = options.color ?? '#223043';
        this.notify = options.onChange;
        this.originalTouch = canvas.style.touchAction;
        canvas.style.touchAction = 'none';
        const opt = { signal: this.controller.signal };
        canvas.addEventListener('pointerdown', this.down, opt);
        canvas.addEventListener('pointermove', this.move, opt);
        canvas.addEventListener('pointerup', this.up, opt);
        canvas.addEventListener('pointercancel', this.cancel, opt);
        canvas.addEventListener('lostpointercapture', this.cancel, opt);
        window.addEventListener('blur', this.abortStroke, opt);
        window.addEventListener('resize', this.resize, opt);
        if (typeof ResizeObserver !== 'undefined') {
            this.observer = new ResizeObserver(this.resize);
            this.observer.observe(canvas);
        }
        this.watchDpr();
        this.resize();
    }
    get canUndo() { return this.past.length > 0; }
    get canRedo() { return this.future.length > 0; }
    get isEmpty() { return this.strokes.length === 0; }
    getStrokes() { return copy(this.strokes); }
    setStrokes(strokes) {
        this.abortStroke();
        this.stopReplay();
        this.strokes = validated(strokes);
        this.past = this.strokes.map(stroke => ({ type: 'add', stroke }));
        this.future = [];
        this.rebuild();
        this.queue();
    }
    undo() {
        this.abortStroke();
        this.stopReplay();
        const op = this.past.pop();
        if (!op)
            return;
        if (op.type === 'clear')
            this.strokes = op.removed.slice();
        else
            this.strokes.pop();
        this.future.push(op);
        this.rebuild();
        this.changed();
    }
    redo() {
        this.abortStroke();
        this.stopReplay();
        const op = this.future.pop();
        if (!op)
            return;
        if (op.type === 'clear')
            this.strokes = [];
        else
            this.strokes.push(op.stroke);
        this.past.push(op);
        this.rebuild();
        this.changed();
    }
    clear() {
        this.abortStroke();
        this.stopReplay();
        if (!this.strokes.length)
            return;
        this.past.push({ type: 'clear', removed: this.strokes });
        this.strokes = [];
        this.future = [];
        this.rebuild();
        this.changed();
    }
    changed() { this.queue(); this.notify?.(this.getStrokes()); }
    watchDpr = () => {
        this.resizeMedia?.removeEventListener('change', this.watchDpr);
        if (typeof window.matchMedia === 'function') {
            this.resizeMedia = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
            this.resizeMedia.addEventListener('change', this.watchDpr);
        }
        this.resize();
    };
    resize = () => {
        const b = this.canvas.getBoundingClientRect();
        if (!b.width || !b.height)
            return;
        const d = clamp(window.devicePixelRatio || 1, 1, 4);
        const w = Math.min(b.width, b.height * this.ratio), h = w / this.ratio;
        const W = Math.max(1, Math.round(b.width * d)), H = Math.max(1, Math.round(b.height * d));
        const changed = this.canvas.width !== W || this.canvas.height !== H || this.rect.w !== w || this.rect.h !== h || this.dpr !== d;
        this.rect = { x: (b.width - w) / 2, y: (b.height - h) / 2, w, h, left: b.left, top: b.top };
        this.dpr = d;
        if (!changed)
            return;
        this.stopReplay();
        this.canvas.width = this.cache.width = W;
        this.canvas.height = this.cache.height = H;
        this.sx = W / b.width;
        this.sy = H / b.height;
        this.rebuild();
        this.queue();
    };
    down = (e) => {
        if (e.button !== 0 || !e.isPrimary)
            return;
        if (this.active) {
            // If a palm arrived first, a genuine pen may take ownership of this page.
            if (e.pointerType === 'pen' && this.active.type === 'touch')
                this.abortStroke();
            else
                return;
        }
        this.resize();
        const r = this.rect;
        if (e.clientX < r.left + r.x || e.clientY < r.top + r.y || e.clientX > r.left + r.x + r.w || e.clientY > r.top + r.y + r.h)
            return;
        this.stopReplay();
        this.active = { id: e.pointerId, type: e.pointerType, start: e.timeStamp, stroke: { points: [] } };
        try {
            this.canvas.setPointerCapture(e.pointerId);
        }
        catch { /* dispatch-only test events and some older devices */ }
        this.add(e, false);
        this.queue();
        e.preventDefault();
    };
    move = (e) => {
        if (!this.active || e.pointerId !== this.active.id)
            return;
        // Coalesced samples preserve the curve between two display frames. Predicted
        // points are not committed: a fast change of direction should not leave a tail.
        const list = e.getCoalescedEvents?.() ?? [];
        for (const point of list)
            this.add(point, false);
        this.add(e, false);
        this.queue();
        e.preventDefault();
    };
    up = (e) => {
        if (!this.active || e.pointerId !== this.active.id)
            return;
        this.add(e, true);
        const { stroke } = this.active;
        this.abortStroke();
        this.strokes.push(stroke);
        this.past.push({ type: 'add', stroke });
        this.future = [];
        this.draw(this.cacheCtx, stroke);
        this.changed();
        e.preventDefault();
    };
    cancel = (e) => { if (this.active?.id === e.pointerId)
        this.abortStroke(); };
    abortStroke = () => {
        const a = this.active;
        if (!a)
            return;
        this.active = null;
        try {
            if (this.canvas.hasPointerCapture(a.id))
                this.canvas.releasePointerCapture(a.id);
        }
        catch { }
        this.queue();
    };
    add(e, up) {
        const a = this.active;
        if (!a)
            return;
        const r = this.rect, ps = a.stroke.points, prev = ps[ps.length - 1];
        const x = clamp((e.clientX - r.left - r.x) / r.w), y = clamp((e.clientY - r.top - r.y) / r.h);
        if (prev && Math.hypot((x - prev.x) * r.w, (y - prev.y) * r.h) < (up ? .01 : .22))
            return;
        const reported = Number.isFinite(e.pressure) && e.pressure > 0 ? clamp(e.pressure) : prev?.p ?? .5;
        const p = a.type !== 'pen' ? .5 : up ? (prev?.p ?? reported)
            : prev ? .45 * reported + .55 * prev.p : reported;
        ps.push({ x, y, p, t: Math.max(prev?.t ?? 0, e.timeStamp - a.start, 0) });
    }
    erase(ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    draw(ctx, s, limit = s.points.length) {
        if (!limit)
            return;
        const r = this.rect, ps = s.points;
        ctx.setTransform(this.sx, 0, 0, this.sy, 0, 0);
        ctx.strokeStyle = ctx.fillStyle = this.color;
        ctx.lineCap = ctx.lineJoin = 'round';
        const base = Math.min(r.w, r.h) * .014;
        const xx = (p) => r.x + p.x * r.w, yy = (p) => r.y + p.y * r.h;
        const width = (p) => base * (.52 + .96 * p.p);
        let x = xx(ps[0]), y = yy(ps[0]);
        ctx.beginPath();
        ctx.arc(x, y, width(ps[0]) / 2, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 1; i < limit; i++) {
            const a = ps[i - 1], b = ps[i], ax = xx(a), ay = yy(a);
            const ex = i === limit - 1 ? xx(b) : (ax + xx(b)) * .5;
            const ey = i === limit - 1 ? yy(b) : (ay + yy(b)) * .5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(ax, ay, ex, ey);
            ctx.lineWidth = (width(a) + width(b)) * .5;
            ctx.stroke();
            x = ex;
            y = ey;
        }
    }
    rebuild() { this.erase(this.cacheCtx); for (const s of this.strokes)
        this.draw(this.cacheCtx, s); }
    paint = () => {
        this.frame = 0;
        if (this.replayFrame)
            return;
        this.erase(this.ctx);
        this.ctx.drawImage(this.cache, 0, 0);
        if (this.active)
            this.draw(this.ctx, this.active.stroke);
    };
    queue() { if (!this.frame)
        this.frame = requestAnimationFrame(this.paint); }
    /** Replay the learner's own ink. Immediate still image when motion is reduced. */
    replay() {
        this.abortStroke();
        this.stopReplay();
        if (this.isEmpty || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
            return;
        if (this.frame) {
            cancelAnimationFrame(this.frame);
            this.frame = 0;
        }
        const durations = this.strokes.map(s => clamp(s.points[s.points.length - 1].t, 150, 1400));
        const start = performance.now(), gap = 100;
        const play = (now) => {
            this.erase(this.ctx);
            let elapsed = now - start;
            for (let i = 0; i < this.strokes.length; i++) {
                const s = this.strokes[i], end = durations[i];
                if (elapsed >= end)
                    this.draw(this.ctx, s);
                else {
                    const cutoff = elapsed / end * s.points[s.points.length - 1].t;
                    let lo = 0, hi = s.points.length;
                    while (lo < hi) {
                        const m = (lo + hi) >>> 1;
                        if (s.points[m].t <= cutoff)
                            lo = m + 1;
                        else
                            hi = m;
                    }
                    this.draw(this.ctx, s, Math.max(1, lo));
                    break;
                }
                elapsed -= end + gap;
                if (elapsed < 0)
                    break;
                if (i === this.strokes.length - 1) {
                    this.replayFrame = 0;
                    this.queue();
                    return;
                }
            }
            this.replayFrame = requestAnimationFrame(play);
        };
        this.replayFrame = requestAnimationFrame(play);
    }
    stopReplay() { if (this.replayFrame) {
        cancelAnimationFrame(this.replayFrame);
        this.replayFrame = 0;
        this.queue();
    } }
    destroy() {
        this.controller.abort();
        this.observer?.disconnect();
        this.resizeMedia?.removeEventListener('change', this.watchDpr);
        this.abortStroke();
        this.stopReplay();
        if (this.frame)
            cancelAnimationFrame(this.frame);
        this.canvas.style.touchAction = this.originalTouch;
    }
}

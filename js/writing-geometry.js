export function paperGeometry(model) {
    const horizontal = model?.strokes.find(s => /headline/i.test(s.label) && /left to right/i.test(s.label));
    const coordinates = horizontal?.d.match(/[-+]?\d*\.?\d+/g)?.map(Number);
    const y = coordinates?.filter((_, i) => i % 2 === 1) ?? [];
    const anchor = y.length && Math.max(...y) - Math.min(...y) < 5 ? y.reduce((sum, v) => sum + v, 0) / y.length : 73;
    const headline = Math.min(110, Math.max(55, anchor)), baseline = 240;
    return { headline, midline: (headline + baseline) / 2, baseline };
}

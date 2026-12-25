/** One reusable, non-interactive sheet for the current writing selection.
 * The solid model and its four trace guides use the exact Watch/Trace paths.
 * There are no raster workbook assets and rendering never opens the print dialog.
 */
import { writingArtworkKeys } from './writing-example-words.js';
import { practiceWordsFor } from './writing-practice-words.js';
import { paperGeometry } from './writing-geometry.js';
const NS = 'http://www.w3.org/2000/svg';
// Only originals shipped with this app, never user-supplied URLs or paths.
const localArt = writingArtworkKeys;
const cls = (s) => 'nw-letter-sheet-' + s;
function el(kind, name, text) {
    const node = document.createElement(kind);
    node.className = cls(name);
    if (text !== undefined)
        node.textContent = text;
    return node;
}
function svg(kind, attrs) {
    const node = document.createElementNS(NS, kind);
    for (const [key, value] of Object.entries(attrs))
        node.setAttribute(key, String(value));
    return node;
}
const colors = ['#22262a', '#62686c', '#73787b', '#828689', '#909497'];
// Width and spacing are in the source master's 300-unit writing square.
// Small consecutive dots stay distinct with rounded caps on a grayscale printer.
const patterns = ['', '17 13', '9 13', '1 14', '1 19'];
function drawLetter(cell, letter, master, variant) {
    if (master?.strokes.length) {
        for (const stroke of master.strokes) {
            if (stroke.kind === 'dot' && stroke.dot) {
                cell.append(svg('circle', { cx: stroke.dot.x, cy: stroke.dot.y, r: stroke.width / 2, fill: colors[variant] }));
                continue;
            }
            const path = svg('path', { d: stroke.d, fill: 'none', stroke: colors[variant],
                'stroke-width': stroke.width * (variant === 0 ? 1 : variant < 3 ? 0.84 : 0.73),
                'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
            if (variant)
                path.setAttribute('stroke-dasharray', patterns[variant]);
            cell.append(path);
        }
        return;
    }
    // Printed shapes are a fallback, not made-up handwriting. Avoid treating a
    // font outline (including dotted outlines) as a moving pen's centerline.
    const count = Math.max(1, (letter.match(/[\u0904-\u0939\u0958-\u0961\u0966-\u096f]/gu) || []).length);
    const size = Math.min(192, 232 / (0.69 * count + 0.09));
    const printed = svg('text', { x: 150, y: 149 + size * 0.33, 'text-anchor': 'middle', 'font-size': size,
        fill: variant ? ['#202428', '#a1a5a7', '#aaadae', '#b0b3b4', '#b6b9ba'][variant] : colors[0],
        'font-family': '"Noto Sans Devanagari", "Kohinoor Devanagari", Mangal, sans-serif',
        lang: 'ne', class: cls('printed') });
    printed.textContent = letter;
    cell.append(printed);
}
function makeGrid(letter, model) {
    // The grid occupies close to 62 physical millimetres on A4. Six square cells
    // across leave usable 31 mm spaces for a child's hand. SVG stays vector.
    const cols = 6, rows = 2, w = cols * 300, h = rows * 300, paper = paperGeometry(model);
    const grid = svg('svg', { xmlns: NS, viewBox: `0 0 ${w + 2} ${h + 2}`, width: w + 2, height: h + 2, role: 'img',
        'aria-label': `Practice grid for ${letter}: one model, four tracing guides, seven empty boxes.`,
        preserveAspectRatio: 'xMidYMid meet', class: cls('grid') });
    grid.append(svg('rect', { x: 1, y: 1, width: w, height: h, fill: '#fff', stroke: '#7c8583', 'stroke-width': 2.1 }));
    for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
            const variant = !row && col < colors.length ? col : -1;
            const cell = svg('g', { class: cls('cell'), transform: `translate(${1 + col * 300} ${1 + row * 300})`,
                'data-row': row + 1, 'data-column': col + 1, 'data-guide': variant < 0 ? 'blank' : variant ? 'trace' : 'model' });
            for (const y of [paper.headline, paper.baseline])
                cell.append(svg('path', { d: `M 13 ${y} H 287`, fill: 'none', stroke: '#c4c9c7',
                    'stroke-width': 1.5, 'stroke-dasharray': '5 6', 'aria-hidden': 'true' }));
            if (variant >= 0)
                drawLetter(cell, letter, model, variant);
            grid.append(cell);
        }
    const rules = [];
    for (let x = 301; x < w; x += 300)
        rules.push(`M ${x} 1 V ${h + 1}`);
    rules.push(`M 1 301 H ${w + 1}`);
    grid.append(svg('path', { d: rules.join(' '), fill: 'none', stroke: '#929996', 'stroke-width': 1.65 }));
    return grid;
}
function sectionTitle(num, title, hint) {
    const row = el('div', 'section-title');
    row.append(el('span', 'number', num), el('h4', 'section-name', title));
    if (hint)
        row.append(el('span', 'hint', hint));
    return row;
}
function makeSequence(model) {
    const wrap = el('section', 'sequence');
    if (!model?.strokes.length) {
        wrap.append(sectionTitle('01', 'Study the printed form'));
        wrap.append(el('p', 'static-note', 'Notice the headline, the body and any marks. This printed example is not a stroke-order guide.'));
        return wrap;
    }
    const count = model.strokes.length, strip = el('ol', 'step-strip');
    strip.style.setProperty('--nw-stages', String(count));
    strip.setAttribute('aria-label', `${count} teaching stages`);
    wrap.append(sectionTitle('01', 'Follow the strokes', 'Dark line: new movement. Ring: start.'));
    model.strokes.forEach((current, i) => {
        const step = el('li', 'step');
        const unit = svg('svg', { xmlns: NS, viewBox: '18 12 264 264', width: 264, height: 264, role: 'img', 'aria-label': `Step ${i + 1}: ${current.label}`, class: cls('sequence-svg') });
        for (let j = 0; j <= i; j++) {
            const st = model.strokes[j], color = j === i ? '#27352f' : '#b7bebb';
            if (st.kind === 'dot' && st.dot)
                unit.append(svg('circle', { cx: st.dot.x, cy: st.dot.y, r: st.width / 2, fill: color }));
            else
                unit.append(svg('path', { d: st.d, fill: 'none', stroke: color, 'stroke-width': st.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
        }
        // Draw a ring only at an explicitly defined stroke start. This does not
        // infer stroke motion or tangent direction from a printed font outline.
        const first = current.d.match(/^\s*[Mm]\s*(-?[\d.]+)[,\s]+(-?[\d.]+)/);
        if (current.kind !== 'dot' && first)
            unit.append(svg('circle', { cx: Number(first[1]), cy: Number(first[2]), r: 5.1, fill: '#fff', stroke: '#293630', 'stroke-width': 2.5 }));
        step.append(el('span', 'step-no', String(i + 1)), unit);
        strip.append(step);
    });
    wrap.append(strip);
    return wrap;
}
function makeExample(letter, roman, example) {
    const hero = el('section', 'hero');
    const key = el('div', 'key');
    key.append(el('p', 'kicker', 'Letter practice'));
    const title = el('h3', 'title'), letterName = el('span', 'letter', letter);
    letterName.lang = 'ne';
    title.append(letterName);
    if (roman)
        title.append(el('small', 'roman', roman));
    key.append(title);
    hero.append(key);
    if (!example?.word)
        return hero;
    const wordBlock = el('div', 'example');
    const word = el('strong', 'word', example.word);
    word.lang = 'ne';
    wordBlock.append(word);
    const detail = [example.roman, example.gloss].filter(Boolean).join(' · ');
    if (detail)
        wordBlock.append(el('span', 'meaning', detail));
    hero.append(wordBlock);
    if (example.illustration || (example.artKey && localArt.has(example.artKey))) {
        const art = el('span', 'illustration', example.illustration || '');
        art.setAttribute('aria-hidden', 'true');
        if (example.artKey && localArt.has(example.artKey)) {
            const image = el('img', 'art');
            image.width = 300;
            image.height = 210;
            image.alt = '';
            // Keep a real image node in the DOM while decoding. A synchronous
            // print clone sees its URL and can await decode even on a cold visit.
            const fallback = el('span', 'art-fallback', example.illustration || '');
            art.replaceChildren(fallback, image);
            image.addEventListener('load', () => { fallback.hidden = true; image.hidden = false; }, { once: true });
            image.addEventListener('error', () => { image.remove(); fallback.hidden = false; }, { once: true });
            image.src = new URL('../assets/visuals/writing/' + example.artKey + '.svg', import.meta.url).href;
        }
        hero.append(art);
    }
    return hero;
}
function wordRows(letter, example) {
    const rows = [], seen = new Set();
    const push = (r) => { const norm = r.word.trim().normalize('NFC'); if (norm && !seen.has(norm)) {
        seen.add(norm);
        rows.push(r);
    } };
    if (example?.word)
        push({ word: example.word, roman: example.roman, gloss: example.gloss });
    for (const w of practiceWordsFor(letter))
        push({ word: w.nepali, roman: w.roman, gloss: w.english, match: w.match });
    return rows.slice(0, 4);
}
function makeWords(letter, example) {
    const section = el('section', 'words');
    const rows = wordRows(letter, example);
    section.append(sectionTitle('03', rows.length ? 'Use it in words' : 'Copy, then try from memory'));
    const cols = el('div', 'word-head');
    for (const t of ['Read', 'Trace', 'Write'])
        cols.append(el('span', 'word-col-title', t));
    section.append(cols);
    const list = el('div', 'word-list');
    // Unmapped selections still have a useful selected-form copy exercise;
    // no unfamiliar words or invented pronunciations are made up.
    const data = rows.length ? rows : [{ word: letter, roman: '', gloss: '' }, { word: letter, roman: '', gloss: '' }, { word: letter, roman: '', gloss: '' }];
    for (const r of data) {
        const row = el('div', 'word-row');
        row.dataset.word = r.word;
        const label = el('div', 'word-info'), form = el('strong', 'word-form', r.word);
        form.lang = 'ne';
        const len = Array.from(r.word).length;
        if (len > 11)
            row.dataset.long = 'true';
        label.append(form);
        if (r.roman)
            label.append(el('span', 'word-roman', r.roman));
        if (r.gloss)
            label.append(el('span', 'word-gloss', r.gloss));
        const trace = el('div', 'word-trace'), ghost = el('span', 'word-ghost', r.word);
        ghost.lang = 'ne';
        trace.append(ghost);
        const blank = el('div', 'word-blank');
        blank.setAttribute('aria-label', `Space to write ${r.word}`);
        row.append(label, trace, blank);
        list.append(row);
    }
    list.style.setProperty('--nw-word-count', String(data.length));
    section.append(list);
    return section;
}
/** Replaces only the supplied host. Printing is controlled by the studio. */
export function renderLetterWorksheet(host, letter, roman, model, example) {
    const page = el('article', 'page');
    page.classList.add('nw-letter-sheet-v2');
    page.dataset.character = letter;
    page.setAttribute('aria-label', `Printable handwriting worksheet for ${letter}`);
    const header = el('header', 'header');
    header.append(el('strong', 'imprint', 'Learn Nepali'));
    const fields = el('div', 'fields');
    for (const n of ['Name', 'Date']) {
        const f = el('div', 'field');
        f.append(el('span', 'field-label', n), el('span', 'field-rule'));
        fields.append(f);
    }
    header.append(fields);
    const practice = el('section', 'practice');
    practice.append(sectionTitle('02', 'Trace, then write', 'First row with guides. Second row on your own.'), makeGrid(letter, model));
    const footer = el('footer', 'footer');
    footer.append(el('span', 'foot-caption', 'Nepali handwriting practice'));
    const match = model?.source.match(/^https:\/\/learning\.cehrd\.gov\.np\/[^?#]*#page=([1-9]\d*)$/);
    if (model && match) {
        const source = el('a', 'source', `Stroke reference · Grade 1 workbook, PDF p. ${match[1]}`);
        source.href = model.source;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        footer.append(source);
    }
    else {
        footer.append(el('span', 'reference', 'Printed form · no stroke order shown'));
    }
    page.append(header, makeExample(letter, roman, example), makeSequence(model), practice, makeWords(letter, example), footer);
    host.replaceChildren(page);
}

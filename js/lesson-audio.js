/**
 * Lesson Audio Controller
 * Binds curated native-style Nepali MP3 recordings onto playable lesson phrases,
 * script alphabet cards, the 36x12 Barakhari matrix, and inline SVG chat dialogues.
 *
 * To scale to additional lessons, add a new lessonId block to
 * LESSON_AUDIO_MANIFEST and drop the corresponding MP3 files into
 * assets/audio/<lessonId>/.
 */
(function () {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const VOWELS = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'];
    const CONSONANTS = [
        'क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ',
        'ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न',
        'प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व',
        'श', 'ष', 'स', 'ह', 'क्ष', 'त्र', 'ज्ञ'
    ];
    const MATRAS = ['', 'ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', 'ं', 'ः'];

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function buildScriptMap() {
        const map = {
            'नेपाल': 'assets/audio/script/extras/nepal.mp3',
            'क्य': 'assets/audio/script/extras/kya.mp3',
            'अँ': 'assets/audio/script/extras/am_chandra.mp3',
            'कृषि': 'assets/audio/script/extras/krishi.mp3',
            'क्र': 'assets/audio/script/extras/kra.mp3'
        };
        VOWELS.forEach((v, i) => {
            map[v] = `assets/audio/script/vowels/v${pad2(i)}.mp3`;
        });
        CONSONANTS.forEach((c, r) => {
            const suffix = r === 23 ? '?v=2' : '';
            MATRAS.forEach((m, col) => {
                map[c + m] = `assets/audio/script/barakhari/r${pad2(r)}_c${pad2(col)}.mp3${suffix}`;
            });
        });
        return map;
    }

    const SCRIPT_AUDIO_MAP = buildScriptMap();

    const LESSON_AUDIO_MANIFEST = {
        'script-basics': SCRIPT_AUDIO_MAP,
        'barakhari-matrix': SCRIPT_AUDIO_MAP,
        'lesson-01': {
            'के छ?': 'assets/audio/lesson-01/ke-cha.mp3',
            'के छ खबर?': 'assets/audio/lesson-01/ke-cha-khabar.mp3',
            'सन्चै?': 'assets/audio/lesson-01/sanchai.mp3',
            'नमस्ते': 'assets/audio/lesson-01/namaste.mp3',
            'नमस्कार': 'assets/audio/lesson-01/namaskar.mp3',
            'शुभ प्रभात': 'assets/audio/lesson-01/subha-prabhat.mp3?v=4',
            'शुभ बिहानी': 'assets/audio/lesson-01/subha-bihani.mp3',
            'के गर्दै छौ?': 'assets/audio/lesson-01/ke-gardai-chau.mp3',
            'के गर्दै हुनुहुन्छ?': 'assets/audio/lesson-01/ke-gardai-hunuhuncha.mp3',
            'खाना खानुभयो?': 'assets/audio/lesson-01/khana-khanubhayo.mp3'
        }
    };

    function createSpeakerIcon(size, extraClass) {
        const icon = document.createElement('span');
        icon.className = extraClass ? `nepali-audio-icon ${extraClass}` : 'nepali-audio-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML =
            `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" ` +
            'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
            '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
            '<path class="audio-wave-outer" d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
            '</svg>';
        return icon;
    }

    const audioCache = new Map();
    let activeAudio = null;
    let activeElement = null;

    function normalizePhrase(text) {
        return (text || '').replace(/\s+/g, ' ').trim();
    }

    function hasDevanagari(text) {
        return /[\u0900-\u097F]/.test(text || '');
    }

    /**
     * Normalizes SVG text lines (stripping decorative quotes, emojis, and
     * trailing parenthetical romanization) while preserving inner quotes like 'शिरीषको फूल'.
     */
    function cleanSvgNepaliLine(raw) {
        let s = normalizePhrase(raw);
        // Strip outer double/curly quotes
        s = s.replace(/^["“”]+|["“”]+$/g, '').trim();
        // Strip trailing parenthetical romanization/English e.g. "ऊ चाहिँ रिक हो। (U chai Rick ho.)"
        s = s.replace(/\s*\([^()\u0900-\u097F]+\)\s*$/, '').trim();
        // Strip emojis / pictographs
        s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').trim();
        // Strip outer quotes again if exposed after removing emoji/paren
        s = s.replace(/^["“”]+|["“”]+$/g, '').trim();
        return normalizePhrase(s);
    }

    function withCacheBust(src) {
        if (src && src.startsWith('assets/audio/lessons/') && !src.includes('?')) {
            return src + '?v=2';
        }
        return src;
    }

    function lookupClip(lessonClips, phrase) {
        if (!lessonClips || !phrase) return null;
        if (lessonClips[phrase]) return withCacheBust(lessonClips[phrase]);
        // Try stripped outer quotes variant
        const stripped = cleanSvgNepaliLine(phrase);
        if (stripped && lessonClips[stripped]) return withCacheBust(lessonClips[stripped]);
        // Try without trailing punctuation
        const noPunct = stripped.replace(/[।.!?]+$/, '').trim();
        if (noPunct && lessonClips[noPunct]) return withCacheBust(lessonClips[noPunct]);
        return null;
    }

    function parseNumAttr(el, name) {
        const val = el.getAttribute(name);
        if (val == null || val.includes('%')) return null;
        const n = parseFloat(val);
        return Number.isFinite(n) ? n : null;
    }

    function parseTranslateOffset(el) {
        let tx = 0;
        let ty = 0;
        let cur = el;
        while (cur && cur.tagName && cur.tagName.toLowerCase() !== 'svg') {
            const tr = cur.getAttribute && cur.getAttribute('transform');
            if (tr) {
                const m = tr.match(/translate\(\s*([-\d.]+)(?:[\s,]+([-\d.]+))?\s*\)/);
                if (m) {
                    tx += parseFloat(m[1]) || 0;
                    ty += parseFloat(m[2]) || 0;
                }
            }
            cur = cur.parentNode;
        }
        return { tx, ty };
    }

    /**
     * Extracts speech/chat bubbles (and standalone Devanagari <text> items) from an inline SVG.
     * Shared by both LessonAudio (click-to-play on lesson pages) and Shadowing Lab.
     */
    function extractSvgBubbles(svg) {
        if (!svg) return [];
        const vbAttr = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
        const vbWidth = vbAttr.length === 4 && Number.isFinite(vbAttr[2]) ? vbAttr[2] : 700;

        const texts = Array.from(svg.querySelectorAll('text')).map((t) => {
            const off = parseTranslateOffset(t);
            const x = (parseNumAttr(t, 'x') || 0) + off.tx;
            const y = (parseNumAttr(t, 'y') || 0) + off.ty;
            return { el: t, x, y, text: normalizePhrase(t.textContent) };
        });

        const rects = Array.from(svg.querySelectorAll('rect'))
            .map((r) => {
                const off = parseTranslateOffset(r);
                const x = parseNumAttr(r, 'x');
                const y = parseNumAttr(r, 'y');
                const w = parseNumAttr(r, 'width');
                const h = parseNumAttr(r, 'height');
                const rx = parseNumAttr(r, 'rx') || 0;
                if (w === null || h === null || w <= 0 || h < 24) return null;
                // Exclude full-canvas background rects
                if (w >= vbWidth * 0.92 && h >= 140) return null;
                return {
                    el: r,
                    x: (x || 0) + off.tx,
                    y: (y || 0) + off.ty,
                    w,
                    h,
                    rx
                };
            })
            .filter(Boolean);

        const usedTexts = new Set();
        const bubbles = [];

        rects.forEach((rect) => {
            const inside = texts.filter((t) =>
                t.x >= rect.x - 8 &&
                t.x <= rect.x + rect.w + 8 &&
                t.y >= rect.y - 4 &&
                t.y <= rect.y + rect.h + 10
            );
            const nepLines = [];
            const engLines = [];
            inside.forEach((t) => {
                if (!t.text) return;
                if (hasDevanagari(t.text)) {
                    const cleaned = cleanSvgNepaliLine(t.text);
                    if (cleaned) nepLines.push(cleaned);
                    usedTexts.add(t.el);
                } else {
                    const eng = t.text.replace(/^\((.+)\)$/, '$1').trim();
                    if (eng && eng.length > 1) engLines.push(eng);
                }
            });
            if (nepLines.length > 0) {
                bubbles.push({
                    type: 'rect',
                    rect,
                    nepali: normalizePhrase(nepLines.join(' ')),
                    english: engLines.join(' ')
                });
            }
        });

        // Standalone Devanagari <text> elements not inside any bubble <rect>
        texts.forEach((t) => {
            if (usedTexts.has(t.el) || !hasDevanagari(t.text)) return;
            const cleaned = cleanSvgNepaliLine(t.text);
            if (!cleaned) return;
            bubbles.push({
                type: 'text',
                textEl: t.el,
                x: t.x,
                y: t.y,
                nepali: cleaned,
                english: ''
            });
        });

        return bubbles;
    }

    function createSvgSpeakerBadge(cx, cy) {
        const badge = document.createElementNS(SVG_NS, 'g');
        badge.setAttribute('class', 'svg-audio-badge');
        badge.setAttribute('transform', `translate(${cx}, ${cy})`);
        badge.setAttribute('aria-hidden', 'true');

        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('class', 'svg-audio-badge-bg');
        circle.setAttribute('cx', '0');
        circle.setAttribute('cy', '0');
        circle.setAttribute('r', '10.5');
        badge.appendChild(circle);

        // Scaled 24x24 speaker icon centered at (0, 0)
        const iconGroup = document.createElementNS(SVG_NS, 'g');
        iconGroup.setAttribute('class', 'svg-audio-badge-icon');
        iconGroup.setAttribute('transform', 'translate(-6.5, -6.5) scale(0.54)');
        iconGroup.setAttribute('fill', 'none');
        iconGroup.setAttribute('stroke-width', '2.3');
        iconGroup.setAttribute('stroke-linecap', 'round');
        iconGroup.setAttribute('stroke-linejoin', 'round');

        const poly = document.createElementNS(SVG_NS, 'polygon');
        poly.setAttribute('points', '11 5 6 9 2 9 2 15 6 15 11 19 11 5');
        iconGroup.appendChild(poly);

        const wave1 = document.createElementNS(SVG_NS, 'path');
        wave1.setAttribute('d', 'M15.54 8.46a5 5 0 0 1 0 7.07');
        iconGroup.appendChild(wave1);

        const wave2 = document.createElementNS(SVG_NS, 'path');
        wave2.setAttribute('d', 'M19.07 4.93a10 10 0 0 1 0 14.14');
        iconGroup.appendChild(wave2);

        badge.appendChild(iconGroup);
        return badge;
    }

    function clearPlayingState() {
        if (activeElement) {
            activeElement.classList.remove('is-playing');
            activeElement = null;
        }
    }

    function stop() {
        if (activeAudio) {
            try {
                activeAudio.pause();
                activeAudio.currentTime = 0;
            } catch (_) {
                // Ignore playback reset errors
            }
            activeAudio = null;
        }
        clearPlayingState();
    }

    function playClip(src, element) {
        stop();

        let audio = audioCache.get(src);
        if (!audio) {
            audio = new Audio(src);
            audio.preload = 'auto';
            audioCache.set(src, audio);
        } else {
            audio.currentTime = 0;
        }

        activeAudio = audio;
        activeElement = element;
        element.classList.add('is-playing');

        const handleDone = () => {
            if (activeAudio === audio) {
                activeAudio = null;
            }
            if (activeElement === element) {
                clearPlayingState();
            }
        };

        audio.onended = handleDone;
        audio.onerror = handleDone;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(handleDone);
        }
    }

    function bindInteractive(el, phrase, src, className, iconSize, iconClass) {
        if (el.dataset.audioBound === '1') return;
        el.dataset.audioBound = '1';
        el.classList.add(className);
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('title', 'Click to listen');
        el.setAttribute('aria-label', `Listen to ${phrase}`);
        el.appendChild(createSpeakerIcon(iconSize, iconClass));

        el.addEventListener('click', (event) => {
            event.preventDefault();
            playClip(src, el);
        });

        el.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                playClip(src, el);
            }
        });
    }

    function bindSvgBubble(svg, bubble, src) {
        if (bubble.type === 'rect') {
            const { x, y, w, h, rx } = bubble.rect;
            const g = document.createElementNS(SVG_NS, 'g');
            g.setAttribute('class', 'svg-chat-bubble-playable');
            g.setAttribute('role', 'button');
            g.setAttribute('tabindex', '0');
            g.setAttribute('aria-label', `Listen to ${bubble.nepali}`);

            const title = document.createElementNS(SVG_NS, 'title');
            title.textContent = 'Click to listen';
            g.appendChild(title);

            const hit = document.createElementNS(SVG_NS, 'rect');
            hit.setAttribute('class', 'svg-bubble-hit');
            hit.setAttribute('x', String(x));
            hit.setAttribute('y', String(y));
            hit.setAttribute('width', String(w));
            hit.setAttribute('height', String(h));
            if (rx > 0) hit.setAttribute('rx', String(rx));
            g.appendChild(hit);

            // Corner speaker badge inside top-right of bubble
            const cx = x + w - 15;
            const cy = y + Math.min(16, h / 2);
            g.appendChild(createSvgSpeakerBadge(cx, cy));

            g.addEventListener('click', (event) => {
                event.preventDefault();
                playClip(src, g);
            });
            g.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    playClip(src, g);
                }
            });

            svg.appendChild(g);
        } else if (bubble.type === 'text' && bubble.textEl) {
            const el = bubble.textEl;
            if (el.getAttribute('data-audio-bound') === '1') return;
            el.setAttribute('data-audio-bound', '1');
            el.classList.add('svg-text-audio-playable');
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('aria-label', `Listen to ${bubble.nepali}`);

            el.addEventListener('click', (event) => {
                event.preventDefault();
                playClip(src, el);
            });
            el.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    playClip(src, el);
                }
            });
        }
    }

    function attach(container, lessonId) {
        stop();
        if (!container || !lessonId) return;

        const lessonClips = LESSON_AUDIO_MANIFEST[lessonId] ||
            (/^lesson-/.test(lessonId) ? window.LESSON_AUDIO_PHRASES : null);
        if (!lessonClips) return;

        // 1. Alphabet cards (.alphabet-cell containing .nepali-char)
        container.querySelectorAll('.alphabet-cell').forEach((cell) => {
            const charEl = cell.querySelector('.nepali-char');
            if (!charEl) return;
            const phrase = normalizePhrase(charEl.textContent);
            const src = lessonClips[phrase];
            if (!src) return;
            bindInteractive(cell, phrase, src, 'alphabet-audio-playable', 12, 'nepali-audio-icon-corner');
        });

        // 2. Barakhari full matrix cells (.barakhari-full-table td)
        container.querySelectorAll('.barakhari-full-table td').forEach((td) => {
            const span = td.querySelector('.nepali-font');
            if (!span) return;
            const phrase = normalizePhrase(span.textContent);
            const src = lessonClips[phrase];
            if (!src) return;
            span.dataset.audioBound = '1'; // Handled at cell level
            bindInteractive(td, phrase, src, 'barakhari-cell-playable', 11, 'nepali-audio-icon-corner');
        });

        // 3. Inline .nepali-font phrases
        container.querySelectorAll('.nepali-font').forEach((el) => {
            if (el.dataset.audioBound === '1') return;
            const phrase = normalizePhrase(el.textContent);
            const src = lookupClip(lessonClips, phrase);
            if (!src) return;
            bindInteractive(el, phrase, src, 'nepali-audio-playable', 14, '');
        });

        // 4. Inline SVG chat dialogues & illustrated Nepali bubbles
        container.querySelectorAll('svg').forEach((svg) => {
            if (svg.dataset.svgAudioBound === '1') return;
            // Skip tiny UI/speaker icons
            if (svg.closest('.nepali-audio-icon') || svg.closest('.lesson-shadowing-btn')) return;
            const bubbles = extractSvgBubbles(svg);
            let boundAny = false;
            bubbles.forEach((b) => {
                const src = lookupClip(lessonClips, b.nepali);
                if (!src) return;
                bindSvgBubble(svg, b, src);
                boundAny = true;
            });
            if (boundAny) {
                svg.dataset.svgAudioBound = '1';
            }
        });
    }

    window.LessonAudio = {
        attach,
        stop,
        manifest: LESSON_AUDIO_MANIFEST,
        extractSvgBubbles,
        cleanSvgNepaliLine
    };
})();

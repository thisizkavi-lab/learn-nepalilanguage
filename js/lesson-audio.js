/**
 * Lesson Audio Controller
 * Binds curated native-style Nepali MP3 recordings onto playable lesson phrases,
 * script alphabet cards, and the 36x12 Barakhari matrix.
 *
 * To scale to additional lessons, add a new lessonId block to
 * LESSON_AUDIO_MANIFEST and drop the corresponding MP3 files into
 * assets/audio/<lessonId>/.
 */
(function () {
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
            let src = lessonClips[phrase];
            if (!src) return;
            if (src.startsWith('assets/audio/lessons/') && !src.includes('?')) {
                src += '?v=2';
            }
            bindInteractive(el, phrase, src, 'nepali-audio-playable', 14, '');
        });
    }

    window.LessonAudio = {
        attach,
        stop,
        manifest: LESSON_AUDIO_MANIFEST
    };
})();

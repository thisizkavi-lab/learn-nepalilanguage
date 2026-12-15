/**
 * Lesson Audio Controller
 * Binds curated native-style Nepali MP3 recordings directly onto existing
 * .nepali-font phrase elements with a subtle inline speaker icon.
 *
 * To scale to additional lessons, add a new lessonId block to
 * LESSON_AUDIO_MANIFEST and drop the corresponding MP3 files into
 * assets/audio/<lessonId>/.
 */
(function () {
    const LESSON_AUDIO_MANIFEST = {
        'lesson-01': {
            'के छ?': 'assets/audio/lesson-01/ke-cha.mp3',
            'के छ खबर?': 'assets/audio/lesson-01/ke-cha-khabar.mp3',
            'सन्चै?': 'assets/audio/lesson-01/sanchai.mp3',
            'नमस्ते': 'assets/audio/lesson-01/namaste.mp3',
            'नमस्कार': 'assets/audio/lesson-01/namaskar.mp3',
            'शुभ प्रभात': 'assets/audio/lesson-01/subha-prabhat.mp3?v=3',
            'शुभ बिहानी': 'assets/audio/lesson-01/subha-bihani.mp3',
            'के गर्दै छौ?': 'assets/audio/lesson-01/ke-gardai-chau.mp3',
            'के गर्दै हुनुहुन्छ?': 'assets/audio/lesson-01/ke-gardai-hunuhuncha.mp3',
            'खाना खानुभयो?': 'assets/audio/lesson-01/khana-khanubhayo.mp3'
        }
    };

    const SPEAKER_SVG =
        '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
        '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
        '<path class="audio-wave-outer" d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
        '</svg>';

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

    function attach(container, lessonId) {
        stop();
        if (!container || !lessonId) return;

        const lessonClips = LESSON_AUDIO_MANIFEST[lessonId];
        if (!lessonClips) return;

        const phraseEls = container.querySelectorAll('.nepali-font');
        phraseEls.forEach((el) => {
            if (el.dataset.audioBound === '1') return;

            const phrase = normalizePhrase(el.textContent);
            const src = lessonClips[phrase];
            if (!src) return;

            el.dataset.audioBound = '1';
            el.classList.add('nepali-audio-playable');
            el.setAttribute('role', 'button');
            el.setAttribute('tabindex', '0');
            el.setAttribute('title', 'Click to listen');
            el.setAttribute('aria-label', `Listen to ${phrase}`);

            const icon = document.createElement('span');
            icon.className = 'nepali-audio-icon';
            icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = SPEAKER_SVG;
            el.appendChild(icon);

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
        });
    }

    window.LessonAudio = {
        attach,
        stop,
        manifest: LESSON_AUDIO_MANIFEST
    };
})();

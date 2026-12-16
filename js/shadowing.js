/**
 * Learn Nepali — Shadowing Lab
 * Artico-inspired expression picker & active shadowing player covering
 * all 96 numbered lessons (lesson-01 through lesson-96) using verified MP3 clips.
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'nepali-shadowing-state-v1';
    const ESSENTIAL_LIMIT = 8;

    const state = {
        lessons: [],            // Ordered array of numbered lessons with extracted phrases
        lessonsById: new Map(), // lessonId -> lesson object
        allPhrasesByKey: new Map(), // phraseKey -> phrase object
        activeLessonId: null,   // 'lesson-01' ... 'lesson-96' or '__saved__'
        view: 'picker',         // 'picker' | 'session' | 'summary'
        filterMode: 'essential', // 'essential' | 'all' | 'needs' | 'saved'
        searchQuery: '',
        selectedKeys: new Set(),
        sessionQueue: [],
        sessionIndex: 0,
        hideNepali: false,
        hideEnglish: false,
        loopMode: false,
        playbackRate: 1.0,
        ratings: {},            // phraseKey -> 'needs' | 'closer' | 'easy'
        saved: {},              // phraseKey -> true
        lastLessonId: 'lesson-01'
    };

    // Audio & Recording runtime state
    const audioCache = new Map();
    let activeAudio = null;
    let loopTimer = null;
    let previewBtnActive = null;
    let mediaRecorder = null;
    let recordedChunks = [];
    let recordedUrl = null;
    let recordedAudio = null;
    let isRecording = false;

    // DOM references
    const dom = {};

    function cacheDom() {
        const ids = [
            'shadowing-menu-toggle', 'shadowing-sidebar', 'shadowing-backdrop',
            'theme-toggle', 'global-mastered-count', 'global-mastered-bar',
            'open-saved-deck-btn', 'sidebar-saved-count', 'lesson-filter-input',
            'shadowing-lesson-nav', 'crumb-category', 'crumb-lesson',
            'hero-lesson-title', 'hero-lesson-subtitle', 'hero-lesson-meta',
            'study-lesson-link', 'practice-tab-btn',
            'picker-view', 'picker-heading', 'start-practice-btn', 'selected-count-badge',
            'filter-essential-btn', 'filter-all-btn', 'filter-needs-btn', 'filter-saved-btn',
            'count-essential', 'count-all', 'count-needs', 'count-saved',
            'phrase-filter-input', 'select-all-btn', 'clear-all-btn',
            'expression-grid', 'picker-empty', 'picker-empty-msg', 'picker-reset-btn',
            'session-view', 'back-to-picker-btn', 'session-counter', 'session-progress-fill',
            'toggle-nepali-btn', 'toggle-english-btn', 'card-save-btn', 'card-save-label',
            'shadow-cue-pill', 'shadow-cue-text',
            'card-nepali-wrap', 'card-nepali-text', 'card-support-wrap',
            'card-roman-text', 'card-english-text', 'card-hidden-placeholder',
            'btn-listen', 'btn-listen-label', 'btn-loop', 'btn-speed', 'speed-btn-label',
            'speed-popover', 'speed-readout', 'speed-reset-btn',
            'speed-minus-btn', 'speed-plus-btn', 'speed-slider',
            'btn-record', 'btn-record-label', 'btn-play-mine',
            'btn-prev-card', 'btn-next-card',
            'summary-view', 'summary-title', 'summary-subtitle',
            'sum-easy', 'sum-closer', 'sum-needs',
            'summary-retry-needs-btn', 'summary-again-btn', 'summary-picker-btn', 'summary-next-lesson-btn',
            'lesson-stepper', 'stepper-prev', 'stepper-prev-title', 'stepper-next', 'stepper-next-title'
        ];
        ids.forEach((id) => {
            dom[id] = document.getElementById(id);
        });
    }

    // ─── Persistence ────────────────────────────────────────────────────
    function loadSavedState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                if (parsed.ratings && typeof parsed.ratings === 'object') state.ratings = parsed.ratings;
                if (parsed.saved && typeof parsed.saved === 'object') state.saved = parsed.saved;
                if (typeof parsed.playbackRate === 'number' && parsed.playbackRate >= 0.5 && parsed.playbackRate <= 1.5) {
                    state.playbackRate = parsed.playbackRate;
                }
                if (typeof parsed.lastLessonId === 'string') state.lastLessonId = parsed.lastLessonId;
            }
        } catch (_) {
            // Ignore storage read errors
        }
    }

    function persistState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                ratings: state.ratings,
                saved: state.saved,
                playbackRate: state.playbackRate,
                lastLessonId: state.lastLessonId
            }));
        } catch (_) {
            // Ignore storage write errors
        }
    }

    // ─── Helpers ────────────────────────────────────────────────────────
    function normalizePhrase(text) {
        return (text || '').replace(/\s+/g, ' ').trim();
    }

    function cleanText(text) {
        return (text || '').replace(/\s+/g, ' ').trim();
    }

    function hasDevanagari(text) {
        return /[\u0900-\u097F]/.test(text || '');
    }

    function resolveAudioSrc(lessonId, phrase) {
        const manifest = window.LessonAudio && window.LessonAudio.manifest;
        let src = null;
        if (manifest && manifest[lessonId] && manifest[lessonId][phrase]) {
            src = manifest[lessonId][phrase];
        } else if (window.LESSON_AUDIO_PHRASES && window.LESSON_AUDIO_PHRASES[phrase]) {
            src = window.LESSON_AUDIO_PHRASES[phrase];
        }
        if (src && src.startsWith('assets/audio/lessons/') && !src.includes('?')) {
            src += '?v=2';
        }
        return src;
    }

    /**
     * Extracts romanization and English meaning surrounding a .nepali-font element
     * across Learn Nepali's lesson HTML patterns (list items, tables, grid cards, inline).
     */
    function extractPhraseContext(spanEl) {
        let roman = '';
        let english = '';

        // 1. Check immediate text node after span or its parent <strong> for "(Romanization)" or "— English"
        function inspectAfter(node) {
            let sib = node.nextSibling;
            let guard = 0;
            while (sib && guard < 4) {
                guard++;
                if (sib.nodeType === Node.TEXT_NODE) {
                    const t = cleanText(sib.textContent);
                    if (t) {
                        const parenMatch = t.match(/^\(([^)]+)\)/);
                        if (parenMatch && !roman) {
                            const inside = cleanText(parenMatch[1]);
                            // If parenthetical looks like romanization vs short English gloss
                            if (!hasDevanagari(inside)) {
                                roman = inside;
                            }
                        }
                        const dashMatch = t.match(/[—–\-:]\s*(.+)$/);
                        if (dashMatch && !english) {
                            const afterDash = cleanText(dashMatch[1]);
                            if (afterDash && !hasDevanagari(afterDash) && afterDash.length > 1) {
                                english = afterDash;
                            }
                        }
                    }
                } else if (sib.nodeType === Node.ELEMENT_NODE) {
                    const tag = sib.tagName;
                    if (tag === 'BR') {
                        sib = sib.nextSibling;
                        continue;
                    }
                    if (tag === 'EM' || tag === 'I') {
                        const emText = cleanText(sib.textContent);
                        const meaningMatch = emText.match(/^Meaning(?:\s+in\s+everyday\s+use)?:\s*(.+)$/i);
                        if (meaningMatch && !english) {
                            english = cleanText(meaningMatch[1]);
                        } else if (!english && emText && !hasDevanagari(emText)) {
                            english = emText;
                        }
                    }
                    break;
                }
                sib = sib.nextSibling;
            }
        }

        inspectAfter(spanEl);
        if (spanEl.parentElement && (spanEl.parentElement.tagName === 'STRONG' || spanEl.parentElement.tagName === 'B')) {
            inspectAfter(spanEl.parentElement);
        }

        // 2. Table row pattern: [Nepali, Romanization, English] or [Nepali, English]
        const tr = spanEl.closest('tr');
        if (tr) {
            const cells = Array.from(tr.querySelectorAll('td')).map((td) => cleanText(td.textContent));
            const nonNepali = cells.filter((c) => c && !hasDevanagari(c));
            if (nonNepali.length >= 2) {
                if (!roman) roman = nonNepali[0];
                if (!english) english = nonNepali[1];
            } else if (nonNepali.length === 1 && !english) {
                english = nonNepali[0];
            }
        }

        // 3. List item pattern: <li><strong><span class="nepali-font">...</span> (Roman)</strong><br><em>Meaning: ...</em></li>
        const li = spanEl.closest('li');
        if (li && !english) {
            const em = li.querySelector('em');
            if (em) {
                const emText = cleanText(em.textContent);
                const m = emText.match(/^Meaning(?:\s+in\s+everyday\s+use)?:\s*(.+)$/i);
                english = m ? cleanText(m[1]) : emText;
            }
        }

        // 4. Card/div sibling pattern (Lessons 30-96):
        //    <div><span class="nepali-font">...</span></div>
        //    <div>English translation</div>
        if (!english && spanEl.parentElement && spanEl.parentElement.tagName === 'DIV') {
            const nextDiv = spanEl.parentElement.nextElementSibling;
            if (nextDiv && nextDiv.tagName === 'DIV' && !nextDiv.querySelector('.nepali-font')) {
                const txt = cleanText(nextDiv.textContent);
                if (txt && !hasDevanagari(txt) && txt.length <= 160) {
                    english = txt;
                }
            }
        }

        // Clean up if roman and english accidentally duplicated
        if (roman && english && roman.toLowerCase() === english.toLowerCase()) {
            roman = '';
        }
        // Trim overly verbose parenthetical commentary inside Meaning
        if (english.length > 140) {
            english = english.slice(0, 137).replace(/\s+\S*$/, '') + '…';
        }

        return { roman, english };
    }

    function extractLessonSubtitle(doc) {
        const ps = Array.from(doc.querySelectorAll('p'));
        for (const p of ps) {
            const txt = cleanText(p.textContent);
            if (txt && txt.length >= 24 && !hasDevanagari(txt)) {
                return txt.length > 135 ? txt.slice(0, 132).replace(/\s+\S*$/, '') + '…' : txt;
            }
        }
        return 'Listen to natural Nepali pronunciation, shadow aloud, and track your fluency.';
    }

    function buildLessonIndex() {
        if (typeof courseData === 'undefined' || !Array.isArray(courseData)) return;
        const parser = new DOMParser();

        courseData.forEach((part) => {
            (part.categories || []).forEach((cat) => {
                (cat.lessons || []).forEach((lesson) => {
                    if (!/^lesson-\d+$/.test(lesson.id)) return;
                    const doc = parser.parseFromString(lesson.content || '', 'text/html');
                    const spans = Array.from(doc.querySelectorAll('.nepali-font'));
                    const seen = new Set();
                    const phrases = [];

                    spans.forEach((span) => {
                        const nepali = normalizePhrase(span.textContent);
                        if (!nepali || seen.has(nepali)) return;
                        const audioSrc = resolveAudioSrc(lesson.id, nepali);
                        if (!audioSrc) return;
                        seen.add(nepali);

                        const ctx = extractPhraseContext(span);
                        const key = `${lesson.id}::${nepali}`;
                        const item = {
                            key,
                            lessonId: lesson.id,
                            lessonTitle: lesson.title,
                            nepali,
                            roman: ctx.roman,
                            english: ctx.english,
                            audioSrc,
                            essential: phrases.length < ESSENTIAL_LIMIT
                        };
                        phrases.push(item);
                        state.allPhrasesByKey.set(key, item);
                    });

                    // Also include inline SVG chat dialogue bubbles (e.g. WhatsApp/mistri chats)
                    if (window.LessonAudio && typeof window.LessonAudio.extractSvgBubbles === 'function') {
                        Array.from(doc.querySelectorAll('svg')).forEach((svg) => {
                            const bubbles = window.LessonAudio.extractSvgBubbles(svg);
                            bubbles.forEach((b) => {
                                const nepali = normalizePhrase(b.nepali);
                                if (!nepali || seen.has(nepali)) return;
                                const audioSrc = resolveAudioSrc(lesson.id, nepali);
                                if (!audioSrc) return;
                                seen.add(nepali);

                                const key = `${lesson.id}::${nepali}`;
                                const item = {
                                    key,
                                    lessonId: lesson.id,
                                    lessonTitle: lesson.title,
                                    nepali,
                                    roman: '',
                                    english: b.english || '',
                                    audioSrc,
                                    essential: phrases.length < ESSENTIAL_LIMIT
                                };
                                phrases.push(item);
                                state.allPhrasesByKey.set(key, item);
                            });
                        });
                    }

                    if (phrases.length === 0) return;

                    const numMatch = lesson.id.match(/lesson-(\d+)/);
                    const lessonObj = {
                        id: lesson.id,
                        num: numMatch ? numMatch[1] : '',
                        title: lesson.title,
                        cleanTitle: lesson.title.replace(/^\d+\s+/, ''),
                        partTitle: part.part,
                        categoryTitle: cat.title,
                        subtitle: extractLessonSubtitle(doc),
                        phrases
                    };
                    state.lessons.push(lessonObj);
                    state.lessonsById.set(lesson.id, lessonObj);
                });
            });
        });
    }

    // ─── Audio & Shadowing Loop Engine ──────────────────────────────────
    function clearLoopTimer() {
        if (loopTimer) {
            clearTimeout(loopTimer);
            loopTimer = null;
        }
    }

    function stopAllAudio() {
        clearLoopTimer();
        if (activeAudio) {
            try {
                activeAudio.pause();
                activeAudio.currentTime = 0;
                activeAudio.onended = null;
                activeAudio.onerror = null;
            } catch (_) {}
            activeAudio = null;
        }
        if (recordedAudio) {
            try {
                recordedAudio.pause();
                recordedAudio.currentTime = 0;
            } catch (_) {}
        }
        if (previewBtnActive) {
            previewBtnActive.classList.remove('is-playing');
            previewBtnActive = null;
        }
        updateListenButtonState(false);
        hideCuePill();
    }

    function getAudioElement(src) {
        let audio = audioCache.get(src);
        if (!audio) {
            audio = new Audio(src);
            audio.preload = 'auto';
            audioCache.set(src, audio);
        }
        return audio;
    }

    function playPreview(src, btnEl) {
        const wasSame = previewBtnActive === btnEl && activeAudio && !activeAudio.paused;
        stopAllAudio();
        if (wasSame) return;

        const audio = getAudioElement(src);
        audio.currentTime = 0;
        audio.playbackRate = state.playbackRate;
        activeAudio = audio;
        previewBtnActive = btnEl;
        btnEl.classList.add('is-playing');

        const done = () => {
            if (activeAudio === audio) activeAudio = null;
            if (previewBtnActive === btnEl) {
                btnEl.classList.remove('is-playing');
                previewBtnActive = null;
            }
        };
        audio.onended = done;
        audio.onerror = done;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(done);
    }

    function showCuePill(text, mode) {
        dom['shadow-cue-text'].textContent = text;
        dom['shadow-cue-pill'].className = 'shadow-cue-pill' + (mode ? ` is-${mode}` : '');
        dom['shadow-cue-pill'].hidden = false;
    }

    function hideCuePill() {
        if (dom['shadow-cue-pill']) {
            dom['shadow-cue-pill'].hidden = true;
        }
    }

    function updateListenButtonState(playing) {
        if (!dom['btn-listen']) return;
        dom['btn-listen'].classList.toggle('is-playing', playing);
        dom['btn-listen-label'].textContent = playing ? 'Stop' : 'Listen';
    }

    function playCurrentSessionCard() {
        const item = state.sessionQueue[state.sessionIndex];
        if (!item) return;

        clearLoopTimer();
        if (activeAudio) {
            try {
                activeAudio.pause();
                activeAudio.currentTime = 0;
                activeAudio.onended = null;
            } catch (_) {}
        }

        const audio = getAudioElement(item.audioSrc);
        audio.currentTime = 0;
        audio.playbackRate = state.playbackRate;
        activeAudio = audio;
        updateListenButtonState(true);
        showCuePill(state.loopMode ? 'Listen carefully…' : 'Playing native audio…', '');

        const handleEnd = () => {
            if (activeAudio !== audio) return;
            if (state.loopMode && state.view === 'session') {
                // Proportional pause so learner can shadow aloud
                const clipSecs = (audio.duration && isFinite(audio.duration)) ? audio.duration : 2.0;
                const pauseMs = Math.max(1600, Math.min(4800, Math.round((clipSecs / state.playbackRate) * 1150 + 700)));
                showCuePill('Repeat aloud now…', 'repeat');
                loopTimer = setTimeout(() => {
                    if (state.loopMode && state.view === 'session') {
                        playCurrentSessionCard();
                    }
                }, pauseMs);
            } else {
                activeAudio = null;
                updateListenButtonState(false);
                hideCuePill();
            }
        };

        audio.onended = handleEnd;
        audio.onerror = () => {
            activeAudio = null;
            updateListenButtonState(false);
            hideCuePill();
        };

        const p = audio.play();
        if (p && typeof p.catch === 'function') {
            p.catch(() => {
                activeAudio = null;
                updateListenButtonState(false);
                hideCuePill();
            });
        }
    }

    // ─── Voice Recorder (Record & Compare) ──────────────────────────────
    function clearRecordedClip() {
        if (isRecording && mediaRecorder) {
            try { mediaRecorder.stop(); } catch (_) {}
        }
        isRecording = false;
        if (recordedUrl) {
            URL.revokeObjectURL(recordedUrl);
            recordedUrl = null;
        }
        recordedAudio = null;
        if (dom['btn-record']) {
            dom['btn-record'].classList.remove('is-recording');
            dom['btn-record-label'].textContent = 'Record';
        }
        if (dom['btn-play-mine']) {
            dom['btn-play-mine'].hidden = true;
        }
    }

    async function toggleRecording() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
            showCuePill('Microphone recording is not supported in this browser.', '');
            return;
        }

        if (isRecording && mediaRecorder) {
            mediaRecorder.stop();
            return;
        }

        stopAllAudio();
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recordedChunks = [];
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) recordedChunks.push(e.data);
            };
            mediaRecorder.onstop = () => {
                isRecording = false;
                stream.getTracks().forEach((t) => t.stop());
                dom['btn-record'].classList.remove('is-recording');
                dom['btn-record-label'].textContent = 'Record';
                hideCuePill();
                if (recordedChunks.length > 0) {
                    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
                    const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
                    recordedUrl = URL.createObjectURL(blob);
                    recordedAudio = new Audio(recordedUrl);
                    dom['btn-play-mine'].hidden = false;
                }
            };
            isRecording = true;
            dom['btn-record'].classList.add('is-recording');
            dom['btn-record-label'].textContent = 'Stop rec';
            showCuePill('Recording your voice…', 'recording');
            mediaRecorder.start();
        } catch (_) {
            showCuePill('Allow microphone access to record and compare.', '');
        }
    }

    function playRecordedVoice() {
        if (!recordedAudio) return;
        stopAllAudio();
        recordedAudio.currentTime = 0;
        showCuePill('Playing your recording…', 'repeat');
        recordedAudio.onended = () => hideCuePill();
        recordedAudio.play().catch(() => hideCuePill());
    }

    // ─── Sidebar Rendering ──────────────────────────────────────────────
    function updateGlobalStats() {
        const total = state.allPhrasesByKey.size;
        let mastered = 0;
        Object.keys(state.ratings).forEach((k) => {
            if (state.ratings[k] === 'easy' && state.allPhrasesByKey.has(k)) mastered++;
        });
        dom['global-mastered-count'].textContent = `${mastered} / ${total}`;
        const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
        dom['global-mastered-bar'].style.width = `${pct}%`;

        const savedCount = Object.keys(state.saved).filter((k) => state.saved[k] && state.allPhrasesByKey.has(k)).length;
        dom['sidebar-saved-count'].textContent = String(savedCount);
        dom['open-saved-deck-btn'].classList.toggle('is-active', state.activeLessonId === '__saved__');
    }

    function renderSidebar() {
        const query = (dom['lesson-filter-input'].value || '').trim().toLowerCase();
        const container = dom['shadowing-lesson-nav'];
        container.innerHTML = '';

        // Group lessons by Part -> Category
        const grouped = new Map();
        state.lessons.forEach((lesson) => {
            if (query) {
                const hay = `${lesson.id} ${lesson.title} ${lesson.categoryTitle}`.toLowerCase();
                if (!hay.includes(query)) return;
            }
            if (!grouped.has(lesson.partTitle)) grouped.set(lesson.partTitle, new Map());
            const catMap = grouped.get(lesson.partTitle);
            if (!catMap.has(lesson.categoryTitle)) catMap.set(lesson.categoryTitle, []);
            catMap.get(lesson.categoryTitle).push(lesson);
        });

        if (grouped.size === 0) {
            const p = document.createElement('p');
            p.style.cssText = 'padding:16px 8px;font-size:0.82rem;color:var(--text-muted);';
            p.textContent = 'No lessons match that filter.';
            container.appendChild(p);
            return;
        }

        grouped.forEach((catMap, partTitle) => {
            const partEl = document.createElement('div');
            partEl.className = 'shad-nav-part';
            const partHeader = document.createElement('div');
            partHeader.className = 'shad-nav-part-title';
            partHeader.textContent = partTitle;
            partEl.appendChild(partHeader);

            catMap.forEach((lessons, catTitle) => {
                const catHeader = document.createElement('div');
                catHeader.className = 'shad-nav-cat-title';
                catHeader.textContent = catTitle;
                partEl.appendChild(catHeader);

                const ul = document.createElement('ul');
                ul.className = 'shad-nav-list';

                lessons.forEach((lesson) => {
                    const li = document.createElement('li');
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'shad-nav-item' + (state.activeLessonId === lesson.id ? ' is-active' : '');
                    btn.dataset.lessonId = lesson.id;

                    const easyCount = lesson.phrases.filter((p) => state.ratings[p.key] === 'easy').length;
                    const practicedCount = lesson.phrases.filter((p) => Boolean(state.ratings[p.key])).length;

                    const titleSpan = document.createElement('span');
                    titleSpan.className = 'shad-nav-item-title';
                    titleSpan.textContent = lesson.title;

                    const metaSpan = document.createElement('span');
                    metaSpan.className = 'shad-nav-item-meta';
                    if (easyCount === lesson.phrases.length && lesson.phrases.length > 0) {
                        const dot = document.createElement('span');
                        dot.className = 'shad-nav-dot';
                        dot.title = 'All phrases mastered';
                        metaSpan.appendChild(dot);
                    } else if (practicedCount > 0) {
                        const dot = document.createElement('span');
                        dot.className = 'shad-nav-dot is-partial';
                        dot.title = `${practicedCount} practiced`;
                        metaSpan.appendChild(dot);
                    }
                    const countText = document.createElement('span');
                    countText.textContent = String(lesson.phrases.length);
                    metaSpan.appendChild(countText);

                    btn.appendChild(titleSpan);
                    btn.appendChild(metaSpan);
                    btn.addEventListener('click', () => {
                        selectLesson(lesson.id);
                        closeMobileSidebar();
                    });
                    li.appendChild(btn);
                    ul.appendChild(li);
                });

                partEl.appendChild(ul);
            });

            container.appendChild(partEl);
        });
    }

    // ─── Active Lesson / Deck Resolution ────────────────────────────────
    function getCurrentDeck() {
        if (state.activeLessonId === '__saved__') {
            const phrases = Array.from(state.allPhrasesByKey.values()).filter((p) => state.saved[p.key]);
            return {
                id: '__saved__',
                title: 'Saved Phrases',
                cleanTitle: 'Saved Phrases',
                partTitle: 'Personal Deck',
                categoryTitle: 'Bookmarks',
                subtitle: 'Shadow the phrases you bookmarked across all 96 lessons.',
                phrases
            };
        }
        return state.lessonsById.get(state.activeLessonId) || state.lessons[0];
    }

    function selectLesson(lessonId, skipHash) {
        stopAllAudio();
        clearRecordedClip();

        if (lessonId === '__saved__') {
            state.activeLessonId = '__saved__';
        } else if (state.lessonsById.has(lessonId)) {
            state.activeLessonId = lessonId;
            state.lastLessonId = lessonId;
            persistState();
        } else if (state.lessons.length > 0) {
            state.activeLessonId = state.lessons[0].id;
        }

        if (!skipHash && state.activeLessonId) {
            const targetHash = state.activeLessonId === '__saved__' ? '#saved' : `#${state.activeLessonId}`;
            if (window.location.hash !== targetHash) {
                history.replaceState(null, '', targetHash);
            }
        }

        const deck = getCurrentDeck();
        state.view = 'picker';
        state.searchQuery = '';
        dom['phrase-filter-input'].value = '';
        state.filterMode = deck.id === '__saved__' ? 'all' : 'essential';

        // Default selection: Essential phrases (up to 8) for lessons, or all for Saved deck
        state.selectedKeys.clear();
        const defaults = deck.id === '__saved__'
            ? deck.phrases
            : deck.phrases.filter((p) => p.essential);
        defaults.forEach((p) => state.selectedKeys.add(p.key));

        renderHeaderAndStepper(deck);
        renderSidebar();
        updateGlobalStats();
        showView('picker');
        renderPicker(deck);
    }

    function renderHeaderAndStepper(deck) {
        dom['crumb-category'].textContent = deck.categoryTitle;
        dom['crumb-lesson'].textContent = deck.id === '__saved__'
            ? 'Saved phrases'
            : `Lesson ${deck.num}`;
        dom['hero-lesson-title'].textContent = deck.cleanTitle;
        dom['hero-lesson-subtitle'].textContent = deck.subtitle;

        // Study tab link (if present)
        if (dom['study-lesson-link']) {
            dom['study-lesson-link'].href = deck.id === '__saved__' ? 'index.html' : `index.html#${deck.id}`;
        }

        // Hero meta chips
        const total = deck.phrases.length;
        const easy = deck.phrases.filter((p) => state.ratings[p.key] === 'easy').length;
        const needs = deck.phrases.filter((p) => state.ratings[p.key] === 'needs').length;
        dom['hero-lesson-meta'].innerHTML =
            `<span class="hero-meta-chip">${total} ${total === 1 ? 'phrase' : 'phrases'}</span>` +
            `<span class="hero-meta-chip"><i class="rating-dot dot-green"></i> ${easy} easy to say</span>` +
            (needs > 0 ? `<span class="hero-meta-chip"><i class="rating-dot dot-amber"></i> ${needs} needs practice</span>` : '');

        // Bottom lesson stepper
        if (deck.id === '__saved__') {
            dom['lesson-stepper'].hidden = true;
            return;
        }
        dom['lesson-stepper'].hidden = false;
        const idx = state.lessons.findIndex((l) => l.id === deck.id);
        const prev = idx > 0 ? state.lessons[idx - 1] : null;
        const next = idx >= 0 && idx < state.lessons.length - 1 ? state.lessons[idx + 1] : null;

        if (prev) {
            dom['stepper-prev'].classList.remove('is-hidden');
            dom['stepper-prev'].href = `#${prev.id}`;
            dom['stepper-prev-title'].textContent = `Lesson ${prev.num} · ${prev.cleanTitle}`;
            dom['stepper-prev'].onclick = (e) => { e.preventDefault(); selectLesson(prev.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
        } else {
            dom['stepper-prev'].classList.add('is-hidden');
        }

        if (next) {
            dom['stepper-next'].classList.remove('is-hidden');
            dom['stepper-next'].href = `#${next.id}`;
            dom['stepper-next-title'].textContent = `Lesson ${next.num} · ${next.cleanTitle}`;
            dom['stepper-next'].onclick = (e) => { e.preventDefault(); selectLesson(next.id); window.scrollTo({ top: 0, behavior: 'smooth' }); };
        } else {
            dom['stepper-next'].classList.add('is-hidden');
        }
    }

    // ─── View Switching ─────────────────────────────────────────────────
    function showView(viewName) {
        state.view = viewName;
        dom['picker-view'].hidden = viewName !== 'picker';
        dom['session-view'].hidden = viewName !== 'session';
        dom['summary-view'].hidden = viewName !== 'summary';
    }

    // ─── VIEW 1: Picker Rendering ───────────────────────────────────────
    function getFilteredPhrases(deck) {
        let list = deck.phrases;
        if (state.filterMode === 'essential') {
            list = list.filter((p) => p.essential);
        } else if (state.filterMode === 'needs') {
            list = list.filter((p) => state.ratings[p.key] === 'needs');
        } else if (state.filterMode === 'saved') {
            list = list.filter((p) => Boolean(state.saved[p.key]));
        }
        if (state.searchQuery) {
            const q = state.searchQuery.toLowerCase();
            list = list.filter((p) =>
                p.nepali.toLowerCase().includes(q) ||
                (p.roman && p.roman.toLowerCase().includes(q)) ||
                (p.english && p.english.toLowerCase().includes(q))
            );
        }
        return list;
    }

    function updateSelectedButton() {
        const count = state.selectedKeys.size;
        dom['selected-count-badge'].textContent = String(count);
        dom['start-practice-btn'].disabled = count === 0;
    }

    function renderPicker(deck) {
        const essentialCount = deck.phrases.filter((p) => p.essential).length;
        const allCount = deck.phrases.length;
        const needsCount = deck.phrases.filter((p) => state.ratings[p.key] === 'needs').length;
        const savedCount = deck.phrases.filter((p) => Boolean(state.saved[p.key])).length;

        dom['count-essential'].textContent = String(essentialCount);
        dom['count-all'].textContent = String(allCount);
        dom['count-needs'].textContent = String(needsCount);
        dom['count-saved'].textContent = String(savedCount);

        dom['filter-essential-btn'].hidden = deck.id === '__saved__' || allCount <= ESSENTIAL_LIMIT;
        if (dom['filter-essential-btn'].hidden && state.filterMode === 'essential') {
            state.filterMode = 'all';
        }

        document.querySelectorAll('.filter-pill').forEach((btn) => {
            btn.classList.toggle('is-active', btn.dataset.filter === state.filterMode);
        });

        const visible = getFilteredPhrases(deck);
        const grid = dom['expression-grid'];
        grid.innerHTML = '';

        if (visible.length === 0) {
            dom['picker-empty'].hidden = false;
            dom['picker-empty-msg'].textContent = deck.id === '__saved__' && allCount === 0
                ? 'You have not saved any phrases yet. Bookmark phrases during practice to build your personal deck.'
                : 'No phrases match this filter.';
            dom['picker-reset-btn'].hidden = deck.id === '__saved__' && allCount === 0;
            updateSelectedButton();
            return;
        }

        dom['picker-empty'].hidden = true;

        visible.forEach((item) => {
            const isSelected = state.selectedKeys.has(item.key);
            const rating = state.ratings[item.key];

            const card = document.createElement('div');
            card.className = 'expr-card' + (isSelected ? ' is-selected' : '');
            card.setAttribute('role', 'checkbox');
            card.setAttribute('aria-checked', String(isSelected));
            card.setAttribute('tabindex', '0');

            // Top row: status badge + checkmark
            const top = document.createElement('div');
            top.className = 'expr-card-top';

            const badges = document.createElement('div');
            badges.className = 'expr-card-badges';
            if (rating) {
                const pill = document.createElement('span');
                pill.className = 'expr-status-pill';
                const dotClass = rating === 'easy' ? 'dot-green' : rating === 'closer' ? 'dot-blue' : 'dot-amber';
                const label = rating === 'easy' ? 'Easy' : rating === 'closer' ? 'Closer' : 'Practice';
                pill.innerHTML = `<i class="rating-dot ${dotClass}"></i>${label}`;
                badges.appendChild(pill);
            }

            const check = document.createElement('span');
            check.className = 'expr-check';
            check.setAttribute('aria-hidden', 'true');
            check.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

            top.appendChild(badges);
            top.appendChild(check);

            // Body: Nepali + Roman + English
            const body = document.createElement('div');
            const nep = document.createElement('div');
            nep.className = 'expr-nepali';
            nep.lang = 'ne';
            nep.textContent = item.nepali;
            body.appendChild(nep);

            if (item.roman) {
                const rom = document.createElement('div');
                rom.className = 'expr-roman';
                rom.textContent = item.roman;
                body.appendChild(rom);
            }
            if (item.english) {
                const eng = document.createElement('div');
                eng.className = 'expr-english';
                eng.textContent = item.english;
                body.appendChild(eng);
            }

            // Footer: optional lesson tag (in Saved deck) + preview speaker button
            const footer = document.createElement('div');
            footer.className = 'expr-card-footer';
            if (deck.id === '__saved__') {
                const tag = document.createElement('span');
                tag.className = 'expr-card-lesson-tag';
                tag.textContent = item.lessonTitle;
                footer.appendChild(tag);
            }

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'expr-play-btn';
            playBtn.setAttribute('aria-label', `Preview ${item.nepali}`);
            playBtn.innerHTML =
                '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
                '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
                '</svg>';
            playBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                playPreview(item.audioSrc, playBtn);
            });
            footer.appendChild(playBtn);

            card.appendChild(top);
            card.appendChild(body);
            card.appendChild(footer);

            const toggleSelect = () => {
                if (state.selectedKeys.has(item.key)) {
                    state.selectedKeys.delete(item.key);
                    card.classList.remove('is-selected');
                    card.setAttribute('aria-checked', 'false');
                } else {
                    state.selectedKeys.add(item.key);
                    card.classList.add('is-selected');
                    card.setAttribute('aria-checked', 'true');
                }
                updateSelectedButton();
            };

            card.addEventListener('click', toggleSelect);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleSelect();
                }
            });

            grid.appendChild(card);
        });

        updateSelectedButton();
    }

    // ─── VIEW 2: Active Shadowing Session ───────────────────────────────
    function startSession(customQueue) {
        stopAllAudio();
        clearRecordedClip();
        const deck = getCurrentDeck();
        const queue = customQueue || deck.phrases.filter((p) => state.selectedKeys.has(p.key));
        if (!queue.length) return;

        state.sessionQueue = queue;
        state.sessionIndex = 0;
        showView('session');
        renderSessionCard(true);
    }

    function renderSessionCard(autoPlay) {
        stopAllAudio();
        clearRecordedClip();
        closeSpeedPopover();

        const total = state.sessionQueue.length;
        const item = state.sessionQueue[state.sessionIndex];
        if (!item) return;

        dom['session-counter'].textContent = `${state.sessionIndex + 1} / ${total}`;
        dom['session-progress-fill'].style.width = `${Math.round(((state.sessionIndex + 1) / total) * 100)}%`;

        dom['card-nepali-text'].textContent = item.nepali;
        dom['card-roman-text'].textContent = item.roman || '';
        dom['card-roman-text'].hidden = !item.roman;
        dom['card-english-text'].textContent = item.english || '';
        dom['card-english-text'].hidden = !item.english;

        applyCardVisibility();

        // Save bookmark state
        const isSaved = Boolean(state.saved[item.key]);
        dom['card-save-btn'].setAttribute('aria-pressed', String(isSaved));
        dom['card-save-label'].textContent = isSaved ? 'Saved' : 'Save';

        // Loop button state
        dom['btn-loop'].setAttribute('aria-pressed', String(state.loopMode));

        // Rating pills
        const currentRating = state.ratings[item.key] || '';
        document.querySelectorAll('.rating-pill').forEach((btn) => {
            btn.classList.toggle('is-selected', btn.dataset.rating === currentRating);
        });

        // Prev / Next buttons
        dom['btn-prev-card'].disabled = state.sessionIndex === 0;
        dom['btn-next-card'].innerHTML = state.sessionIndex === total - 1
            ? 'Finish <span aria-hidden="true">✓</span>'
            : 'Next <span aria-hidden="true">→</span>';

        if (autoPlay) {
            playCurrentSessionCard();
        }
    }

    function applyCardVisibility() {
        dom['card-nepali-wrap'].hidden = state.hideNepali;
        dom['card-support-wrap'].hidden = state.hideEnglish;
        dom['card-hidden-placeholder'].hidden = !(state.hideNepali && state.hideEnglish);

        dom['toggle-nepali-btn'].setAttribute('aria-pressed', String(state.hideNepali));
        dom['toggle-nepali-btn'].textContent = state.hideNepali ? 'Show Nepali' : 'Hide Nepali';

        dom['toggle-english-btn'].setAttribute('aria-pressed', String(state.hideEnglish));
        dom['toggle-english-btn'].textContent = state.hideEnglish ? 'Show English' : 'Hide English';
    }

    // ─── VIEW 3: Session Complete Summary ───────────────────────────────
    function showSummary() {
        stopAllAudio();
        clearRecordedClip();
        showView('summary');

        const queue = state.sessionQueue;
        const easy = queue.filter((p) => state.ratings[p.key] === 'easy').length;
        const closer = queue.filter((p) => state.ratings[p.key] === 'closer').length;
        const needs = queue.filter((p) => state.ratings[p.key] === 'needs').length;

        dom['sum-easy'].textContent = String(easy);
        dom['sum-closer'].textContent = String(closer);
        dom['sum-needs'].textContent = String(needs);
        dom['summary-subtitle'].textContent = `You shadowed ${queue.length} ${queue.length === 1 ? 'expression' : 'expressions'} in this session.`;

        dom['summary-retry-needs-btn'].hidden = needs === 0;

        const deck = getCurrentDeck();
        const idx = state.lessons.findIndex((l) => l.id === deck.id);
        const nextLesson = idx >= 0 && idx < state.lessons.length - 1 ? state.lessons[idx + 1] : null;
        dom['summary-next-lesson-btn'].hidden = !nextLesson;
        if (nextLesson) {
            dom['summary-next-lesson-btn'].textContent = `Next: Lesson ${nextLesson.num} →`;
            dom['summary-next-lesson-btn'].onclick = () => selectLesson(nextLesson.id);
        }

        renderHeaderAndStepper(deck);
        renderSidebar();
        updateGlobalStats();
    }

    // ─── Speed Controls ─────────────────────────────────────────────────
    function setSpeed(val) {
        const clamped = Math.max(0.5, Math.min(1.5, Math.round(val * 20) / 20));
        state.playbackRate = clamped;
        const formatted = `${clamped.toFixed(2)}x`;
        dom['speed-btn-label'].textContent = formatted;
        dom['speed-readout'].textContent = formatted;
        dom['speed-slider'].value = String(clamped);

        document.querySelectorAll('.speed-preset-btn').forEach((btn) => {
            btn.classList.toggle('is-active', Math.abs(parseFloat(btn.dataset.speed) - clamped) < 0.01);
        });

        if (activeAudio) {
            activeAudio.playbackRate = clamped;
        }
        persistState();
    }

    function closeSpeedPopover() {
        if (!dom['speed-popover']) return;
        dom['speed-popover'].hidden = true;
        dom['btn-speed'].setAttribute('aria-expanded', 'false');
    }

    // ─── Mobile Sidebar ─────────────────────────────────────────────────
    function openMobileSidebar() {
        dom['shadowing-sidebar'].classList.add('open');
        dom['shadowing-backdrop'].classList.add('visible');
        dom['shadowing-menu-toggle'].setAttribute('aria-expanded', 'true');
    }

    function closeMobileSidebar() {
        dom['shadowing-sidebar'].classList.remove('open');
        dom['shadowing-backdrop'].classList.remove('visible');
        dom['shadowing-menu-toggle'].setAttribute('aria-expanded', 'false');
    }

    // ─── Event Wiring ───────────────────────────────────────────────────
    function bindEvents() {
        // Theme toggle
        dom['theme-toggle'].addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem('nepali-theme', next); } catch (_) {}
        });

        // Mobile sidebar drawer
        dom['shadowing-menu-toggle'].addEventListener('click', () => {
            if (dom['shadowing-sidebar'].classList.contains('open')) closeMobileSidebar();
            else openMobileSidebar();
        });
        dom['shadowing-backdrop'].addEventListener('click', closeMobileSidebar);

        // Sidebar search & Saved phrases deck
        dom['lesson-filter-input'].addEventListener('input', renderSidebar);
        dom['open-saved-deck-btn'].addEventListener('click', () => {
            selectLesson('__saved__');
            closeMobileSidebar();
        });

        // Practice tab button (if present) returns to picker if in session/summary
        if (dom['practice-tab-btn']) {
            dom['practice-tab-btn'].addEventListener('click', () => {
                if (state.view !== 'picker') {
                    stopAllAudio();
                    clearRecordedClip();
                    showView('picker');
                    renderPicker(getCurrentDeck());
                }
            });
        }

        // Picker filter pills
        document.querySelectorAll('.filter-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                state.filterMode = btn.dataset.filter;
                renderPicker(getCurrentDeck());
            });
        });

        dom['phrase-filter-input'].addEventListener('input', (e) => {
            state.searchQuery = e.target.value.trim();
            renderPicker(getCurrentDeck());
        });

        dom['picker-reset-btn'].addEventListener('click', () => {
            state.filterMode = 'all';
            state.searchQuery = '';
            dom['phrase-filter-input'].value = '';
            renderPicker(getCurrentDeck());
        });

        dom['select-all-btn'].addEventListener('click', () => {
            getFilteredPhrases(getCurrentDeck()).forEach((p) => state.selectedKeys.add(p.key));
            renderPicker(getCurrentDeck());
        });

        dom['clear-all-btn'].addEventListener('click', () => {
            getFilteredPhrases(getCurrentDeck()).forEach((p) => state.selectedKeys.delete(p.key));
            renderPicker(getCurrentDeck());
        });

        dom['start-practice-btn'].addEventListener('click', () => startSession());

        // Session controls
        dom['back-to-picker-btn'].addEventListener('click', () => {
            stopAllAudio();
            clearRecordedClip();
            showView('picker');
            renderPicker(getCurrentDeck());
        });

        dom['toggle-nepali-btn'].addEventListener('click', () => {
            state.hideNepali = !state.hideNepali;
            applyCardVisibility();
        });

        dom['toggle-english-btn'].addEventListener('click', () => {
            state.hideEnglish = !state.hideEnglish;
            applyCardVisibility();
        });

        dom['card-save-btn'].addEventListener('click', () => {
            const item = state.sessionQueue[state.sessionIndex];
            if (!item) return;
            if (state.saved[item.key]) {
                delete state.saved[item.key];
            } else {
                state.saved[item.key] = true;
            }
            persistState();
            const isSaved = Boolean(state.saved[item.key]);
            dom['card-save-btn'].setAttribute('aria-pressed', String(isSaved));
            dom['card-save-label'].textContent = isSaved ? 'Saved' : 'Save';
            updateGlobalStats();
        });

        dom['btn-listen'].addEventListener('click', () => {
            if (activeAudio && !activeAudio.paused) {
                stopAllAudio();
            } else if (loopTimer) {
                stopAllAudio();
            } else {
                playCurrentSessionCard();
            }
        });

        dom['btn-loop'].addEventListener('click', () => {
            state.loopMode = !state.loopMode;
            dom['btn-loop'].setAttribute('aria-pressed', String(state.loopMode));
            if (state.loopMode) {
                if (!activeAudio || activeAudio.paused) {
                    playCurrentSessionCard();
                }
            } else {
                clearLoopTimer();
                if (!activeAudio || activeAudio.paused) {
                    updateListenButtonState(false);
                    hideCuePill();
                }
            }
        });

        // Speed popover
        dom['btn-speed'].addEventListener('click', (e) => {
            e.stopPropagation();
            const opening = dom['speed-popover'].hidden;
            dom['speed-popover'].hidden = !opening;
            dom['btn-speed'].setAttribute('aria-expanded', String(opening));
        });

        dom['speed-popover'].addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', closeSpeedPopover);

        dom['speed-slider'].addEventListener('input', (e) => setSpeed(parseFloat(e.target.value)));
        dom['speed-minus-btn'].addEventListener('click', () => setSpeed(state.playbackRate - 0.05));
        dom['speed-plus-btn'].addEventListener('click', () => setSpeed(state.playbackRate + 0.05));
        dom['speed-reset-btn'].addEventListener('click', () => setSpeed(1.0));
        document.querySelectorAll('.speed-preset-btn').forEach((btn) => {
            btn.addEventListener('click', () => setSpeed(parseFloat(btn.dataset.speed)));
        });

        // Record & Compare
        dom['btn-record'].addEventListener('click', toggleRecording);
        dom['btn-play-mine'].addEventListener('click', playRecordedVoice);

        // Ratings
        document.querySelectorAll('.rating-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                const item = state.sessionQueue[state.sessionIndex];
                if (!item) return;
                const val = btn.dataset.rating;
                state.ratings[item.key] = val;
                persistState();
                document.querySelectorAll('.rating-pill').forEach((b) => {
                    b.classList.toggle('is-selected', b.dataset.rating === val);
                });
                updateGlobalStats();
                renderHeaderAndStepper(getCurrentDeck());
            });
        });

        // Session Prev / Next
        dom['btn-prev-card'].addEventListener('click', () => {
            if (state.sessionIndex > 0) {
                state.sessionIndex--;
                renderSessionCard(true);
            }
        });

        dom['btn-next-card'].addEventListener('click', () => {
            if (state.sessionIndex < state.sessionQueue.length - 1) {
                state.sessionIndex++;
                renderSessionCard(true);
            } else {
                showSummary();
            }
        });

        // Summary buttons
        dom['summary-retry-needs-btn'].addEventListener('click', () => {
            const needsList = state.sessionQueue.filter((p) => state.ratings[p.key] === 'needs');
            if (needsList.length > 0) startSession(needsList);
        });
        dom['summary-again-btn'].addEventListener('click', () => startSession(state.sessionQueue));
        dom['summary-picker-btn'].addEventListener('click', () => {
            showView('picker');
            renderPicker(getCurrentDeck());
        });

        // Keyboard shortcuts in active session
        document.addEventListener('keydown', (e) => {
            if (state.view !== 'session') return;
            const tag = (e.target && e.target.tagName) || '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (e.code === 'Space') {
                e.preventDefault();
                dom['btn-listen'].click();
            } else if (e.key === 'l' || e.key === 'L') {
                e.preventDefault();
                dom['btn-loop'].click();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                dom['btn-next-card'].click();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                if (!dom['btn-prev-card'].disabled) dom['btn-prev-card'].click();
            } else if (e.key === '1') {
                document.querySelector('.rating-pill[data-rating="needs"]').click();
            } else if (e.key === '2') {
                document.querySelector('.rating-pill[data-rating="closer"]').click();
            } else if (e.key === '3') {
                document.querySelector('.rating-pill[data-rating="easy"]').click();
            } else if (e.key === 'Escape') {
                closeSpeedPopover();
            }
        });

        // Hash navigation
        window.addEventListener('hashchange', () => {
            const hash = window.location.hash.replace(/^#/, '');
            if (hash === 'saved') selectLesson('__saved__', true);
            else if (state.lessonsById.has(hash)) selectLesson(hash, true);
        });
    }

    // ─── Init ───────────────────────────────────────────────────────────
    function init() {
        cacheDom();
        loadSavedState();
        buildLessonIndex();
        bindEvents();
        setSpeed(state.playbackRate);

        const initialHash = window.location.hash.replace(/^#/, '');
        if (initialHash === 'saved') {
            selectLesson('__saved__', true);
        } else if (state.lessonsById.has(initialHash)) {
            selectLesson(initialHash, true);
        } else if (state.lessonsById.has(state.lastLessonId)) {
            selectLesson(state.lastLessonId, false);
        } else if (state.lessons.length > 0) {
            selectLesson(state.lessons[0].id, false);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

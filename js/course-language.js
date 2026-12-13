/**
 * Teaching-language previews. The original Nepali examples and authored English
 * remain the source of truth; a translation is applied only as a complete unit.
 *
 * Integration:
 *   const loading = CourseLanguage.init({ onChange: refreshCourse });
 *   // getLocale() is available synchronously, before `loading` settles.
 *   const result = await CourseLanguage.resolveLesson(originalLesson);
 *   // Guard async lesson rendering in the caller, then use result.title/content.
 *   // Set prose language from result.locale, but keep layout containers LTR.
 *   CourseLanguage.refreshStatus(result);
 *
 * `getTitle(id, fallback)` is a navigation-label helper. `resolveLesson()` always
 * verifies the current raw title/content and supplies the authoritative title.
 * `ui(key, fallback)` and `getStrings()` expose plain UI strings. {count} tokens
 * in those strings are left for the caller to replace.
 */
(function () {
    'use strict';

    const SUPPORTED = ['en', 'ja', 'ar'];
    const PREFERENCE_KEY = 'nepali-teaching-language-v1';
    const scriptUrl = document.currentScript?.src || new URL('js/course-language.js', document.baseURI).href;
    const dataRoot = new URL('../content/teaching/', scriptUrl);
    const LOCALES = {
        en: { name: 'English', dir: 'ltr' },
        ja: { name: '日本語', dir: 'ltr' },
        ar: { name: 'العربية', dir: 'rtl' }
    };
    const STRINGS = {
        en: {
            learnFrom: 'Learn from', lessons: 'Lessons', findLesson: 'Find a lesson',
            lessonSearchPlaceholder: 'Topic or lesson number', searchResults: '{count} lessons found',
            searchNoResults: 'No matching lessons. Try another topic.', previous: 'Previous', next: 'Next',
            onThisPage: 'On this page', writing: 'Writing', reading: 'Reading', vocabulary: 'Vocabulary',
            toggleLessonMenu: 'Toggle lesson menu', openLessonSearch: 'Find a lesson', skipLesson: 'Skip to lesson',
            vocabularyLibrary: 'Vocabulary Library', previewCoverage: 'Japanese and Arabic previews: {count} starter units',
            loadingLanguage: 'Loading the lesson language…', translationDraft: 'Translation draft',
            translatedDraft: 'Preview of {count} starter units. This translation has not been reviewed.',
            translatedReviewed: 'Translation available for {count} starter units.',
            missingTitle: 'This lesson is in English',
            missingBody: 'The translation preview currently covers {count} starter units. The complete course remains available in English.',
            staleTitle: 'Showing the current English lesson',
            staleBody: 'The lesson has changed since this translation was prepared.',
            unavailableTitle: 'Showing English',
            unavailableBody: 'The translation could not be loaded or verified.',
            retry: 'Try again'
        },
        ja: {
            learnFrom: '解説の言語', lessons: 'レッスン', findLesson: 'レッスンを探す',
            lessonSearchPlaceholder: 'テーマまたはレッスン番号', searchResults: '{count}件のレッスンが見つかりました',
            searchNoResults: '該当するレッスンがありません。別の言葉で検索してください。', previous: '前へ', next: '次へ',
            onThisPage: 'このページの内容', writing: '書く', reading: '読む', vocabulary: '語彙',
            toggleLessonMenu: 'レッスンメニューを開閉', openLessonSearch: 'レッスンを探す', skipLesson: '本文へ移動',
            vocabularyLibrary: '語彙ライブラリー', previewCoverage: '導入{count}単元の翻訳プレビュー',
            loadingLanguage: '解説を読み込んでいます…', translationDraft: '翻訳の下書き',
            translatedDraft: '導入{count}単元のプレビューです。この翻訳は未確認の下書きです。',
            translatedReviewed: '導入{count}単元の翻訳を利用できます。',
            missingTitle: 'このレッスンは英語で表示します',
            missingBody: '翻訳プレビューの対象は導入{count}単元です。すべてのレッスンを英語で読むことができます。',
            staleTitle: '最新版の英語の解説を表示します',
            staleBody: '翻訳の作成後に元のレッスンが更新されています。',
            unavailableTitle: '英語で表示します',
            unavailableBody: '翻訳を読み込めないか、内容の検証ができませんでした。',
            retry: '再試行'
        },
        ar: {
            learnFrom: 'لغة الشرح', lessons: 'الدروس', findLesson: 'ابحث عن درس',
            lessonSearchPlaceholder: 'الموضوع أو رقم الدرس', searchResults: 'عدد الدروس المطابقة: {count}',
            searchNoResults: 'لا توجد دروس مطابقة. جرّب موضوعًا آخر.', previous: 'السابق', next: 'التالي',
            onThisPage: 'في هذه الصفحة', writing: 'الكتابة', reading: 'القراءة', vocabulary: 'المفردات',
            toggleLessonMenu: 'فتح قائمة الدروس أو إغلاقها', openLessonSearch: 'ابحث عن درس', skipLesson: 'انتقل إلى الدرس',
            vocabularyLibrary: 'مكتبة المفردات', previewCoverage: 'معاينة ترجمة {count} وحدات تمهيدية',
            loadingLanguage: 'جارٍ تحميل لغة الشرح…', translationDraft: 'مسودة ترجمة',
            translatedDraft: 'معاينة لـ{count} وحدات تمهيدية. هذه الترجمة مسودة لم تُراجَع بعد.',
            translatedReviewed: 'الترجمة متاحة لـ{count} وحدات تمهيدية.',
            missingTitle: 'هذا الدرس معروض بالإنجليزية',
            missingBody: 'تشمل معاينة الترجمة حاليًا {count} وحدات تمهيدية. يبقى المنهج الكامل متاحًا بالإنجليزية.',
            staleTitle: 'نعرض النسخة الإنجليزية الحالية',
            staleBody: 'تغيّر الدرس الأصلي بعد إعداد هذه الترجمة.',
            unavailableTitle: 'نعرض الدرس بالإنجليزية',
            unavailableBody: 'تعذّر تحميل الترجمة أو التحقق منها.',
            retry: 'حاول مجددًا'
        }
    };
    const state = {
        locale: 'en', epoch: 0, onChange: null, manifest: null,
        manifestPromise: null, editions: new Map(), pendingEditions: new Map(),
        loadErrors: new Map(), rejectedLessons: new Set(), initialized: false
    };
    const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
    const isRevision = value => typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);
    const countUnits = () => state.manifest ? Object.keys(state.manifest.lessons).length : 5;
    const withCount = text => text.replaceAll('{count}', String(countUnits()));

    function getStrings() {
        const strings = { ...STRINGS.en, ...STRINGS[state.locale] };
        const overrides = state.editions.get(state.locale)?.ui;
        if (isObject(overrides)) {
            Object.entries(overrides).forEach(([key, value]) => {
                if (typeof value === 'string' && value.trim()) strings[key] = value;
            });
        }
        return strings;
    }

    function ui(key, fallback = key) {
        const value = getStrings()[key];
        return typeof value === 'string' ? value : fallback;
    }

    function readInitialLocale() {
        const requested = new URL(window.location.href).searchParams.get('learn');
        if (SUPPORTED.includes(requested)) return requested;
        try {
            const saved = localStorage.getItem(PREFERENCE_KEY);
            if (SUPPORTED.includes(saved)) return saved;
        } catch (_) { /* The course remains usable without browser storage. */ }
        return 'en';
    }

    function persistLocale(locale) {
        try { localStorage.setItem(PREFERENCE_KEY, locale); } catch (_) { /* Optional preference only. */ }
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('learn', locale);
            history.replaceState(history.state, '', url.pathname + url.search + url.hash);
        } catch (_) { /* Language selection still works when URL updates are unavailable. */ }
    }

    function renderControls(busy = false) {
        const host = document.getElementById('course-language-controls');
        if (!host) return;
        host.classList.add('course-language-controls');
        host.lang = state.locale;
        host.dir = LOCALES[state.locale].dir;
        let select = host.querySelector('#course-language-select');
        if (!select) {
            const label = document.createElement('label');
            label.htmlFor = 'course-language-select';
            label.id = 'course-language-label';
            select = document.createElement('select');
            select.id = 'course-language-select';
            select.setAttribute('aria-describedby', 'course-language-coverage');
            SUPPORTED.forEach(locale => {
                const option = document.createElement('option');
                option.value = locale;
                option.lang = locale;
                option.dir = LOCALES[locale].dir;
                option.textContent = LOCALES[locale].name;
                select.appendChild(option);
            });
            select.addEventListener('change', () => { void setLocale(select.value); });
            const coverage = document.createElement('small');
            coverage.id = 'course-language-coverage';
            host.replaceChildren(label, select, coverage);
        }
        host.querySelector('#course-language-label').textContent = ui('learnFrom');
        select.value = state.locale;
        select.setAttribute('aria-busy', String(busy));
        host.querySelector('#course-language-coverage').textContent = withCount(ui('previewCoverage'));
    }

    async function fetchJson(name) {
        const response = await fetch(new URL(name, dataRoot), { credentials: 'same-origin', cache: 'no-cache' });
        if (!response.ok) throw new Error('Teaching-language resource is unavailable.');
        const data = await response.json();
        if (!isObject(data) || data.schemaVersion !== 1) throw new Error('Unsupported teaching-language resource.');
        return data;
    }

    async function loadManifest() {
        if (state.manifest) return state.manifest;
        if (!state.manifestPromise) {
            state.manifestPromise = fetchJson('source.json').then(data => {
                if (!Array.isArray(data.locales) || !isObject(data.lessons)) throw new Error('Invalid source manifest.');
                state.manifest = data;
                return data;
            }).catch(error => {
                state.manifestPromise = null;
                throw error;
            });
        }
        return state.manifestPromise;
    }

    async function ensureLocale(locale) {
        if (locale === 'en') return null;
        if (state.editions.has(locale) && state.manifest) return state.editions.get(locale);
        if (state.loadErrors.has(locale)) throw state.loadErrors.get(locale);
        if (!state.pendingEditions.has(locale)) {
            const promise = Promise.all([loadManifest(), fetchJson(`${locale}.json`)]).then(([manifest, edition]) => {
                if (!manifest.locales.includes(locale) || edition.locale !== locale || edition.dir !== LOCALES[locale].dir || !isObject(edition.lessons)) {
                    throw new Error('Invalid translation edition.');
                }
                state.editions.set(locale, edition);
                state.pendingEditions.delete(locale);
                return edition;
            }).catch(error => {
                state.pendingEditions.delete(locale);
                state.loadErrors.set(locale, error);
                throw error;
            });
            state.pendingEditions.set(locale, promise);
        }
        return state.pendingEditions.get(locale);
    }

    function init({ onChange } = {}) {
        if (typeof onChange === 'function') state.onChange = onChange;
        if (!state.initialized) {
            state.locale = readInitialLocale();
            state.initialized = true;
        }
        const epoch = state.epoch;
        const locale = state.locale;
        renderControls(locale !== 'en');
        if (locale === 'en') return Promise.resolve();
        showLoading();
        return ensureLocale(locale).catch(() => {}).then(() => {
            if (epoch === state.epoch && locale === state.locale) renderControls(false);
        });
    }

    async function setLocale(locale) {
        if (!SUPPORTED.includes(locale)) return false;
        state.locale = locale;
        state.initialized = true;
        state.loadErrors.delete(locale); // Selecting a language again is an explicit retry.
        const epoch = ++state.epoch;
        persistLocale(locale);
        renderControls(locale !== 'en');
        if (locale !== 'en') showLoading();
        else refreshStatus({ status: 'english', requestedLocale: 'en' });
        try { await ensureLocale(locale); } catch (_) { /* resolveLesson supplies a truthful English fallback. */ }
        if (epoch !== state.epoch || locale !== state.locale) return false;
        renderControls(false);
        if (state.onChange) await state.onChange(locale);
        return true;
    }

    function getTitle(id, fallback) {
        if (state.locale === 'en' || state.rejectedLessons.has(`${state.locale}:${id}`)) return fallback;
        const original = state.manifest?.lessons[id];
        const translated = state.editions.get(state.locale)?.lessons[id];
        return original && translated && isRevision(original.sourceRevision) &&
            translated.sourceRevision === original.sourceRevision &&
            typeof translated.title === 'string' && translated.title.trim()
            ? translated.title : fallback;
    }

    function englishResult(lesson, requestedLocale, status, reason = '') {
        return {
            title: lesson.title, content: lesson.content || '', locale: 'en', dir: 'ltr',
            requestedLocale, status, reviewStatus: 'original', lessonId: lesson.id, reason
        };
    }

    async function sha256(text) {
        if (!window.crypto?.subtle || typeof TextEncoder === 'undefined') throw new Error('Source verification is unavailable.');
        const bytes = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
    }

    function validateTemplate(template, slotCount) {
        if (typeof template !== 'string' || !template.trim()) throw new Error('A translated block is empty or not text.');
        const counts = new Array(slotCount).fill(0);
        const residue = template.replace(/\{\{([^{}]*)\}\}/g, (_, token) => {
            if (!/^(0|[1-9]\d*)$/.test(token) || Number(token) >= slotCount) throw new Error('Unknown translation placeholder.');
            counts[Number(token)]++;
            return '';
        });
        if (residue.includes('{{') || residue.includes('}}') || counts.some(count => count !== 1)) {
            throw new Error('A translation placeholder is missing or repeated.');
        }
    }

    function nodeAtPath(fragment, path) {
        if (!Array.isArray(path) || !path.length || path.some(index => !Number.isInteger(index) || index < 0)) {
            throw new Error('Invalid source block path.');
        }
        let node = fragment;
        path.forEach(index => { node = node?.children[index]; });
        if (!node || node.nodeType !== Node.ELEMENT_NODE) throw new Error('A source block no longer exists.');
        return node;
    }

    function captureBlocks(fragment, original, translated) {
        if (!Array.isArray(original.blocks) || !original.blocks.length || !isObject(translated.blocks)) throw new Error('Invalid block collection.');
        const ids = original.blocks.map(block => block.id);
        if (ids.some(id => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length ||
            Object.keys(translated.blocks).length !== ids.length || ids.some(id => !Object.hasOwn(translated.blocks, id))) {
            throw new Error('The translation does not cover the complete lesson.');
        }
        const capturedNodes = new Set();
        return original.blocks.map(block => {
            const node = nodeAtPath(fragment, block.path);
            if (capturedNodes.has(node)) throw new Error('A source block is repeated.');
            capturedNodes.add(node);
            if (typeof block.tag !== 'string' || node.tagName.toLowerCase() !== block.tag.toLowerCase()) throw new Error('A source block changed type.');
            if (typeof block.sourceHtml !== 'string' || node.innerHTML !== block.sourceHtml) throw new Error('A source block changed.');
            if (!Array.isArray(block.slots)) throw new Error('Invalid source slots.');
            validateTemplate(block.template, block.slots.length);
            validateTemplate(translated.blocks[block.id], block.slots.length);
            const children = Array.from(node.childNodes);
            const elementIndices = new Set();
            const slots = block.slots.map(slot => {
                if (!isObject(slot) || typeof slot.source !== 'string') throw new Error('Invalid source slot.');
                if (slot.type === 'text') {
                    if (!slot.source) throw new Error('An immutable text slot is empty.');
                    return { type: 'text', source: slot.source };
                }
                if (slot.type !== 'element' || !Number.isInteger(slot.childIndex) || slot.childIndex < 0 || elementIndices.has(slot.childIndex)) {
                    throw new Error('Invalid element slot.');
                }
                const child = children[slot.childIndex];
                if (!child || child.nodeType !== Node.ELEMENT_NODE || child.outerHTML !== slot.source) throw new Error('An embedded source element changed.');
                elementIndices.add(slot.childIndex);
                return { type: 'element', node: child };
            });
            if (node.children.length !== elementIndices.size) throw new Error('An embedded element is missing from the translation.');
            // Verify that the source template and immutable slots really rebuild
            // the direct source text; a changed slot must not alter Nepali text.
            const normalizeWhitespace = text => text.replace(/\s+/g, ' ').trim();
            const marker = index => `\u0000element-${index}\u0000`;
            const sourceText = block.template.replace(/\{\{(\d+)\}\}/g, (_, index) =>
                slots[Number(index)].type === 'element' ? marker(index) : slots[Number(index)].source);
            const originalText = children.map(child => {
                if (child.nodeType === Node.TEXT_NODE) return child.textContent;
                if (child.nodeType === Node.ELEMENT_NODE) return marker(slots.findIndex(slot => slot.node === child));
                return '';
            }).join('');
            if (normalizeWhitespace(sourceText) !== normalizeWhitespace(originalText)) {
                throw new Error('An immutable source text slot changed.');
            }
            return { node, block, template: translated.blocks[block.id], slots };
        });
    }

    function immutableText(source) {
        if (!/[\u0900-\u097f]/.test(source)) return document.createTextNode(source);
        const isolated = document.createElement('bdi');
        isolated.lang = 'ne';
        isolated.dir = 'ltr';
        isolated.className = 'course-nepali-token';
        isolated.appendChild(document.createTextNode(source));
        return isolated;
    }

    function protectOriginalNepali(fragment) {
        fragment.querySelectorAll('span, b, strong, em, i, small, td, th, p, li, code, text').forEach(node => {
            if (node.hasAttribute('data-lesson-block') || node.children.length) return;
            const text = node.textContent;
            // Do not mislabel bilingual text or transliterated explanations as Nepali.
            if (/[\u0900-\u097f]/.test(text) && !/[A-Za-z\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff]/.test(text)) {
                node.setAttribute('lang', 'ne');
                node.setAttribute('dir', 'ltr');
            }
        });
    }

    function applyBlocks(fragment, captures, locale) {
        const dir = LOCALES[locale].dir;
        // Layout direction is independent of the language used in its prose.
        fragment.querySelectorAll('div, section, article, aside, figure, table, thead, tbody, tfoot, tr, colgroup, svg, canvas, math, pre, code, ul, ol')
            .forEach(node => node.setAttribute('dir', 'ltr'));
        captures.forEach(({ node, block, template, slots }) => {
            const pieces = template.split(/(\{\{\d+\}\})/g);
            const replacements = pieces.filter(piece => piece !== '').map(piece => {
                const match = /^\{\{(\d+)\}\}$/.exec(piece);
                if (!match) return document.createTextNode(piece);
                const slot = slots[Number(match[1])];
                return slot.type === 'element' ? slot.node : immutableText(slot.source);
            });
            node.replaceChildren(...replacements);
            node.setAttribute('data-lesson-block', block.id);
            node.setAttribute('lang', locale);
            const containsDiagram = node.matches('div, section, article, aside, figure') &&
                node.querySelector('table, svg, canvas, math, [data-diagram], [data-chart]');
            node.setAttribute('dir', containsDiagram ? 'ltr' : dir);
            node.classList.add('course-localized-block');
            if (containsDiagram && dir === 'rtl') {
                // Keep chart-bearing layout containers LTR while isolating their
                // translated direct prose, without moving the chart itself.
                Array.from(node.childNodes).forEach(child => {
                    if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return;
                    const prose = document.createElement('span');
                    prose.className = 'course-localized-prose';
                    prose.lang = locale;
                    prose.dir = dir;
                    child.replaceWith(prose);
                    prose.appendChild(child);
                });
            }
        });
        protectOriginalNepali(fragment);
    }

    async function resolveLesson(lesson) {
        const requestedLocale = state.locale;
        if (requestedLocale === 'en') return englishResult(lesson, requestedLocale, 'english');
        const rejectionKey = `${requestedLocale}:${lesson.id}`;
        const reject = (status, reason) => {
            state.rejectedLessons.add(rejectionKey);
            return englishResult(lesson, requestedLocale, status, reason);
        };
        let edition;
        try { edition = await ensureLocale(requestedLocale); }
        catch (_) { return reject('unavailable', 'resource-unavailable'); }
        const original = state.manifest?.lessons[lesson.id];
        const translated = edition.lessons[lesson.id];
        if (!original || !translated) return reject('missing', 'outside-preview');
        if (!isRevision(original.sourceRevision) || translated.sourceRevision !== original.sourceRevision) {
            return reject('stale', 'edition-revision-mismatch');
        }
        let currentRevision;
        try { currentRevision = await sha256(`${lesson.title}\n${lesson.content || ''}`); }
        catch (_) { return reject('unavailable', 'verification-unavailable'); }
        if (currentRevision !== original.sourceRevision.toLowerCase()) return reject('stale', 'source-changed');
        if (typeof translated.title !== 'string' || !translated.title.trim()) return reject('unavailable', 'missing-title');
        try {
            const holder = document.createElement('template');
            holder.innerHTML = lesson.content || '';
            // Resolve every original node/slot before a parent block can reorder it.
            const captures = captureBlocks(holder.content, original, translated);
            applyBlocks(holder.content, captures, requestedLocale);
            state.rejectedLessons.delete(rejectionKey);
            const reviewStatus = edition.reviewStatus === 'reviewed' && translated.reviewStatus === 'reviewed' ? 'reviewed' : 'draft';
            return {
                title: translated.title, content: holder.innerHTML, locale: requestedLocale,
                dir: LOCALES[requestedLocale].dir, requestedLocale, status: 'translated',
                reviewStatus, lessonId: lesson.id
            };
        } catch (_) {
            return reject('unavailable', 'invalid-translation-blocks');
        }
    }

    function statusHost() {
        const host = document.getElementById('course-language-status');
        if (!host) return null;
        host.classList.add('course-language-status');
        host.setAttribute('role', 'status');
        host.setAttribute('aria-live', 'polite');
        host.lang = state.locale;
        host.dir = LOCALES[state.locale].dir;
        return host;
    }

    function showLoading() {
        const host = statusHost();
        if (!host) return;
        host.hidden = false;
        host.dataset.state = 'loading';
        host.textContent = STRINGS[state.locale].loadingLanguage;
    }

    function refreshStatus(result) {
        if (!result || result.requestedLocale !== state.locale) return;
        if (result.status === 'loading') {
            showLoading();
            return;
        }
        const host = statusHost();
        if (!host) return;
        host.replaceChildren();
        host.hidden = state.locale === 'en';
        if (host.hidden) return;
        const messages = STRINGS[state.locale];
        let title;
        let body;
        if (result.status === 'translated') {
            title = result.reviewStatus === 'reviewed' ? '' : messages.translationDraft;
            body = result.reviewStatus === 'reviewed' ? messages.translatedReviewed : messages.translatedDraft;
        } else if (result.status === 'missing') {
            title = messages.missingTitle;
            body = messages.missingBody;
        } else if (result.status === 'stale') {
            title = messages.staleTitle;
            body = messages.staleBody;
        } else {
            title = messages.unavailableTitle;
            body = messages.unavailableBody;
        }
        host.dataset.state = result.status;
        if (title) {
            const strong = document.createElement('strong');
            strong.textContent = title;
            host.appendChild(strong);
        }
        const description = document.createElement('span');
        description.textContent = withCount(body);
        host.appendChild(description);
        if (result.status === 'unavailable' && result.reason === 'resource-unavailable') {
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'course-language-retry';
            retry.textContent = messages.retry;
            retry.addEventListener('click', () => { void setLocale(state.locale); });
            host.appendChild(retry);
        }
    }

    window.CourseLanguage = Object.freeze({
        init, setLocale, getLocale: () => state.locale, getTitle,
        resolveLesson, refreshStatus, getStrings, ui
    });
})();

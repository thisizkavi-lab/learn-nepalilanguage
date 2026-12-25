"use strict";
/// <reference path="./writing-prompts-data.ts" />
/** Browse the original writing prompts and keep responses under their existing IDs. */
(function () {
    'use strict';
    const STORAGE_KEY = 'nepali_writing_prompts_drafts_v1';
    const getCue = (n) => window.WRITING_PROMPT_CUES?.[n];
    let galleryY = 0, returnNum = 0, cameFromGallery = false;
    function marked(node, text, phrases = []) {
        // Use text nodes, never HTML from the language corpus. Preserve the entire exact question.
        const spans = phrases.flatMap(phrase => { const a = phrase ? text.indexOf(phrase) : -1; return a < 0 ? [] : [{ a, b: a + phrase.length }]; }).sort((x, y) => x.a - y.a || y.b - x.b);
        node.replaceChildren();
        let end = 0;
        for (const { a, b } of spans) {
            if (a < end)
                continue;
            node.append(text.slice(end, a));
            const m = document.createElement('mark');
            m.textContent = text.slice(a, b);
            node.append(m);
            end = b;
        }
        node.append(text.slice(end));
    }
    const state = {
        activeMode: 'characters',
        activeCategory: 'all',
        searchQuery: '',
        draftsOnly: false,
        showEnglish: true,
        page: 1,
        activePrompt: null,
        drafts: {},
        pendingDrafts: new Map(),
        storageReadFailed: false,
        returnFocus: null,
        navigation: []
    };
    function byId(id) {
        const el = document.getElementById(id);
        if (!el)
            throw new Error(`Missing writing control: ${id}`);
        return el;
    }
    let toastTimer;
    const wordCount = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;
    function getPromptsData() {
        return window.WRITING_PROMPTS_DATA || null;
    }
    function allPrompts() {
        return (getPromptsData()?.categories || []).flatMap(category => category.prompts.map(prompt => ({ prompt, category })));
    }
    function findPromptByNum(num) {
        return allPrompts().find(item => item.prompt.num === Number(num));
    }
    function readDrafts() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw)
            return {};
        const drafts = JSON.parse(raw);
        if (!drafts || typeof drafts !== 'object' || Array.isArray(drafts) ||
            Object.values(drafts).some(text => typeof text !== 'string')) {
            throw new Error('The saved draft collection could not be read.');
        }
        return drafts;
    }
    function loadSavedDrafts() {
        try {
            state.drafts = readDrafts();
        }
        catch (_) {
            state.storageReadFailed = true;
        }
    }
    function hasResponse(num) {
        return typeof state.drafts[num] === 'string' && state.drafts[num].trim().length > 0;
    }
    const side = { plan: new Set(), sketch: new Set() };
    const sidePrefix = 'nepali_writing_compose_v1:';
    function hasDraft(num) {
        return hasResponse(num) || side.plan.has(num) || side.sketch.has(num) || sketchWork.has(num);
    }
    function parseSideKey(key) {
        if (!key?.startsWith(sidePrefix))
            return null;
        const hit = /^(plan|sketch):([1-9]\d*)$/.exec(key.slice(sidePrefix.length));
        return hit ? { kind: hit[1], num: Number(hit[2]) } : null;
    }
    function sideValue(kind, raw) {
        if (!raw)
            return false;
        try {
            const v = JSON.parse(raw);
            return kind === 'sketch' ? Array.isArray(v) && v.some(stroke => Array.isArray(stroke?.points) && stroke.points.length)
                : !!v && typeof v.notes === 'string' && (v.notes.trim().length > 0 || ['theme', 'point', 'scene'].includes(v.template));
        }
        catch {
            return false;
        }
    }
    function loadSideDrafts() {
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i), item = parseSideKey(key);
                if (item && sideValue(item.kind, localStorage.getItem(key)))
                    side[item.kind].add(item.num);
            }
        }
        catch { /* Text drafts still work if local storage is unavailable. */ }
    }
    const metaPrefix = 'nepali_writing_note_v1:';
    const filings = new Map(), planText = new Map(), sketchWork = new Set(), failedSketch = new Set(), dirtySketch = new Set(), failedPlan = new Set();
    function readFiling(num) {
        try {
            const raw = localStorage.getItem(metaPrefix + num);
            if (!raw)
                return;
            const value = JSON.parse(raw);
            if (typeof value.filed === 'boolean' && Number.isFinite(value.updated))
                return value;
        }
        catch { /* Existing writing remains readable if metadata is unavailable. */ }
    }
    function isFiled(num) {
        // Legacy responses, plans and sketches predate explicit filing. Preserve them.
        return filings.get(num)?.filed ?? (hasResponse(num) || side.plan.has(num) || side.sketch.has(num));
    }
    function markWork(num, filed) {
        const value = { filed, updated: Date.now() };
        filings.set(num, value);
        try {
            localStorage.setItem(metaPrefix + num, JSON.stringify(value));
            return true;
        }
        catch {
            return false;
        }
    }
    function readPlanText(n) {
        try {
            const o = JSON.parse(localStorage.getItem(sidePrefix + 'plan:' + n) || 'null');
            planText.set(n, typeof o?.notes === 'string' ? o.notes : '');
        }
        catch { }
    }
    function setSideDraft(num, kind, stored, fromStorage = false) {
        if (!Number.isSafeInteger(num) || (kind !== 'plan' && kind !== 'sketch'))
            return;
        const filed = isFiled(num);
        if (stored)
            side[kind].add(num);
        else
            side[kind].delete(num);
        if (kind === 'plan')
            readPlanText(num);
        if (!fromStorage && stored)
            markWork(num, filed);
        refreshLibraryItem(num);
        updateSaveStatus();
    }
    function refreshLibraryItem(num) {
        // Update a visible row without replacing the active textarea or stealing its caret.
        const row = document.querySelector(`.nw-note-row[data-num="${num}"]`);
        if (row) {
            const preview = row.querySelector('.nw-note-preview');
            const item = findPromptByNum(num);
            if (preview && item) {
                const authored = state.draftsOnly && hasDraft(num);
                preview.textContent = authored ? previewFor(item) : getCue(num)?.titleEn || item.prompt.english;
                preview.classList.toggle('prompt-english-help', !authored);
            }
            const badge = row.querySelector('.nw-note-state');
            if (badge) {
                badge.textContent = hasDraft(num) ? (isFiled(num) ? 'Saved' : 'Draft') : '';
                badge.hidden = !hasDraft(num);
            }
        }
        if (state.draftsOnly && ((!row && hasDraft(num)) || (row && !hasDraft(num))))
            renderPrompts();
        else
            updateDraftCount();
    }
    function saveDraft(num, text) {
        if (!num)
            return;
        const filed = isFiled(num);
        state.pendingDrafts.set(String(num), text);
        if (text.trim())
            state.drafts[num] = text;
        else
            delete state.drafts[num];
        try {
            // Merge into the latest saved collection so another tab's drafts survive.
            // An unreadable collection is left intact rather than silently replaced.
            const latest = readDrafts();
            state.pendingDrafts.forEach((value, id) => {
                if (value.trim())
                    latest[id] = value;
                else
                    delete latest[id];
            });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
            if (text.trim())
                markWork(num, filed);
            state.drafts = latest;
            state.pendingDrafts.clear();
            state.storageReadFailed = false;
        }
        catch (_) {
            // Keep the response in memory and offer download when storage fails.
        }
        refreshLibraryItem(num);
        updateSaveStatus();
    }
    function normalize(text) {
        return String(text).normalize('NFC').toLowerCase();
    }
    function filteredPrompts() {
        const query = normalize(state.searchQuery.trim());
        const numberQuery = query.replace(/[०-९]/g, digit => String('०१२३४५६७८९'.indexOf(digit)));
        const list = allPrompts().filter(({ prompt, category }) => {
            if (state.activeCategory !== 'all' && String(category.id) !== state.activeCategory)
                return false;
            if (state.draftsOnly && !hasDraft(prompt.num))
                return false;
            return !query || String(prompt.num) === numberQuery.replace(/^#/, '') ||
                [prompt.nepali, prompt.english, getCue(prompt.num)?.title || '', getCue(prompt.num)?.titleEn || '', category.titleNep, category.titleEng, state.drafts[prompt.num] || '', planText.get(prompt.num) || '']
                    .some(text => normalize(text).includes(query));
        });
        if (state.draftsOnly)
            list.sort((a, b) => Number(isFiled(b.prompt.num)) - Number(isFiled(a.prompt.num)) ||
                (filings.get(b.prompt.num)?.updated || 0) - (filings.get(a.prompt.num)?.updated || 0) || a.prompt.num - b.prompt.num);
        return list;
    }
    function init() {
        loadSavedDrafts();
        loadSideDrafts();
        for (const { prompt: { num } } of allPrompts()) {
            const f = readFiling(num);
            if (f)
                filings.set(num, f);
            if (side.plan.has(num))
                readPlanText(num);
            try {
                const raw = localStorage.getItem(sidePrefix + 'sketch-draft:' + num);
                if (raw !== null)
                    dirtySketch.add(num);
                if (sideValue('sketch', raw))
                    sketchWork.add(num);
            }
            catch { }
        }
        state.draftsOnly = false;
        window.addEventListener('nepali:writing-plan-health', event => {
            const { num, available } = event.detail;
            if (available)
                failedPlan.delete(num);
            else
                failedPlan.add(num);
            updateSaveStatus();
        });
        window.addEventListener('nepali:writing-sketch-draft', (event) => {
            const { num, hasInk, edited, available } = event.detail;
            if (available)
                failedSketch.delete(num);
            else
                failedSketch.add(num);
            if (edited)
                dirtySketch.add(num);
            else
                dirtySketch.delete(num);
            const filed = isFiled(num);
            if (hasInk)
                sketchWork.add(num);
            else
                sketchWork.delete(num);
            if (edited && hasInk)
                markWork(num, filed);
            refreshLibraryItem(num);
            updateSaveStatus();
        });
        window.addEventListener('nepali:writing-side-saved', event => {
            const detail = event.detail;
            if (detail)
                setSideDraft(detail.num, detail.kind, detail.stored);
        });
        window.addEventListener('storage', event => {
            const item = parseSideKey(event.key);
            if (item)
                setSideDraft(item.num, item.kind, sideValue(item.kind, event.newValue), true);
            if (event.key?.startsWith(metaPrefix)) {
                const n = Number(event.key.slice(metaPrefix.length)), f = readFiling(n);
                if (f)
                    filings.set(n, f);
                else
                    filings.delete(n);
                if (state.activeMode === 'prompts')
                    renderPrompts();
            }
            if (event.key === STORAGE_KEY) {
                try {
                    const latest = readDrafts();
                    state.pendingDrafts.forEach((t, n) => { if (t.trim())
                        latest[n] = t;
                    else
                        delete latest[n]; });
                    state.drafts = latest;
                    renderPrompts();
                }
                catch {
                    state.storageReadFailed = true;
                }
            }
        });
        setupModeSwitching();
        renderCategoryOptions();
        setupSearchAndControls();
        setupWritingDrawer();
        renderPrompts();
        handleHashRouting();
        window.addEventListener('hashchange', handleHashRouting);
        window.addEventListener('beforeunload', event => {
            if (state.pendingDrafts.size) {
                event.preventDefault();
                event.returnValue = '';
            }
        });
        let printExpanded = false;
        window.addEventListener('beforeprint', () => {
            byId('drawer-print-response').textContent = byId('drawer-textarea').value;
            const d = byId('nw-question-details');
            if (state.activePrompt && !d.open) {
                printExpanded = true;
                d.open = true;
            }
        });
        window.addEventListener('afterprint', () => { if (printExpanded) {
            byId('nw-question-details').open = false;
            printExpanded = false;
        } });
    }
    function handleHashRouting() {
        const hash = window.location.hash || '';
        if (/^#(prompts|more)(?:\?|$)/.test(hash)) {
            switchMode('prompts');
            const params = new URLSearchParams(hash.replace(/^#(prompts|more)\??/, ''));
            state.draftsOnly = ['drafts', 'notes'].includes(params.get('view') || '');
            state.activeCategory = (getPromptsData()?.categories || []).some(c => String(c.id) === params.get('cat')) ? params.get('cat') : 'all';
            byId('prompts-category-dropdown').value = state.activeCategory;
            state.searchQuery = params.get('q') || '';
            byId('prompts-search-input').value = state.searchQuery;
            const found = findPromptByNum(params.get('id') || params.get('prompt'));
            if (found)
                openWritingDrawer(found.prompt, found.category, false, 'link');
            else {
                const prior = state.activePrompt?.num || returnNum;
                closeWritingDrawer(false);
                renderPrompts();
                const spot = history.state?.nwGallerySpot;
                if (spot && Number.isInteger(spot.num) && Number.isFinite(spot.y)) {
                    returnNum = spot.num;
                    galleryY = spot.y;
                    cameFromGallery = true;
                    restoreGallery(spot.num);
                }
                else if (prior && cameFromGallery)
                    restoreGallery(prior);
            }
        }
        else {
            closeWritingDrawer(false);
            switchMode(/^#name(?:\?|$)/.test(hash) ? 'name' : 'characters');
        }
    }
    function setupModeSwitching() {
        const tabs = [
            { el: byId('tab-btn-practice'), mode: 'characters', hash: '#practice' },
            { el: byId('tab-btn-name'), mode: 'name', hash: '#name' },
            { el: byId('tab-btn-more'), mode: 'prompts', hash: '#more' },
        ];
        tabs.forEach((item, index) => {
            item.el.addEventListener('click', () => {
                window.location.hash = item.hash;
                switchMode(item.mode);
            });
            item.el.addEventListener('keydown', event => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
                    return;
                event.preventDefault();
                const next = event.key === 'Home' ? 0
                    : event.key === 'End' ? tabs.length - 1
                        : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                tabs[next].el.focus();
                tabs[next].el.click();
            });
        });
    }
    function switchMode(mode) {
        state.activeMode = mode;
        const prompts = mode === 'prompts';
        const nameMode = mode === 'name';
        const chars = !prompts && !nameMode;
        document.body.dataset.writingMode = mode;
        byId('section-characters').style.display = chars ? 'flex' : 'none';
        const nameSection = byId('section-name-studio');
        if (nameSection)
            nameSection.style.display = nameMode ? 'block' : 'none';
        byId('section-prompts').style.display = prompts ? 'block' : 'none';
        [
            [byId('tab-btn-practice'), chars],
            [byId('tab-btn-name'), nameMode],
            [byId('tab-btn-more'), prompts],
        ].forEach(([tab, selected]) => {
            if (!tab)
                return;
            tab.classList.toggle('active', selected);
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
        });
        byId('print-btn-text').textContent = prompts ? 'Print this page' : 'Print Worksheet';
        byId('print-btn').title = prompts ? 'Print the prompts on this page' : 'Print Practice Worksheet';
        byId('print-btn').setAttribute('aria-label', byId('print-btn').title);
        byId('sidebar-toggle').style.display = chars && window.innerWidth <= 900 ? 'inline-flex' : 'none';
        window.dispatchEvent(new CustomEvent('nepali:writing-mode-change', { detail: { mode } }));
    }
    function renderCategoryOptions() {
        const data = getPromptsData();
        if (!data)
            return;
        const dropdown = byId('prompts-category-dropdown');
        dropdown.innerHTML = `<option value="all">All ${data.categories.length} themes</option>` +
            data.categories.map(category => `<option value="${category.id}">${escapeHtml(category.titleNep)} · ${escapeHtml(category.titleEng)}</option>`).join('');
        dropdown.addEventListener('change', () => { setCategory(dropdown.value); syncGalleryRoute(); });
    }
    function setCategory(id) {
        state.activeCategory = (getPromptsData()?.categories || []).some(category => String(category.id) === String(id)) ? String(id) : 'all';
        byId('prompts-category-dropdown').value = state.activeCategory;
        state.page = 1;
        renderPrompts();
    }
    function renderPrompts() {
        const container = byId('prompts-list-container');
        const matches = filteredPrompts();
        const groups = new Map();
        for (const item of matches) {
            const { prompt, category } = item, id = state.draftsOnly ? (isFiled(prompt.num) ? 'saved' : 'draft') : String(category.id);
            if (!groups.has(id))
                groups.set(id, { ne: state.draftsOnly ? '' : category.titleNep, en: state.draftsOnly ? (id === 'saved' ? 'Saved notes' : 'In progress') : category.titleEng, entries: [], id });
            groups.get(id).entries.push(item);
        }
        container.innerHTML = Array.from(groups.values(), ({ ne, en, entries, id }) => {
            return `<section class="nw-gallery-theme" aria-labelledby="nw-theme-${id}" data-theme-id="${id}">
                <h2 class="nw-note-group-title" id="nw-theme-${id}"><span class="nw-theme-emblem" aria-hidden="true"></span><span lang="en">${escapeHtml(en)}</span>${ne ? `<span class="nw-theme-nepali" lang="ne">${escapeHtml(ne)}</span>` : ''}<span class="nw-theme-count" aria-label="${entries.length} prompts">${entries.length}</span></h2>
                <div class="nw-gallery-grid">${entries.map(item => {
                const { prompt } = item, num = prompt.num, cue = getCue(num), has = hasDraft(num), filed = isFiled(num);
                const authored = state.draftsOnly && has, preview = authored ? previewFor(item) : (cue?.titleEn || prompt.english);
                return `<div class="prompt-card" id="prompt-card-${num}"><button type="button" class="nw-note-row prompt-btn-write" data-action="write" data-num="${num}" aria-label="${escapeHtml(prompt.nepali)}" aria-current="false">
                    <span class="nw-note-kicker">#${String(num).padStart(2, '0')}<span class="nw-note-state"${has ? '' : ' hidden'}>${filed ? 'Saved' : 'Draft'}</span></span>
                    <span class="nw-note-title" lang="ne">${escapeHtml(cue?.title || prompt.nepali)}</span>
                    <span class="nw-note-preview${authored ? '' : ' prompt-english-help'}" dir="auto">${escapeHtml(preview)}</span>
                    </button></div>`;
            }).join('')}</div></section>`;
        }).join('');
        byId('prompts-search-input').placeholder = 'Search…';
        byId('prompts-empty-search').hidden = matches.length > 0;
        const draftsUnavailable = state.draftsOnly && state.storageReadFailed;
        byId('prompts-empty-title').textContent = draftsUnavailable ? 'Saved drafts could not be loaded'
            : state.draftsOnly ? (state.searchQuery || state.activeCategory !== 'all' ? 'No matching notes' : 'No notes yet') : 'No prompts found';
        byId('prompts-empty-description').textContent = draftsUnavailable
            ? 'Your existing data has not been changed. You can still write a response and download a copy.'
            : state.draftsOnly ? (state.searchQuery || state.activeCategory !== 'all' ? 'Try a different search or clear your filters.' : 'Pick a prompt and write or sketch your first idea.')
                : 'Try another word, prompt number, or theme.';
        byId('prompts-matched-count').textContent = `${matches.length} ${state.draftsOnly ? (matches.length === 1 ? 'note' : 'notes') : (matches.length === 1 ? 'prompt' : 'prompts')}`;
        byId('prompts-reset-filters').hidden = !state.searchQuery && state.activeCategory === 'all';
        byId('prompts-random-btn').disabled = !matches.length;
        byId('prompts-random-btn').hidden = state.draftsOnly;
        byId('prompts-view-all').setAttribute('aria-pressed', String(!state.draftsOnly));
        byId('prompts-view-drafts').setAttribute('aria-pressed', String(state.draftsOnly));
        updateDraftCount();
    }
    function previewFor({ prompt }) {
        const n = prompt.num;
        return (state.drafts[n]?.trim() || planText.get(n)?.trim() || ((side.sketch.has(n) || sketchWork.has(n)) ? 'Idea sketch' : '') || (side.plan.has(n) ? 'Outline' : '') || prompt.english).replace(/\s+/g, ' ').slice(0, 160);
    }
    function updateDraftCount() {
        byId('prompts-draft-count').textContent = String(allPrompts().filter(({ prompt }) => hasDraft(prompt.num)).length);
    }
    function setEnglishVisible(visible) {
        state.showEnglish = visible;
        document.body.classList.toggle('writing-hide-english', !visible);
        byId('prompts-show-english').checked = visible;
        byId('drawer-prompt-english').hidden = !visible;
        byId('nw-focus-title-en').hidden = !visible;
        byId('drawer-toggle-english').textContent = visible ? 'Hide English' : 'Show English';
        byId('drawer-toggle-english').setAttribute('aria-expanded', String(visible));
    }
    function setupSearchAndControls() {
        byId('prompts-empty-browse').addEventListener('click', () => { state.searchQuery = ''; byId('prompts-search-input').value = ''; setCategory('all'); byId('prompts-view-all').click(); });
        const search = byId('prompts-search-input');
        search.addEventListener('input', () => {
            state.searchQuery = search.value;
            syncGalleryRoute();
            state.page = 1;
            renderPrompts();
        });
        byId('prompts-reset-filters').addEventListener('click', () => {
            state.searchQuery = '';
            byId('prompts-search-input').value = '';
            setCategory('all');
            syncGalleryRoute();
            byId('prompts-search-input').focus();
        });
        ['all', 'drafts'].forEach(view => byId(`prompts-view-${view}`).addEventListener('click', () => {
            state.draftsOnly = view === 'drafts';
            syncGalleryRoute();
            state.page = 1;
            renderPrompts();
        }));
        const english = byId('prompts-show-english');
        english.addEventListener('change', () => setEnglishVisible(english.checked));
        byId('prompts-random-btn').addEventListener('click', () => {
            const pool = filteredPrompts();
            if (!pool.length)
                return;
            const item = pool[Math.floor(Math.random() * pool.length)];
            openWritingDrawer(item.prompt, item.category);
        });
        byId('prompts-list-container').addEventListener('click', event => {
            const button = event.target instanceof Element && event.target.closest('button[data-action="write"]');
            if (!button)
                return;
            const item = findPromptByNum(button.dataset.num);
            if (item)
                openWritingDrawer(item.prompt, item.category);
        });
    }
    function setupWritingDrawer() {
        const modal = byId('prompt-drawer-modal');
        const textarea = byId('drawer-textarea');
        byId('drawer-close-btn').addEventListener('click', () => closeWritingDrawer(true));
        byId('drawer-save-note').addEventListener('click', () => {
            const n = state.activePrompt?.num;
            if (!n)
                return;
            const result = { ok: true };
            window.dispatchEvent(new CustomEvent('nepali:writing-commit-tools', { detail: result }));
            if (state.pendingDrafts.has(String(n)))
                saveDraft(n, textarea.value);
            if (!result.ok || state.pendingDrafts.has(String(n)) || state.storageReadFailed) {
                showToast('This note could not be saved. Keep this tab open and download a copy.');
                return;
            }
            if (!hasDraft(n)) {
                updateSaveStatus();
                return;
            }
            const wasFiled = isFiled(n);
            if (!markWork(n, true)) {
                const f = filings.get(n);
                f.filed = wasFiled;
                showToast('This browser could not file the note. Download a copy.');
                return;
            }
            renderPrompts();
            updateSaveStatus();
            showToast('Saved to My notes.');
        });
        modal.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || event.isComposing)
                return;
            const target = event.target;
            const revealed = target instanceof Element ? target.closest('#nw-question-details[open]') : null;
            if (revealed) {
                event.preventDefault();
                revealed.open = false;
                revealed.querySelector('summary')?.focus();
                return;
            }
            const open = modal.querySelector('.nw-note-more[open]');
            if (open) {
                open.open = false;
                open.querySelector('summary')?.focus();
                return;
            }
            if (modal.querySelector('.nw-compose-workspace')?.getAttribute('data-tool') !== 'none') {
                modal.querySelector('.nw-compose-close')?.click();
                return;
            }
            closeWritingDrawer(true);
        });
        textarea.addEventListener('input', () => {
            if (!state.activePrompt)
                return;
            saveDraft(state.activePrompt.num, textarea.value);
            updateDrawerStats(textarea.value);
        });
        byId('drawer-toggle-english').addEventListener('click', () => setEnglishVisible(!state.showEnglish));
        ['prev', 'next'].forEach(direction => byId(`drawer-${direction}-prompt`).addEventListener('click', () => {
            const index = state.navigation.findIndex(item => item.prompt.num === state.activePrompt?.num);
            const item = state.navigation[index + (direction === 'next' ? 1 : -1)];
            if (item)
                openWritingDrawer(item.prompt, item.category, true);
        }));
        byId('drawer-copy-text').addEventListener('click', async () => {
            if (!textarea.value.trim())
                return showToast('Write something before copying.');
            try {
                await navigator.clipboard.writeText(textarea.value);
                showToast('Your writing was copied.');
            }
            catch (_) {
                showToast('Copy is unavailable. Select your response to copy it, or download a file.');
            }
        });
        byId('drawer-download-text').addEventListener('click', () => {
            if (!textarea.value.trim() || !state.activePrompt)
                return showToast('Write something before downloading.');
            const prompt = state.activePrompt;
            const content = `नेपाली लेखन अभ्यास\nविषय #${prompt.num}\n${prompt.nepali}\n\n${prompt.english}\n\nYour response\n\n${textarea.value}\n`;
            const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = `nepali-writing-prompt-${prompt.num}.txt`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
        byId('drawer-clear-text').addEventListener('click', () => {
            if (!textarea.value || !state.activePrompt)
                return;
            if (!window.confirm('Clear the written response? Its outline and sketch will stay.'))
                return;
            textarea.value = '';
            saveDraft(state.activePrompt.num, '');
            updateDrawerStats('');
            textarea.focus();
        });
        byId('drawer-print-text').addEventListener('click', () => { window.dispatchEvent(new Event('nepali:prompt-print')); });
        byId('drawer-print-text').closest('details')?.addEventListener('click', e => { if (e.target instanceof HTMLButtonElement)
            e.currentTarget instanceof HTMLDetailsElement && (e.currentTarget.open = false); });
        // Native script input stays available in both keyboard modes. Marks
        // insert literally (the dotted circle is a display aid, not stored text).
        const symbolGroups = [
            { label: 'Punctuation', entries: [['।', 'पूर्णविराम'], ['॥', 'दीर्घविराम'], ['?', 'प्रश्नचिन्ह'], ['!', 'उद्गारचिन्ह'], [',', 'अल्पविराम'], [';', 'अर्धविराम'], [':', 'Colon'], ['–', 'Dash'], ['॰', 'Abbreviation mark']] },
            { label: 'Vowel signs', entries: [['ा', 'आकार'], ['ि', 'ह्रस्व इकार'], ['ी', 'दीर्घ ईकार'], ['ु', 'ह्रस्व उकार'], ['ू', 'दीर्घ ऊकार'], ['ृ', 'ऋकार'], ['ॄ', 'ॠकार'], ['े', 'एकार'], ['ै', 'ऐकार'], ['ो', 'ओकार'], ['ौ', 'औकार']] },
            { label: 'Other marks', entries: [['ँ', 'चन्द्रबिन्दु'], ['ं', 'अनुस्वार'], ['ः', 'विसर्ग'], ['्', 'हलन्त'], ['़', 'Nukta'], ['ऽ', 'Avagraha']] },
            { label: 'Numerals', entries: Array.from('०१२३४५६७८९').map(char => [char, char]) }
        ];
        byId('devanagari-helpers').replaceChildren(...symbolGroups.map(({ label, entries }) => {
            const group = document.createElement('div');
            group.className = 'nw-symbol-group';
            group.setAttribute('role', 'group');
            group.setAttribute('aria-label', label);
            const heading = document.createElement('span');
            heading.className = 'nw-symbol-label';
            heading.textContent = label;
            const buttons = document.createElement('div');
            buttons.className = 'nw-symbol-buttons';
            entries.forEach(([char, name]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'helper-char-btn';
                b.dataset.char = char;
                b.title = name;
                b.setAttribute('aria-label', 'Insert ' + name);
                b.lang = 'ne';
                b.textContent = /^\p{M}$/u.test(char) ? '◌' + char : char;
                buttons.append(b);
            });
            group.append(heading, buttons);
            return group;
        }));
        let composing = false;
        textarea.addEventListener('compositionstart', () => { composing = true; });
        textarea.addEventListener('compositionend', () => { composing = false; });
        byId('devanagari-helpers').addEventListener('click', event => {
            const button = event.target instanceof Element && event.target.closest('button[data-char]');
            if (!button || !button.dataset.char || !state.activePrompt || composing || textarea.hidden)
                return;
            const start = textarea.selectionStart, end = textarea.selectionEnd, scroll = textarea.scrollTop;
            textarea.focus({ preventScroll: true });
            textarea.setSelectionRange(start, end);
            let inserted = false;
            try {
                inserted = document.execCommand('insertText', false, button.dataset.char);
            }
            catch { }
            if (!inserted) {
                textarea.setRangeText(button.dataset.char, start, end, 'end');
                textarea.dispatchEvent(new Event('input', { bubbles: true }));
            }
            textarea.scrollTop = scroll;
        });
    }
    function openWritingDrawer(prompt, category, keepNavigation = false, action = 'select') {
        const modal = byId('prompt-drawer-modal');
        if (!modal.open)
            state.returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const browse = !modal.open;
        if (browse && action === 'select') {
            galleryY = window.scrollY;
            returnNum = prompt.num;
            cameFromGallery = true;
            history.replaceState({ ...history.state, nwGallerySpot: { num: returnNum, y: galleryY } }, '', location.href);
        }
        if (action === 'link') {
            const origin = history.state?.nwGalleryBack;
            cameFromGallery = !!(origin && Number.isInteger(origin.num) && Number.isFinite(origin.y));
            if (cameFromGallery) {
                returnNum = origin.num;
                galleryY = origin.y;
            }
            else {
                returnNum = prompt.num;
                galleryY = 0;
            }
        }
        const filtered = filteredPrompts();
        if (!keepNavigation)
            state.navigation = filtered.some(i => i.prompt.num === prompt.num) ? filtered : allPrompts();
        state.activePrompt = prompt;
        const library = document.querySelector('.nw-gallery-home');
        library.hidden = true;
        modal.open = true;
        byId('section-prompts').dataset.pane = 'editor';
        document.body.classList.add('nw-note-selected');
        byId('print-btn-text').textContent = 'Print response';
        byId('print-btn').title = 'Print this response';
        byId('print-btn').setAttribute('aria-label', 'Print this response');
        byId('drawer-close-btn').textContent = state.draftsOnly ? '← My notes' : '← All prompts';
        if (action === 'select') {
            const params = galleryParams();
            params.set('id', String(prompt.num));
            const next = '#more?' + params;
            if (location.hash !== next) {
                const dest = cameFromGallery ? { nwGalleryBack: { num: returnNum, y: galleryY } } : null;
                if (browse)
                    history.pushState(dest, '', next);
                else
                    history.replaceState(dest, '', next);
            }
        }
        const more = modal.querySelector('.nw-note-more');
        if (more)
            more.open = false;
        byId('drawer-prompt-num').textContent = `#${prompt.num}`;
        byId('drawer-prompt-category').textContent = category.titleNep;
        const cue = getCue(prompt.num);
        byId('nw-focus-title').textContent = cue?.title || prompt.nepali;
        byId('nw-focus-title-en').textContent = cue?.titleEn || prompt.english;
        marked(byId('drawer-prompt-nepali'), prompt.nepali, cue?.ne);
        marked(byId('drawer-prompt-english'), prompt.english, cue?.en);
        const detail = byId('nw-question-details');
        detail.open = true;
        detail.hidden = false;
        byId('drawer-textarea').value = state.drafts[prompt.num] || '';
        byId('drawer-print-response').textContent = byId('drawer-textarea').value;
        updateDrawerStats(byId('drawer-textarea').value);
        updateSaveStatus();
        setEnglishVisible(state.showEnglish);
        const index = state.navigation.findIndex(item => item.prompt.num === prompt.num);
        byId('drawer-prev-prompt').disabled = index <= 0;
        byId('drawer-next-prompt').disabled = index >= state.navigation.length - 1;
        window.dispatchEvent(new Event('nepali:writing-prompt-open'));
        if (action === 'select')
            byId('nw-focus-title').focus({ preventScroll: true });
        if (action !== 'preview')
            window.scrollTo({ top: 0, behavior: 'instant' });
        // A learner who opens a pencil-only draft should see that pencil work,
        // not an apparently empty response field.
        if (!hasResponse(prompt.num)) {
            const panel = side.plan.has(prompt.num) ? 'outline' : (side.sketch.has(prompt.num) || sketchWork.has(prompt.num)) ? 'sketch' : null;
            if (panel)
                window.dispatchEvent(new CustomEvent('nepali:writing-open-tool', { detail: { num: prompt.num, panel } }));
        }
    }
    function galleryParams() {
        const params = new URLSearchParams();
        if (state.draftsOnly)
            params.set('view', 'drafts');
        if (state.activeCategory !== 'all')
            params.set('cat', state.activeCategory);
        if (state.searchQuery.trim())
            params.set('q', state.searchQuery);
        return params;
    }
    function syncGalleryRoute() {
        if (state.activeMode !== 'prompts' || state.activePrompt)
            return;
        const params = galleryParams();
        history.replaceState(null, '', '#more' + (params.size ? '?' + params : ''));
    }
    function restoreGallery(num) {
        const chosen = document.querySelector(`.nw-note-row[data-num="${returnNum || num}"]`) || byId('prompts-search-input');
        chosen.focus({ preventScroll: true });
        window.scrollTo({ top: cameFromGallery ? galleryY : 0, behavior: 'instant' });
        if (!cameFromGallery && chosen.dataset.num)
            chosen.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    function closeWritingDrawer(user = false) {
        const modal = byId('prompt-drawer-modal'), num = state.activePrompt?.num || 0;
        state.activePrompt = null;
        modal.open = false;
        byId('section-prompts').dataset.pane = 'library';
        document.querySelector('.nw-gallery-home').hidden = false;
        document.body.classList.remove('nw-note-selected');
        window.dispatchEvent(new Event('nepali:writing-prompt-open'));
        if (!user)
            return;
        byId('print-btn-text').textContent = 'Print this page';
        byId('print-btn').title = 'Print the prompts on this page';
        byId('print-btn').setAttribute('aria-label', byId('print-btn').title);
        const params = galleryParams();
        const hasPrevious = !!history.state?.nwGalleryBack && history.length > 1;
        // Return through the existing history entry rather than stacking note/gallery toggles.
        if (hasPrevious)
            history.back();
        else
            history.replaceState(null, '', '#more' + (params.size ? '?' + params : ''));
        renderPrompts();
        restoreGallery(num);
    }
    function updateDrawerStats(text) {
        const count = wordCount(text);
        byId('drawer-word-count').textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
    }
    function updateSaveStatus() {
        if (!state.activePrompt)
            return;
        const status = byId('drawer-save-status');
        const failed = state.pendingDrafts.has(String(state.activePrompt.num)) || failedSketch.has(state.activePrompt.num) || failedPlan.has(state.activePrompt.num);
        const n = state.activePrompt.num, filed = hasDraft(n) && isFiled(n), btn = byId('drawer-save-note');
        const needsCommit = dirtySketch.has(n) || failed;
        btn.textContent = filed && !needsCommit ? 'Saved note' : 'Save note';
        btn.disabled = (!hasDraft(n) && !failed) || (filed && !needsCommit);
        status.dataset.state = failed || state.storageReadFailed ? 'error' : 'ready';
        status.textContent = failed ? 'Could not save all changes. Keep a copy before leaving.'
            : state.storageReadFailed ? 'Saved drafts could not be loaded. Download your writing to keep it.'
                : hasDraft(n) ? (filed && !dirtySketch.has(n) ? 'Saved in My notes' : 'Draft kept in this browser') : 'Autosaves as you write.';
    }
    function showToast(message) {
        let toast = document.getElementById('writing-prompt-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'writing-prompt-toast';
            toast.className = 'prompt-toast';
            toast.setAttribute('role', 'status');
            document.body.appendChild(toast);
        }
        const modal = byId('prompt-drawer-modal');
        const host = modal.open ? modal : document.body;
        if (toast.parentElement !== host)
            host.appendChild(toast);
        toast.textContent = message;
        toast.classList.add('visible');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 4000);
    }
    function escapeHtml(text) {
        const escapes = {
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, char => escapes[char]);
    }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', init);
    else
        init();
})();

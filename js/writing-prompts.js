/** Browse the original writing prompts and keep responses under their existing IDs. */
(function () {
    'use strict';

    const STORAGE_KEY = 'nepali_writing_prompts_drafts_v1';
    const PAGE_SIZE = 20;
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
    const byId = id => document.getElementById(id);
    const wordCount = text => String(text || '').trim().split(/\s+/).filter(Boolean).length;

    function getPromptsData() {
        return window.WRITING_PROMPTS_DATA || null;
    }

    function allPrompts() {
        return (getPromptsData()?.categories || []).flatMap(category =>
            category.prompts.map(prompt => ({ prompt, category })));
    }

    function findPromptByNum(num) {
        return allPrompts().find(item => item.prompt.num === Number(num));
    }

    function readDrafts() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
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
        } catch (_) {
            state.storageReadFailed = true;
        }
    }

    function hasDraft(num) {
        return typeof state.drafts[num] === 'string' && state.drafts[num].trim().length > 0;
    }

    function saveDraft(num, text) {
        if (!num) return;
        state.pendingDrafts.set(String(num), text);
        if (text.trim()) state.drafts[num] = text;
        else delete state.drafts[num];
        try {
            // Merge into the latest saved collection so another tab's drafts survive.
            // An unreadable collection is left intact rather than silently replaced.
            const latest = readDrafts();
            state.pendingDrafts.forEach((value, id) => {
                if (value.trim()) latest[id] = value;
                else delete latest[id];
            });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(latest));
            state.drafts = latest;
            state.pendingDrafts.clear();
            state.storageReadFailed = false;
        } catch (_) {
            // Keep the response in memory and offer download when storage fails.
        }
        updateDraftBadge(num);
        updateDraftCount();
        updateSaveStatus();
    }

    function normalize(text) {
        return String(text).normalize('NFC').toLowerCase();
    }

    function filteredPrompts() {
        const query = normalize(state.searchQuery.trim());
        const numberQuery = query.replace(/[०-९]/g, digit => '०१२३४५६७८९'.indexOf(digit));
        return allPrompts().filter(({ prompt, category }) => {
            if (state.activeCategory !== 'all' && String(category.id) !== state.activeCategory) return false;
            if (state.draftsOnly && !hasDraft(prompt.num)) return false;
            return !query || String(prompt.num) === numberQuery.replace(/^#/, '') ||
                [prompt.nepali, prompt.english, category.titleNep, category.titleEng]
                    .some(text => normalize(text).includes(query));
        });
    }

    function init() {
        loadSavedDrafts();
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
        window.addEventListener('beforeprint', () => {
            byId('drawer-print-response').textContent = byId('drawer-textarea').value;
        });
    }

    function handleHashRouting() {
        const hash = window.location.hash || '';
        if (/^#(prompts|more)(?:\?|$)/.test(hash)) {
            switchMode('prompts');
            const params = new URLSearchParams(hash.replace(/^#(prompts|more)\??/, ''));
            if (params.has('cat')) setCategory(params.get('cat'));
            const found = findPromptByNum(params.get('id'));
            if (found) openWritingDrawer(found.prompt, found.category);
        } else if (/^#name(?:\?|$)/.test(hash)) {
            switchMode('name');
            if (byId('prompt-drawer-modal').open) closeWritingDrawer();
        } else {
            switchMode('characters');
            if (byId('prompt-drawer-modal').open) closeWritingDrawer();
        }
    }

    function setupModeSwitching() {
        const tabs = [
            { el: byId('tab-btn-practice'), mode: 'characters', hash: '#practice' },
            { el: byId('tab-btn-name'), mode: 'name', hash: '#name' },
            { el: byId('tab-btn-more'), mode: 'prompts', hash: '#more' },
        ].filter(item => item.el);

        tabs.forEach((item, index) => {
            item.el.addEventListener('click', () => {
                window.location.hash = item.hash;
                switchMode(item.mode);
            });
            item.el.addEventListener('keydown', event => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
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
        if (nameSection) nameSection.style.display = nameMode ? 'block' : 'none';
        byId('section-prompts').style.display = prompts ? 'block' : 'none';
        [
            [byId('tab-btn-practice'), chars],
            [byId('tab-btn-name'), nameMode],
            [byId('tab-btn-more'), prompts],
        ].forEach(([tab, selected]) => {
            if (!tab) return;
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
        if (!data) return;
        const dropdown = byId('prompts-category-dropdown');
        dropdown.innerHTML = `<option value="all">All ${data.categories.length} themes</option>` +
            data.categories.map(category => `<option value="${category.id}">${escapeHtml(category.titleNep)} · ${escapeHtml(category.titleEng)}</option>`).join('');
        dropdown.addEventListener('change', () => setCategory(dropdown.value));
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
        const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
        state.page = Math.min(state.page, pages);
        const start = (state.page - 1) * PAGE_SIZE;
        const visible = matches.slice(start, start + PAGE_SIZE);
        const groups = new Map();
        visible.forEach(item => {
            if (!groups.has(item.category.id)) groups.set(item.category.id, { category: item.category, prompts: [] });
            groups.get(item.category.id).prompts.push(item.prompt);
        });
        container.innerHTML = Array.from(groups.values()).map(({ category, prompts }) => `
            <section class="prompt-category-group" aria-labelledby="category-title-${category.id}">
                <header class="prompt-category-header">
                    <h2 id="category-title-${category.id}" lang="ne">${escapeHtml(category.titleNep)}</h2>
                    <p class="prompt-english-help" lang="en">${escapeHtml(category.titleEng)}</p>
                </header>
                <ol class="prompts-list" aria-label="${escapeHtml(category.titleEng)}">
                    ${prompts.map(prompt => `
                        <li class="prompt-card" id="prompt-card-${prompt.num}" value="${prompt.num}">
                            <span class="prompt-num" aria-label="Prompt ${prompt.num}">${String(prompt.num).padStart(2, '0')}</span>
                            <div class="prompt-copy">
                                <p class="prompt-text-nepali" lang="ne">${escapeHtml(prompt.nepali)}</p>
                                <p class="prompt-text-english prompt-english-help" lang="en">${escapeHtml(prompt.english)}</p>
                                <span class="prompt-draft-indicator" id="draft-indicator-${prompt.num}"${hasDraft(prompt.num) ? '' : ' hidden'}>${draftLabel(prompt.num)}</span>
                            </div>
                            <button type="button" class="prompt-btn-write" data-action="write" data-num="${prompt.num}" aria-label="${hasDraft(prompt.num) ? 'Continue' : 'Write'} a response to prompt ${prompt.num}">${hasDraft(prompt.num) ? 'Continue' : 'Write'} <span aria-hidden="true">→</span></button>
                        </li>`).join('')}
                </ol>
            </section>`).join('');
        byId('prompts-empty-search').hidden = matches.length > 0;
        const draftsUnavailable = state.draftsOnly && state.storageReadFailed;
        byId('prompts-empty-title').textContent = draftsUnavailable ? 'Saved drafts could not be loaded'
            : state.draftsOnly ? 'No drafts here yet' : 'No prompts found';
        byId('prompts-empty-description').textContent = draftsUnavailable
            ? 'Your existing data has not been changed. You can still write a response and download a copy.'
            : state.draftsOnly ? 'Your writing appears here as you save it. Choose All prompts to start, or clear your filters.'
                : 'Try another word, prompt number, or theme.';
        byId('prompts-matched-count').textContent = matches.length
            ? `${start + 1}–${Math.min(start + PAGE_SIZE, matches.length)} of ${matches.length} ${state.draftsOnly ? 'drafts' : 'prompts'}`
            : `0 ${state.draftsOnly ? 'drafts' : 'prompts'}`;
        byId('prompts-reset-filters').hidden = !state.searchQuery && state.activeCategory === 'all';
        byId('prompts-pagination').hidden = pages <= 1;
        byId('prompts-page-status').textContent = `Page ${state.page} of ${pages}`;
        byId('prompts-page-prev').disabled = state.page === 1;
        byId('prompts-page-next').disabled = state.page === pages;
        byId('prompts-random-btn').disabled = !matches.length;
        byId('prompts-view-all').setAttribute('aria-pressed', String(!state.draftsOnly));
        byId('prompts-view-drafts').setAttribute('aria-pressed', String(state.draftsOnly));
        updateDraftCount();
    }

    function draftLabel(num) {
        if (!hasDraft(num)) return '';
        return `${state.pendingDrafts.has(String(num)) ? 'Not saved' : 'Draft'} · ${wordCount(state.drafts[num])} words`;
    }

    function updateDraftBadge(num) {
        const badge = byId(`draft-indicator-${num}`);
        if (badge) {
            badge.hidden = !hasDraft(num);
            badge.textContent = draftLabel(num);
        }
        const button = document.querySelector(`.prompt-btn-write[data-num="${num}"]`);
        if (button) {
            button.innerHTML = `${hasDraft(num) ? 'Continue' : 'Write'} <span aria-hidden="true">→</span>`;
            button.setAttribute('aria-label', `${hasDraft(num) ? 'Continue' : 'Write'} a response to prompt ${num}`);
        }
    }

    function updateDraftCount() {
        byId('prompts-draft-count').textContent = allPrompts().filter(({ prompt }) => hasDraft(prompt.num)).length;
    }

    function setEnglishVisible(visible) {
        state.showEnglish = visible;
        document.body.classList.toggle('writing-hide-english', !visible);
        byId('prompts-show-english').checked = visible;
        byId('drawer-prompt-english').hidden = !visible;
        byId('drawer-toggle-english').textContent = visible ? 'Hide English' : 'Show English';
        byId('drawer-toggle-english').setAttribute('aria-expanded', String(visible));
    }

    function setupSearchAndControls() {
        byId('prompts-search-input').addEventListener('input', event => {
            state.searchQuery = event.target.value;
            state.page = 1;
            renderPrompts();
        });
        byId('prompts-reset-filters').addEventListener('click', () => {
            state.searchQuery = '';
            byId('prompts-search-input').value = '';
            setCategory('all');
            byId('prompts-search-input').focus();
        });
        ['all', 'drafts'].forEach(view => byId(`prompts-view-${view}`).addEventListener('click', () => {
            state.draftsOnly = view === 'drafts';
            state.page = 1;
            renderPrompts();
        }));
        byId('prompts-show-english').addEventListener('change', event => setEnglishVisible(event.target.checked));
        byId('prompts-random-btn').addEventListener('click', () => {
            const pool = filteredPrompts();
            if (!pool.length) return;
            const item = pool[Math.floor(Math.random() * pool.length)];
            openWritingDrawer(item.prompt, item.category);
        });
        ['prev', 'next'].forEach(direction => byId(`prompts-page-${direction}`).addEventListener('click', () => {
            state.page += direction === 'next' ? 1 : -1;
            renderPrompts();
            byId('prompts-list-container').focus({ preventScroll: true });
            byId('prompts-list-container').scrollIntoView({ block: 'start', behavior: 'instant' });
        }));
        byId('prompts-list-container').addEventListener('click', event => {
            const button = event.target.closest('button[data-action="write"]');
            if (!button) return;
            const item = findPromptByNum(button.dataset.num);
            if (item) openWritingDrawer(item.prompt, item.category);
        });
    }

    function setupWritingDrawer() {
        const modal = byId('prompt-drawer-modal');
        const textarea = byId('drawer-textarea');
        byId('drawer-close-btn').addEventListener('click', closeWritingDrawer);
        modal.addEventListener('cancel', event => {
            event.preventDefault();
            closeWritingDrawer();
        });
        modal.addEventListener('click', event => {
            if (event.target !== modal) return;
            const bounds = modal.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeWritingDrawer();
        });
        modal.addEventListener('close', () => {
            document.body.classList.remove('modal-open');
            const num = state.returnFocus?.dataset?.num || state.activePrompt?.num;
            state.activePrompt = null;
            renderPrompts();
            const replacement = document.querySelector(`.prompt-btn-write[data-num="${num}"]`);
            const target = state.activeMode === 'characters' ? byId('tab-btn-practice')
                : state.returnFocus?.isConnected ? state.returnFocus : replacement || byId('prompts-view-all');
            target?.focus({ preventScroll: true });
            if (state.pendingDrafts.size) showToast('Saving failed. Your writing is still here for this session; download a copy before leaving.');
        });
        textarea.addEventListener('input', () => {
            if (!state.activePrompt) return;
            saveDraft(state.activePrompt.num, textarea.value);
            updateDrawerStats(textarea.value);
        });
        byId('drawer-toggle-english').addEventListener('click', () => setEnglishVisible(!state.showEnglish));
        ['prev', 'next'].forEach(direction => byId(`drawer-${direction}-prompt`).addEventListener('click', () => {
            const index = state.navigation.findIndex(item => item.prompt.num === state.activePrompt?.num);
            const item = state.navigation[index + (direction === 'next' ? 1 : -1)];
            if (item) openWritingDrawer(item.prompt, item.category, true);
        }));
        byId('drawer-copy-text').addEventListener('click', async () => {
            if (!textarea.value.trim()) return showToast('Write something before copying.');
            try {
                await navigator.clipboard.writeText(textarea.value);
                showToast('Your writing was copied.');
            } catch (_) {
                showToast('Copy is unavailable. Select your response to copy it, or download a file.');
            }
        });
        byId('drawer-download-text').addEventListener('click', () => {
            if (!textarea.value.trim() || !state.activePrompt) return showToast('Write something before downloading.');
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
            if (!textarea.value || !state.activePrompt) return;
            if (!window.confirm('Clear this response? This removes the saved draft for this prompt.')) return;
            textarea.value = '';
            saveDraft(state.activePrompt.num, '');
            updateDrawerStats('');
            textarea.focus();
        });
        byId('drawer-print-text').addEventListener('click', () => window.print());
        const symbols = [
            ['।', 'पूर्णविराम'], ['॥', 'दीर्घविराम'], ['ँ', 'चन्द्रबिन्दु'],
            ['ं', 'अनुस्वार'], ['ः', 'विसर्ग'], ['्', 'हलन्त'],
            ['?', 'प्रश्नचिन्ह'], ['!', 'उद्गारचिन्ह'],
            ...Array.from('०१२३४५६७८९').map(char => [char, char])
        ];
        byId('devanagari-helpers').innerHTML = symbols.map(([char, label]) =>
            `<button type="button" class="helper-char-btn" data-char="${char}" title="${label}" aria-label="Insert ${label}" lang="ne">${char}</button>`).join('');
        byId('devanagari-helpers').addEventListener('click', event => {
            const button = event.target.closest('button[data-char]');
            if (!button || !state.activePrompt) return;
            textarea.setRangeText(button.dataset.char, textarea.selectionStart, textarea.selectionEnd, 'end');
            textarea.focus();
            saveDraft(state.activePrompt.num, textarea.value);
            updateDrawerStats(textarea.value);
        });
    }

    function openWritingDrawer(prompt, category, keepNavigation = false) {
        const modal = byId('prompt-drawer-modal');
        if (!modal.open) state.returnFocus = document.activeElement;
        if (!keepNavigation) {
            const filtered = filteredPrompts();
            state.navigation = filtered.some(item => item.prompt.num === prompt.num) ? filtered : allPrompts();
        }
        state.activePrompt = prompt;
        byId('drawer-prompt-num').textContent = `#${prompt.num}`;
        byId('drawer-prompt-category').textContent = category.titleNep;
        byId('drawer-prompt-nepali').textContent = prompt.nepali;
        byId('drawer-prompt-english').textContent = prompt.english;
        byId('drawer-textarea').value = state.drafts[prompt.num] || '';
        byId('drawer-print-response').textContent = byId('drawer-textarea').value;
        updateDrawerStats(byId('drawer-textarea').value);
        updateSaveStatus();
        setEnglishVisible(state.showEnglish);
        const index = state.navigation.findIndex(item => item.prompt.num === prompt.num);
        byId('drawer-prev-prompt').disabled = index <= 0;
        byId('drawer-next-prompt').disabled = index >= state.navigation.length - 1;
        if (!modal.open) modal.showModal();
        document.body.classList.add('modal-open');
        byId('drawer-textarea').focus({ preventScroll: true });
        modal.querySelector('.drawer-scroll-area').scrollTop = 0;
    }

    function closeWritingDrawer() {
        const modal = byId('prompt-drawer-modal');
        if (modal.open) modal.close();
        // Closing a directly linked prompt should leave a normal collection URL.
        if (/^#(more|prompts)\?/.test(window.location.hash)) {
            const params = new URLSearchParams(window.location.hash.split('?')[1]);
            if (params.has('id')) {
                params.delete('id');
                history.replaceState(null, '', '#more' + (params.size ? `?${params}` : ''));
            }
        }
    }

    function updateDrawerStats(text) {
        const count = wordCount(text);
        byId('drawer-word-count').textContent = `${count} ${count === 1 ? 'word' : 'words'}`;
    }

    function updateSaveStatus() {
        if (!state.activePrompt) return;
        const status = byId('drawer-save-status');
        const failed = state.pendingDrafts.has(String(state.activePrompt.num));
        status.dataset.state = failed || state.storageReadFailed ? 'error' : 'ready';
        status.textContent = failed ? 'Not saved in this browser. Download a copy.'
            : state.storageReadFailed ? 'Saved drafts could not be loaded. Download your writing to keep it.'
                : hasDraft(state.activePrompt.num) ? 'Saved in this browser' : 'Your draft will save as you type.';
    }

    function showToast(message) {
        let toast = byId('writing-prompt-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'writing-prompt-toast';
            toast.className = 'prompt-toast';
            toast.setAttribute('role', 'status');
            document.body.appendChild(toast);
        }
        const modal = byId('prompt-drawer-modal');
        const host = modal.open ? modal : document.body;
        if (toast.parentElement !== host) host.appendChild(toast);
        toast.textContent = message;
        toast.classList.add('visible');
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => toast.classList.remove('visible'), 4000);
    }

    function escapeHtml(text) {
        return String(text ?? '').replace(/[&<>"']/g, char => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
        })[char]);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

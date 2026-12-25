document.addEventListener('DOMContentLoaded', () => {
    const navLeftContainer = document.getElementById('nav-left-container');
    const mainContentInner = document.getElementById('main-content-inner');
    const pageNavigation = document.getElementById('page-navigation');
    const tocLinksContainer = document.getElementById('toc-links');
    const sidebarLeft = document.getElementById('sidebar-left');
    const menuToggle = document.getElementById('menu-toggle');
    const themeToggle = document.getElementById('theme-toggle');
    const lessonSearch = document.getElementById('lesson-search');
    const lessonSearchStatus = document.getElementById('lesson-search-status');
    const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let focusLessonAfterRoute = false;
    let lessonRenderVersion = 0;
    const courseLayout = mainContentInner.closest('.layout');
    const VOCAB_ROUTE = /^vocabulary(?:\/(0?[1-9]|[1-6][0-9]|7[0-8]))?$/;
    let vocabFrame = null;
    let vocabTopic = null;
    let vocabStatus = null;
    let vocabTimer = null;
    const vocabularyRoute = topic => '#vocabulary' + (topic ? '/' + String(topic).padStart(2, '0') : '');
    function sendVocabularyState() {
        if (!vocabFrame?.contentWindow) return;
        vocabFrame.contentWindow.postMessage({
            type: 'nepali-vocab:set',
            topic: vocabTopic,
            locale: locale(),
            theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
        }, window.location.origin);
    }
    function closeVocabulary() {
        if (!vocabFrame) return;
        window.clearTimeout(vocabTimer);
        vocabFrame.remove();
        const link = document.getElementById('vocabulary-library-link');
        link?.classList.remove('active');
        link?.removeAttribute('aria-current');
        vocabFrame = null;
        vocabTopic = null;
        vocabStatus = null;
        courseLayout.classList.remove('is-vocabulary-view');
        document.body.classList.remove('has-vocabulary-view');
    }
    function renderVocabulary(topic = null) {
        ++lessonRenderVersion; // Cancel any pending lesson-language rendering.
        vocabTopic = topic;
        document.querySelectorAll('#nav-left-container a').forEach(link => {
            const active = link.id === 'vocabulary-library-link';
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        courseLayout.classList.add('is-vocabulary-view');
        document.body.classList.add('has-vocabulary-view');
        mainContentInner.dataset.lessonId = 'vocabulary';
        mainContentInner.dataset.teachingLocale = locale();
        mainContentInner.lang = locale();
        mainContentInner.dir = 'ltr';
        document.title = ui('vocabularyLibrary', 'Vocabulary Library') + ' — Learn Nepali';
        tocLinksContainer.replaceChildren();
        pageNavigation.replaceChildren();
        if (window._scrollSpyListener) {
            window.removeEventListener('scroll', window._scrollSpyListener);
            window._scrollSpyListener = null;
        }
        if (vocabFrame?.isConnected) {
            sendVocabularyState();
            return;
        }
        window.NepaliScenePlayer?.unmount?.(mainContentInner);
        mainContentInner.replaceChildren();
        mainContentInner.setAttribute('aria-busy', 'true');
        vocabStatus = document.createElement('div');
        vocabStatus.className = 'embedded-vocabulary-status';
        vocabStatus.setAttribute('role', 'status');
        vocabStatus.textContent = 'Loading vocabulary…';
        vocabFrame = document.createElement('iframe');
        vocabFrame.id = 'embedded-vocabulary';
        vocabFrame.className = 'embedded-vocabulary-frame';
        vocabFrame.title = ui('vocabularyLibrary', 'Vocabulary Library');
        const source = new URL('vocab/index.html', window.location.href);
        source.searchParams.set('embedded', '1');
        source.searchParams.set('v', 'integrated-3');
        source.searchParams.set('learn', locale());
        source.searchParams.set('theme', document.documentElement.dataset.theme || 'light');
        source.hash = '/lesson/146/study' + (topic ? '/' + String(topic).padStart(2, '0') : '');
        vocabFrame.src = source.href;
        vocabFrame.addEventListener('load', sendVocabularyState);
        mainContentInner.append(vocabFrame, vocabStatus);
        window.scrollTo({ top: 0, behavior: 'instant' });
        vocabTimer = window.setTimeout(() => {
            if (!vocabStatus || vocabStatus.hidden) return;
            mainContentInner.setAttribute('aria-busy', 'false');
            vocabStatus.textContent = 'Vocabulary could not finish loading.';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.textContent = 'Retry';
            retry.addEventListener('click', () => {
                const current = vocabTopic;
                closeVocabulary();
                renderVocabulary(current);
            });
            vocabStatus.append(retry);
        }, 18000);
    }
    window.addEventListener('message', event => {
        if (event.origin !== window.location.origin || !vocabFrame || event.source !== vocabFrame.contentWindow) return;
        const message = event.data;
        if (!message || typeof message !== 'object') return;
        if (message.type === 'nepali-vocab:ready') {
            window.clearTimeout(vocabTimer);
            vocabStatus.hidden = true;
            mainContentInner.setAttribute('aria-busy', 'false');
            sendVocabularyState();
        } else if (message.type === 'nepali-vocab:navigate') {
            const topic = message.topic;
            if (topic !== null && (!Number.isInteger(topic) || topic < 1 || topic > 78)) return;
            const route = vocabularyRoute(topic);
            if (window.location.hash !== route) window.location.hash = route;
            else sendVocabularyState();
        } else if (message.type === 'nepali-vocab:exit') {
            window.location.hash = '#' + (locale() === 'en' ? allLessons[0].id : 'intro');
        }
    });
    const duplicateTitles = new Map();
    const language = window.CourseLanguage;
    const locale = () => language?.getLocale() || 'en';
    const ui = (key, fallback) => language?.ui(key, fallback) || fallback;
    const titleFor = lesson => language?.getTitle(lesson.id, lesson.title) || lesson.title;
    const titleLocale = lesson => locale() !== 'en' && titleFor(lesson) !== lesson.title ? locale() : 'en';
    const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

    function applyInterfaceLanguage() {
        const selected = locale();
        document.documentElement.lang = selected;
        document.documentElement.dir = 'ltr';
        document.querySelectorAll('[data-course-ui]').forEach(element => {
            element.dataset.englishLabel ||= element.textContent;
            element.textContent = ui(element.dataset.courseUi, element.dataset.englishLabel);
            element.lang = selected;
            element.dir = selected === 'ar' ? 'rtl' : 'ltr';
        });
        sidebarLeft.lang = selected;
        sidebarLeft.dir = selected === 'ar' ? 'rtl' : 'ltr';
        pageNavigation.lang = selected;
        pageNavigation.dir = selected === 'ar' ? 'rtl' : 'ltr';
        lessonSearch.placeholder = ui('lessonSearchPlaceholder', 'Topic or lesson number');
        menuToggle?.setAttribute('aria-label', ui('toggleLessonMenu', 'Toggle lesson menu'));
        themeToggle?.setAttribute('aria-label', ui('themeToggle', 'Switch theme'));
        document.getElementById('lesson-search-toggle')?.setAttribute('aria-label', ui('openLessonSearch', 'Find a lesson'));
    }

    function captureCourseFocus() {
        const active = document.activeElement;
        const regions = [['sidebar', navLeftContainer], ['toc', tocLinksContainer], ['pager', pageNavigation], ['lesson', mainContentInner]];
        const region = regions.find(([, container]) => container.contains(active));
        if (!region) return null;
        return {
            region: region[0],
            lessonId: active.dataset?.id,
            route: active.dataset?.routeId,
            controls: active.getAttribute('aria-controls'),
            href: active.getAttribute('href'),
        };
    }

    function restoreCourseFocus(saved) {
        if (!saved) return;
        const regions = { sidebar: navLeftContainer, toc: tocLinksContainer, pager: pageNavigation, lesson: mainContentInner };
        const container = regions[saved.region];
        let target;
        if (saved.lessonId) target = Array.from(container.querySelectorAll('[data-id]')).find(node => node.dataset.id === saved.lessonId);
        else if (saved.route) target = Array.from(container.querySelectorAll('[data-route-id]')).find(node => node.dataset.routeId === saved.route);
        else if (saved.controls) target = Array.from(container.querySelectorAll('[aria-controls]')).find(node => node.getAttribute('aria-controls') === saved.controls);
        else if (saved.href) target = Array.from(container.querySelectorAll('a[href]')).find(node => node.getAttribute('href') === saved.href);
        target ||= saved.region === 'lesson' ? mainContentInner : null;
        if (target) {
            if (/^H[1-6]$/.test(target.tagName)) target.tabIndex = -1;
            target.focus({ preventScroll: true });
        }
    }

    // Theme Toggle
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme');
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem('nepali-theme', next); } catch (_) { /* The visible preference still works for this visit. */ }
            sendVocabularyState();
        });
    }

    // 1. Render Left Sidebar
    function renderSidebar() {
        let html = ``;
        const expanded = new Map(Array.from(navLeftContainer.querySelectorAll('[data-course-part]'))
            .map(group => [group.dataset.coursePart, group.querySelector('button.nav-category').dataset.open === 'true']));

        courseData.forEach((part, partIndex) => {
            const isOpen = expanded.get(String(partIndex)) ?? true;
            html += `<div class="nav-group" data-course-part="${partIndex}">
                <button type="button" class="nav-category" data-open="${isOpen}" aria-expanded="${isOpen}" aria-controls="course-part-${partIndex}">
                    ${escape(ui(`part-${partIndex}`, part.part))}
                    <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" style="transform: rotate(${isOpen ? '0' : '-90'}deg);">
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                </button>
                <div class="nav-part-content" id="course-part-${partIndex}" style="display: ${isOpen ? 'block' : 'none'};">`;

            part.categories.forEach((cat, categoryIndex) => {
                html += `<div class="nav-lesson-section">`;
                if (partIndex !== 0) {
                    html += `<div class="nav-subcategory" data-original-title="${escape(cat.title)}">${escape(ui(`category-${partIndex}-${categoryIndex}`, cat.title))}</div>`;
                }
                html += `<ul class="nav-links">`;

                cat.lessons.forEach(lesson => {
                    const actualLocale = titleLocale(lesson);
                    html += `<li><a href="#${lesson.id}" data-id="${lesson.id}" data-original-title="${escape(lesson.title)}" lang="${actualLocale}" dir="${actualLocale === 'ar' ? 'rtl' : 'ltr'}">${escape(titleFor(lesson))}</a></li>`;
                });

                html += `</ul></div>`;
            });

            html += `</div></div>`;
        });

        html += `
            <div class="nav-group vocabulary-library-group">
                <a id="vocabulary-library-link" class="vocabulary-library-link" href="#vocabulary" data-id="vocabulary">
                    <span class="vocabulary-library-title">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                        ${escape(ui('vocabularyLibrary', 'Vocabulary library'))}
                    </span>
                    <span class="vocabulary-library-meta">
                        <span>${escape(ui('vocabularyBuilder', '78-lesson vocabulary'))}</span>
                        <span class="vocabulary-library-count">${escape(ui('vocabularyCount', '4,210 entries'))}</span>
                    </span>
                </a>
            </div>
        `;

        navLeftContainer.innerHTML = html;

        // Attach event listeners for categories
        const navCategories = navLeftContainer.querySelectorAll('button.nav-category');
        navCategories.forEach(category => {
            category.addEventListener('click', () => {
                const content = category.nextElementSibling;
                const icon = category.querySelector('svg');
                const isOpen = category.getAttribute('aria-expanded') === 'true';

                if (isOpen) {
                    content.style.display = 'none';
                    icon.style.transform = 'rotate(-90deg)';
                    category.setAttribute('data-open', 'false');
                    category.setAttribute('aria-expanded', 'false');
                } else {
                    content.style.display = 'block';
                    icon.style.transform = 'rotate(0deg)';
                    category.setAttribute('data-open', 'true');
                    category.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }

    function filterLessons() {
        const query = lessonSearch.value.trim().toLocaleLowerCase();
        let matches = 0;
        navLeftContainer.querySelectorAll('[data-course-part]').forEach(group => {
            let groupMatches = 0;
            group.querySelectorAll('.nav-lesson-section').forEach(section => {
                const categoryNode = section.querySelector('.nav-subcategory');
                const category = `${categoryNode?.textContent || ''} ${categoryNode?.dataset.originalTitle || ''}`.toLocaleLowerCase();
                let sectionMatches = 0;
                section.querySelectorAll('.nav-links li').forEach(item => {
                    const show = !query || `${category} ${item.textContent} ${item.querySelector('a')?.dataset.originalTitle || ''}`.toLocaleLowerCase().includes(query);
                    item.hidden = !show;
                    if (show) sectionMatches++;
                });
                section.hidden = sectionMatches === 0;
                groupMatches += sectionMatches;
            });
            group.hidden = groupMatches === 0;
            const toggle = group.querySelector('button.nav-category');
            const isOpen = Boolean(query) || toggle.dataset.open === 'true';
            group.querySelector('.nav-part-content').style.display = isOpen ? 'block' : 'none';
            toggle.setAttribute('aria-expanded', String(isOpen));
            toggle.querySelector('svg').style.transform = `rotate(${isOpen ? '0' : '-90'}deg)`;
            matches += groupMatches;
        });
        lessonSearchStatus.textContent = query
            ? (matches ? (matches === 1 ? ui('searchResult', '1 lesson found') : ui('searchResults', '{count} lessons found').replace('{count}', String(matches))) : ui('searchNoResults', 'No matching lessons. Try another topic.'))
            : '';
    }

    // 2. Render Main Content
    function renderContent(lessonId) {
        closeVocabulary();
        const lessonIndex = allLessons.findIndex(l => l.id === lessonId);
        const lesson = lessonIndex !== -1 ? allLessons[lessonIndex] : allLessons[0];
        const version = ++lessonRenderVersion;
        const requestedLocale = locale();
        const english = { ...lesson, locale: 'en', dir: 'ltr', status: 'english', requestedLocale };
        presentLesson(lesson, lessonIndex, english, true);
        if (!language || requestedLocale === 'en') {
            language?.refreshStatus(english);
            return;
        }
        mainContentInner.setAttribute('aria-busy', 'true');
        language.refreshStatus({ ...english, status: 'loading' });
        language.resolveLesson(lesson).then(result => {
            if (version !== lessonRenderVersion || locale() !== requestedLocale) return;
            const focus = captureCourseFocus();
            applyInterfaceLanguage();
            renderSidebar();
            if (lessonSearch.value) filterLessons();
            presentLesson(lesson, lessonIndex, result, false);
            language.refreshStatus(result);
            scrollToCurrentSection();
            restoreCourseFocus(focus);
        }).catch(() => {
            if (version !== lessonRenderVersion || locale() !== requestedLocale) return;
            mainContentInner.setAttribute('aria-busy', 'false');
            language.refreshStatus({ ...english, status: 'unavailable' });
        });
    }

    function presentLesson(lesson, lessonIndex, edition, resetScroll) {

        // Update active link in sidebar
        document.querySelectorAll('.nav-links a').forEach(a => {
            a.classList.remove('active');
            a.removeAttribute('aria-current');
        });
        const activeLink = document.querySelector(`.nav-links a[data-id="${lesson.id}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
            activeLink.setAttribute('aria-current', 'page');
            // Ensure parent part is open
            const partContent = activeLink.closest('.nav-part-content');
            if (partContent && partContent.style.display === 'none') {
                partContent.style.display = 'block';
                const category = partContent.previousElementSibling;
                if (category) {
                    category.setAttribute('data-open', 'true');
                    category.setAttribute('aria-expanded', 'true');
                    const icon = category.querySelector('svg');
                    if (icon) icon.style.transform = 'rotate(0deg)';
                }
            }
        }

        // Render content
        let contentHtml = `<h1 id="${lesson.id}">${escape(edition.title)}</h1>`;
        if (edition.content) {
            contentHtml += edition.content;
        } else {
            contentHtml += `<p>Coming soon...</p>`;
        }
        window.NepaliScenePlayer?.unmount?.(mainContentInner);
        mainContentInner.innerHTML = contentHtml;
        mainContentInner.dataset.lessonId = lesson.id;
        mainContentInner.dataset.teachingLocale = edition.locale;
        mainContentInner.lang = edition.locale;
        mainContentInner.dir = edition.dir;
        mainContentInner.setAttribute('aria-busy', 'false');
        tocLinksContainer.lang = edition.locale;
        tocLinksContainer.dir = edition.dir;
        document.title = `${edition.title} — Learn Nepali`;

        // The source often repeats the page title as its first heading.
        // Remove only an exact duplicate; retain distinct explanatory headings.
        const firstBodyElement = mainContentInner.children[1];
        const normalizeTitle = text => text.normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
        if (!duplicateTitles.has(lesson.id)) {
            const original = document.createElement('template');
            original.innerHTML = lesson.content || '';
            const first = original.content.firstElementChild;
            duplicateTitles.set(lesson.id, Boolean(first && /^H[1-3]$/.test(first.tagName)
                && normalizeTitle(first.textContent) === normalizeTitle(lesson.title)));
        }
        // Use the source decision in every edition so section routes never shift
        // merely because a translated title happens to match another heading.
        if (firstBodyElement && /^H[1-3]$/.test(firstBodyElement.tagName) && duplicateTitles.get(lesson.id)) {
            firstBodyElement.remove();
        }

        // Attach lesson audio playback if recordings exist for this lesson
        if (window.LessonAudio && typeof window.LessonAudio.attach === 'function') {
            window.LessonAudio.attach(mainContentInner, lesson.id);
        }

        // Mount interactive conversation scenes if present in this lesson
        if (window.NepaliScenePlayer && typeof window.NepaliScenePlayer.mount === 'function') {
            window.NepaliScenePlayer.mount(mainContentInner);
        }

        // Add direct Shadowing Lab CTA on numbered lessons (lesson-01 .. lesson-96)
        if (/^lesson-\d+$/.test(lesson.id)) {
            const h1 = mainContentInner.querySelector('h1');
            if (h1 && !mainContentInner.querySelector('.lesson-shadowing-cta')) {
                const cta = document.createElement('div');
                cta.className = 'lesson-shadowing-cta';
                cta.innerHTML =
                    `<a href="shadowing.html#${lesson.id}" class="lesson-shadowing-btn">` +
                    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<path d="M3 18v-6a9 9 0 0 1 18 0v6"></path>' +
                    '<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path>' +
                    '</svg>' +
                    '<span>Practice in Shadowing Lab</span>' +
                    '<span aria-hidden="true">→</span>' +
                    '</a>';
                h1.insertAdjacentElement('afterend', cta);
            }
        }

        // Render TOC
        renderTOC(lesson.id);

        // Render Prev/Next
        renderPageNavigation(lessonIndex !== -1 ? lessonIndex : 0);

        // Scroll to top
        if (resetScroll) window.scrollTo({ top: 0, behavior: 'instant' });
    }

    let scrollTimeout;

    // 3. Render TOC
    function renderTOC(lessonId) {
        const headings = mainContentInner.querySelectorAll('h1, h2, h3');
        const assignedIds = new Set();
        const assignedRoutes = new Set();
        if (tocLinksContainer) {
            tocLinksContainer.innerHTML = '';
            headings.forEach((heading, index) => {
                // Never derive anchors from translated text: CJK, Arabic and
                // Devanagari must work exactly like English. Future structured
                // editions can supply the same data-block-id in each locale.
                const blockId = heading.dataset.blockId;
                const fallbackId = `${lessonId}--${blockId || `section-${index}`}`;
                if (!heading.id || assignedIds.has(heading.id)) {
                    heading.id = fallbackId;
                }
                if (assignedIds.has(heading.id)) {
                    heading.id = `${fallbackId}-${index}`;
                }
                assignedIds.add(heading.id);
                let routeId = index === 0 ? lessonId : fallbackId;
                if (assignedRoutes.has(routeId)) routeId += `-${index}`;
                assignedRoutes.add(routeId);
                heading.dataset.routeId = routeId;
                const li = document.createElement('li');
                li.className = `toc-${heading.tagName.toLowerCase()}`;
                const a = document.createElement('a');
                a.href = `#${heading.dataset.routeId}`;
                a.textContent = heading.textContent;

                // Smooth scroll for TOC links
                a.addEventListener('click', (e) => {
                    e.preventDefault();
                    const targetElement = document.getElementById(heading.id);
                    if (targetElement) {
                        const headerOffset = 80;
                        const elementPosition = targetElement.getBoundingClientRect().top;
                        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                        history.replaceState(null, '', `#${heading.dataset.routeId}`);
                        window.scrollTo({ top: offsetPosition, behavior: reducedMotion() ? 'instant' : 'smooth' });
                        heading.setAttribute('tabindex', '-1');
                        heading.focus({ preventScroll: true });
                    }
                });

                li.appendChild(a);
                tocLinksContainer.appendChild(li);
            });
        }

        initScrollspy();
    }

    function initScrollspy() {
        const headings = Array.from(mainContentInner.querySelectorAll('h1, h2, h3'));
        const tocLinks = new Map(Array.from(document.querySelectorAll('.toc-links a'), link => [link.hash, link]));
        let activeLink;

        if (headings.length === 0 || tocLinks.size === 0) return;

        function updateActiveTOC() {
            const scrollPosition = window.scrollY + 100; // Offset for header + buffer

            // Find the last heading that is above the current scroll position
            let currentHeading = headings[0];
            for (let i = 0; i < headings.length; i++) {
                // Use offsetTop relative to the document
                const headingTop = headings[i].getBoundingClientRect().top + window.scrollY;
                if (headingTop <= scrollPosition) {
                    currentHeading = headings[i];
                } else {
                    break;
                }
            }

            const next = tocLinks.get('#' + currentHeading.dataset.routeId);
            if (next === activeLink) return;
            activeLink?.classList.remove('active');
            activeLink?.removeAttribute('aria-current');
            next?.classList.add('active');
            next?.setAttribute('aria-current', 'location');
            activeLink = next;
        }

        // Remove old listener if exists
        if (window._scrollSpyListener) {
            window.removeEventListener('scroll', window._scrollSpyListener);
        }

        window._scrollSpyListener = () => {
            if (scrollTimeout) {
                window.cancelAnimationFrame(scrollTimeout);
            }
            scrollTimeout = window.requestAnimationFrame(updateActiveTOC);
        };

        window.addEventListener('scroll', window._scrollSpyListener, { passive: true });

        // Initial call
        updateActiveTOC();
    }

    // 4. Render Page Navigation
    function renderPageNavigation(currentIndex) {
        let html = '';

        if (currentIndex > 0) {
            const prevLesson = allLessons[currentIndex - 1];
            html += `
                <a href="#${prevLesson.id}" class="nav-prev">
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    <div style="display:flex; flex-direction:column; align-items:flex-start;">
                        <span style="font-size: 0.75rem; opacity: 0.7;">${escape(ui('previous', 'Previous'))}</span>
                        <span lang="${titleLocale(prevLesson)}" dir="${titleLocale(prevLesson) === 'ar' ? 'rtl' : 'ltr'}">${escape(titleFor(prevLesson))}</span>
                    </div>
                </a>
            `;
        } else {
            html += `<div></div>`; // Empty div for flexbox spacing
        }

        if (currentIndex < allLessons.length - 1) {
            const nextLesson = allLessons[currentIndex + 1];
            html += `
                <a href="#${nextLesson.id}" class="nav-next">
                    <div style="display:flex; flex-direction:column; align-items:flex-end;">
                        <span style="font-size: 0.75rem; opacity: 0.7;">${escape(ui('next', 'Next'))}</span>
                        <span lang="${titleLocale(nextLesson)}" dir="${titleLocale(nextLesson) === 'ar' ? 'rtl' : 'ltr'}">${escape(titleFor(nextLesson))}</span>
                    </div>
                    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                        <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                </a>
            `;
        }

        pageNavigation.innerHTML = html;
    }

    // 5. Handle Routing
    function scrollToCurrentSection() {
        let hash;
        try { hash = decodeURIComponent(window.location.hash.substring(1)); } catch { return; }
        const lessonId = mainContentInner.dataset.lessonId;
        if (!hash.startsWith(`${lessonId}--`)) return;
        const target = Array.from(mainContentInner.querySelectorAll('h1, h2, h3'))
            .find(heading => heading.dataset.routeId === hash);
        if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 80, behavior: 'instant' });
    }

    function handleRoute() {
        let hash;
        try {
            hash = decodeURIComponent(window.location.hash.substring(1));
        } catch {
            hash = '';
        }
        const vocabMatch = VOCAB_ROUTE.exec(hash);
        if (vocabMatch) {
            renderVocabulary(vocabMatch[1] ? Number(vocabMatch[1]) : null);
            if (focusLessonAfterRoute) {
                focusLessonAfterRoute = false;
                mainContentInner.focus({ preventScroll: true });
            }
            return;
        }
        const lessonExists = allLessons.some(l => l.id === hash);
        const sectionLesson = allLessons.find(l => hash.startsWith(`${l.id}--`));

        if (lessonExists) {
            renderContent(hash);
        } else if (sectionLesson) {
            if (mainContentInner.dataset.lessonId !== sectionLesson.id) renderContent(sectionLesson.id);
            scrollToCurrentSection();
        } else if (hash === '') {
            // A direct teaching-edition URL starts within its available course.
            renderContent(locale() === 'en' ? allLessons[0].id : 'intro');
        } else {
            // It might be a TOC link within the page, let the browser handle it
            // Or we just scroll to it if it exists in the current DOM
            if (!mainContentInner.hasChildNodes()) renderContent(allLessons[0].id);
            const target = document.getElementById(hash);
            if (target) {
                const headerOffset = 80;
                const elementPosition = target.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
                window.scrollTo({ top: offsetPosition, behavior: reducedMotion() ? 'instant' : 'smooth' });
            } else {
                // If not found, default to first lesson
                renderContent(allLessons[0].id);
            }
        }
        if (focusLessonAfterRoute) {
            focusLessonAfterRoute = false;
            mainContentInner.focus({ preventScroll: true });
        }
    }

    window.addEventListener('hashchange', handleRoute);
    pageNavigation.addEventListener('click', event => {
        if (event.target.closest('a[href^="#"]') && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
            focusLessonAfterRoute = true;
        }
    });

    // 6. Mobile Menu Toggle
    const sidebarBackdrop = document.getElementById('sidebar-backdrop');

    function syncSidebarAccessibility() {
        sidebarLeft.toggleAttribute('inert', window.innerWidth <= 800 && !sidebarLeft.classList.contains('open'));
    }

    function openSidebar() {
        sidebarLeft.classList.add('open');
        menuToggle?.setAttribute('aria-expanded', 'true');
        if (sidebarBackdrop) sidebarBackdrop.classList.add('visible');
        syncSidebarAccessibility();
    }

    function closeSidebar() {
        if (window.innerWidth <= 800 && sidebarLeft.contains(document.activeElement)) menuToggle?.focus();
        sidebarLeft.classList.remove('open');
        menuToggle?.setAttribute('aria-expanded', 'false');
        if (sidebarBackdrop) sidebarBackdrop.classList.remove('visible');
        syncSidebarAccessibility();
    }

    if (menuToggle && sidebarLeft) {
        menuToggle.addEventListener('click', () => {
            if (sidebarLeft.classList.contains('open')) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });

        // Close sidebar when backdrop is clicked
        if (sidebarBackdrop) {
            sidebarBackdrop.addEventListener('click', closeSidebar);
        }

        // Close sidebar when a navigation link is clicked (mobile)
        sidebarLeft.addEventListener('click', (e) => {
            const link = e.target.closest('.nav-links a, #vocabulary-library-link');
            if (link && window.innerWidth <= 800 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                const lessonId = link.dataset.id;
                if (lessonId) focusLessonAfterRoute = true;
                closeSidebar();
                if (lessonId && window.location.hash === `#${lessonId}`) {
                    focusLessonAfterRoute = false;
                    mainContentInner.focus({ preventScroll: true });
                }
            }
        });

        // Fallback: close on outside click
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 800) {
                if (!sidebarLeft.contains(e.target) && !menuToggle.contains(e.target)
                    && !document.getElementById('lesson-search-toggle')?.contains(e.target)) {
                    closeSidebar();
                }
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && sidebarLeft.classList.contains('open')) {
                closeSidebar();
                menuToggle.focus();
            }
        });
    }

    lessonSearch?.addEventListener('input', filterLessons);
    document.getElementById('lesson-search-toggle')?.addEventListener('click', () => {
        if (window.innerWidth <= 800) openSidebar();
        lessonSearch.focus();
    });
    document.querySelector('.skip-link')?.addEventListener('click', event => {
        event.preventDefault();
        closeSidebar();
        mainContentInner.focus({ preventScroll: true });
        mainContentInner.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    window.addEventListener('resize', () => {
        if (window.innerWidth > 800) closeSidebar();
        else syncSidebarAccessibility();
    });

    // Initialize
    language?.init({ onChange() {
        applyInterfaceLanguage();
        renderSidebar();
        if (lessonSearch.value) filterLessons();
        handleRoute();
    } });
    applyInterfaceLanguage();
    renderSidebar();
    handleRoute();
    syncSidebarAccessibility();
});

(()=>{
    'use strict';
    const illustrated = window.READING_ILLUSTRATED_LEVEL.stories[0];
    const collections = [
        ...window.READING_STORY_LEVELS || [],
        ...window.READING_OPEN_COLLECTIONS || []
    ];
    const DATA = {
        art: illustrated.image,
        audio: Object.fromEntries([
            ...illustrated.pages.map((p, i)=>[
                    i,
                    illustrated.audioBase + p.clip
                ]),
            ...Object.values(illustrated.glossary).map((g)=>[
                    Number(g.clip.match(/\d+/)[0]),
                    illustrated.audioBase + g.clip
                ])
        ]),
        stories: collections.flatMap((level)=>level.stories.map((story)=>({
                    ...story,
                    level: level.id
                }))),
        icons: {
            "search": "<path d=\"m21 21-4.34-4.34\" />\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />",
            "menu": "<path d=\"M4 5h16\" />\n  <path d=\"M4 12h16\" />\n  <path d=\"M4 19h16\" />",
            "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\" />\n  <path d=\"M12 2v2\" />\n  <path d=\"M12 20v2\" />\n  <path d=\"m4.93 4.93 1.41 1.41\" />\n  <path d=\"m17.66 17.66 1.41 1.41\" />\n  <path d=\"M2 12h2\" />\n  <path d=\"M20 12h2\" />\n  <path d=\"m6.34 17.66-1.41 1.41\" />\n  <path d=\"m19.07 4.93-1.41 1.41\" />",
            "moon": "<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />",
            "globe": "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\" />\n  <path d=\"M2 12h20\" />",
            "chevron-down": "<path d=\"m6 9 6 6 6-6\" />",
            "bookmark": "<path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\" />",
            "book-open": "<path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />",
            "history": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n  <path d=\"M12 7v5l4 2\" />",
            "file-text": "<path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\" />\n  <path d=\"M14 2v5a1 1 0 0 0 1 1h5\" />\n  <path d=\"M10 9H8\" />\n  <path d=\"M16 13H8\" />\n  <path d=\"M16 17H8\" />",
            "library": "<path d=\"m16 6 4 14\" />\n  <path d=\"M12 6v14\" />\n  <path d=\"M8 8v12\" />\n  <path d=\"M4 4v16\" />",
            "play": "<path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" />",
            "square": "<rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" />",
            "volume-2": "<path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" />\n  <path d=\"M16 9a5 5 0 0 1 0 6\" />\n  <path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\" />",
            "chevron-left": "<path d=\"m15 18-6-6 6-6\" />",
            "circle-check": "<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"m16 9-5.5 5.5L8 12\" />",
            "pencil": "<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />",
            "chevron-right": "<path d=\"m9 18 6-6-6-6\" />",
            "x": "<path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />",
            "minus": "<path d=\"M5 12h14\" />",
            "plus": "<path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />",
            "rotate-ccw": "<path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />"
        }
    };
    function readStorage(key, fallback = null) {
        try {
            return localStorage.getItem(key) ?? fallback;
        } catch  {
            return fallback;
        }
    }
    function writeStorage(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch  {}
    }
    const get = (k, d)=>{
        try {
            return JSON.parse(readStorage('np.reader.1.' + k, 'null')) ?? d;
        } catch  {
            return d;
        }
    };
    const set = (k, v)=>writeStorage('np.reader.1.' + k, JSON.stringify(v));
    const tabs = [
        [
            'lessons',
            'Lessons',
            'レッスン',
            'الدروس'
        ],
        [
            'read',
            'Reading',
            '読む',
            'القراءة'
        ],
        [
            'write',
            'Writing',
            '書く',
            'الكتابة'
        ],
        [
            'shadow',
            'Shadowing',
            '音読',
            'الترديد'
        ],
        [
            'vocab',
            'Vocabulary',
            '単語',
            'المفردات'
        ]
    ];
    let mode = 'read', page = 0, word = 3, selected = 'कागलाई', position = '0-1', book = 0, player = null, activeBtn = null, activeSpeech = null, toastTimer;
    function toast(text) {
        $('toast').textContent = text;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(()=>$('toast').textContent = '', 2350);
    }
    const $ = (id)=>document.getElementById(id), H = $("header"), L = $("index"), M = $("main"), R = $("notes"), panel = $("panel");
    const esc = (s)=>String(s ?? '').replace(/[&<>"']/g, (c)=>({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            })[c]);
    const icon = (name)=>'<svg aria-hidden="true" class="lucide-' + name + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' + DATA.icons[name] + '</svg>';
    const cmd = (c, label, cls = '', at = '')=>'<button type="button" data-cmd="' + esc(c) + '" class="' + cls + '" ' + at + '>' + label + '</button>';
    const ib = (c, i, l, cls = '', off = false)=>cmd(c, icon(i), 'ico ' + cls, 'aria-label="' + esc(l) + '" title="' + esc(l) + '"' + (off ? ' disabled' : ''));
    const btn = (c, l, i = '', cl = '')=>cmd(c, (i ? icon(i) : '') + l, 'btn ' + cl);
    const ne = (s, cls = '')=>'<span lang="ne" class="' + cls + '">' + esc(s) + '</span>';
    const state = {
        theme: readStorage('nepali-theme', 'light'),
        locale: get('locale', Math.max(0, [
            'en',
            'ja',
            'ar'
        ].indexOf(readStorage('nepali-picture-reader-language', 'en')))),
        scale: get('scale', 1),
        roman: get('roman', false),
        meaning: get('meaning', readStorage('nepali-picture-reader-translation') === 'true'),
        saved: get('saved', {}),
        marks: get('marks', {}),
        history: get('history', []),
        speed: get('speed', Number(readStorage('nepali-picture-reader-speed', '1')))
    };
    const t = (en, ja, ar)=>[
            en,
            ja,
            ar
        ][state.locale] || en;
    const defs = {
        3: [
            'काग',
            'kāg',
            'crow',
            'カラス',
            'غراب'
        ],
        4: [
            'गाग्रो',
            'gāgro',
            'water pitcher',
            '水がめ',
            'جرّة ماء'
        ],
        5: [
            'तिर्खा',
            'tirkhā',
            'thirst',
            'のどの渇き',
            'عطش'
        ],
        6: [
            'पानी',
            'pānī',
            'water',
            '水',
            'ماء'
        ],
        7: [
            'चुच्चो',
            'chuchcho',
            'beak',
            'くちばし',
            'منقار'
        ],
        8: [
            'ढुङ्गा',
            'ḍhuṅgā',
            'stone',
            '石',
            'حجر'
        ],
        9: [
            'माथि',
            'māthi',
            'up',
            '上へ',
            'إلى الأعلى'
        ],
        10: [
            'एउटा',
            'euṭā',
            'one, a',
            '一つの',
            'واحد'
        ],
        11: [
            'लाग्यो',
            'lāgyo',
            'felt',
            '感じた',
            'شعر بـ'
        ],
        12: [
            'उसले',
            'usle',
            'it (the doer)',
            'それが',
            'هو، الفاعل'
        ],
        13: [
            'देख्यो',
            'dekhyo',
            'saw',
            '見た',
            'رأى'
        ],
        14: [
            'थोरै',
            'thorai',
            'a little',
            '少し',
            'قليل'
        ],
        15: [
            'थियो',
            'thiyo',
            'there was',
            'あった',
            'كان هناك'
        ],
        16: [
            'पुगेन',
            'pugena',
            'did not reach',
            '届かなかった',
            'لم يصل'
        ],
        17: [
            'एक',
            'ek',
            'one',
            '一',
            'واحد'
        ],
        18: [
            'गरी',
            'garī',
            'by doing',
            '～して',
            'بفعل'
        ],
        19: [
            'हाल्यो',
            'hālyo',
            'put in',
            '入れた',
            'وضع'
        ],
        20: [
            'आयो',
            'āyo',
            'came',
            '来た',
            'أتى'
        ],
        21: [
            'पियो',
            'piyo',
            'drank',
            '飲んだ',
            'شرب'
        ]
    };
    const chapters = [
        {
            label: 'The pitcher',
            lines: [
                [
                    'एउटा कागलाई तिर्खा लाग्यो।',
                    'euṭā kāglāī tirkhā lāgyo.',
                    [
                        10,
                        3,
                        5,
                        11
                    ]
                ],
                [
                    'उसले एउटा गाग्रो देख्यो।',
                    'usle euṭā gāgro dekhyo.',
                    [
                        12,
                        10,
                        4,
                        13
                    ]
                ]
            ],
            meaning: [
                'A crow was thirsty. It saw a water pitcher.',
                'カラスはのどが渇いていました。水がめを見つけました。',
                'شعر غراب بالعطش. فرأى جرّة ماء.'
            ],
            key: 3
        },
        {
            label: 'Out of reach',
            lines: [
                [
                    'गाग्रोमा थोरै पानी थियो।',
                    'gāgromā thorai pānī thiyo.',
                    [
                        4,
                        14,
                        6,
                        15
                    ]
                ],
                [
                    'कागको चुच्चो पानीसम्म पुगेन।',
                    'kāgko chuchcho pānīsamma pugena.',
                    [
                        3,
                        7,
                        6,
                        16
                    ]
                ]
            ],
            meaning: [
                'There was a little water in the pitcher. The crow’s beak couldn’t reach it.',
                '水がめには少しだけ水がありました。くちばしが水に届きません。',
                'كان في الجرّة قليل من الماء. لم يصل منقار الغراب إليه.'
            ],
            key: 6
        },
        {
            label: 'One by one',
            lines: [
                [
                    'कागले एक एक गरी ढुङ्गा हाल्यो।',
                    'kāgle ek ek garī ḍhuṅgā hālyo.',
                    [
                        3,
                        17,
                        17,
                        18,
                        8,
                        19
                    ]
                ],
                [
                    'पानी माथि आयो।',
                    'pānī māthi āyo.',
                    [
                        6,
                        9,
                        20
                    ]
                ],
                [
                    'कागले पानी पियो।',
                    'kāgle pānī piyo.',
                    [
                        3,
                        6,
                        21
                    ]
                ]
            ],
            meaning: [
                'The crow dropped stones in, one by one. The water rose. The crow drank.',
                'カラスは石を一つずつ入れました。水面が上がり、水を飲めました。',
                'ألقى الغراب الحجارة واحدة تلو الأخرى، فارتفع الماء وشرب الغراب.'
            ],
            key: 8
        }
    ];
    const val = (arr)=>arr[state.locale + 2] || arr[2];
    const langText = (txt)=>'<bdi dir="auto">' + esc(txt) + '</bdi>';
    const saveIcon = (k)=>ib('save:' + k, 'bookmark', findSaved(k) ? 'Remove saved word' : 'Save word', findSaved(k) ? 'bookmarked' : '');
    const art = (cls = '')=>'<img class="' + cls + '" src="' + DATA.art + '" width="2000" height="800" alt="A black crow looks into a clay pitcher beside little stones. Terraces and blue mountains lie behind it.">';
    const rail = (c, txt, i = '', active = false)=>cmd(c, (i ? icon(i) : '') + txt, 'railitem' + (active ? ' sel' : ''), active ? 'aria-current="page"' : '');
    const field = (which, label, v = '')=>'<label class="field">' + icon('search') + '<input id="' + which + '" value="' + esc(v) + '" autocomplete="off" type="search" placeholder="' + esc(label) + '" aria-label="' + esc(label) + '"></label>';
    const cr = (name, sub, tools = '')=>'<div class="pair"><div class="crumb"><span>' + name + '</span><i>/</i><span class="end">' + sub + '</span></div><div class="row toolbar">' + tools + '</div></div>';
    const links = {
        lessons: 'index.html',
        write: 'practice.html',
        shadow: 'shadowing.html',
        vocab: 'index.html#vocabulary'
    };
    const tablist = (mob = false)=>tabs.map(([id, en, ja, ar])=>{
            const label = t(en, ja, ar);
            if (id === 'read') return cmd('to:read', label, mob ? 'tab sel' : 'here', 'aria-current="page"');
            return '<a class="' + (mob ? 'tab' : '') + '" href="' + links[id] + '">' + label + '</a>';
        }).join('');
    const logo = '<svg class="mark" aria-hidden="true" viewBox="0 0 40 35" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15 11 7l4 3 6-8 11 11 3-2 4 4M3 19q9-4 17 1 8-5 17-1v13q-9-4-17 1-8-5-17-1zM20 20v13"/></svg>';
    function chrome() {
        document.documentElement.classList.toggle('dark', state.theme === 'dark');
        document.documentElement.style.setProperty('--type', String(state.scale));
        H.innerHTML = cmd('menu', icon('menu'), 'ico mobile', 'aria-label="Open navigation" aria-controls="index" aria-expanded="' + document.body.classList.contains('open') + '"') + ('<a href="index.html" class="brand" aria-label="Learn Nepali home">' + logo + '<span>learn nepali<b>.</b></span></a>') + '<nav class="nav" aria-label="Main">' + tablist() + '</nav><div class="row toptools">' + ib('search', 'search', 'Search all (⌘ K)') + ib('theme', state.theme === 'dark' ? 'sun' : 'moon', state.theme === 'dark' ? 'Light mode' : 'Dark mode') + '<label class="langs">' + icon('globe') + [
            'English',
            '日本語',
            'العربية'
        ][state.locale] + icon('chevron-down') + '<select aria-label="Translation language" id="language">' + [
            'English',
            '日本語',
            'العربية'
        ].map((l, i)=>'<option value="' + i + '" ' + (i === state.locale ? 'selected' : '') + '>' + l + '</option>').join('') + '</select></label></div>';
    }
    const side = (label, s)=>{
        L.innerHTML = '<div class="mobileonly"><div class="mobilemenu">' + tablist(true) + '</div></div><h2>' + label + '</h2>' + s;
    };
    function readerNav() {
        side(t('Reading', '読む', 'القراءة'), field('findBook', 'Search stories') + '<div id="bookresults"></div><div id="bookmenu"><h3>First stories</h3>' + cmd('page:0', '<span class="artthumb" style="background-image:url(' + DATA.art + ')"></span>' + t('The thirsty crow', 'のどが渇いたカラス', 'الغراب العطشان'), 'railitem story ' + (mode === 'read' ? 'sel' : '')) + (mode === 'read' ? '<div style="padding-left:17px;border-left:1px solid var(--rule);margin:10px 0 8px 12px">' + chapters.map((p, i)=>rail('page:' + i, '<span class="num">0' + (i + 1) + '</span>' + p.label, '', page === i)).join('') + '</div>' : '') + rail('to:library', 'Story collection', 'library', mode === 'library' || mode === 'archive') + '<hr><h3>My library</h3>' + rail('to:saved', 'Saved words', 'bookmark', mode === 'saved') + rail('to:bookmarks', 'Bookmarks', 'book-open', mode === 'bookmarks') + rail('to:history', 'Reading history', 'history', mode === 'history') + '<hr>' + rail('about', 'About this reader', 'file-text') + '</div>');
    }
    function hist(id) {
        state.history = [
            id,
            ...state.history.filter((v)=>v !== id)
        ].slice(0, 35);
        set('history', state.history);
    }
    function playButton(num, title = 'Play Nepali audio') {
        return cmd('audio:' + num, icon('play'), 'play', 'aria-label="' + esc(title) + '" title="Nepali · synthetic voice"');
    }
    function intro() {
        const p = chapters[page];
        hist('page:' + page);
        rememberRoute();
        readerNav();
        document.title = 'The thirsty crow · Learn Nepali';
        M.innerHTML = cr(t('Reading', '読む', 'القراءة'), 'First stories', ib('mark:page:' + page, 'bookmark', 'Bookmark this page', state.marks['page:' + page] ? 'bookmarked' : '') + cmd('prefs', 'Aa', 'ico', 'aria-label="Reading settings"')) + '<h1 lang="ne" class="title">तिर्खाएको काग</h1><p class="subtitle">' + t('The thirsty crow', 'のどが渇いたカラス', 'الغراب العطشان') + '</p><figure class="art">' + art() + '</figure><div class="reading">' + playButton(page, 'Listen to this page') + '<div class="lines grow">' + p.lines.map(([s, r, ids], j)=>'<p lang="ne" class="sentence">' + s.split(' ').map((token, k)=>{
                const bare = token.replace(/।$/, '');
                return cmd('token:' + ids[k] + ':' + j + '-' + k, bare, 'token ' + (position === j + '-' + k ? 'pick' : ''), 'aria-pressed="' + (position === j + '-' + k) + '"') + (bare !== token ? '।' : '');
            }).join(' ') + '</p>' + (state.roman ? '<p class="roman">' + r + '</p>' : '')).join('') + cmd('translate', (state.meaning ? t('Hide translation', '訳を隠す', 'إخفاء الترجمة') : t('Show translation', '訳を表示', 'إظهار الترجمة')) + icon('chevron-down'), 'row translate', 'aria-expanded="' + state.meaning + '"') + (state.meaning ? '<p class="hint fade" dir="auto">' + p.meaning[state.locale] + '</p>' : '') + '</div></div><div id="mini" class="notesmall"></div><div class="paging">' + ib('page:' + (page - 1), 'chevron-left', 'Previous page', '', page === 0) + '<span>' + (page + 1) + ' / 3</span>' + (page < 2 ? ib('page:' + (page + 1), 'chevron-right', 'Next page') : btn('quiz', 'Check reading', 'circle-check', 'primary')) + '</div>';
        wordNotes();
    }
    function noteBody() {
        const d = defs[word];
        const base = d[0];
        const special = {
            'कागलाई': [
                'The crow is the one feeling thirsty.',
                'のどが渇いたのはカラスです。',
                'الغراب هو الذي يشعر بالعطش.'
            ],
            'गाग्रोमा': [
                'मा means “in”. Here, the water is in the pot.',
                'मा は「〜の中に」。水は水がめの中です。',
                'تدل मा على أن الماء داخل الجرّة.'
            ],
            'कागको': [
                'को shows whose beak it is.',
                'को は「〜の」。カラスのくちばしです。',
                'تدل को على الملكية: منقار الغراب.'
            ],
            'कागले': [
                'ले marks the crow as the one doing the action.',
                'ले は動作をするカラスを示します。',
                'تدل ले على أن الغراب هو من فعل ذلك.'
            ],
            'पानीसम्म': [
                'सम्म means “as far as”.',
                'सम्म は「〜まで」。',
                'تعني सम्म «حتى».'
            ]
        };
        const loc = special[selected]?.[state.locale];
        return '<div class="pair"><h2>' + t('Word notes', '単語メモ', 'ملاحظات') + '</h2>' + saveIcon(base) + '</div><div class="wordhead" lang="ne">' + base + '</div><div class="row wordroman">' + d[1] + ib('audio:' + word, 'volume-2', 'Listen to the word') + '</div><p class="meaning" dir="auto">' + val(d) + '</p><div class="wordhelp">' + (loc ? ne(selected) + '<br>' + langText(loc) : ne(chapters[page].lines.find((l)=>l[2].includes(word))?.[0] || base)) + '</div>' + btn('practice', t('Practice writing', '書いてみる', 'تدريب على الكتابة'), 'pencil', 'full');
    }
    function wordNotes() {
        const d = defs[word];
        R.innerHTML = noteBody();
        $('mini').innerHTML = cmd('details', ne(d[0], 'sg') + '<span class="grow">' + langText(val(d)) + '</span>', 'row grow') + ib('audio:' + word, 'volume-2', 'Listen to word') + saveIcon(d[0]) + btn('practice', t('Write', '書く', 'اكتب'), 'pencil');
    }
    function newPage(idx) {
        if (!chapters[idx]) return;
        page = idx;
        word = chapters[page].key;
        let i = chapters[page].lines[0][2];
        position = '0-' + i.indexOf(word);
        selected = chapters[page].lines[0][0].split(' ')[i.indexOf(word)].replace('।', '');
        go('read');
    }
    function closeMenu() {
        document.body.classList.remove('open');
        H.querySelector('[data-cmd=menu]')?.setAttribute('aria-expanded', 'false');
        M.inert = false;
        R.inert = false;
    }
    function modal(title, body) {
        panel.setAttribute('aria-label', title || 'Word notes');
        panel.innerHTML = '<div class="pair"><h2>' + title + '</h2>' + ib('close', 'x', 'Close') + '</div>' + body;
        if (!panel.open) panel.showModal();
    }
    let activeSrc = '';
    function stop() {
        if (activeSpeech) {
            activeSpeech = null;
            window.speechSynthesis?.cancel();
        }
        const old = player;
        player = null;
        if (old) {
            old.onended = null;
            old.onpause = null;
            old.pause();
        }
        if (activeBtn?.isConnected) {
            activeBtn.classList.remove('playing');
            if (activeBtn.dataset.old !== undefined) {
                activeBtn.innerHTML = activeBtn.dataset.old;
                delete activeBtn.dataset.old;
            }
            if (activeBtn.dataset.label) {
                activeBtn.setAttribute('aria-label', activeBtn.dataset.label);
                delete activeBtn.dataset.label;
            }
        }
        activeBtn = null;
        activeSrc = '';
    }
    function playMedia(src, el, done) {
        const same = el === activeBtn && src === activeSrc && player !== null;
        stop();
        if (same || !src) return;
        const a = new Audio(src);
        player = a;
        activeBtn = el;
        activeSrc = src;
        el.classList.add('playing');
        el.dataset.label = el.getAttribute('aria-label') || 'Play audio';
        el.setAttribute('aria-label', 'Stop audio');
        if (el.classList.contains('ico') || el.classList.contains('play') || el.classList.contains('shadowplay')) {
            el.dataset.old = el.innerHTML;
            el.innerHTML = icon('square') + (el.classList.contains('shadowplay') ? 'Stop' : '');
        }
        a.playbackRate = state.speed;
        a.onended = ()=>{
            if (player === a) {
                stop();
                done?.();
            }
        };
        a.play().catch(()=>{
            if (player === a) {
                stop();
                toast(src.startsWith('http') ? 'Connect to hear this clip.' : 'Audio couldn’t play in this browser.');
            }
        });
    }
    function audio(i, el) {
        playMedia(DATA.audio[i], el);
    }
    const item = (c, a, b = '', cls = '')=>cmd(c, '<span class="grow">' + a + (b ? '<small>' + esc(b) + '</small>' : '') + '</span>' + icon('chevron-right'), 'item ' + cls);
    const rows = (a)=>a.join('') || '<p class="quiet topspace">Nothing here yet.</p>';
    const matches = (s, q)=>String(s).toLocaleLowerCase().normalize('NFC').includes(q.trim().toLocaleLowerCase().normalize('NFC'));
    function books(q = '', all = true) {
        const links = DATA.stories.map((b, i)=>matches([
                b.title,
                b.englishTitle,
                b.origin,
                b.category
            ], q) ? item('book:' + i, ne(b.title, 'library-story-title'), b.englishTitle || b.origin) : '');
        if (matches('the thirsty crow तिर्खाएको काग', q)) links.unshift(item('page:0', ne('तिर्खाएको काग', 'library-story-title'), 'The thirsty crow · illustrated'));
        return rows(links.filter(Boolean).slice(0, all ? 99 : 7));
    }
    const crowRoute = '#illustrated/crow-picture-reader';
    const levelRoute = (b)=>'#' + b.level + '/' + b.id;
    const classic = 'reading-archive.html';
    const store = window.ReadingVocabulary;
    const oldMarks = (()=>{
        try {
            const list = JSON.parse(readStorage('nepali-picture-reader-bookmarks', '[]'));
            return Array.isArray(list) ? list : [];
        } catch  {
            return [];
        }
    })();
    for (const i of oldMarks)if (Number.isInteger(i) && chapters[i]) state.marks['page:' + i] = true;
    function currentRoute() {
        return mode === 'archive' ? levelRoute(DATA.stories[book]) : crowRoute + (page ? '/' + (page + 1) : '');
    }
    function rememberRoute() {
        writeStorage('nepali-reading-last', currentRoute().slice(1));
    }
    function routeFor() {
        if (mode === 'read' || mode === 'archive') return currentRoute();
        return '#' + mode;
    }
    function selectPage(i) {
        page = chapters[i] ? i : 0;
        word = chapters[page].key;
        const [line, , ids] = chapters[page].lines[0];
        const at = ids.indexOf(word);
        position = '0-' + at;
        selected = line.split(' ')[at]?.replace(/।$/, '') || defs[word][0];
    }
    function applyLocation() {
        let hash = location.hash;
        try {
            hash = decodeURIComponent(hash);
        } catch  {}
        if ([
            '#library',
            '#saved',
            '#bookmarks',
            '#history'
        ].includes(hash)) {
            mode = hash.slice(1);
            return;
        }
        let m = /^#illustrated\/crow-picture-reader(?:\/([1-3]))?$/.exec(hash) || /^#reading(?:\/([1-3]))?$/.exec(hash);
        if (m) {
            mode = 'read';
            selectPage((Number(m[1]) || 1) - 1);
            return;
        }
        const i = DATA.stories.findIndex((b)=>levelRoute(b) === hash || '#' + b.level === hash);
        if (i >= 0) {
            book = i;
            mode = 'archive';
            return;
        }
        const fallback = /^#stories\/(\d+)$/.exec(hash);
        if (fallback && DATA.stories[+fallback[1]]) {
            book = +fallback[1];
            mode = 'archive';
            return;
        }
        mode = 'read';
        selectPage(0);
    }
    function currentSavedRecords() {
        const records = store?.list() || [];
        return [
            ...records,
            ...Object.entries(state.saved).filter(([key])=>!records.some((r)=>r.word === key)).map(([word, meaning])=>({
                    word,
                    meaning,
                    old: true
                }))
        ];
    }
    function findSaved(key) {
        return currentSavedRecords().find((r)=>r.word === key);
    }
    function saveWord(k) {
        const found = findSaved(k);
        if (found) {
            removeSaved(found);
            return;
        }
        const story = mode === 'archive' ? DATA.stories[book] : illustrated;
        const gloss = mode === 'archive' ? archiveGloss(story, k) : null;
        const parts = mode === 'archive' ? gloss : defs[word] && {
            meaning: defs[word][2],
            roman: defs[word][1]
        };
        if (!parts?.meaning) return;
        const token = mode === 'archive' ? k : selected;
        const context = story.paragraphs.find((p)=>p.split(/\s+/).some((x)=>stripToken(x) === token)) || '';
        const record = {
            word: k,
            meaning: parts.meaning,
            roman: parts.roman || '',
            context,
            storyRoute: mode === 'archive' ? levelRoute(story) : crowRoute,
            storyTitle: story.title
        };
        if (story.provenance) {
            record.sourceUrl = safeSource(story.provenance.sourceUrl);
            record.sourceLicense = story.provenance.license;
            record.sourceLicenseUrl = safeSource(story.provenance.licenseUrl);
            record.sourceAttribution = [
                'sourceTitle',
                'author',
                'illustrator',
                'publisher',
                'edition',
                'creditNote'
            ].map((p)=>story.provenance[p]).filter(Boolean).join(' · ');
            if (!record.sourceUrl) delete record.sourceUrl;
            if (!record.sourceLicenseUrl) delete record.sourceLicenseUrl;
        }
        const res = store?.save(record);
        toast(!res?.ok ? 'Word could not be saved' : res.persisted === false ? 'Word saved for this visit' : 'Word saved');
        refreshAfterSave();
    }
    function removeSaved(record) {
        if (record.old) {
            delete state.saved[record.word];
            set('saved', state.saved);
        } else store?.remove(record.id);
        toast('Removed from saved words');
        refreshAfterSave();
    }
    function refreshAfterSave() {
        if (mode === 'read') {
            wordNotes();
            if (panel.open) panel.close();
        } else if (mode === 'archive' && panel.open) {
            const k = panel.dataset.gloss;
            showGloss(k);
        } else render();
    }
    function safeSource(value) {
        try {
            const url = new URL(value);
            return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
        } catch  {
            return null;
        }
    }
    function stripToken(k) {
        return String(k || '').replace(/^[“"‘'(\[]+|[।॥,?!:;”"’')\]]+$/g, '');
    }
    function archiveGloss(b, key) {
        const d = b?.glossary?.[key];
        if (!d) return null;
        if (Array.isArray(d)) return {
            meaning: d[0],
            roman: d[1] || ''
        };
        return typeof d.meaning === 'string' ? d : null;
    }
    function displayLocale() {
        return [
            'en',
            'ja',
            'ar'
        ][state.locale] || 'en';
    }
    function archiveProvenance(p) {
        if (!p) return '';
        const source = safeSource(p.sourceUrl), license = safeSource(p.licenseUrl);
        return '<details class="source"><summary>Edition and credits' + (p.license ? ' · ' + esc(p.license) : '') + '</summary>' + [
            'sourceTitle',
            'author',
            'illustrator',
            'editor',
            'publisher',
            'edition',
            'adaptationNote',
            'creditNote',
            'publisherNotice'
        ].map((k)=>p[k] ? '<p>' + esc(p[k]) + '</p>' : '').join('') + (source ? '<a href="' + esc(source) + '" target="_blank" rel="noopener">Original edition</a>' : '') + (license ? ' · <a href="' + esc(license) + '" target="_blank" rel="noopener">' + esc(p.license) + '</a>' : '') + '</details>';
    }
    function archiveView() {
        const b = DATA.stories[book];
        const glosses = Object.keys(b.glossary || {});
        hist('book:' + book);
        rememberRoute();
        const vr = window.speechSynthesis?.getVoices().some((voice)=>/^ne(?:-|$)/i.test(voice.lang));
        M.innerHTML = cr(cmd('to:library', 'Stories'), 'Reader', ib('mark:book:' + book, 'bookmark', 'Bookmark story', state.marks['book:' + book] ? 'bookmarked' : '') + cmd('prefs', 'Aa', 'ico', 'aria-label="Reading settings"')) + '<h1 class="route-title" lang="ne">' + esc(b.title) + '</h1><p class="quiet">' + esc(b.englishTitle || b.origin) + '</p>' + archiveProvenance(b.provenance) + '<div class="prose ne book-prose">' + b.paragraphs.map((x, j)=>'<p lang="ne">' + x.split(/(\s+)/).map((k)=>{
                const key = stripToken(k);
                return glosses.includes(key) ? cmd('gloss:' + glosses.indexOf(key), esc(k), 'token', 'aria-haspopup="dialog" style="text-decoration:underline dotted var(--muted) 1px;text-underline-offset:.27em"') : esc(k);
            }).join('') + '</p>' + (vr ? '<div class="archive-audio">' + cmd('paragraph:' + j, icon('volume-2') + ' Listen', 'row', 'aria-label="Listen to paragraph ' + (j + 1) + ' with a synthetic Nepali voice"') + '</div>' : '') + (state.meaning && b.translation?.[j] ? '<div class="quiet">' + esc(b.translation[j]) + '</div>' : '')).join('') + '</div>' + (b.translation?.length ? btn('translate', state.meaning ? 'Hide translation' : 'Show translation') : '') + '<hr><div class="row wrap">' + btn('to:library', 'All stories', 'library') + '<div class="archive-tools"><a href="' + classic + levelRoute(b) + '">Original study edition</a></div></div>';
        R.innerHTML = '<h2>Word notes</h2>' + glosses.map((x, i)=>cmd('gloss:' + i, ne(x) + '<span>' + esc(archiveGloss(b, x)?.meaning) + '</span>', 'writingnotes full')).join('');
    }
    function libraryView() {
        readerNav();
        R.innerHTML = '<h2>Reading</h2><p class="quiet topspace">Select a Nepali word with a dotted line to look it up. In the illustrated story, every word has a note.</p><hr>' + btn('page:0', 'The thirsty crow', 'book-open', 'full');
        if (mode === 'archive') {
            archiveView();
            return;
        }
        const title = {
            saved: 'Saved words',
            bookmarks: 'Bookmarks',
            history: 'Reading history',
            library: 'Story collection'
        }[mode];
        M.innerHTML = cr('Reading', 'My library') + '<h1 class="route-title">' + title + '</h1>';
        if (mode === 'library') {
            M.innerHTML += field('filterBooks', 'Title or topic') + '<div id="filterResults" aria-live="polite">' + books() + '</div>';
        } else if (mode === 'saved') {
            const records = currentSavedRecords();
            M.innerHTML += records.length ? records.map((r, i)=>'<div class="item">' + cmd('savedNote:' + i, ne(r.word) + '<small>' + esc(r.meaning) + '</small>', 'grow') + ib('unsave:' + i, 'bookmark', 'Remove saved word', 'bookmarked') + '</div>').join('') : '<p class="quiet">Tap the bookmark beside a word to keep it here.</p>';
        } else {
            const ids = (mode === 'history' ? state.history : Object.keys(state.marks)).filter((k)=>{
                const [kind, id] = k.split(':');
                return kind === 'page' ? chapters[+id] : kind === 'book' ? DATA.stories[+id] : false;
            });
            M.innerHTML += ids.length ? ids.map((k)=>{
                const [kind, id] = k.split(':');
                return kind === 'page' ? item(k, 'The thirsty crow', 'Page ' + (+id + 1) + ' · ' + chapters[+id].label) : item(k, ne(DATA.stories[+id].title), DATA.stories[+id].origin);
            }).join('') : '<p class="quiet">Use the bookmark above a story to save your place.</p>';
        }
    }
    function showGloss(key) {
        const b = DATA.stories[book], d = archiveGloss(b, key);
        if (!d) return;
        panel.dataset.gloss = key;
        modal('Word notes', '<h2 class="wordhead" lang="ne">' + esc(key) + '</h2><div class="wordroman">' + esc(d.roman) + '</div><p class="meaning">' + esc(d.meaning) + '</p><div class="row topspace">' + btn('practice', 'Practice writing', 'pencil') + btn('save:' + key, findSaved(key) ? 'Remove' : 'Save', 'bookmark') + '</div>');
    }
    function render(scroll = false) {
        stop();
        closeMenu();
        chrome();
        M.classList.remove('fade');
        L.scrollTop = 0;
        R.scrollTop = 0;
        document.title = 'Reading · Learn Nepali';
        if (mode === 'read') intro();
        else libraryView();
        if (scroll) {
            window.scrollTo(0, 0);
            M.classList.add('fade');
            M.focus({
                preventScroll: true
            });
        }
    }
    function go(next) {
        if (panel.open) panel.close();
        mode = next;
        const hash = routeFor();
        if (location.hash !== hash) history.pushState(null, '', hash);
        render(true);
    }
    function search(q = '') {
        const results = $('results');
        if (results) results.innerHTML = books(q);
    }
    function searchOpen() {
        modal('Search', field('global', 'Search stories') + '<div id="results"></div>');
        search();
        $('global').focus();
    }
    function sizeDialog() {
        modal('Reading settings', '<div class="pair topspace"><span>Text size</span><div class="row">' + ib('scale:-1', 'minus', 'Smaller text') + '<b id="pct">' + Math.round(state.scale * 100) + '%</b>' + ib('scale:1', 'plus', 'Larger text') + '</div></div><label>Romanization<input id="roman" type="checkbox" ' + (state.roman ? 'checked' : '') + '></label><label>Translation<input id="meaning" type="checkbox" ' + (state.meaning ? 'checked' : '') + '></label><label>Playback speed<select id="pace">' + [
            .75,
            1,
            1.15
        ].map((x)=>'<option value="' + x + '" ' + (x === state.speed ? 'selected' : '') + '>' + x + '×</option>').join('') + '</select></label><p class="quiet">The illustrated story uses a synthetic Nepali voice. Other books retain their original language.</p>');
    }
    function speakArchive(i, el) {
        const b = DATA.stories[book];
        if (!b?.paragraphs[i] || !window.speechSynthesis) return;
        const same = activeBtn === el && activeSpeech;
        stop();
        if (same) return;
        const voice = speechSynthesis.getVoices().find((v)=>/^ne(?:-|$)/i.test(v.lang));
        if (!voice) return;
        const utterance = new SpeechSynthesisUtterance(b.paragraphs[i]);
        utterance.lang = 'ne-NP';
        utterance.voice = voice;
        utterance.rate = state.speed;
        activeSpeech = utterance;
        activeBtn = el;
        el.dataset.old = el.innerHTML;
        el.dataset.label = el.getAttribute('aria-label');
        el.setAttribute('aria-label', 'Stop audio');
        el.innerHTML = icon('square') + ' Stop';
        utterance.onend = utterance.onerror = ()=>{
            if (activeSpeech === utterance) stop();
        };
        try {
            speechSynthesis.speak(utterance);
        } catch  {
            stop();
        }
    }
    function action(raw, el) {
        const [a, v, z] = raw.split(':'), i = +v, key = raw.slice(raw.indexOf(':') + 1);
        if (panel.open && !panel.contains(el) && a !== 'close') panel.close();
        if (a === 'menu') {
            if (document.body.classList.contains('open')) {
                closeMenu();
                H.querySelector('[data-cmd=menu]')?.focus();
            } else {
                document.body.classList.add('open');
                H.querySelector('[data-cmd=menu]')?.setAttribute('aria-expanded', 'true');
                M.inert = true;
                R.inert = true;
                L.querySelector('button')?.focus();
            }
            return;
        }
        if (a === 'close') {
            panel.close();
            return;
        }
        if (a === 'search') {
            searchOpen();
            return;
        }
        if (a === 'audio') {
            audio(i, el);
            return;
        }
        if (a === 'paragraph') {
            speakArchive(i, el);
            return;
        }
        if (a === 'theme') {
            state.theme = state.theme === 'dark' ? 'light' : 'dark';
            writeStorage('nepali-theme', state.theme);
            chrome();
            H.querySelector('[data-cmd=theme]')?.focus();
            return;
        }
        if (a === 'to') {
            if (v === 'read') newPage(0);
            else go(v);
            return;
        }
        if (a === 'page') {
            newPage(i);
            return;
        }
        if (a === 'book') {
            if (DATA.stories[i]) {
                book = i;
                go('archive');
            }
            return;
        }
        if (a === 'mark') {
            if (state.marks[key]) {
                delete state.marks[key];
                toast('Bookmark removed');
            } else {
                state.marks[key] = true;
                toast('Bookmark added');
            }
            set('marks', state.marks);
            writeStorage('nepali-picture-reader-bookmarks', JSON.stringify(chapters.map((_, j)=>j).filter((j)=>state.marks['page:' + j])));
            el.classList.toggle('bookmarked', !!state.marks[key]);
            el.setAttribute('aria-pressed', String(!!state.marks[key]));
            return;
        }
        if (a === 'save') {
            saveWord(key);
            return;
        }
        if (a === 'unsave') {
            const rec = currentSavedRecords()[i];
            if (rec) removeSaved(rec);
            return;
        }
        if (a === 'savedNote') {
            const rec = currentSavedRecords()[i];
            if (rec) modal('Saved word', '<h2 class="wordhead" lang="ne">' + esc(rec.word) + '</h2><p class="wordroman">' + esc(rec.roman) + '</p><p class="meaning">' + esc(rec.meaning) + '</p>' + (rec.storyRoute ? '<a href="reading.html' + esc(rec.storyRoute) + '" class="btn">Return to story</a>' : ''));
            return;
        }
        if (a === 'token') {
            word = i;
            position = z;
            selected = el.textContent || '';
            M.querySelectorAll('.token').forEach((b)=>{
                b.classList.toggle('pick', b === el);
                b.setAttribute('aria-pressed', String(b === el));
            });
            wordNotes();
            if (innerWidth < 981) modal('', noteBody());
            return;
        }
        if (a === 'details') {
            modal('', noteBody());
            return;
        }
        if (a === 'translate') {
            state.meaning = !state.meaning;
            set('meaning', state.meaning);
            writeStorage('nepali-picture-reader-translation', state.meaning);
            render();
            M.querySelector('[data-cmd="translate"]')?.focus();
            return;
        }
        if (a === 'prefs') {
            sizeDialog();
            return;
        }
        if (a === 'scale') {
            state.scale = Math.round(Math.max(.8, Math.min(1.4, state.scale + .1 * i)) * 10) / 10;
            set('scale', state.scale);
            $('pct').textContent = Math.round(state.scale * 100) + '%';
            document.documentElement.style.setProperty('--type', state.scale);
            return;
        }
        if (a === 'practice') {
            location.assign('practice.html');
            return;
        }
        if (a === 'gloss') {
            showGloss(Object.keys(DATA.stories[book].glossary || {})[i]);
            return;
        }
        if (a === 'quiz') {
            modal('What happened?', '<p class="topspace" lang="ne" style="font-size:26px">कागले गाग्रोमा के हाल्यो?</p><div class="stack topspace">' + [
                'फूल',
                'ढुङ्गा',
                'पात'
            ].map((x, j)=>btn('answer:' + j, ne(x))).join('') + '</div><div id="why" class="topspace" aria-live="polite"></div>');
            return;
        }
        if (a === 'answer') {
            $('why').innerHTML = i === 1 ? '<p>Yes. The stones raised the water high enough to drink.</p>' + btn('page:0', 'Read again', 'rotate-ccw', 'topspace') : '<p>Look for the word just before हाल्यो on the last page.</p>';
            if (i === 1) {
                let completed = [];
                try {
                    const saved = JSON.parse(readStorage('nepali-reading-completed-v1', '[]'));
                    if (Array.isArray(saved)) completed = saved;
                } catch  {}
                if (!completed.includes(illustrated.id)) writeStorage('nepali-reading-completed-v1', JSON.stringify([
                    ...completed,
                    illustrated.id
                ]));
            }
            return;
        }
        if (a === 'about') modal('About this reader', '<div class="source"><p>This illustrated retelling of The Thirsty Crow connects a story to handwriting practice. The <a href="https://learning.cehrd.gov.np/pluginfile.php/96/mod_resource/content/1/nepali%20g1.pdf" target="_blank" rel="noopener">Grade 1 reader</a> inspired the exercises. Its pages and artwork were not reused.</p><p>Sound is generated in Nepali with <a href="https://huggingface.co/rhasspy/piper-voices/tree/main/ne/ne_NP/chitwan/medium" target="_blank" rel="noopener">Piper Chitwan</a>, not a native-speaker recording. Saves stay in your browser.</p><p><a href="' + classic + '#library">Original reading archive and sources</a></p></div>');
    }
    document.addEventListener('click', (e)=>{
        const el = e.target.closest?.('[data-cmd]');
        if (el) {
            action(el.dataset.cmd, el);
            return;
        }
        if (e.target === panel) {
            const r = panel.getBoundingClientRect();
            if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
        }
        if (e.target.closest?.('.skip-reading')) {
            e.preventDefault();
            closeMenu();
            M.focus();
        }
    });
    document.addEventListener('input', (e)=>{
        const { id, value } = e.target;
        if (id === 'global') search(value);
        if (id === 'findBook') {
            $('bookmenu').hidden = !!value;
            $('bookresults').innerHTML = value ? books(value, false) : '';
        }
        if (id === 'filterBooks') $('filterResults').innerHTML = books(value);
    });
    document.addEventListener('change', (e)=>{
        const el = e.target;
        if (el.id === 'language') {
            state.locale = +el.value;
            set('locale', state.locale);
            writeStorage('nepali-picture-reader-language', displayLocale());
            render();
            $('language').focus();
        }
        if (el.id === 'roman' || el.id === 'meaning') {
            state[el.id] = el.checked;
            set(el.id, el.checked);
            if (el.id === 'meaning') writeStorage('nepali-picture-reader-translation', state.meaning);
            render();
        }
        if (el.id === 'pace') {
            state.speed = +el.value;
            set('speed', state.speed);
            writeStorage('nepali-picture-reader-speed', state.speed);
            if (player) player.playbackRate = state.speed;
        }
    });
    document.addEventListener('keydown', (e)=>{
        const kind = e.target.tagName;
        if (e.key === 'Escape' && document.body.classList.contains('open')) {
            closeMenu();
            H.querySelector('[data-cmd=menu]')?.focus();
        }
        if (panel.open) return;
        if (e.key === 'k' && (e.metaKey || e.ctrlKey) || e.key === '/' && ![
            'INPUT',
            'TEXTAREA',
            'SELECT'
        ].includes(kind)) {
            e.preventDefault();
            searchOpen();
            return;
        }
        if ([
            'INPUT',
            'TEXTAREA',
            'SELECT',
            'BUTTON',
            'A'
        ].includes(kind) || document.body.classList.contains('open')) return;
        if (mode === 'read' && [
            'ArrowLeft',
            'ArrowRight'
        ].includes(e.key)) {
            e.preventDefault();
            newPage(page + (e.key === 'ArrowLeft' ? -1 : 1));
        }
    });
    panel.addEventListener('close', ()=>{
        if (activeBtn && panel.contains(activeBtn)) stop();
    });
    function resizeMenu() {
        if (innerWidth > 825 && document.body.classList.contains('open')) closeMenu();
    }
    window.addEventListener('resize', resizeMenu);
    window.addEventListener('pagehide', stop);
    window.addEventListener('hashchange', ()=>{
        if (panel.open) panel.close();
        applyLocation();
        render(true);
    });
    window.speechSynthesis?.addEventListener?.('voiceschanged', ()=>{
        if (mode === 'archive' && !panel.open && !activeSpeech) render();
    });
    applyLocation();
    render();
})();

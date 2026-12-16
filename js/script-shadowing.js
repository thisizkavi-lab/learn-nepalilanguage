/* ==========================================================================
   Learn Nepali — Script Shadowing (Vowels, Consonants, Barakhari)
   Adds native call-and-response script shadowing drills to shadowing.html.
   ========================================================================== */
(function () {
  'use strict';

  const SCRIPT_DRILLS = {
    vowels: {
      id: 'vowels',
      title: 'Nepali Vowels (स्वर वर्ण)',
      nepali: 'स्वर वर्ण',
      subtitle: 'Listen to the teacher and repeat all 13 vowels aloud. Record yourself to compare your pronunciation.',
      video: 'assets/video/nepali-vowels.mp4#t=0.8',
      practiceLink: 'practice.html#char=%E0%A4%85',
      chips: ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ', 'अं', 'अः'],
    },
    consonants: {
      id: 'consonants',
      title: 'Nepali Consonants (व्यञ्जन वर्ण)',
      nepali: 'व्यञ्जन वर्ण',
      subtitle: 'Shadow all 36 consonants (क to ज्ञ) in call-and-response rhythm with the teacher and classroom chorus.',
      video: 'assets/video/nepali-consonants.mp4#t=0.8',
      practiceLink: 'practice.html#char=%E0%A4%95',
      chips: ['क', 'ख', 'ग', 'घ', 'ङ', 'च', 'छ', 'ज', 'झ', 'ञ', 'ट', 'ठ', 'ड', 'ढ', 'ण', 'त', 'थ', 'द', 'ध', 'न', 'प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'श', 'ष', 'स', 'ह', 'क्ष', 'त्र', 'ज्ञ'],
    },
    barakhari: {
      id: 'barakhari',
      title: 'Barakhari Matrix (बाह्रखरी)',
      nepali: 'बाह्रखरी',
      subtitle: 'Full 36 rows × 12 forms (432 syllables). Shadow row by row with the teacher and children’s chorus.',
      video: 'assets/video/nepali-barakhari.mp4#t=0.8',
      practiceLink: 'practice.html#char=%E0%A4%95%E0%A4%BE',
      chips: ['क', 'का', 'कि', 'की', 'कु', 'कू', 'के', 'कै', 'को', 'कौ', 'कं', 'कः'],
    },
  };

  function initScriptShadowing() {
    const sidebarTop = document.querySelector('.shadowing-sidebar-top');
    const container = document.querySelector('.shadowing-container');
    if (!sidebarTop || !container) return;

    // 1. Inject Script Foundations section at top of sidebar
    const section = document.createElement('div');
    section.className = 'script-drill-section';
    section.innerHTML = `
      <div class="script-drill-heading">Script Shadowing</div>
      <button type="button" class="script-drill-btn" data-script-drill="vowels">
        <span>Vowels (13)</span><span class="script-drill-nepali">स्वर</span>
      </button>
      <button type="button" class="script-drill-btn" data-script-drill="consonants">
        <span>Consonants (36)</span><span class="script-drill-nepali">व्यञ्जन</span>
      </button>
      <button type="button" class="script-drill-btn" data-script-drill="barakhari">
        <span>Barakhari (36×12)</span><span class="script-drill-nepali">बाह्रखरी</span>
      </button>
    `;
    sidebarTop.appendChild(section);

    // 2. Create Script Shadowing panel inside main container
    const panel = document.createElement('section');
    panel.id = 'script-shadowing-view';
    panel.className = 'script-shadowing-panel';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="script-video-wrap">
        <video id="script-shadow-video" controls playsinline preload="metadata"></video>
      </div>
      <div class="script-shadowing-controls">
        <div class="script-control-group">
          <button type="button" class="ed-pill-btn" data-sv-speed="0.75">0.75×</button>
          <button type="button" class="ed-pill-btn is-active" data-sv-speed="1">1.0×</button>
          <button type="button" class="ed-pill-btn" data-sv-speed="1.25">1.25×</button>
          <button type="button" class="ed-pill-btn" id="sv-loop-btn" aria-pressed="false">Loop: Off</button>
        </div>
        <div class="script-control-group">
          <button type="button" class="ed-pill-btn is-teal" id="sv-rec-btn">● Record Voice</button>
          <button type="button" class="ed-pill-btn" id="sv-play-rec-btn" hidden>▶ My Voice</button>
          <a href="practice.html" class="ed-pill-btn" id="sv-write-link">Practice Strokes ↗</a>
        </div>
      </div>
      <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--ed-border);">
        <div style="font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--ed-muted);margin-bottom:10px;">Tap any character to practice its stroke order in Writing Studio</div>
        <div id="sv-chips" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
      </div>
    `;

    const pickerView = document.getElementById('picker-view');
    const sessionView = document.getElementById('session-view');
    const summaryView = document.getElementById('summary-view');
    if (pickerView && pickerView.parentNode) {
      pickerView.parentNode.insertBefore(panel, pickerView);
    }

    const videoEl = document.getElementById('script-shadow-video');
    const chipsEl = document.getElementById('sv-chips');
    const writeLink = document.getElementById('sv-write-link');
    const loopBtn = document.getElementById('sv-loop-btn');
    const recBtn = document.getElementById('sv-rec-btn');
    const playRecBtn = document.getElementById('sv-play-rec-btn');
    const heroTitle = document.getElementById('hero-lesson-title');
    const heroSub = document.getElementById('hero-lesson-subtitle');
    const crumbCat = document.getElementById('crumb-category');
    const crumbLesson = document.getElementById('crumb-lesson');
    const modeTabs = document.querySelector('.shadowing-mode-tabs');

    let mediaRecorder = null;
    let recChunks = [];
    let recUrl = null;
    let recAudio = null;

    function openScriptDrill(key) {
      const drill = SCRIPT_DRILLS[key];
      if (!drill) return;

      document.querySelectorAll('.script-drill-btn').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.scriptDrill === key);
      });

      if (pickerView) pickerView.hidden = true;
      if (sessionView) sessionView.hidden = true;
      if (summaryView) summaryView.hidden = true;
      if (modeTabs) modeTabs.hidden = true;
      panel.hidden = false;

      if (heroTitle) heroTitle.textContent = drill.title;
      if (heroSub) heroSub.textContent = drill.subtitle;
      if (crumbCat) crumbCat.textContent = 'Script Foundations';
      if (crumbLesson) crumbLesson.textContent = drill.nepali;

      videoEl.src = drill.video;
      videoEl.load();
      writeLink.href = drill.practiceLink;

      chipsEl.innerHTML = '';
      drill.chips.forEach((ch) => {
        const a = document.createElement('a');
        a.href = `practice.html#char=${encodeURIComponent(ch)}`;
        a.className = 'ed-pill-btn';
        a.style.fontFamily = "'Noto Sans Devanagari', sans-serif";
        a.style.padding = '5px 12px';
        a.textContent = ch;
        chipsEl.appendChild(a);
      });
    }

    function exitScriptDrill() {
      if (panel.hidden) return;
      videoEl.pause();
      panel.hidden = true;
      if (modeTabs) modeTabs.hidden = false;
      if (pickerView) pickerView.hidden = false;
      document.querySelectorAll('.script-drill-btn').forEach((b) => b.classList.remove('is-active'));
    }

    section.addEventListener('click', (e) => {
      const btn = e.target.closest('.script-drill-btn');
      if (btn) openScriptDrill(btn.dataset.scriptDrill);
    });

    // Clicking any regular lesson in the sidebar returns cleanly to lesson shadowing
    const lessonNav = document.getElementById('shadowing-lesson-nav');
    if (lessonNav) {
      lessonNav.addEventListener('click', () => {
        exitScriptDrill();
      });
    }

    // Speed buttons
    panel.querySelectorAll('[data-sv-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spd = parseFloat(btn.dataset.svSpeed || '1');
        videoEl.playbackRate = spd;
        panel.querySelectorAll('[data-sv-speed]').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    // Loop toggle
    loopBtn.addEventListener('click', () => {
      videoEl.loop = !videoEl.loop;
      loopBtn.setAttribute('aria-pressed', videoEl.loop ? 'true' : 'false');
      loopBtn.classList.toggle('is-active', videoEl.loop);
      loopBtn.textContent = videoEl.loop ? 'Loop: On' : 'Loop: Off';
    });

    // Voice recording for self-comparison
    recBtn.addEventListener('click', async () => {
      if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        recBtn.textContent = '● Record Voice';
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recChunks = [];
        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (ev) => { if (ev.data.size > 0) recChunks.push(ev.data); };
        mediaRecorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(recChunks, { type: 'audio/webm' });
          if (recUrl) URL.revokeObjectURL(recUrl);
          recUrl = URL.createObjectURL(blob);
          playRecBtn.hidden = false;
        };
        mediaRecorder.start();
        recBtn.textContent = '■ Stop Recording';
      } catch (_) {
        recBtn.textContent = 'Mic unavailable';
      }
    });

    playRecBtn.addEventListener('click', () => {
      if (!recUrl) return;
      if (recAudio) recAudio.pause();
      recAudio = new Audio(recUrl);
      recAudio.play();
    });

    // Deep-link support: shadowing.html#script-vowels / #script-consonants / #script-barakhari
    const h = window.location.hash.replace('#', '');
    if (h.startsWith('script-')) {
      const k = h.replace('script-', '');
      if (SCRIPT_DRILLS[k]) openScriptDrill(k);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScriptShadowing);
  } else {
    initScriptShadowing();
  }
})();

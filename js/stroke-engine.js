/* ==========================================================================
   Learn Nepali — Geometric Devanagari Stroke Engine & Name/Sentence Studio
   Covers all 13 Vowels, 36 Consonants, 432 Barakhari syllables, and custom
   names or sentences with animated geometric stroke guides & interactive
   tracing canvases.
   ========================================================================== */
(function () {
  'use strict';

  // Stroke helper: each stroke = { d: SVG path in 0..100, label: string, top?: boolean }
  // top: true marks the Shirorekha (headline bar), always drawn LAST.
  const TOP_BAR = { d: 'M 18 26 L 82 26', label: 'Top headline bar (Shirorekha), left to right', top: true };
  const STEM_R  = { d: 'M 68 26 L 68 78', label: 'Right vertical stem, top to bottom' };
  const STEM_M  = { d: 'M 54 26 L 54 78', label: 'Center vertical stem, top to bottom' };

  // Hand-authored geometric stroke definitions for all 13 Vowels
  const VOWEL_STROKES = {
    'अ': [
      { d: 'M 24 38 C 34 30, 48 34, 44 46 C 41 52, 34 54, 30 53', label: 'Upper left curve (3-shape top)' },
      { d: 'M 32 53 C 48 53, 52 72, 34 76 C 24 78, 18 70, 20 62', label: 'Lower left belly curve' },
      { d: 'M 44 54 L 68 54', label: 'Horizontal bridge to stem' },
      STEM_R,
      { d: 'M 52 26 L 82 26', label: 'Short top headline bar over stem', top: true },
    ],
    'आ': [
      { d: 'M 20 38 C 30 30, 42 34, 39 46 C 36 52, 30 54, 26 53', label: 'Upper left curve' },
      { d: 'M 28 53 C 43 53, 46 72, 30 76 C 21 78, 16 70, 18 62', label: 'Lower left belly curve' },
      { d: 'M 40 54 L 60 54', label: 'Horizontal bridge' },
      { d: 'M 60 26 L 60 78', label: 'First vertical stem' },
      { d: 'M 76 26 L 76 78', label: 'Second vertical stem (aa-bar)' },
      { d: 'M 48 26 L 86 26', label: 'Top headline bar', top: true },
    ],
    'इ': [
      { d: 'M 52 26 L 52 36', label: 'Short neck from top bar' },
      { d: 'M 52 36 C 32 36, 30 50, 48 52 C 66 54, 66 70, 44 72 C 34 72, 32 66, 38 64 C 46 62, 54 72, 62 82', label: 'S-curve body and diagonal tail' },
      TOP_BAR,
    ],
    'ई': [
      { d: 'M 52 26 L 52 36', label: 'Short neck from top bar' },
      { d: 'M 52 36 C 32 36, 30 50, 48 52 C 66 54, 66 70, 44 72 C 34 72, 32 66, 38 64 C 46 62, 54 72, 62 82', label: 'S-curve body and tail' },
      { d: 'M 52 26 C 48 12, 66 10, 68 20', label: 'Top curved hook (long ee)' },
      TOP_BAR,
    ],
    'उ': [
      { d: 'M 32 36 C 48 28, 62 36, 56 48 C 52 54, 44 55, 40 54', label: 'Upper curve' },
      { d: 'M 42 54 C 64 54, 66 74, 44 78 C 32 80, 24 72, 26 62', label: 'Lower sweeping curve' },
      TOP_BAR,
    ],
    'ऊ': [
      { d: 'M 28 36 C 44 28, 56 36, 50 48 C 46 54, 38 55, 34 54', label: 'Upper curve' },
      { d: 'M 36 54 C 58 54, 60 74, 38 78 C 28 80, 22 72, 24 62', label: 'Lower sweeping curve' },
      { d: 'M 54 52 C 70 46, 78 58, 68 72', label: 'Right side loop tail' },
      TOP_BAR,
    ],
    'ऋ': [
      { d: 'M 52 26 L 52 78', label: 'Center vertical stem' },
      { d: 'M 26 38 L 52 52 L 28 70', label: 'Left angled chevrons' },
      { d: 'M 52 50 C 66 38, 76 46, 64 56 C 78 60, 76 76, 60 78', label: 'Right double loop' },
      TOP_BAR,
    ],
    'ए': [
      { d: 'M 38 26 L 38 52 L 56 76', label: 'Left stem and diagonal kick' },
      { d: 'M 64 26 L 64 50 C 64 58, 52 60, 44 56', label: 'Right vertical hook' },
      TOP_BAR,
    ],
    'ऐ': [
      { d: 'M 38 26 L 38 52 L 56 76', label: 'Left stem and diagonal kick' },
      { d: 'M 64 26 L 64 50 C 64 58, 52 60, 44 56', label: 'Right vertical hook' },
      { d: 'M 64 26 L 44 10', label: 'Top diagonal horn (ai)' },
      TOP_BAR,
    ],
    'ओ': [
      { d: 'M 18 38 C 28 30, 40 34, 37 46 C 34 52, 28 54, 24 53', label: 'Upper left curve' },
      { d: 'M 26 53 C 41 53, 44 72, 28 76 C 19 78, 14 70, 16 62', label: 'Lower left curve' },
      { d: 'M 38 54 L 58 54', label: 'Horizontal bridge' },
      { d: 'M 58 26 L 58 78', label: 'First vertical stem' },
      { d: 'M 74 26 L 74 78', label: 'Second vertical stem' },
      { d: 'M 74 26 L 52 10', label: 'Top diagonal horn (o)' },
      { d: 'M 46 26 L 86 26', label: 'Top headline bar', top: true },
    ],
    'औ': [
      { d: 'M 18 38 C 28 30, 40 34, 37 46 C 34 52, 28 54, 24 53', label: 'Upper left curve' },
      { d: 'M 26 53 C 41 53, 44 72, 28 76 C 19 78, 14 70, 16 62', label: 'Lower left curve' },
      { d: 'M 38 54 L 58 54', label: 'Horizontal bridge' },
      { d: 'M 58 26 L 58 78', label: 'First vertical stem' },
      { d: 'M 74 26 L 74 78', label: 'Second vertical stem' },
      { d: 'M 74 26 L 48 10', label: 'First top diagonal horn' },
      { d: 'M 74 26 L 64 8', label: 'Second top diagonal horn' },
      { d: 'M 46 26 L 86 26', label: 'Top headline bar', top: true },
    ],
    'अं': [
      { d: 'M 24 38 C 34 30, 48 34, 44 46 C 41 52, 34 54, 30 53', label: 'Upper left curve' },
      { d: 'M 32 53 C 48 53, 52 72, 34 76 C 24 78, 18 70, 20 62', label: 'Lower left curve' },
      { d: 'M 44 54 L 68 54', label: 'Horizontal bridge' },
      STEM_R,
      { d: 'M 52 26 L 82 26', label: 'Top headline bar', top: true },
      { d: 'M 65 14 A 2.5 2.5 0 1 0 65.1 14 Z', label: 'Top nasal dot (Anusvara)' },
    ],
    'अः': [
      { d: 'M 20 38 C 30 30, 42 34, 39 46 C 36 52, 30 54, 26 53', label: 'Upper left curve' },
      { d: 'M 28 53 C 43 53, 46 72, 30 76 C 21 78, 16 70, 18 62', label: 'Lower left curve' },
      { d: 'M 40 54 L 62 54', label: 'Horizontal bridge' },
      { d: 'M 62 26 L 62 78', label: 'Vertical stem' },
      { d: 'M 48 26 L 76 26', label: 'Top headline bar', top: true },
      { d: 'M 80 42 A 2.5 2.5 0 1 0 80.1 42 Z', label: 'Upper Visarga dot' },
      { d: 'M 80 62 A 2.5 2.5 0 1 0 80.1 62 Z', label: 'Lower Visarga dot' },
    ],
  };

  // Hand-authored geometric stroke definitions for all 36 Consonants
  const CONSONANT_STROKES = {
    'क': [
      STEM_M,
      { d: 'M 54 44 C 30 36, 22 64, 54 56 C 76 50, 82 68, 66 72', label: 'Left loop crossing stem into right open hook' },
      TOP_BAR,
    ],
    'ख': [
      { d: 'M 26 30 C 44 28, 46 46, 30 52 L 50 72 C 58 76, 66 72, 70 64', label: 'Left curve and sweeping base' },
      { d: 'M 70 46 C 54 42, 52 62, 70 58', label: 'Inner oval loop against stem' },
      { d: 'M 70 26 L 70 78', label: 'Right vertical stem' },
      TOP_BAR,
    ],
    'ग': [
      { d: 'M 40 26 L 40 60 C 40 70, 26 70, 26 60 C 26 54, 34 54, 40 58', label: 'Left stem ending in small closed loop' },
      STEM_R,
      TOP_BAR,
    ],
    'घ': [
      { d: 'M 48 34 C 24 34, 24 54, 46 52 C 26 54, 28 74, 54 70 L 68 62', label: 'Double left curve connecting to stem' },
      STEM_R,
      TOP_BAR,
    ],
    'ङ': [
      { d: 'M 52 26 L 52 36', label: 'Short neck from top bar' },
      { d: 'M 52 36 C 30 36, 30 50, 50 54 C 70 58, 68 76, 40 76 C 30 76, 26 70, 28 64', label: 'S-curve body' },
      { d: 'M 76 52 A 2.5 2.5 0 1 0 76.1 52 Z', label: 'Side dot (Nukta)' },
      TOP_BAR,
    ],
    'च': [
      { d: 'M 22 46 L 46 46 C 32 58, 42 74, 68 62', label: 'Horizontal bar dipping into U-curve' },
      STEM_R,
      TOP_BAR,
    ],
    'छ': [
      { d: 'M 46 34 C 24 34, 24 52, 44 50 C 22 54, 26 76, 54 74 C 72 72, 74 56, 62 56 C 52 56, 52 68, 62 68', label: 'Double left curve with bottom-right loop' },
      { d: 'M 62 26 L 62 42', label: 'Short right stem' },
      TOP_BAR,
    ],
    'ज': [
      { d: 'M 24 52 C 28 74, 54 74, 54 54 C 54 48, 48 48, 44 48 L 68 48', label: 'Lower U-bowl and horizontal bridge' },
      STEM_R,
      TOP_BAR,
    ],
    'झ': [
      { d: 'M 42 26 L 42 36 C 24 36, 24 50, 40 52 C 56 54, 54 70, 32 70 L 48 80', label: 'Left इ-like S-curve and tail' },
      { d: 'M 48 54 L 70 54', label: 'Horizontal connector' },
      { d: 'M 70 26 L 70 78', label: 'Right vertical stem' },
      TOP_BAR,
    ],
    'ञ': [
      { d: 'M 24 40 C 44 36, 48 66, 24 64', label: 'Left C-curve' },
      { d: 'M 44 52 L 68 52', label: 'Horizontal connector' },
      STEM_R,
      TOP_BAR,
    ],
    'ट': [
      { d: 'M 52 26 L 52 40', label: 'Short vertical neck' },
      { d: 'M 52 40 C 28 40, 26 76, 58 76 C 68 76, 74 70, 74 64', label: 'Open retroflex C-bowl' },
      TOP_BAR,
    ],
    'ठ': [
      { d: 'M 50 26 L 50 40', label: 'Short vertical neck' },
      { d: 'M 50 40 C 26 40, 26 76, 50 76 C 74 76, 74 40, 50 40', label: 'Full closed round loop' },
      TOP_BAR,
    ],
    'ड': [
      { d: 'M 52 26 L 52 36', label: 'Short vertical neck' },
      { d: 'M 52 36 C 30 36, 30 50, 50 54 C 70 58, 68 76, 40 76 C 30 76, 26 70, 28 64', label: 'S-shaped retroflex body' },
      TOP_BAR,
    ],
    'ढ': [
      { d: 'M 52 26 L 52 40', label: 'Short vertical neck' },
      { d: 'M 52 40 C 28 40, 26 76, 58 76 C 72 76, 72 60, 58 60 C 50 60, 50 70, 58 72', label: 'Open bowl curling into inner bottom loop' },
      TOP_BAR,
    ],
    'ण': [
      { d: 'M 28 26 L 28 54 C 28 70, 52 70, 52 54 L 52 26', label: 'Left U-shaped loop' },
      STEM_R,
      TOP_BAR,
    ],
    'त': [
      STEM_R,
      { d: 'M 68 46 L 40 46 C 28 46, 26 62, 34 74', label: 'Horizontal bridge curving down to left' },
      TOP_BAR,
    ],
    'थ': [
      { d: 'M 34 38 C 24 38, 24 50, 34 50 C 44 50, 44 38, 34 38', label: 'Upper left loop' },
      { d: 'M 38 48 C 26 64, 46 74, 68 60', label: 'Lower curve up to stem' },
      STEM_R,
      { d: 'M 54 26 L 82 26', label: 'Short top headline bar over stem', top: true },
    ],
    'द': [
      { d: 'M 54 26 L 54 40', label: 'Short vertical neck' },
      { d: 'M 54 40 C 30 40, 28 68, 52 68 C 66 68, 66 56, 54 58 L 64 80', label: 'Left bowl with diagonal tail' },
      TOP_BAR,
    ],
    'ध': [
      { d: 'M 34 36 C 24 36, 24 48, 34 48 C 44 48, 44 36, 34 36', label: 'Top left small loop' },
      { d: 'M 30 48 C 22 60, 38 66, 44 58 C 36 72, 54 74, 68 60', label: 'Double lower curve into stem' },
      STEM_R,
      { d: 'M 54 26 L 82 26', label: 'Short top headline bar over stem', top: true },
    ],
    'न': [
      STEM_R,
      { d: 'M 68 48 L 32 48 C 24 48, 24 62, 34 62 C 42 62, 42 52, 36 48', label: 'Horizontal arm ending in left droplet loop' },
      TOP_BAR,
    ],
    'प': [
      { d: 'M 34 26 L 34 54 C 34 66, 52 66, 68 54', label: 'Left hook curving smoothly to stem' },
      STEM_R,
      TOP_BAR,
    ],
    'फ': [
      STEM_M,
      { d: 'M 32 26 L 32 52 C 32 62, 46 60, 54 52 C 74 44, 78 62, 68 74', label: 'Left U-curve crossing stem into right hook' },
      TOP_BAR,
    ],
    'ब': [
      STEM_R,
      { d: 'M 68 44 C 30 34, 28 74, 68 62', label: 'Round left belly against stem' },
      { d: 'M 40 48 L 58 62', label: 'Diagonal slash inside belly' },
      TOP_BAR,
    ],
    'भ': [
      { d: 'M 34 36 C 24 36, 24 46, 34 46 C 42 46, 42 36, 34 36', label: 'Upper left loop' },
      { d: 'M 40 44 L 40 66 C 40 72, 30 70, 32 64 C 34 58, 50 58, 68 58', label: 'Downward stem, bottom knot, and bridge to right stem' },
      STEM_R,
      { d: 'M 54 26 L 82 26', label: 'Short top headline bar over stem', top: true },
    ],
    'म': [
      { d: 'M 38 26 L 38 66 C 38 72, 28 70, 30 64 C 32 58, 48 58, 68 58', label: 'Left stem, bottom knot, and horizontal bridge' },
      STEM_R,
      TOP_BAR,
    ],
    'य': [
      { d: 'M 28 32 C 46 30, 48 48, 32 54 C 34 68, 52 68, 68 58', label: 'Left wave curve sweeping into stem' },
      STEM_R,
      TOP_BAR,
    ],
    'र': [
      { d: 'M 36 30 C 56 28, 58 50, 34 54 L 62 78', label: 'Upper curve and diagonal leg' },
      TOP_BAR,
    ],
    'ल': [
      STEM_R,
      { d: 'M 68 48 C 58 40, 48 48, 46 56 C 42 44, 24 48, 28 66 C 30 74, 38 78, 46 78', label: 'Double arch curving down to left' },
      TOP_BAR,
    ],
    'व': [
      STEM_R,
      { d: 'M 68 44 C 30 34, 28 74, 68 62', label: 'Round left belly touching stem' },
      TOP_BAR,
    ],
    'श': [
      { d: 'M 34 36 C 24 36, 24 48, 34 48 C 44 48, 44 36, 34 36', label: 'Top left loop' },
      { d: 'M 42 42 C 52 54, 38 66, 26 62 L 48 78', label: 'Curved sweep and diagonal leg' },
      STEM_R,
      { d: 'M 54 26 L 82 26', label: 'Short top headline bar', top: true },
    ],
    'ष': [
      { d: 'M 34 26 L 34 54 C 34 66, 52 66, 68 54', label: 'Left प-like curve' },
      { d: 'M 36 40 L 64 62', label: 'Inner diagonal slash' },
      STEM_R,
      TOP_BAR,
    ],
    'स': [
      { d: 'M 28 30 C 46 30, 46 50, 26 54 L 46 76', label: 'Left र-like curve and diagonal leg' },
      { d: 'M 40 52 L 68 52', label: 'Horizontal bridge' },
      STEM_R,
      TOP_BAR,
    ],
    'ह': [
      { d: 'M 52 26 L 52 38', label: 'Short vertical neck' },
      { d: 'M 52 38 C 32 38, 32 54, 54 54 C 64 54, 66 64, 58 68', label: 'Upper hook and inner curl' },
      { d: 'M 46 54 C 28 58, 32 80, 62 78', label: 'Lower sweeping bowl' },
      TOP_BAR,
    ],
    'क्ष': [
      { d: 'M 34 40 C 24 40, 24 52, 36 52 L 68 52', label: 'Top left loop and bridge to stem' },
      { d: 'M 38 52 C 26 62, 34 74, 48 70 L 42 82', label: 'Lower curl and tail' },
      STEM_R,
      TOP_BAR,
    ],
    'त्र': [
      STEM_R,
      { d: 'M 30 44 L 68 52', label: 'Upper slanted arm' },
      { d: 'M 68 52 L 32 76', label: 'Lower diagonal leg' },
      TOP_BAR,
    ],
    'ज्ञ': [
      STEM_R,
      { d: 'M 68 48 L 36 48 C 52 54, 50 70, 32 68 L 46 80', label: 'Horizontal arm, coiled loop, and diagonal tail' },
      TOP_BAR,
    ],
  };

  // Matra vowel sign strokes (relative to a shifted/scaled consonant box)
  function getMatraStrokes(matra) {
    switch (matra) {
      case 'ा': return [{ d: 'M 80 26 L 80 78', label: 'Right vertical vowel bar (aa-matra ा)' }];
      case 'ि': return [
        { d: 'M 22 26 L 22 78', label: 'Left vertical vowel stem (i-matra ि)' },
        { d: 'M 22 26 C 28 8, 56 8, 62 26', label: 'Overhead arch curving to consonant' },
      ];
      case 'ी': return [
        { d: 'M 80 26 L 80 78', label: 'Right vertical vowel stem (ee-matra ी)' },
        { d: 'M 80 26 C 74 8, 54 8, 52 26', label: 'Overhead arch curving left' },
      ];
      case 'ु': return [{ d: 'M 56 78 C 56 90, 40 92, 38 84 C 36 78, 44 78, 46 84', label: 'Bottom-left small curl (u-matra ु)' }];
      case 'ू': return [{ d: 'M 56 78 C 56 90, 72 92, 74 84 C 76 78, 66 78, 64 84', label: 'Bottom-right sweeping curl (oo-matra ू)' }];
      case 'ृ': return [{ d: 'M 62 78 C 50 82, 50 92, 64 90', label: 'Bottom C-hook (ri-matra ृ)' }];
      case 'े': return [{ d: 'M 66 26 L 44 10', label: 'Top diagonal horn (e-matra े)' }];
      case 'ै': return [
        { d: 'M 66 26 L 40 10', label: 'First top diagonal horn (ai-matra ै)' },
        { d: 'M 66 26 L 56 8', label: 'Second top diagonal horn' },
      ];
      case 'ो': return [
        { d: 'M 80 26 L 80 78', label: 'Right vertical vowel stem (o-matra ो)' },
        { d: 'M 80 26 L 58 10', label: 'Top diagonal horn from right stem' },
      ];
      case 'ौ': return [
        { d: 'M 80 26 L 80 78', label: 'Right vertical vowel stem (au-matra ौ)' },
        { d: 'M 80 26 L 54 10', label: 'First top diagonal horn' },
        { d: 'M 80 26 L 70 8', label: 'Second top diagonal horn' },
      ];
      case 'ं': return [{ d: 'M 62 14 A 2.8 2.8 0 1 0 62.1 14 Z', label: 'Top nasal dot (Anusvara ं)' }];
      case 'ँ': return [
        { d: 'M 48 12 C 52 18, 64 18, 68 12', label: 'Top crescent (Chandrabindu ँ)' },
        { d: 'M 58 10 A 2.2 2.2 0 1 0 58.1 10 Z', label: 'Dot inside crescent' },
      ];
      case 'ः': return [
        { d: 'M 82 42 A 2.6 2.6 0 1 0 82.1 42 Z', label: 'Upper Visarga dot (ः)' },
        { d: 'M 82 62 A 2.6 2.6 0 1 0 82.1 62 Z', label: 'Lower Visarga dot' },
      ];
      case '्': return [{ d: 'M 62 76 L 76 88', label: 'Bottom diagonal Halant (्) cutting inherent vowel' }];
      default: return [];
    }
  }

  // Transform an SVG path's coordinates (simple linear scale + translate in 0..100)
  function transformPath(d, sx, tx) {
    const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+/g) || [];
    let out = [];
    let cmd = '';
    let i = 0;
    while (i < tokens.length) {
      if (/^[A-Za-z]$/.test(tokens[i])) {
        cmd = tokens[i++];
        out.push(cmd);
        continue;
      }
      if (cmd === 'A' || cmd === 'a') {
        // rx ry rot large sweep x y
        const rx = parseFloat(tokens[i++]) * sx;
        const ry = parseFloat(tokens[i++]);
        const rot = tokens[i++];
        const la = tokens[i++];
        const sw = tokens[i++];
        const x = parseFloat(tokens[i++]) * sx + tx;
        const y = parseFloat(tokens[i++]);
        out.push(rx.toFixed(1), ry.toFixed(1), rot, la, sw, x.toFixed(1), y.toFixed(1));
      } else {
        const x = parseFloat(tokens[i++]) * sx + tx;
        const y = parseFloat(tokens[i++]);
        out.push(x.toFixed(1), y.toFixed(1));
      }
    }
    return out.join(' ');
  }

  // Extract base character + trailing matras/modifiers for any Akshara
  function getStrokesForChar(ch) {
    if (!ch) return [TOP_BAR];
    if (VOWEL_STROKES[ch]) return VOWEL_STROKES[ch];
    if (CONSONANT_STROKES[ch]) return CONSONANT_STROKES[ch];

    // Check compound consonants first (क्ष, त्र, ज्ञ)
    let base = '';
    let rest = '';
    for (const comp of ['क्ष', 'त्र', 'ज्ञ']) {
      if (ch.startsWith(comp)) {
        base = comp;
        rest = ch.slice(comp.length);
        break;
      }
    }
    if (!base) {
      // Handle half-consonant conjuncts (e.g. स्त, न्त, प्र) by picking primary consonants
      const chars = Array.from(ch);
      base = chars[0];
      rest = chars.slice(1).join('');
    }

    const baseList = CONSONANT_STROKES[base] || VOWEL_STROKES[base];
    if (!baseList) {
      // Graceful fallback for numerals / punctuation
      return [
        { d: 'M 34 36 C 54 26, 68 48, 46 62 C 36 68, 56 78, 68 74', label: `Trace "${ch}" following the guide` },
      ];
    }

    const hasLeftMatra = rest.includes('ि');
    const hasRightMatra = /[ाीोौः]/.test(rest);
    const sx = hasLeftMatra || hasRightMatra ? 0.80 : 1.0;
    const tx = hasLeftMatra ? 18 : (hasRightMatra ? -2 : 0);

    const bodyStrokes = [];
    let topStroke = null;
    for (const st of baseList) {
      if (st.top) {
        topStroke = st;
      } else {
        bodyStrokes.push({
          d: sx === 1.0 && tx === 0 ? st.d : transformPath(st.d, sx, tx),
          label: st.label,
        });
      }
    }

    // Add matra strokes in authentic order
    const matraChars = Array.from(rest);
    for (const mc of matraChars) {
      if (mc === '्') {
        // If followed by another consonant, skip halant stroke and note conjunct
        if (matraChars.length > 1) continue;
      }
      const ms = getMatraStrokes(mc);
      bodyStrokes.push(...ms);
    }

    // Final Shirorekha top bar spanning the composed syllable
    const barStart = hasLeftMatra ? 14 : 16;
    const barEnd = hasRightMatra ? 88 : 82;
    bodyStrokes.push({
      d: `M ${barStart} 26 L ${barEnd} 26`,
      label: topStroke ? topStroke.label : 'Top headline bar (Shirorekha), left to right',
      top: true,
    });

    return bodyStrokes;
  }

  // Split any Devanagari string into visual Aksharas (syllable clusters)
  function splitAksharas(devStr) {
    const out = [];
    const chars = Array.from(devStr.trim());
    let i = 0;
    while (i < chars.length) {
      const c = chars[i];
      if (/\s/.test(c)) {
        out.push(' ');
        i++;
        continue;
      }
      let cluster = c;
      i++;
      // Attach halant + next consonant (conjuncts) and trailing matras/diacritics
      while (i < chars.length) {
        const next = chars[i];
        if (next === '्') {
          cluster += next;
          i++;
          if (i < chars.length && /[\u0915-\u0939]/.test(chars[i])) {
            cluster += chars[i];
            i++;
          }
        } else if (/[\u093E-\u094C\u0901-\u0903\u093C]/.test(next)) {
          cluster += next;
          i++;
        } else {
          break;
        }
      }
      out.push(cluster);
    }
    return out;
  }

  // Curated accurate transliterations for popular names & Nepali phrases
  const NAME_DICT = {
    kavi: 'कवि', maya: 'माया', sarah: 'सारा', sara: 'सारा', kenji: 'केन्जी',
    yuki: 'युकी', alex: 'एलेक्स', david: 'डेभिड', emma: 'एमा', liam: 'लियाम',
    noah: 'नोआ', olivia: 'ओलिभिया', sophia: 'सोफिया', elena: 'एलेना',
    james: 'जेम्स', john: 'जोन', michael: 'माइकल', daniel: 'डेनियल',
    chris: 'क्रिस', anna: 'आना', hannah: 'हाना', chloe: 'क्लोई',
    haruto: 'हारुतो', sakura: 'साकुरा', hana: 'हाना', ren: 'रेन',
    sita: 'सीता', ram: 'राम', krishna: 'कृष्ण', aarav: 'आरव',
    ananya: 'अनन्या', priya: 'प्रिया', rohan: 'रोहन', bikash: 'विकास',
    suman: 'सुमन', puja: 'पूजा', dipak: 'दीपक', kiran: 'किरण',
    namaste: 'नमस्ते', namaskar: 'नमस्कार', dhanyabad: 'धन्यवाद',
    nepal: 'नेपाल', kathmandu: 'काठमाडौँ', pokhara: 'पोखरा', kyoto: 'क्योतो',
    mero: 'मेरो', naam: 'नाम', nam: 'नाम', ho: 'हो', ma: 'म',
    tapai: 'तपाईं', sanchai: 'सञ्चै', hunuhunchha: 'हुनुहुन्छ',
    kasto: 'कस्तो', chha: 'छ', cha: 'छ', thik: 'ठिक', ramro: 'राम्रो',
  };

  const ROMAN_CONS = [
    ['ksh', 'क्ष'], ['chh', 'छ'], ['gya', 'ज्ञ'], ['tra', 'त्र'],
    ['kh', 'ख'], ['gh', 'घ'], ['ng', 'ङ'], ['ch', 'च'], ['jh', 'झ'],
    ['ny', 'ञ'], ['th', 'थ'], ['dh', 'ध'], ['ph', 'फ'], ['bh', 'भ'],
    ['sh', 'श'], ['ts', 'त्स'],
    ['k', 'क'], ['c', 'क'], ['q', 'क'], ['g', 'ग'], ['j', 'ज'],
    ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['f', 'फ'],
    ['b', 'ब'], ['m', 'म'], ['y', 'य'], ['r', 'र'], ['l', 'ल'],
    ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'], ['z', 'ज'], ['x', 'क्स'],
  ];

  const ROMAN_VOWELS_INDEP = [
    ['aa', 'आ'], ['ee', 'ई'], ['ii', 'ई'], ['oo', 'ऊ'], ['uu', 'ऊ'],
    ['ai', 'ऐ'], ['au', 'औ'], ['ou', 'औ'], ['ri', 'ऋ'],
    ['a', 'अ'], ['i', 'इ'], ['u', 'उ'], ['e', 'ए'], ['o', 'ओ'],
  ];

  const ROMAN_VOWELS_MATRA = [
    ['aa', 'ा'], ['ee', 'ी'], ['ii', 'ी'], ['oo', 'ू'], ['uu', 'ू'],
    ['ai', 'ै'], ['au', 'ौ'], ['ou', 'ौ'],
    ['a', ''], ['i', 'ि'], ['u', 'ु'], ['e', 'े'], ['o', 'ो'],
  ];

  function transliterateWord(word) {
    if (!word) return '';
    // Already Devanagari? Keep as-is
    if (/[\u0900-\u097F]/.test(word)) return word;
    const lower = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!lower) return word;
    if (NAME_DICT[lower]) return NAME_DICT[lower];

    let out = '';
    let i = 0;
    while (i < lower.length) {
      // Check independent vowel at start or after another vowel
      let matchedC = null;
      for (const [pat, dev] of ROMAN_CONS) {
        if (lower.startsWith(pat, i)) {
          matchedC = [pat, dev];
          break;
        }
      }

      if (matchedC) {
        const [cPat, cDev] = matchedC;
        // Special cases: gya / tra already include vowel
        if (cPat === 'gya' || cPat === 'tra') {
          out += cDev;
          i += cPat.length;
          continue;
        }
        i += cPat.length;
        // Look for following vowel matra
        let matchedV = null;
        for (const [vPat, vMat] of ROMAN_VOWELS_MATRA) {
          if (lower.startsWith(vPat, i)) {
            matchedV = [vPat, vMat];
            break;
          }
        }
        if (matchedV) {
          const [vPat, vMat] = matchedV;
          // At end of word, single 'a' in English names often sounds like 'ा' (e.g. Maya, Anna)
          if (vPat === 'a' && i + 1 === lower.length && lower.length > 2) {
            out += cDev + 'ा';
          } else {
            out += cDev + vMat;
          }
          i += vPat.length;
        } else if (i < lower.length) {
          // Consonant cluster: add halant (or anusvara for n before consonant)
          if (cPat === 'n' && /[kgcjtdpb]/.test(lower[i])) {
            out += 'ं';
          } else {
            out += cDev + '्';
          }
        } else {
          // Word-final consonant (e.g. 'ram' -> 'राम', no halant needed in Nepali)
          out += cDev;
        }
      } else {
        // Independent vowel
        let matchedIV = null;
        for (const [vPat, vDev] of ROMAN_VOWELS_INDEP) {
          if (lower.startsWith(vPat, i)) {
            matchedIV = [vPat, vDev];
            break;
          }
        }
        if (matchedIV) {
          out += matchedIV[1];
          i += matchedIV[0].length;
        } else {
          i++;
        }
      }
    }
    return out;
  }

  function transliterateText(input) {
    return input
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(transliterateWord)
      .join(' ');
  }

  // Approximate romanization of a single Devanagari akshara for the breakdown chips
  const DEV_TO_ROM = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
    'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'am', 'अः': 'ah',
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'w',
    'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'क्ष': 'ksh', 'त्र': 'tr', 'ज्ञ': 'gy',
    'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h', '्': '',
  };

  function romanizeAkshara(ak) {
    if (VOWEL_STROKES[ak] && DEV_TO_ROM[ak]) return DEV_TO_ROM[ak];
    const chars = Array.from(ak);
    let res = '';
    let hasMatra = false;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (c === '्') {
        continue;
      }
      if (/[\u093E-\u094C\u0901-\u0903]/.test(c)) {
        res += DEV_TO_ROM[c] || '';
        hasMatra = true;
      } else {
        res += DEV_TO_ROM[c] || c;
        // If followed by another consonant without halant, implicit a
        if (i + 1 < chars.length && chars[i + 1] !== '्' && !/[\u093E-\u094C\u0901-\u0903]/.test(chars[i + 1])) {
          res += 'a';
        }
      }
    }
    if (!hasMatra && !ak.endsWith('्') && !VOWEL_STROKES[ak]) res += 'a';
    return res;
  }

  // ---------- Interactive Smooth Drawing Canvas ----------
  function createDrawingCanvas(canvas) {
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let strokes = [];
    let current = [];

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function getInkColor() {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? '#F2EFEA' : '#1F1A17';
    }

    function drawPath(pts) {
      if (pts.length < 2) {
        if (pts.length === 1) {
          ctx.fillStyle = getInkColor();
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      ctx.strokeStyle = getInkColor();
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) / 2;
        const my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }

    function redraw() {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      for (const s of strokes) drawPath(s);
      if (current.length) drawPath(current);
    }

    function ptFromEvent(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      current = [ptFromEvent(e)];
      redraw();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      current.push(ptFromEvent(e));
      redraw();
    });
    const finish = () => {
      if (!drawing) return;
      drawing = false;
      if (current.length) strokes.push(current);
      current = [];
      redraw();
    };
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);

    window.addEventListener('resize', resize);
    setTimeout(resize, 40);

    return {
      resize,
      clear() { strokes = []; current = []; redraw(); },
      undo() { strokes.pop(); redraw(); },
      redraw,
    };
  }

  // ---------- Render & Animate Geometric SVG Stroke Guide ----------
  function renderStrokeSVG(svgEl, charStr, strokes, opts) {
    const showGuide = opts.showGuide !== false;
    const highlightIdx = typeof opts.highlightIdx === 'number' ? opts.highlightIdx : -1;
    const ns = 'http://www.w3.org/2000/svg';
    svgEl.innerHTML = '';

    // Defs for directional arrowhead
    const defs = document.createElementNS(ns, 'defs');
    const makeMarker = (id, color) => {
      const m = document.createElementNS(ns, 'marker');
      m.setAttribute('id', id);
      m.setAttribute('viewBox', '0 0 10 10');
      m.setAttribute('refX', '7');
      m.setAttribute('refY', '5');
      m.setAttribute('markerWidth', '4.2');
      m.setAttribute('markerHeight', '4.2');
      m.setAttribute('orient', 'auto-start-reverse');
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M 0 1.5 L 8 5 L 0 8.5 z');
      p.setAttribute('fill', color);
      m.appendChild(p);
      return m;
    };
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const accentCol = isDark ? '#5865f2' : '#1a73e8';
    const topCol = isDark ? '#4ade80' : '#137333';
    const mutedCol = isDark ? '#5c606a' : '#b0b8c4';
    defs.appendChild(makeMarker('arrow-accent', accentCol));
    defs.appendChild(makeMarker('arrow-teal', topCol));
    defs.appendChild(makeMarker('arrow-muted', mutedCol));

    // Authentic Nepali textbook dotted tracing mask (थोप्लामा रेखा तान्नुहोस्)
    const maskId = 'dot-trace-mask-' + (svgEl.id || 'studio');
    const patId = 'dot-trace-pat-' + (svgEl.id || 'studio');
    const pat = document.createElementNS(ns, 'pattern');
    pat.setAttribute('id', patId);
    pat.setAttribute('width', '2.5');
    pat.setAttribute('height', '2.5');
    pat.setAttribute('patternUnits', 'userSpaceOnUse');
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('cx', '1.25');
    dot.setAttribute('cy', '1.25');
    dot.setAttribute('r', '0.78');
    dot.setAttribute('fill', '#ffffff');
    pat.appendChild(dot);
    defs.appendChild(pat);

    const mask = document.createElementNS(ns, 'mask');
    mask.setAttribute('id', maskId);
    const maskRect = document.createElementNS(ns, 'rect');
    maskRect.setAttribute('x', '0');
    maskRect.setAttribute('y', '0');
    maskRect.setAttribute('width', '100');
    maskRect.setAttribute('height', '100');
    maskRect.setAttribute('fill', `url(#${patId})`);
    mask.appendChild(maskRect);
    defs.appendChild(mask);
    svgEl.appendChild(defs);

    // Geometric writing grid lines (Shirorekha, Midline, Baseline, Center axis)
    const gridLines = [
      { x1: 8, y1: 26, x2: 92, y2: 26, stroke: isDark ? '#4a5568' : '#b8d0f5', dash: '2.5,2.5', w: '0.55' }, // Shirorekha
      { x1: 8, y1: 52, x2: 92, y2: 52, stroke: isDark ? '#3f4147' : '#d8dee6', dash: '1.5,2.5', w: '0.45' }, // Midline
      { x1: 8, y1: 78, x2: 92, y2: 78, stroke: isDark ? '#4a4d55' : '#cbd5e1', dash: '2.5,2.5', w: '0.5' },  // Baseline
      { x1: 50, y1: 10, x2: 50, y2: 90, stroke: isDark ? '#3f4147' : '#e2e8f0', dash: '1.5,3', w: '0.45' },  // Vertical center
    ];
    for (const gl of gridLines) {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', gl.x1); line.setAttribute('y1', gl.y1);
      line.setAttribute('x2', gl.x2); line.setAttribute('y2', gl.y2);
      line.setAttribute('stroke', gl.stroke);
      line.setAttribute('stroke-dasharray', gl.dash);
      line.setAttribute('stroke-width', gl.w);
      svgEl.appendChild(line);
    }

    // Render the built-in geometry directly, without an unrelated font outline.
    const construction = svgEl.id === 'stroke-studio-svg' && highlightIdx === -1 && !opts.playing;
    const known = !strokes.some(st => st.label.startsWith('Trace "'));
    if (showGuide && construction && known) {
      const grid = document.createElementNS(ns, 'g');
      grid.setAttribute('data-construction-grid', '');
      for (let at = 10; at <= 90; at += 10) {
        for (const pts of [[at, 10, at, 90], [8, at, 92, at]]) {
          const line = document.createElementNS(ns, 'line');
          ['x1', 'y1', 'x2', 'y2'].forEach((key, i) => line.setAttribute(key, pts[i]));
          line.setAttribute('stroke', isDark ? '#38414f' : '#e2e8f0');
          line.setAttribute('stroke-width', '0.26');
          grid.appendChild(line);
        }
      }
      svgEl.insertBefore(grid, svgEl.children[1] || null);
    }
    if (showGuide && (!construction || !known)) {
      const ghost = document.createElementNS(ns, 'text');
      ghost.setAttribute('x', '50');
      ghost.setAttribute('y', '67');
      ghost.setAttribute('text-anchor', 'middle');
      ghost.setAttribute('font-family', "'Mukta', 'Noto Sans Devanagari', sans-serif");
      ghost.setAttribute('font-weight', '300');
      ghost.setAttribute('font-size', charStr.length > 2 ? '50' : '58');
      ghost.setAttribute('fill', 'currentColor');
      ghost.setAttribute('opacity', '0.55');
      if (!construction) ghost.setAttribute('mask', `url(#${maskId})`);
      ghost.textContent = charStr;
      svgEl.appendChild(ghost);
    }

    if (!showGuide || (construction && !known)) return [];

    // Draw stroke paths with start numbers + directional arrows
    const pathEls = [];
    const anchors = [];
    strokes.forEach((st, idx) => {
      const isFocused = highlightIdx === -1 || highlightIdx === idx;
      const col = st.top ? topCol : accentCol;
      const markerId = st.top ? 'url(#arrow-teal)' : 'url(#arrow-accent)';

      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', st.d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', isFocused ? col : mutedCol);
      path.setAttribute('stroke-width', isFocused ? '2.2' : '1.4');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('opacity', isFocused ? '0.88' : '0.32');
      if (!construction && !st.d.includes('A ')) {
        path.setAttribute('marker-end', isFocused ? markerId : 'url(#arrow-muted)');
      }
      svgEl.appendChild(path);
      pathEls.push(path);

      const start = st.d.match(/^M\s*([-\d.]+)[\s,]+([-\d.]+)/i);
      const pt = start ? { x: Number(start[1]), y: Number(start[2]) } : { x: 0, y: 0 };
      if (construction) {
        const point = document.createElementNS(ns, 'circle');
        point.setAttribute('cx', pt.x);
        point.setAttribute('cy', pt.y);
        point.setAttribute('r', '1.05');
        point.setAttribute('fill', isDark ? '#161b23' : '#fff');
        point.setAttribute('stroke', col);
        point.setAttribute('stroke-width', '0.48');
        point.setAttribute('data-stroke-anchor', 'start');
        anchors.push(point);
        return;
      }
      // Numbered starts remain available in the existing step/play view.
      const g = document.createElementNS(ns, 'g');
      g.setAttribute('opacity', isFocused ? '1' : '0.35');
      const circ = document.createElementNS(ns, 'circle');
      circ.setAttribute('cx', pt.x);
      circ.setAttribute('cy', pt.y);
      circ.setAttribute('r', '3.3');
      circ.setAttribute('fill', isFocused ? col : '#A89F95');
      const num = document.createElementNS(ns, 'text');
      num.setAttribute('x', pt.x);
      num.setAttribute('y', pt.y + 1.4);
      num.setAttribute('text-anchor', 'middle');
      num.setAttribute('font-size', '4.0');
      num.setAttribute('font-weight', '700');
      num.setAttribute('fill', '#FFFFFF');
      num.textContent = String(idx + 1);
      g.appendChild(circ);
      g.appendChild(num);
      svgEl.appendChild(g);
    });

    anchors.forEach(point => svgEl.appendChild(point));
    return pathEls;
  }

  // Animate all strokes sequentially on an SVG
  let animRaf = null;
  function animateStrokesOnSVG(svgEl, charStr, strokes, onStep) {
    if (animRaf) cancelAnimationFrame(animRaf);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      renderStrokeSVG(svgEl, charStr, strokes, { showGuide: true, highlightIdx: -1 });
      return;
    }
    const paths = renderStrokeSVG(svgEl, charStr, strokes, { showGuide: true, highlightIdx: -1, playing: true });
    if (!paths.length) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const accentCol = isDark ? '#5865f2' : '#1a73e8';
    const topCol = isDark ? '#4ade80' : '#137333';
    const ns = 'http://www.w3.org/2000/svg';
    const pen = document.createElementNS(ns, 'circle');
    pen.setAttribute('r', '3.0');
    pen.setAttribute('fill', accentCol);
    svgEl.appendChild(pen);

    const lengths = paths.map((p) => Math.max(1, p.getTotalLength()));
    paths.forEach((p, idx) => {
      p.style.strokeDasharray = `${lengths[idx]}`;
      p.style.strokeDashoffset = `${lengths[idx]}`;
    });

    let cur = 0;
    let startTime = performance.now();
    const durPerStroke = 650;

    function tick(now) {
      if (cur >= paths.length) {
        pen.remove();
        if (onStep) onStep(-1);
        return;
      }
      if (onStep) onStep(cur);
      const p = paths[cur];
      const len = lengths[cur];
      const frac = Math.min(1, (now - startTime) / durPerStroke);
      p.style.strokeDashoffset = `${len * (1 - frac)}`;
      const pt = p.getPointAtLength(len * frac);
      pen.setAttribute('cx', pt.x);
      pen.setAttribute('cy', pt.y);
      pen.setAttribute('fill', strokes[cur].top ? topCol : accentCol);

      if (frac >= 1) {
        cur++;
        startTime = now + 180;
      }
      animRaf = requestAnimationFrame(tick);
    }
    animRaf = requestAnimationFrame(tick);
  }

  // ---------- Mount Stroke Studio & Name Studio on practice.html ----------
  function initWritingStudios() {
    const studioHost = document.getElementById('stroke-studio-host');
    const nameHost = document.getElementById('section-name-studio');
    if (!studioHost) return;

    let currentChar = 'अ';
    let currentRoman = 'a';
    let currentTag = 'Vowel · स्वर';
    let showGuide = true;
    let activeStep = -1;

    const svgEl = document.getElementById('stroke-studio-svg');
    const canvasEl = document.getElementById('stroke-studio-canvas');
    const titleEl = document.getElementById('stroke-char-title');
    const romanEl = document.getElementById('stroke-char-roman');
    const tagEl = document.getElementById('stroke-char-tag');
    const stepsEl = document.getElementById('stroke-steps-list');

    const drawer = createDrawingCanvas(canvasEl);

    function loadCharacter(ch, roman, tag) {
      currentChar = ch;
      currentRoman = roman || romanizeAkshara(ch);
      currentTag = tag || 'Devanagari';
      activeStep = -1;

      titleEl.textContent = currentChar;
      romanEl.textContent = currentRoman;
      tagEl.textContent = currentTag;

      const strokes = getStrokesForChar(currentChar);
      renderStrokeSVG(svgEl, currentChar, strokes, { showGuide, highlightIdx: -1 });
      drawer.clear();

      stepsEl.innerHTML = '';
      strokes.forEach((st, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stroke-step-item' + (st.top ? ' is-shirorekha' : '');
        btn.innerHTML = `<span class="stroke-step-num">${idx + 1}</span><span>${st.label}</span>`;
        btn.addEventListener('click', () => {
          activeStep = idx;
          stepsEl.querySelectorAll('.stroke-step-item').forEach((el, i) => el.classList.toggle('is-active', i === idx));
          renderStrokeSVG(svgEl, currentChar, strokes, { showGuide: true, highlightIdx: idx });
        });
        stepsEl.appendChild(btn);
      });
    }

    document.getElementById('stroke-play-btn').addEventListener('click', () => {
      const strokes = getStrokesForChar(currentChar);
      showGuide = true;
      document.getElementById('stroke-guide-btn').textContent = 'Hide Guide';
      animateStrokesOnSVG(svgEl, currentChar, strokes, (idx) => {
        stepsEl.querySelectorAll('.stroke-step-item').forEach((el, i) => el.classList.toggle('is-active', i === idx));
      });
    });

    document.getElementById('stroke-step-btn').addEventListener('click', () => {
      const strokes = getStrokesForChar(currentChar);
      activeStep = (activeStep + 1) % strokes.length;
      stepsEl.querySelectorAll('.stroke-step-item').forEach((el, i) => el.classList.toggle('is-active', i === activeStep));
      renderStrokeSVG(svgEl, currentChar, strokes, { showGuide: true, highlightIdx: activeStep });
    });

    document.getElementById('stroke-guide-btn').addEventListener('click', (e) => {
      showGuide = !showGuide;
      e.currentTarget.textContent = showGuide ? 'Hide Guide' : 'Show Guide';
      renderStrokeSVG(svgEl, currentChar, getStrokesForChar(currentChar), { showGuide, highlightIdx: -1 });
    });

    document.getElementById('stroke-undo-btn').addEventListener('click', () => drawer.undo());
    document.getElementById('stroke-clear-btn').addEventListener('click', () => drawer.clear());

    document.getElementById('stroke-speak-btn').addEventListener('click', () => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(currentChar);
      u.lang = 'ne-NP';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    });

    // Hook into sidebar character buttons so clicking ANY vowel, consonant, or Barakhari loads it right into the Stroke Studio!
    const sidebar = document.getElementById('practice-sidebar');
    if (sidebar) {
      sidebar.addEventListener('click', (e) => {
        const btn = e.target.closest('.char-btn');
        if (!btn) return;
        const ch = (btn.dataset.char || btn.textContent || '').trim();
        if (!ch) return;
        const titleRom = (btn.title || '').split(' (')[0].trim();
        const rom = btn.dataset.roman || titleRom || romanizeAkshara(ch);
        const sec = btn.closest('.sidebar-section');
        const tag = sec ? (sec.querySelector('h3')?.textContent || 'Devanagari') : 'Devanagari';
        loadCharacter(ch, rom, tag);
      });
    }

    // Check URL hash (#char=क) for direct deep-links from Shadowing Lab
    const hashMatch = window.location.hash.match(/char=([^&]+)/);
    if (hashMatch) {
      const ch = decodeURIComponent(hashMatch[1]);
      loadCharacter(ch, romanizeAkshara(ch), 'Selected Character');
    } else {
      loadCharacter('अ', 'a', 'Vowel · स्वर');
    }

    // ---------- Write Your Name / Sentence Studio ----------
    if (nameHost) {
      const nameInput = document.getElementById('name-studio-input');
      const devOut = document.getElementById('name-nepali-output');
      const chipsWrap = document.getElementById('name-akshara-chips');
      const wideSvg = document.getElementById('name-wide-svg');
      const wideCanvas = document.getElementById('name-wide-canvas');
      const singleSvg = document.getElementById('name-single-svg');
      const singleCanvas = document.getElementById('name-single-canvas');
      const singleSteps = document.getElementById('name-single-steps');
      const singleTitle = document.getElementById('name-single-title');

      const wideDrawer = createDrawingCanvas(wideCanvas);
      const singleDrawer = createDrawingCanvas(singleCanvas);
      let currentAksharas = [];
      let selectedAkIdx = 0;

      function renderWideGuide(devText, highlightAkIdx) {
        const ns = 'http://www.w3.org/2000/svg';
        wideSvg.innerHTML = '';
        // Horizontal writing lines across the wide canvas
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const defs = document.createElementNS(ns, 'defs');
        const pat = document.createElementNS(ns, 'pattern');
        pat.setAttribute('id', 'dot-trace-pat-wide');
        pat.setAttribute('width', '2.4');
        pat.setAttribute('height', '2.4');
        pat.setAttribute('patternUnits', 'userSpaceOnUse');
        const dot = document.createElementNS(ns, 'circle');
        dot.setAttribute('cx', '1.2');
        dot.setAttribute('cy', '1.2');
        dot.setAttribute('r', '0.75');
        dot.setAttribute('fill', '#ffffff');
        pat.appendChild(dot);
        defs.appendChild(pat);
        const mask = document.createElementNS(ns, 'mask');
        mask.setAttribute('id', 'dot-trace-mask-wide');
        const mr = document.createElementNS(ns, 'rect');
        mr.setAttribute('x', '0'); mr.setAttribute('y', '0');
        mr.setAttribute('width', '228'); mr.setAttribute('height', '100');
        mr.setAttribute('fill', 'url(#dot-trace-pat-wide)');
        mask.appendChild(mr);
        defs.appendChild(mask);
        wideSvg.appendChild(defs);

        const lines = [
          { y: 26, c: isDark ? '#4a5568' : '#b8d0f5', d: '3,3' },
          { y: 52, c: isDark ? '#3f4147' : '#d8dee6', d: '2,3' },
          { y: 78, c: isDark ? '#4a4d55' : '#cbd5e1', d: '3,3' },
        ];
        for (const l of lines) {
          const el = document.createElementNS(ns, 'line');
          el.setAttribute('x1', '4'); el.setAttribute('x2', '224');
          el.setAttribute('y1', l.y); el.setAttribute('y2', l.y);
          el.setAttribute('stroke', l.c); el.setAttribute('stroke-dasharray', l.d);
          el.setAttribute('stroke-width', '0.6');
          wideSvg.appendChild(el);
        }
        const ghost = document.createElementNS(ns, 'text');
        ghost.setAttribute('x', '114');
        ghost.setAttribute('y', '67');
        ghost.setAttribute('text-anchor', 'middle');
        ghost.setAttribute('font-family', "'Mukta', 'Noto Sans Devanagari', sans-serif");
        ghost.setAttribute('font-weight', '300');
        const len = devText.length;
        ghost.setAttribute('font-size', len > 14 ? '30' : len > 9 ? '38' : '50');
        ghost.setAttribute('fill', 'currentColor');
        ghost.setAttribute('opacity', '0.72');
        ghost.setAttribute('mask', 'url(#dot-trace-mask-wide)');
        ghost.textContent = devText;
        wideSvg.appendChild(ghost);
      }

      function selectAkshara(idx) {
        const nonSpace = currentAksharas.filter((a) => a !== ' ');
        if (!nonSpace.length) return;
        selectedAkIdx = Math.max(0, Math.min(nonSpace.length - 1, idx));
        const ak = nonSpace[selectedAkIdx];
        singleTitle.textContent = `${ak}  (${romanizeAkshara(ak)})`;
        const strokes = getStrokesForChar(ak);
        renderStrokeSVG(singleSvg, ak, strokes, { showGuide: true, highlightIdx: -1 });
        singleDrawer.clear();

        singleSteps.innerHTML = '';
        strokes.forEach((st, sIdx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'stroke-step-item' + (st.top ? ' is-shirorekha' : '');
          btn.innerHTML = `<span class="stroke-step-num">${sIdx + 1}</span><span>${st.label}</span>`;
          btn.addEventListener('click', () => {
            singleSteps.querySelectorAll('.stroke-step-item').forEach((el, i) => el.classList.toggle('is-active', i === sIdx));
            renderStrokeSVG(singleSvg, ak, strokes, { showGuide: true, highlightIdx: sIdx });
          });
          singleSteps.appendChild(btn);
        });

        chipsWrap.querySelectorAll('.name-akshara-tile').forEach((el, i) => {
          el.classList.toggle('is-active', i === selectedAkIdx);
        });
      }

      function updateName(raw) {
        const dev = transliterateText(raw || 'Kavi');
        devOut.textContent = dev || 'कवि';
        currentAksharas = splitAksharas(dev || 'कवि');
        const nonSpace = currentAksharas.filter((a) => a !== ' ');

        chipsWrap.innerHTML = '';
        nonSpace.forEach((ak, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'name-akshara-tile' + (i === 0 ? ' is-active' : '');
          btn.innerHTML = `<span class="name-akshara-dev">${ak}</span><span class="name-akshara-rom">${romanizeAkshara(ak)}</span>`;
          btn.addEventListener('click', () => selectAkshara(i));
          chipsWrap.appendChild(btn);
        });

        renderWideGuide(dev || 'कवि', -1);
        wideDrawer.clear();
        selectAkshara(0);
      }

      nameInput.addEventListener('input', () => updateName(nameInput.value));
      document.querySelectorAll('.name-preset-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          nameInput.value = chip.dataset.sample || '';
          updateName(nameInput.value);
        });
      });

      document.getElementById('name-single-play').addEventListener('click', () => {
        const nonSpace = currentAksharas.filter((a) => a !== ' ');
        const ak = nonSpace[selectedAkIdx];
        if (!ak) return;
        const strokes = getStrokesForChar(ak);
        animateStrokesOnSVG(singleSvg, ak, strokes, (idx) => {
          singleSteps.querySelectorAll('.stroke-step-item').forEach((el, i) => el.classList.toggle('is-active', i === idx));
        });
      });
      document.getElementById('name-single-clear').addEventListener('click', () => singleDrawer.clear());
      document.getElementById('name-wide-undo').addEventListener('click', () => wideDrawer.undo());
      document.getElementById('name-wide-clear').addEventListener('click', () => wideDrawer.clear());
      document.getElementById('name-speak-btn').addEventListener('click', () => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(devOut.textContent);
        u.lang = 'ne-NP';
        u.rate = 0.85;
        window.speechSynthesis.speak(u);
      });

      // Resize drawing canvases cleanly whenever writing mode changes
      window.addEventListener('nepali:writing-mode-change', (ev) => {
        const mode = ev.detail && ev.detail.mode;
        if (mode === 'name') {
          setTimeout(() => { wideDrawer.resize(); singleDrawer.resize(); }, 30);
        } else if (mode === 'characters') {
          setTimeout(() => drawer.resize(), 30);
        }
      });

      updateName('Kavi');
    }

    // Re-tint ink strokes when dark/light theme toggles
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => setTimeout(() => drawer.redraw(), 40));
    }
  }

  window.NepaliStrokeEngine = {
    getStrokesForChar,
    transliterateText,
    splitAksharas,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWritingStudios);
  } else {
    initWritingStudios();
  }
})();

// Original, monoline practice paths on a 100 × 100 writing square.
// Each entry follows the numbered direction cues in Nepal CEHRD’s Grade 1
// home-learning workbook. Steps describe teaching segments, not required pen lifts.
// A printed glyph does not specify pen order. Do not synthesize missing entries
// from font outlines, and do not grade another valid hand against these guides.
const book = 'https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf';
const from = (pdfPage) => book + '#page=' + pdfPage;
const school = 'One writing model from Nepal’s Grade 1 home-learning workbook. Other handwriting forms are possible.';
export const verifiedGuides = {
    'ज': {
        strokes: [
            { d: 'M73 46 L54 46', label: 'Draw a short line to the left.' },
            { d: 'M54 46 C61 67 53 79 39 79 C24 79 15 65 20 48', label: 'Swing down and around to the left, then curve up.' },
            { d: 'M73 17 L73 84', label: 'From the top, draw the upright down.' },
            { d: 'M14 17 L83 17', label: 'Add the headline from left to right.' },
        ],
        source: from(93), note: school,
    },
    'झ': {
        strokes: [
            { d: 'M31 34 C18 33 15 19 31 16', label: 'Curve left and up to make the small top loop.' },
            { d: 'M31 16 L31 78 C12 75 9 48 31 45', label: 'Go straight down, then round the lower loop back up.' },
            { d: 'M31 45 L60 45', label: 'Draw a short line to the right.' },
            { d: 'M60 16 L60 83', label: 'Draw the middle upright from top to bottom.' },
            { d: 'M60 45 C67 24 85 26 85 47 L84 82', label: 'From the middle, arch up to the right, then down.' },
            { d: 'M38 16 L79 16', label: 'Add the headline above the middle upright, left to right.' },
        ],
        source: from(11), note: school,
    },
    'अ': {
        strokes: [
            { d: 'M17 21 C39 8 58 36 31 45', label: 'Curve right, then back left to the middle.' },
            { d: 'M31 45 C64 45 54 98 16 76', label: 'Curve out to the right and around the bottom, ending on the left.' },
            { d: 'M31 45 L71 45', label: 'From the middle, draw the joining line to the right.' },
            { d: 'M71 16 L71 84', label: 'From the top, draw the upright down.' },
            { d: 'M51 16 L82 16', label: 'Finish with the short headline, left to right.' },
        ],
        source: from(122), note: school,
    },
    'क': {
        strokes: [
            { d: 'M51 17 L51 84', label: 'Draw the upright from top to bottom.' },
            { d: 'M51 39 C38 18 14 27 14 48 C14 70 40 78 51 58', label: 'From the upright, loop around the left and return lower down.' },
            { d: 'M51 58 C71 32 93 66 68 81', label: 'Curve up to the right, then down and back in.' },
            { d: 'M17 17 L83 17', label: 'Add the headline from left to right.' },
        ],
        source: from(24), note: school,
    },
};

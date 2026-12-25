/**
 * Original pen paths for one Nepali classroom handwriting model.
 * Each numbered segment and its direction were checked against the relevant
 * centerline-and-arrow diagram, not an outline extracted from a typeface.
 * The page number in source is the PDF page (the printed folio differs).
 * Segment numbers are teaching steps, not a claim of obligatory pen lifts.
 */
type Stroke = { d: string; label: string };
type Guide = { strokes: Stroke[]; source: string; note: string };
const base = 'https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf#page=';
const S = (d: string, label: string): Stroke => ({ d, label });
const H = (x: number, end: number, y = 18) => S(`M ${x} ${y} L ${end} ${y}`, 'Draw the headline from left to right.');
const V = (x: number, y = 18, bottom = 84) => S(`M ${x} ${y} L ${x} ${bottom}`, 'Draw the straight stem downward.');
const G = (page: number, ...strokes: Stroke[]): Guide => ({
  strokes, source: base + page,
  note: 'One Nepali classroom form. Nepal CEHRD, Grade 1, PDF page ' + page + '.'
});
// Every path below uses only absolute M, L and C coordinate pairs. The
// utility allows the same body to make room for its superscript or side mark.
function fit(ss: Stroke[], sx: number, sy: number, dx: number, dy: number): Stroke[] {
  return ss.map(s => { let x = true;
    return S(s.d.replace(/-?[0-9]+(?:\.[0-9]+)?/g, n => {
      const v = Number(n) * (x ? sx : sy) + (x ? dx : dy); x = !x; return String(Math.round(v * 100) / 100);
    }),s.label);
  });
}
const loop = (cx: number, cy: number, r: number): Stroke => {
  const b = +(r*0.55).toFixed(2);
  return S(`M ${cx+r} ${cy} C ${cx+r} ${cy-b} ${cx+b} ${cy-r} ${cx} ${cy-r} C ${cx-b} ${cy-r} ${cx-r} ${cy-b} ${cx-r} ${cy} C ${cx-r} ${cy+b} ${cx-b} ${cy+r} ${cx} ${cy+r} C ${cx+b} ${cy+r} ${cx+r} ${cy+b} ${cx+r} ${cy}`, 'Make a small round mark.');
};
const aa = [
  S('M 10 23 C 22 15 39 18 40 30 C 41 38 33 43 22 43', 'Curve the upper bowl back to the left.'),
  S('M 22 43 C 40 43 49 56 45 68 C 40 83 21 85 10 76', 'Draw the larger lower bowl back toward the left.'),
  S('M 35 48 L 62 48','Join the middle to the first stem.'), V(62), V(80), H(45,90)
];
const aMarks = [aa[0], aa[1], aa[2], aa[3], H(45,70)];
const oBody = fit(aa, 0.98,0.80,1,19);
const u = [
  S('M 55 18 C 73 19 77 40 65 46 C 61 49 55 50 51 50','Round the upper lobe and turn left to the waist.'),
  S('M 55 50 C 68 50 77 64 70 75 C 61 91 31 88 24 72','Curve down, around and back up to the left.')
];
const e = [
  S('M 42 18 C 73 20 66 64 31 55','Curve down from the top and back to the left.'),
  S('M 31 55 L 62 84','Slant down toward the right.'),
  S('M 83 18 C 90 43 74 65 52 58','Bend the right side down and left.'), H(24,90)
];
const dd = [V(62,18,31),S('M 62 31 C 29 30 22 51 51 57','Sweep left from the foot of the short stem, then turn right.'),S('M 51 57 C 84 55 80 79 59 82 C 48 84 39 81 33 76','Curve down to the right and return left.')];
const ii = [V(59,18,29),S('M 59 29 C 32 28 31 48 53 52','Sweep left and then back to the middle.'),S('M 53 52 C 75 51 81 72 63 77 C 51 81 42 78 37 73','Draw the lower bowl back to the left.'),S('M 37 73 C 36 64 49 62 53 70','Curl upward, then down to the right.'),S('M 53 70 L 63 86','Continue the slant to the bottom.'),H(25,75)];
const circularBody = S('M 75 52 C 75 37 64 30 53 30 C 37 30 28 41 28 54 C 28 70 41 79 54 78 C 67 77 75 67 75 52','Start on the right; circle up, left, down and back.');
const ra = [S('M 44 18 C 75 19 73 65 34 56','Sweep down from the top and back to the left.'),S('M 34 56 L 71 84','Slant down to the right.')];
const counterLoop = S('M 34 21 C 30 25 32 34 39 35 C 47 37 51 30 48 24 C 45 17 38 17 34 21','Circle the small upper loop and return to its upper-left side.');
const upperLoop = S('M 39 21 C 44 24 46 30 41 37 C 36 44 23 42 23 31 C 23 23 32 17 39 21','Circle clockwise around the small upper loop.');
const shCurve = S('M 39 21 C 55 28 57 57 28 55','Sweep around the upper bowl and return left.');
const ya = [S('M 39 18 C 56 19 61 47 39 51 C 34 52 31 50 28 48','Round the upper curve and return to its left tip.'), S('M 28 48 C 24 70 45 88 73 76','Sweep down and right through the lower bowl.'),V(73),H(24,84)];
const leftBowl = S('M 25 18 C 21 49 39 75 63 65 C 67 64 70 61 73 58','Sweep down from the top and turn up toward the stem.');
const da = [V(58,18,31),S('M 58 31 C 23 31 19 70 43 79 C 55 84 65 81 72 77','Swing left and around the lower bowl.'),S('M 72 77 C 83 64 64 57 59 69 C 58 72 59 75 62 78','Make the small curl and return to the lower edge.')];
const gh = [S('M 42 18 C 22 19 23 41 42 43','Make the small bowl on the left.'),S('M 42 43 C 23 46 20 66 33 74 C 44 83 63 83 74 76','Sweep left and around the larger lower bowl.')];
const tri = [V(68),S('M 27 37 C 41 31 57 38 68 50','Curve right to meet the middle of the stem.'),S('M 68 50 L 27 84','Slant down to the left.')];
export const extraGuides: Record<string,Guide> = {
  'आ': G(124,...aa),
  'इ': G(88,...ii),
  'ई': G(89,...fit(ii,0.94,0.79,1,18),S('M 64 16 C 59 5 45 10 46 23 C 46 28 49 30 56.46 32.22','Start above the headline; curl left and down to the stem.')),
  'उ': G(110,...u,H(19,80)),
  'ऊ': G(121,...u,S('M 58 50 C 77 46 86 62 82 80','Add the outer arc on the right.'),H(18,89)),
  'ए': G(50,...e),
  'ऐ': G(51,...fit(e,0.93,0.80,1,18),S('M 47 11 C 59 8 72 18 78.19 32.4','Sweep from above down to the right end of the body.')),
  'ओ': G(125,...oBody,S('M 46 11 C 60 7 75 18 79.4 33.4','Add the curved mark above the right stem.')),
  'औ': G(128,...oBody,S('M 46 16 C 59 13 72 21 79.4 33.4','Sweep the first upper mark down and right.'),S('M 55 6 C 69 6 78 16 79.4 33.4','Bring the second upper mark down to the same stem.')),
  'अं': G(130,...fit(aMarks,1,0.85,7,11),loop(64,13,3.2)),
  'अः': G(131,...aMarks,loop(77,33,3.6),loop(77,63,3.6)),
  'ख': G(49,...ra,V(77),S('M 77 46 C 63 37 61 58 68 64 C 71 67 75 66 77 64','From the stem, curl left around the small bowl and return.'),H(24,87)),
  'ग': G(5,S('M 35 18 C 68 23 68 82 35 81','Sweep down and around, finishing on the left.'),V(73),H(18,90)),
  'घ': G(106,...gh,V(74),H(23,84)),
  'ङ': G(85,...dd,loop(80,55,4),H(19,81)),
  'च': G(67,S('M 16 36 L 41 36','Draw the short upper bar to the right.'),S('M 35 36 C 17 58 45 90 76 73','Curve down and around to meet the upright.'),V(76),H(14,87)),
  'छ': G(109,S('M 39 18 C 19 21 18 40 40 42','Curve left from the top and back to the middle.'),S('M 40 42 C 17 48 18 79 49 80 C 58 81 66 79 70 76','Sweep around the larger lower bowl.'),S('M 70 76 C 81 65 70 56 63 62 C 58 66 59 70 62 73','Curl around the small lower loop.'),S('M 62 73 L 67 88','Extend the slant below the bowl.'),H(20,85)),
  'ञ': G(99,S('M 29 34 C 56 23 66 62 47 75 C 40 80 30 78 24 73','Round the left body back toward the bottom-left.'),S('M 55 52 L 76 52','Join the curve to the right stem.'),V(76),H(22,86)),
  'ट': G(53,V(58,18,31),S('M 58 31 C 19 32 21 88 61 83 C 67 83 71 81 75 79','Curve left, down and around; leave the end open.'),H(23,84)),
  'ठ': G(54,V(51,18,31),S('M 51 31 C 35 31 22 42 22 58 C 22 75 36 85 51 85 C 67 85 81 73 81 57 C 81 41 67 31 51 31','From the short stem, circle left, down, right and back.'),H(20,83)),
  'ड': G(84,...dd,H(22,81)),
  'ढ': G(56,...da,H(17,87)),
  'ण': G(70,S('M 23 18 C 18 61 32 73 42 66 C 54 58 58 34 56 18','Dip down, round the base and return up to the headline.'),V(73),H(16,83)),
  'त': G(14,V(70),S('M 70 41 C 43 40 21 41 26 55 C 30 65 38 76 43 84','Move left, bend, then draw down toward the right.'),H(36,83)),
  'थ': G(60,upperLoop,shCurve,S('M 28 55 C 23 74 48 87 73 76','Sweep around the lower bowl to the stem.'),V(73),H(48,83)),
  'द': G(57,...da,S('M 62 78 L 70 88','Carry the tail down toward the right.'),H(17,87)),
  'ध': G(107,counterLoop,S('M 34 21 C 20 29 22 43 40 44','Curve outside the left of the loop to the waist.'),S('M 40 44 C 17 49 15 75 40 80 C 53 83 65 82 73 77','Reach left, then around to the upright.'),V(73),H(51,83)),
  'न': G(16,V(75),S('M 75 45 L 44 45','Draw the middle bar from right to left.'),S('M 44 45 C 23 45 20 73 40 77 C 63 82 70 49 46 45','Curve around the loop and return to the middle bar.'),H(29,87)),
  'प': G(63,leftBowl,V(73),H(17,82)),
  'फ': G(64,V(56),S('M 20 18 C 15 53 39 77 56 55','Curve down and back up from the left.'),S('M 56 55 C 75 29 92 59 79 83','Curve over to the right and turn down.'),H(13,88)),
  'ब': G(21,V(75),circularBody,S('M 37 38 L 66 71','Draw a diagonal across the bowl.'),H(24,85)),
  'भ': G(10,S('M 40 18 L 40 33 C 27 33 27 18 40 18','Draw down and back up around the small left loop.'), S('M 40 18 L 40 73 C 19 73 19 44 40 44','Draw down and loop back up on the left.'),S('M 40 44 L 75 44','Connect the middle to the right.'),V(75),H(48,86)),
  'म': G(6,S('M 37 18 L 37 73 C 16 72 16 44 37 44','Draw down, then loop back to the middle on the left.'),S('M 37 44 L 72 44','Draw the middle bar rightward.'),V(72),H(17,88)),
  'य': G(59,...ya),
  'र': G(29,...ra,H(26,77)),
  'ल': G(17,V(76),S('M 76 42 C 54 43 46 60 49 74','Sweep left and down into the inner curve.'),S('M 54 48 C 38 34 20 44 20 64 C 20 80 33 88 48 82','Start where the two curves meet; loop around the left.'),H(23,87)),
  'व': G(20,V(75),circularBody,H(27,86)),
  'श': G(46,upperLoop,shCurve,S('M 28 55 L 66 84','Slant down and right from the waist.'),V(75),H(48,85)),
  'ष': G(66,leftBowl,S('M 25 18 L 73 58','Draw the diagonal to the joint at the stem.'),V(73),H(17,82)),
  'स': G(45,...ra,S('M 56 54 L 76 54','Join the bowl to the stem.'),V(76),H(23,86)),
  'ह': G(86,V(61,18,31),S('M 61 31 C 29 31 24 49 51 52 C 65 51 75 57 77 66','Sweep left and back through the middle, turning down on the right.'),S('M 77 66 C 74 49 46 44 37 62 C 29 80 55 94 73 81','Make the larger lower curve, finishing upward to the right.'),H(25,82)),
  'त्र': G(102,...tri,H(24,79)),
  'ज्ञ': G(94,S('M 75 45 L 55 45','Draw left from the stem.'),S('M 55 45 C 62 67 53 81 39 79 C 34 78 31 76 29 73','Curve down and back toward the left.'),S('M 29 73 C 29 64 41 61 46 70','Curve up and around the small loop.'),S('M 46 70 L 52 85','Continue the diagonal below the bowl.'),V(75),H(23,85)),
  'क्ष': G(98,S('M 75 49 C 54 54 35 49 33 34','From the stem, sweep left and up.'),S('M 33 34 C 29 18 44 16 46 27 C 47 34 42 36 37 36','Circle around the small upper loop.'),S('M 37 36 C 18 37 15 65 30 74 C 34 77 39 78 45 77','Curve left and down, then forward to the lower loop.'),S('M 45 77 C 53 74 53 60 45 59 C 39 58 36 64 36 68','Loop up and around, returning downward on the left.'),S('M 36 68 L 43 86','Continue the tail down toward the right.'),V(75),H(53,85)),
  'ऋ': G(103,...[V(56),S('M 20 36 C 33 30 47 39 56 49','Curve toward the middle of the stem.'),S('M 56 49 L 20 82','Slant down to the left.'),S('M 56 49 C 65 53 72 51 80 47','Curve right, turning up at the end.'),S('M 77 48 C 58 56 61 77 71 81 C 76 83 82 82 87 76','Sweep down and around to the right.'),H(17,89)])
};

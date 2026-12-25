// These are spelling recipes, not pen movements. A dotted circle in a part
// shows where an otherwise unattached mark sits. Never copy it into the target.
// Sources support the orthographic rules, not timings, pen lifts or mandatory
// handwriting shapes. All explanatory copy and exercise sequencing are original.
export type CombinationGroup = 'Half letters'|'Vowel signs'|'Names'|'Words'|'Sentences';
export type CombinationLesson = {
  id: string; group: CombinationGroup; title: string; parts: string[];
  result: string; reading: string; meaning: string; tip: string; source: string;
};
export const combinationGroups: readonly CombinationGroup[] = [
  'Half letters','Vowel signs','Names','Words','Sentences'
];
const book = 'https://pressbooks.bccampus.ca/nepali/chapter/';
const conjunct = book+'chapter-1-unit-6-conjunct-consonants/';
const script = book+'chapter-1-unit-1-devanagari-script/';
const words = book+'chapter-1-unit-8-words-and-phrases/';
const names = book+'chapter-10-unit-5-speaking/';
const intro = book+'chapter-10-learning-in-practice/';
const grade = 'https://learning.cehrd.gov.np/pluginfile.php/102643/mod_resource/content/1/1.pdf#page=';
function item(
  id: string, group: CombinationGroup, title: string, parts: string[], result: string,
  reading: string, meaning: string, tip: string, source: string
): CombinationLesson {return {id,group,title,parts,result,reading,meaning,tip,source};}
export const combinationLessons: readonly CombinationLesson[] = [
  item('bare-s','Half letters','Take the vowel out',['स','◌्'],'स्','s','The s sound alone',
    'स normally carries a vowel. The small slant below it, called a halant, removes that vowel here.',conjunct),
  item('sta','Half letters','Join s and t',['स्','त'],'स्त','sta','The consonants s and t together',
    'Compare सत with स्त. In स्त there is no vowel between s and t; the two letters meet in one written group.',conjunct),
  item('pra','Half letters','Put r second',['प्','र'],'प्र','pra','p followed by r',
    'Notice what happened to र. Instead of its full shape, it appears as a short stroke below प.',conjunct),
  item('rma','Half letters','Put r first',['र्','म'],'र्म','rma','r followed by m',
    'Here र comes first. Look above म for its mark. You can see this same group in कर्म.',conjunct),
  item('ksha','Half letters','Meet a less obvious join',['क्','ष'],'क्ष','kṣa','The cluster kṣ',
    'The joined form does not look much like the two pieces. Look for it again at the end of कक्ष.',grade+'98'),
  item('tra','Half letters','Join t and r',['त्','र'],'त्र','tra','t followed by r',
    'This familiar joined shape stands for two consonants. Find it at the end of पत्र.',grade+'102'),
  item('gya','Half letters','Recognise ज्ञ',['ज्','ञ'],'ज्ञ','jña (often heard as gya)','The joined form of ज् and ञ',
    'The spelling keeps ज् and ञ together even when the word sounds like “gya”. Look for it at the start of ज्ञान.',script),
  item('ki','Vowel signs','Place the short i',['क','◌ि'],'कि','ki','k with the i vowel',
    'The i sign sits on the left, but you say k first. On a Nepali keyboard, type क and then ि.',script),
  item('kaa','Vowel signs','Place the long ā',['क','◌ा'],'का','kā','k with the ā vowel',
    'The added line is on the right. Compare का with the independent vowel आ: the sign attaches to a consonant.',script),
  item('ku','Vowel signs','Place u underneath',['क','◌ु'],'कु','ku','k with the u vowel',
    'The curl belongs under क. Keep it attached to the same letter when you write the next one.',script),
  item('ste','Vowel signs','Add a vowel to a pair',['स्त','◌े'],'स्ते','ste','st followed by e',
    'The mark above belongs to the joined group. This is the last part of नमस्ते.',script),
  item('name-kiran','Names','Write Kiran',['कि','र','ण'],'किरण','kiraṇ','Kiran, a name',
    'Start with कि, not the independent vowel इ. Keep all three pieces in one word.',names),
  item('name-priya','Names','Write Priya',['प्रि','या'],'प्रिया','priyā','Priya, a name',
    'प्रि contains प्, र and the short i sign. The sign reaches to the left of the whole join. Add या without a space.',conjunct),
  item('greeting','Words','Build a greeting',['न','म','स्ते'],'नमस्ते','namaste','Hello',
    'Keep the स् and त together in स्ते. The three pieces form one word, without spaces.',intro),
  item('book','Words','Write “book”',['कि','ता','ब'],'किताब','kitāb','Book',
    'Spot two vowel signs: i is to the left of क, and ā is to the right of त. The final ब is usually heard as b here.',words),
  item('water','Words','Write “water”',['पा','नी'],'पानी','pānī','Water',
    'Compare नी with the short-i example कि. The long ī sign in नी runs down on the right.',words),
  item('my-name','Sentences','Introduce yourself',['मेरो','नाम','किरण','हो।'],'मेरो नाम किरण हो।','mero nām kiraṇ ho','My name is Kiran.',
    'Leave a space between words, not inside the name. End with ।, the Nepali full stop. Try it again with your own name.',intro),
  item('my-book','Sentences','Point out your book',['यो','मेरो','किताब','हो।'],'यो मेरो किताब हो।','yo mero kitāb ho','This is my book.',
    'Keep किताब in one piece. Read the line aloud, cover it, then write the same sentence from memory.',words),
];

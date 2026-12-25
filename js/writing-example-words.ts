/**
 * Original lesson captions, keyed by the 49 workbook characters. Words marked
 * 'workbook' were read from the printed labels on their specified PDF pages;
 * an example need not *start* with the target. `roman` is a learner reading
 * aid, not IPA or an assertion that spelling maps exactly to pronunciation.
 * Only the words/source pointers are used; no workbook artwork is packaged.
 */
export interface WritingExampleWord {
  word: string;
  roman: string;
  gloss: string;
  /** A local supplementary pictogram. The visible word/gloss is authoritative. */
  illustration: string;
  /** A semantic key for commissioned/original art, not another URL. */
  artKey: string;
  workbookPage: number;
  wordSource: 'workbook' | 'app';
  relation: 'initial' | 'inside' | 'mark' | 'conjunct';
  /** Exact visible substring to highlight, which can be a dependent sign. */
  highlight: string;
  note?: string;
  /** Supplementary language source for independently selected examples. */
  exampleSource?: string;
}
type Extras = Partial<Pick<WritingExampleWord,'wordSource'|'relation'|'highlight'|'note'|'exampleSource'>>;
const ex=(letter:string,word:string,roman:string,gloss:string,illustration:string,artKey:string,workbookPage:number,extras:Extras={}):WritingExampleWord=>({
  word,roman,gloss,illustration,artKey,workbookPage,wordSource:'workbook',relation:'initial',highlight:letter,...extras
});
export const writingExampleWords:Record<string,WritingExampleWord>={
 'अ':ex('अ','अण्डा','andaa','egg','🥚','egg',122),
 'आ':ex('आ','आमा','aamaa','mother','👩‍👧','mother',124),
 'इ':ex('इ','इनार','inaar','well','🪣','water-well',88),
 'ई':ex('ई','ईटा','eetaa','brick','🧱','brick',89),
 'उ':ex('उ','उखु','ukhu','sugarcane','🌱','sugarcane',110),
 'ऊ':ex('ऊ','ऊन','oon','wool','🧶','wool',121),
 'ऋ':ex('ऋ','ऋषि','rishi','sage','🧘','sage',103),
 'ए':ex('ए','एक','ek','one','१','one',50),
 'ऐ':ex('ऐ','ऐना','ainaa','mirror','🪞','mirror',51),
 'ओ':ex('ओ','ओखर','okhar','walnut','🌰','walnut',125),
 'औ':ex('औ','औषधि','aushadhi','medicine','💊','medicine',128),
 'अं':ex('अं','अंश','ansha','a share or portion','◔','portion',130,{wordSource:'app',relation:'mark',highlight:'ं',note:'See the dot above अ in अंश. This is an app example, not the caption on the handwriting page.',exampleSource:'https://nkp.gov.np/full_detail/4212'}),
 'अः':ex('अः','दुःख','dukha','sorrow','😢','sorrow',131,{wordSource:'app',relation:'mark',highlight:'ः',note:'Look for the two-dot sign ः after दु. The word does not start with अः; the handwriting page shows the sign without an example word.',exampleSource:'https://www.presscouncilnepal.gov.np/np/2025/11/09/11222/'}),
 'क':ex('क','कछुवा','kachhuwaa','turtle','🐢','turtle',24),
 'ख':ex('ख','खरायो','kharaayo','rabbit','🐇','rabbit',49),
 'ग':ex('ग','गमला','gamalaa','flowerpot','🪴','flowerpot',5),
 'घ':ex('घ','घर','ghar','house','🏠','house',106),
 'ङ':ex('ङ','नङ','nang','fingernail','💅','fingernail',85,{relation:'inside',note:'ङ comes at the end of नङ.'}),
 'च':ex('च','चम्चा','chamchaa','spoon','🥄','spoon',67),
 'छ':ex('छ','छाता','chhaataa','umbrella','☂️','umbrella',109),
 'ज':ex('ज','जहाज','jahaaj','ship','⛵','ship',93),
 'झ':ex('झ','झण्डा','jhandaa','flag','🇳🇵','flag',11),
 'ञ':ex('ञ','पञ्चेबाजा','panchebaajaa','five-instrument Nepali ensemble','🎶','panche-baajaa',99,{wordSource:'app',relation:'conjunct',highlight:'ञ्च',note:'In ञ्च, ञ joins च. You can see this pair inside पञ्चेबाजा. The workbook page shows ञ by itself.',exampleSource:'https://sanskritiksansthan.gov.np/media-file/application/2024/12/1735064944-WUkSS.pdf#page=19'}),
 'ट':ex('ट','टमाटर','tamaatar','tomato','🍅','tomato',53),
 'ठ':ex('ठ','ठेकी','theki','wooden curd pot','🏺','curd-pot',54),
 'ड':ex('ड','डमरु','damaru','hourglass drum','🪘','hourglass-drum',84),
 'ढ':ex('ढ','ढक','dhak','scale weight','⚖️','weighing-weights',56),
 'ण':ex('ण','वाण','baan','arrow','🏹','arrow',70,{relation:'inside',note:'ण comes at the end of वाण.'}),
 'त':ex('त','तराजु','taraaju','balance scales','⚖️','scales',14),
 'थ':ex('थ','थर्मस','tharmas','vacuum flask','🍶','vacuum-flask',60),
 'द':ex('द','दरवार','darbaar','palace','🏛️','palace',57),
 'ध':ex('ध','धनु','dhanu','bow','🏹','bow',107),
 'न':ex('न','नरिवल','nariwal','coconut','🥥','coconut',16),
 'प':ex('प','परिवार','pariwaar','family','👪','family',63),
 'फ':ex('फ','फल','phal','fruit','🍎','fruit',64),
 'ब':ex('ब','बस','bas','bus','🚌','bus',21),
 'भ':ex('भ','भकुन्डो','bhakundo','ball','⚽','ball',10),
 'म':ex('म','मकै','makai','corn','🌽','corn',6),
 'य':ex('य','योग','yog','yoga','🧘','yoga',59),
 'र':ex('र','रङ','rang','color','🎨','color',29),
 'ल':ex('ल','लसुन','lasun','garlic','🧄','garlic',17),
 'व':ex('व','वकिल','wakil','lawyer','⚖️','lawyer',20),
 'श':ex('श','शरीर','shareer','body','🧍','body',46),
 'ष':ex('ष','षट्कोण','shatkon','hexagon','⬡','hexagon',66),
 'स':ex('स','सलाई','salaai','matches','🔥','matches',45),
 'ह':ex('ह','हरिण','harin','deer','🦌','deer',86),
 'क्ष':ex('क्ष','कक्षा','kakshaa','classroom','🏫','classroom',98,{wordSource:'app',relation:'inside',note:'Look for क्ष in the middle of कक्षा, just before the final vowel sign ा.'}),
 'त्र':ex('त्र','त्रिशुल','trishul','trident','🔱','trident',102),
 'ज्ञ':ex('ज्ञ','ज्ञानी','gyaani','wise or knowledgeable','📚','knowledgeable',94)
};
export const exampleWords=writingExampleWords;

/** All 49 keys correspond to original packaged artwork, never external URLs. */
export const writingArtworkKeys = new Set(Object.values(writingExampleWords).map(e=>e.artKey).filter(k=>/^[a-z][a-z0-9-]*$/.test(k)));

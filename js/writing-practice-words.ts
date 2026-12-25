/**
 * Extra writing practice, distinct from the illustrated example on the lesson.
 * These are spelling examples, not a list of words beginning with every sound.
 * Roman forms are learner pronunciation cues, not a reversible transliteration.
 * Match is calculated from the actual Devanagari spelling. For अं and अः the
 * target is the sign ं or ः, not a fabricated stand-alone word. No join is split.
 *
 * Vocabulary checked against the project's everyday Nepali glossary
 * (data/English_Vocabulary_Builder_Nepali_equivalents.md) and reading lessons.
 * For uncommon initial letters, compare Nepal CDC's ऐच्छिक इतिहास textbook
 * title (https://moecdc.gov.np/content/34/history-class-10/), Nepal Law Commission
 * कानुनी शब्दकोश (ईर्ष्या/ईर्ष्यालु, printed p.62), Nepal's Press Council
 * language guidance (https://www.presscouncilnepal.gov.np/np/wp-content/uploads/2019/07/Samhita-page_2076-03-02_final-.pdf#page=122).
 * Word meanings here are concise editorial glosses; context can change them.
 */
export interface PracticeWord {
  readonly nepali: string;
  readonly roman: string;
  readonly english: string;
  readonly match: 'initial'|'contains';
}

type Row = readonly [nepali:string,roman:string,english:string];
const rows: Record<string,readonly Row[]> = {
 'अ':[['अब','aba','now'],['अनुहार','anuhaar','face'],['अचार','achaar','pickle'],['अग्लो','aglo','tall']],
 'आ':[['आठ','aath','eight'],['आँप','aanp','mango'],['आलु','aalu','potato'],['आँखा','aankhaa','eye']],
 'इ':[['इमेल','imel','email'],['इन्धन','indhan','fuel'],['इन्द्रेणी','indreni','rainbow'],['इतिहास','itihaas','history']],
 'ई':[['ईश्वर','eeshwar','God'],['ईर्ष्या','eershyaa','envy'],['ईर्ष्यालु','eershyaalu','jealous']],
 'उ':[['उमेर','umer','age'],['उठ्नु','uthnu','to get up'],['उकालो','ukaalo','uphill'],['उडान','udaan','flight']],
 'ऊ':[['ऊ','oo','he or she (familiar)'],['ऊँट','oont','camel'],['ऊर्जा','oorjaa','energy']],
 'ऋ':[['ऋतु','ritu','season'],['ऋण','rin','debt'],['ऋणी','rini','borrower']],
 'ए':[['एघार','eghaara','eleven'],['एक्लै','eklai','alone'],['एक्काइस','ekkaais','twenty-one'],['एकता','ekataa','unity']],
 'ऐ':[['ऐन','ain','act or statute'],['ऐच्छिक','aichchhik','optional'],['ऐतिहासिक','aitihaasik','historical']],
 'ओ':[['ओठ','oth','lip'],['ओखल','okhal','mortar'],['ओछ्यान','ochhyaan','bed'],['ओस','os','dew']],
 'औ':[['औँला','aunlaa','finger'],['औँठी','aunthi','ring'],['औजार','aujaar','tool'],['औपचारिक','aupachaarik','formal']],
 'अं':[['सिंह','sinha','lion'],['संवाद','samwaad','dialogue'],['संकेत','sanket','signal'],['संख्या','sankhyaa','number']],
 'अः':[['दुःखी','dukhi','sad'],['पुनः','punah','again'],['प्रायः','praayah','usually'],['निःशुल्क','nishulka','free of charge']],
 'क':[['कलम','kalam','pen'],['कागज','kaagaj','paper'],['कपडा','kapadaa','cloth'],['कुर्सी','kursi','chair']],
 'ख':[['खोला','kholaa','stream'],['खाम','khaam','envelope'],['खुट्टा','khuttaa','leg or foot'],['खाजा','khaajaa','snack']],
 'ग':[['गाई','gaai','cow'],['गाला','gaalaa','cheek'],['गाजर','gaajar','carrot'],['गाउँ','gaaun','village']],
 'घ':[['घाम','ghaam','sunshine'],['घडी','ghadi','clock or watch'],['घोडा','ghodaa','horse'],['घाँस','ghaans','grass']],
 'ङ':[['रङ','rang','color'],['पिङ','ping','swing'],['चङ्गा','changaa','kite'],['अङ्गुर','angur','grape']],
 'च':[['चिया','chiyaa','tea'],['चार','chaar','four'],['चरा','charaa','bird'],['चुलो','chulo','stove']],
 'छ':[['छाना','chhaanaa','roof'],['छाला','chhaalaa','skin'],['छोरी','chhori','daughter'],['छोरा','chhoraa','son']],
 'ज':[['जरा','jaraa','root'],['जुत्ता','juttaa','shoe'],['जनावर','janaawar','animal'],['जाडो','jaado','cold weather']],
 'झ':[['झोला','jholaa','bag'],['झरना','jharanaa','waterfall'],['झ्याल','jhyaal','window'],['झुम्का','jhumkaa','dangling earring']],
 'ञ':[['मञ्च','mancha','stage'],['सञ्चार','sanchaar','communication'],['पञ्जा','panjaa','glove'],['रोमाञ्चक','romaanchak','exciting']],
 'ट':[['टोपी','topi','cap'],['टाउको','taauko','head'],['टोकरी','tokari','basket'],['टाढा','taadhaa','far']],
 'ठ':[['ठूलो','thulo','big'],['ठाउँ','thaaun','place'],['ठीक','theek','okay'],['ठेगाना','thegaanaa','address']],
 'ड':[['डोरी','dori','rope'],['डोको','doko','carrying basket'],['डर','dar','fear'],['डाली','daali','branch']],
 'ढ':[['ढोका','dhokaa','door'],['ढुङ्गा','dhungaa','stone'],['ढोल','dhol','drum'],['ढिलो','dhilo','late']],
 'ण':[['गणित','ganit','mathematics'],['घण्टा','ghantaa','hour'],['कारण','kaaran','reason'],['गुण','gun','quality']],
 'त':[['तातो','taato','hot'],['तारा','taaraa','star'],['तीन','teen','three'],['ताला','taalaa','lock']],
 'थ':[['थाल','thaal','plate'],['थैली','thaili','pouch'],['थोरै','thorai','a little'],['थकाइ','thakaai','tiredness']],
 'द':[['दाल','daal','lentils'],['दूध','doodh','milk'],['दिन','din','day'],['दुई','dui','two']],
 'ध':[['धान','dhaan','unhusked rice'],['धागो','dhaago','thread'],['धुलो','dhulo','dust'],['धेरै','dherai','a lot']],
 'न':[['नाम','naam','name'],['नाक','naak','nose'],['नदी','nadi','river'],['नीलो','neelo','blue']],
 'प':[['पानी','paani','water'],['पात','paat','leaf'],['पुल','pul','bridge'],['पसल','pasal','shop']],
 'फ':[['फूल','phool','flower'],['फूलदानी','phooldaani','vase'],['फोटो','photo','photo'],['फिँज','phinj','foam']],
 'ब':[['बाघ','baagh','tiger'],['बत्ती','batti','light'],['बिहान','bihaan','morning'],['बजार','bajaar','market']],
 'भ':[['भालु','bhaalu','bear'],['भात','bhaat','cooked rice'],['भोलि','bholi','tomorrow'],['भान्सा','bhaansaa','kitchen']],
 'म':[['माछा','maachhaa','fish'],['मह','maha','honey'],['मुख','mukh','mouth'],['माटो','maato','soil']],
 'य':[['यो','yo','this'],['यहाँ','yahaan','here'],['यात्रा','yaatraa','journey'],['युवक','yuwak','young man']],
 'र':[['रात','raat','night'],['रातो','raato','red'],['राम्रो','raamro','good'],['रुमाल','rumaal','handkerchief']],
 'ल':[['लुगा','lugaa','clothes'],['लामो','laamo','long'],['लट्टु','lattu','spinning top'],['लेख्नु','lekhnu','to write']],
 'व':[['विषय','wishaya','subject'],['वाचा','waachaa','promise'],['वन','wan','forest'],['वर्षा','warshaa','rain']],
 'श':[['शब्द','shabda','word'],['शिक्षक','shikshak','teacher'],['शान्त','shaanta','calm'],['शनिबार','shanibaar','Saturday']],
 'ष':[['भाषा','bhaashaa','language'],['वर्ष','warsha','year'],['पुरुष','purush','man'],['विष','wish','poison']],
 'स':[['साथी','saathi','friend'],['सात','saat','seven'],['समय','samaya','time'],['सफा','saphaa','clean']],
 'ह':[['हात','haat','hand'],['हावा','haawaa','air or wind'],['हात्ती','haatti','elephant'],['हरियो','hariyo','green']],
 'क्ष':[['क्षमा','kshamaa','forgiveness'],['क्षमता','kshamataa','ability'],['परीक्षा','parikshaa','exam'],['अक्षर','akshar','letter']],
 'त्र':[['त्रिकोण','trikon','triangle'],['चित्र','chitra','picture'],['पत्र','patra','letter (message)'],['मित्र','mitra','friend']],
 'ज्ञ':[['ज्ञान','gyaan','knowledge'],['विज्ञान','bigyaan','science'],['विज्ञापन','bigyaapan','advertisement'],['वैज्ञानिक','baigyaanik','scientist']],
};

export const practiceWords: Readonly<Record<string,readonly PracticeWord[]>> = Object.fromEntries(
  Object.entries(rows).map(([letter,entries]) => [letter,entries.map(([nepali,roman,english]):PracticeWord => ({
    nepali,roman,english,match:nepali.startsWith(letter)?'initial':'contains'
  }))])
);
export function practiceWordsFor(character:string):readonly PracticeWord[] {
  return practiceWords[character.normalize('NFC')] ?? [];
}

/** Pass a compiled ES module path, or use this project's compiled file. */
import {pathToFileURL} from 'node:url';
import path from 'node:path';import assert from 'node:assert/strict';
const {romanToNepaliText:convert,transliterateText:compat,romanTokenToNepali:token}=await import(pathToFileURL(path.resolve(process.argv[2]||'js/writing-transliterate.js')));
const tests={
 'ordinary running text':[
  ['namaste','नमस्ते'],['mero naam Kavi ho.','मेरो नाम कवि हो।'],
  ['ma Nepali sikdai chhu.','म नेपाली सिक्दै छु।'],['aaja ma gharma chu.','आज म घरमा छु।'],
  ['mero naam Sita ho.','मेरो नाम सीता हो।'],['mero saathi Kiran ho.','मेरो साथी किरण हो।'],
  ['aaja ra bholi','आज र भोलि'],['shubha raatri','शुभ रात्रि'],['maile kitaab padhe.','मैले किताब पढेँ।'],
  ['ma bhasha sikna chahanchhu','म भाषा सिक्न चाहन्छु'],['malai Nepali man parchha','मलाई नेपाली मन पर्छ'],
  ['tapailai dherai dhanyabad!','तपाईंलाई धेरै धन्यवाद!'],['mero ghar Nepalma chha.','मेरो घर नेपालमा छ।'],
  ['yo mero kitab ho.','यो मेरो किताब हो।'],['ma kathmandu bata aaye.','म काठमाडौँ बाट आएँ।'],
  ['namaste, ma ra mero saathi.','नमस्ते, म र मेरो साथी।'],['ma Japaanma baschhu.','म जापानमा बस्छु।'],
  ['pani paani','पनि पानी'],['ma maa','म मा'],['bholi hami gaun janchhau','भोलि हामी गाउँ जान्छौ'],
  ['namaskar tapai sanchai hunuhunchha?','नमस्कार तपाईं सञ्चै हुनुहुन्छ?']],
 'signs and ordering':[
  ['a ā i ī u ū ṛ e ai o au','अ आ इ ई उ ऊ ऋ ए ऐ ओ औ'],
  ['ka kaa ki kii ku kuu kṛ ke kai ko kau','क का कि की कु कू कृ के कै को कौ'],
  ['kā kī kū','का की कू'],['कृ षि ऍ','कृ षि ऍ'],['kā̃','काँ'],['ã','अँ'],['ka~','कँ'],
  ['aṃ aṁ aḥ','अं अं अः'],['duḥkha','दुःख'],['punaḥ','पुनः'],['ṛṣi','ऋषि'],['kṛṣi','कृषि'],['krishi','कृषि'],
  ['ksha tra gya','क्ष त्र ज्ञ'],['kṣa jña śra','क्ष ज्ञ श्र'],['kshi tri gyo', 'क्षि त्रि ज्ञो'],
  ['kra pra stra','क्र प्र स्त्र'],['kta tta','क्त त्त'],['kta ktaṁ','क्त क्तं'],
  ['ṅa ña ṇa','ङ ञ ण'],['śa ṣa sa','श ष स'],['ṭa ṭha ḍa ḍha','ट ठ ड ढ'],
  ['Ta Tha Da Dha Na','ट ठ ड ढ ण'],['qa ẓa ġa','क़ ज़ ग़'],['aM aH','अं अः'],
  ['ka\u0304̃','काँ'],['n\u0307a','ङ'],['s\u0301a','श'],['café','café']],
 'basic and productive forms':[
 ['ma vidyarthi hu.','म विद्यार्थी हुँ।'],['maile kitab padheko chhu','मैले किताब पढेको छु'],['ma Nepali bolchu.','म नेपाली बोल्छु।'],
 ['sathiharulai','साथीहरूलाई'],['aamako','आमाको'],['gaunma','गाउँमा'],['nepalbata','नेपालबाट'],
 ['japanko','जापानको'],['pokharabata','पोखराबाट'],['kathmanduma','काठमाडौँमा'],['gharharule','घरहरूले'],
 ['nepalima','नेपालीमा'],['samajko','समाजको'],['acchā','अच्छा'],['ca','च'],['naam‍ma','नाम‍म']],
 'words and clusters':[
  ['gyan bigyan','ज्ञान विज्ञान'],['shikshak vidyalaya','शिक्षक विद्यालय'],['granth','ग्रन्थ'],
  ['shree swasthya','श्री स्वास्थ्य'],['sanskriti sanskrit','संस्कृति संस्कृत'],
  ['aankha gaun thaau','आँखा गाउँ ठाउँ'],['kshetra karma prashna','क्षेत्र कर्म प्रश्न'],
  ['aafno naya','आफ्नो नयाँ'],['shraddha rashtra','श्रद्धा राष्ट्र'],['aaja 3 din','आज ३ दिन'],
  ['thulo sano','ठूलो सानो'],['ek dui tin','एक दुई तीन'],['constructor','कन्स्ट्रक्टर']],
 'punctuation/whitespace':[
  ['.','।'],['|','।'],['||','॥'],['...','...'],['..','..'],['…','…'],
  ['hello?','हेल्लो?'],['namaste!','नमस्ते!'],['(namaste).','(नमस्ते)।'],
  ['ho। ho॥','हो। हो॥'],['  mero\tnaam\n\nho.  ','  मेरो\tनाम\n\nहो।  '],
  ['१ २ ३ ४ ०','१ २ ३ ४ ०'],['0123456789','०१२३४५६७८९'],['ma 25 barsa','म २५ वर्ष'],
  ['3.14','3.14'],['12.50','12.50'],['.75','.75'],['०.५','०.५'],['1,000.50','1,000.50'],['2026-12-23','2026-12-23'],['9:30','9:30'],
  ['mero:','मेरो:'],['$3.14','$3.14'],['#123','\u0023123'],['(56%)','(५६%)'],['sikdai chhu...','सिक्दै छु...']],
 'protected & mixed':[
  ['https://example.com:8443/nepal?q=naam','https://example.com:8443/nepal?q=naam'],
  ['www.example.com/x?y=2','www.example.com/x?y=2'],['kavi.test+ne@sub.example.org','kavi.test+ne@sub.example.org'],
  ['mero@example.com','mero@example.com'],['example.org','example.org'],['report.pdf','report.pdf'],['v1.2.3','v1.2.3'],
  ['a.m.','a.m.'],['Dr.','Dr.'],['e.g.','e.g.'],['U.S.A.','U.S.A.'],['NASA','NASA'],['गाउँ 日本語 😊','गाउँ 日本語 😊'],
  ['नेपाल, mero ghar.','नेपाल, मेरो घर।'],['घरma','घरमा'],['रामko','रामको'],['日本語・काठमाडौँ','日本語・काठमाडौँ'],
  ['@kavi #Nepal','@kavi #Nepal'],['`const x=1.2;`','`const x=1.2;`'],['🙂ma🙂','🙂म🙂'],
  ['नेपालीमा\n\r\tलेख।','नेपालीमा\n\r\tलेख।'],['न\u093c\u200d','न\u093c\u200d'],['','']]
};
let passed=0;const fails=[];
for(const [group,pairs] of Object.entries(tests)){for(const [s,expected] of pairs){const got=convert(s);if(got!==expected)fails.push({group,s,expected,got});else passed++;}}
console.log({passed,failed:fails.length});console.log(fails);if(fails.length)process.exitCode=1;

assert.equal(compat('  Kavi    Maya\nRam  '),'कवि माया राम');assert.equal(compat('hello'),'हेल्लो');assert.equal(compat('3.14'),'3.14');assert.equal(compat('mero!'),'मेरो');assert.equal(compat('  काठमाडौँ  '),'काठमाडौँ');

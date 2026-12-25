export function splitAksharas(devStr) {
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
            }
            else if (/[\u093E-\u094C\u0901-\u0903\u093C]/.test(next)) {
                cluster += next;
                i++;
            }
            else {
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
/**
 * Local, deterministic spelling defaults, not translation or a promise to
 * disambiguate every informal Roman word (e.g. ma, din, tala). A native
 * Devanagari keyboard remains the way to specify an exact spelling.
 * NFD/NFC diacritics support explicit IAST spelling; code never reorders
 * source Unicode, keyboard events, or protected literals outside Latin words.
 */
const COMMON = Object.freeze({
    hu: 'हुँ', bhayeko: 'भएको', bhaeko: 'भएको', bhayeki: 'भएकी',
    bhayeka: 'भएका', bhae: 'भए', bhayen: 'भएन', aayeko: 'आएको', ayeko: 'आएको', gayeko: 'गएको', gaeko: 'गएको',
    gari: 'गरी', garnuparchha: 'गर्नुपर्छ', garnuparcha: 'गर्नुपर्छ', padheko: 'पढेको', sikiraheko: 'सिकिरहेको',
    bolchhu: 'बोल्छु', bolchu: 'बोल्छु', bolchha: 'बोल्छ', khelchhu: 'खेल्छु', khanchhu: 'खान्छु', khanchu: 'खान्छु',
    rahechha: 'रहेछ', rahecha: 'रहेछ', bhanchha: 'भन्छ', bhanchan: 'भन्छन्', bhancha: 'भन्छ', jaanu: 'जानु',
    bidhyalaya: 'विद्यालय', bidhyarthi: 'विद्यार्थी', bidhyarthini: 'विद्यार्थिनी', saachai: 'साँच्चै', sanchchai: 'साँच्चै',
    raati: 'राति', raatri: 'रात्रि', raat: 'रात', dinbhari: 'दिनभरि', khusi: 'खुसी', khushi: 'खुशी', jindagi: 'जिन्दगी',
    ramrari: 'राम्ररी', krama: 'क्रम', samasya: 'समस्या', samaj: 'समाज', shiksha: 'शिक्षा', siksha: 'शिक्षा',
    sanskritik: 'सांस्कृतिक', namaskar: 'नमस्कार', dhyan: 'ध्यान', dhyaan: 'ध्यान', pharkinu: 'फर्किनु', samjhana: 'सम्झना',
    bata: 'बाट', baata: 'बाट', batta: 'बट्टा', maa: 'मा', laai: 'लाई', lai: 'लाई',
    maile: 'मैले', japaanma: 'जापानमा', japanma: 'जापानमा', kyotoma: 'क्योतोमा',
    janchhau: 'जान्छौ', jaanchhau: 'जान्छौ', jaanchhu: 'जान्छु', janchhaun: 'जान्छौँ', jaanchhaun: 'जान्छौँ',
    padhauchhu: 'पढाउँछु', jaanchha: 'जान्छ', rajdhani: 'राजधानी', raajdhaani: 'राजधानी',
    pariksha: 'परीक्षा', parikshaa: 'परीक्षा', parikshan: 'परीक्षण', aaune: 'आउने', aaunu: 'आउनु',
    computer: 'कम्प्युटर', constructor: 'कन्स्ट्रक्टर', science: 'साइन्स', email: 'इमेल',
    aaja: 'आज', aja: 'आज', aaj: 'आज', hijo: 'हिजो', bholi: 'भोलि', ahile: 'अहिले', aile: 'अहिले', aba: 'अब', ajhai: 'अझै',
    mero: 'मेरो', meri: 'मेरी', mera: 'मेरा', malai: 'मलाई', malaai: 'मलाई', maathi: 'माथि', mathi: 'माथि',
    hami: 'हामी', haami: 'हामी', hamro: 'हाम्रो', haamro: 'हाम्रो', hamile: 'हामीले', hamilai: 'हामीलाई',
    timi: 'तिमी', tmi: 'तिमी', timro: 'तिम्रो', timilai: 'तिमीलाई', timile: 'तिमीले', tapaai: 'तपाईं', tapain: 'तपाईं',
    tapaaiko: 'तपाईंको', tapaiko: 'तपाईंको', tapaaile: 'तपाईंले', tapaile: 'तपाईंले', tapailai: 'तपाईंलाई',
    u: 'उ', uni: 'उनी', uniharu: 'उनीहरू', unko: 'उनको', wahaa: 'उहाँ', waha: 'उहाँ', uha: 'उहाँ', uhaan: 'उहाँ',
    yo: 'यो', tyo: 'त्यो', yaha: 'यहाँ', yahaa: 'यहाँ', yahaan: 'यहाँ', tyaha: 'त्यहाँ', tyahaa: 'त्यहाँ', tyahaan: 'त्यहाँ',
    kaha: 'कहाँ', kahaa: 'कहाँ', kahaan: 'कहाँ', ke: 'के', kei: 'केही', kehi: 'केही', kina: 'किन', kasari: 'कसरी', kati: 'कति',
    kahile: 'कहिले', kun: 'कुन', kunai: 'कुनै', kasle: 'कसले', ko: 'को', ra: 'र', tara: 'तर', ani: 'अनि', ni: 'नि',
    pani: 'पनि', paani: 'पानी', nai: 'नै', lagi: 'लागि', bhitra: 'भित्र', bahira: 'बाहिर', banda: 'बन्द', bhanda: 'भन्दा',
    sanga: 'सँग', sangai: 'सँगै', sadhai: 'सधैँ', sadai: 'सधैँ', yastai: 'यस्तै', dherai: 'धेरै', sabai: 'सबै', arko: 'अर्को',
    ho: 'हो', haina: 'हैन', hoina: 'होइन', hun: 'हुन्', hunchha: 'हुन्छ', huncha: 'हुन्छ', hunchu: 'हुन्छु', hunchhan: 'हुन्छन्',
    hunuhuncha: 'हुनुहुन्छ', hunuhunchha: 'हुनुहुन्छ', huna: 'हुन', hunu: 'हुनु', cha: 'छ', chha: 'छ', chu: 'छु', chhu: 'छु',
    chau: 'छौ', chhau: 'छौ', chhaun: 'छौँ', chhaũ: 'छौँ', chhan: 'छन्', chan: 'छन्', chaina: 'छैन', chhaina: 'छैन',
    thiyo: 'थियो', thie: 'थिए', thiye: 'थिएँ', thiyen: 'थिएँ', thiyau: 'थियौ', hunthyo: 'हुन्थ्यो', bhayo: 'भयो',
    garnu: 'गर्नु', garna: 'गर्न', garchhu: 'गर्छु', garchu: 'गर्छु', garchha: 'गर्छ', garcha: 'गर्छ', garchhau: 'गर्छौ',
    gare: 'गरे', gareko: 'गरेको', garera: 'गरेर', garyo: 'गर्‍यो', garnus: 'गर्नुस्', garnuhos: 'गर्नुहोस्',
    man: 'मन', parchha: 'पर्छ', parcha: 'पर्छ', lagchha: 'लाग्छ', lagcha: 'लाग्छ', lagyo: 'लाग्यो', lagchhu: 'लाग्छु',
    siknu: 'सिक्नु', sikna: 'सिक्न', sikdai: 'सिक्दै', sikchhu: 'सिक्छु', sikchu: 'सिक्छु', sikeko: 'सिकेको',
    lekhnu: 'लेख्नु', lekhna: 'लेख्न', lekhdai: 'लेख्दै', lekhchhu: 'लेख्छु', lekhchu: 'लेख्छु', lekhe: 'लेखेँ',
    padhnu: 'पढ्नु', padhna: 'पढ्न', padhdai: 'पढ्दै', padhchhu: 'पढ्छु', padhchu: 'पढ्छु', padhe: 'पढेँ',
    janu: 'जानु', jana: 'जान', janchhu: 'जान्छु', janchu: 'जान्छु', aauchha: 'आउँछ', aauchhu: 'आउँछु', aaunchhu: 'आउँछु',
    baschhu: 'बस्छु', baschu: 'बस्छु', baschha: 'बस्छ', basna: 'बस्न', bolnu: 'बोल्नु', bolna: 'बोल्न',
    bhanna: 'भन्न', bhanne: 'भन्ने', bhaneko: 'भनेको', bhanera: 'भनेर', bhaninchha: 'भनिन्छ', bhanchhu: 'भन्छु',
    chahanchhu: 'चाहन्छु', chahanchu: 'चाहन्छु', chahinchha: 'चाहिन्छ', chahincha: 'चाहिन्छ', sakchhu: 'सक्छु', sakchu: 'सक्छु',
    sakchha: 'सक्छ', milchha: 'मिल्छ', milcha: 'मिल्छ', paye: 'पाएँ', gaye: 'गएँ', aaye: 'आएँ', thiin: 'थिइन्',
    ramailo: 'रमाइलो', ramro: 'राम्रो', ramri: 'राम्री', sano: 'सानो', thulo: 'ठूलो', naya: 'नयाँ',
    nayaa: 'नयाँ', nayan: 'नयन', nayã: 'नयाँ', purano: 'पुरानो', sajilo: 'सजिलो', garo: 'गारो', gahro: 'गाह्रो', mitho: 'मिठो',
    thik: 'ठीक', theek: 'ठीक', sait: 'साइत', sajilai: 'सजिलै', afno: 'आफ्नो', aafno: 'आफ्नो', aafnai: 'आफ्नै', aafai: 'आफैँ',
    kura: 'कुरा', kuraharu: 'कुराहरू', barema: 'बारेमा', baaremaa: 'बारेमा', bare: 'बारे', anubhav: 'अनुभव', bichar: 'विचार',
    vichar: 'विचार', parichaya: 'परिचय', parichay: 'परिचय', pariwaar: 'परिवार', pariwar: 'परिवार', parivar: 'परिवार',
    sathi: 'साथी', saathi: 'साथी', sathiharu: 'साथीहरू', ama: 'आमा', aama: 'आमा', buwa: 'बुवा', buba: 'बुबा', baa: 'बा',
    dai: 'दाइ', daai: 'दाइ', didi: 'दिदी', bhai: 'भाइ', bahini: 'बहिनी', baini: 'बहिनी', chhora: 'छोरा', chhori: 'छोरी',
    ghar: 'घर', gharma: 'घरमा', gharamaa: 'घरमा', gaun: 'गाउँ', gaaun: 'गाउँ', sahar: 'सहर', shahar: 'शहर',
    nepalma: 'नेपालमा', nepali: 'नेपाली', nepaali: 'नेपाली', nepaliko: 'नेपालीको', japan: 'जापान', japaan: 'जापान',
    kathmadau: 'काठमाडौँ', kathmandau: 'काठमाडौँ', pokharama: 'पोखरामा', thapa: 'थापा', nepalko: 'नेपालको',
    bhasa: 'भाषा', bhasha: 'भाषा', bhaashaa: 'भाषा', bhashama: 'भाषामा', akshar: 'अक्षर', shabda: 'शब्द', sabda: 'शब्द',
    vakya: 'वाक्य', wakya: 'वाक्य', lipi: 'लिपि', devanagari: 'देवनागरी', devnagari: 'देवनागरी', kitab: 'किताब',
    kitaab: 'किताब', kapi: 'कापी', kaapi: 'कापी', kalam: 'कलम', kagaj: 'कागज', vidyalaya: 'विद्यालय', bidyalaya: 'विद्यालय',
    school: 'स्कुल', skul: 'स्कुल', bidyarthi: 'विद्यार्थी', vidyarthi: 'विद्यार्थी', shikshak: 'शिक्षक', sikshak: 'शिक्षक',
    gyan: 'ज्ञान', gyaan: 'ज्ञान', jnan: 'ज्ञान', bigyan: 'विज्ञान', vigyan: 'विज्ञान', kshetra: 'क्षेत्र', kshama: 'क्षमा',
    shri: 'श्री', shree: 'श्री', shraddha: 'श्रद्धा', shraddhaa: 'श्रद्धा', swasthya: 'स्वास्थ्य', swatantra: 'स्वतन्त्र',
    prashna: 'प्रश्न', prasna: 'प्रश्न', uttar: 'उत्तर', uttarama: 'उत्तरमा', udaharan: 'उदाहरण', udahaaran: 'उदाहरण',
    chitra: 'चित्र', patra: 'पत्र', mitra: 'मित्र', karma: 'कर्म', dharma: 'धर्म', shakti: 'शक्ति',
    gharbata: 'घरबाट', gharbaata: 'घरबाट', kaam: 'काम', kaamma: 'काममा', khana: 'खाना', khaana: 'खाना', khaja: 'खाजा', bhat: 'भात',
    chiya: 'चिया', dudh: 'दूध', chiso: 'चिसो', tato: 'तातो', bihana: 'बिहान', bihan: 'बिहान', beluka: 'बेलुका', rati: 'राति',
    samaya: 'समय', samay: 'समय', din: 'दिन', hapta: 'हप्ता', mahina: 'महिना', barsa: 'वर्ष', barsha: 'वर्ष', varsha: 'वर्ष',
    rastra: 'राष्ट्र', rashtra: 'राष्ट्र', desh: 'देश', sansar: 'संसार', sansaar: 'संसार', sanskriti: 'संस्कृति', saskriti: 'संस्कृति',
    samskrit: 'संस्कृत', sanskrit: 'संस्कृत', singha: 'सिंह', simha: 'सिंह', aakha: 'आँखा', aankha: 'आँखा', aasu: 'आँसु', aansu: 'आँसु',
    angur: 'अङ्गुर', rang: 'रङ', hanso: 'हाँसो', hasnu: 'हाँस्नु', thau: 'ठाउँ', thaau: 'ठाउँ', aunla: 'औँला',
    punah: 'पुनः', dukha: 'दुःख', dukh: 'दुःख', dukhi: 'दुःखी', nishulka: 'निःशुल्क', prayah: 'प्रायः',
    rishi: 'ऋषि', ritu: 'ऋतु', rin: 'ऋण', krishi: 'कृषि', kripaya: 'कृपया', kripayaa: 'कृपया', kripa: 'कृपा',
    dhanyabaad: 'धन्यवाद', dhanyavaad: 'धन्यवाद', dhanyavad: 'धन्यवाद', swagat: 'स्वागत', maaph: 'माफ', maaf: 'माफ',
    subha: 'शुभ', shubha: 'शुभ', shubhakamana: 'शुभकामना', ek: 'एक', dui: 'दुई', tin: 'तीन', teen: 'तीन', chaar: 'चार',
    panch: 'पाँच', paanch: 'पाँच', chhaṭh: 'छठ', saat: 'सात', aath: 'आठ', nau: 'नौ', das: 'दस', dash: 'दश',
});
const CONSONANT_KEYS = [
    ['ksh', 'क्ष'], ['kṣ', 'क्ष'], ['jñ', 'ज्ञ'], ['dny', 'ज्ञ'], ['gy', 'ज्ञ'], ['chh', 'छ'],
    ['kh', 'ख'], ['gh', 'घ'], ['ṅ', 'ङ'], ['ng', 'ङ'], ['ch', 'च'], ['jh', 'झ'], ['ny', 'ञ'], ['ñ', 'ञ'],
    ['ṭh', 'ठ'], ['ḍh', 'ढ'], ['th', 'थ'], ['dh', 'ध'], ['ph', 'फ'], ['bh', 'भ'], ['sh', 'श'],
    ['ś', 'श'], ['ṣ', 'ष'], ['ṇ', 'ण'], ['ṭ', 'ट'], ['ḍ', 'ड'], ['ḳ', 'क़'], ['ġ', 'ग़'], ['ẓ', 'ज़'],
    ['k', 'क'], ['g', 'ग'], ['c', 'च'], ['j', 'ज'], ['t', 'त'], ['d', 'द'], ['n', 'न'], ['p', 'प'], ['b', 'ब'], ['m', 'म'],
    ['y', 'य'], ['r', 'र'], ['l', 'ल'], ['v', 'व'], ['w', 'व'], ['s', 'स'], ['h', 'ह'], ['q', 'क़'], ['f', 'फ'], ['z', 'ज़'], ['x', 'क्स'],
];
const VOWEL_KEYS = [
    ['aa', 'आ', 'ा'], ['ii', 'ई', 'ी'], ['ee', 'ई', 'ी'], ['uu', 'ऊ', 'ू'], ['oo', 'ऊ', 'ू'],
    ['ai', 'ऐ', 'ै'], ['au', 'औ', 'ौ'], ['ou', 'औ', 'ौ'], ['ṝ', 'ॠ', 'ॄ'], ['ṛ', 'ऋ', 'ृ'],
    ['ḷ', 'ऌ', 'ॢ'], ['ā', 'आ', 'ा'], ['ī', 'ई', 'ी'], ['ū', 'ऊ', 'ू'],
    ['a', 'अ', ''], ['i', 'इ', 'ि'], ['u', 'उ', 'ु'], ['e', 'ए', 'े'], ['o', 'ओ', 'ो']
];
const readKey = (s) => s.normalize('NFC').toLowerCase();
/** Exact, single-word, unambiguous romanization/spelling pairs from this
 * project's vocabulary-data.js, with the 49 illustrated lessons and learner
 * practice lists. Compact exact matches keep the 2.6 MB vocabulary screen
 * and its UI out of the typing path. Explicit common forms override this list.
 */
const COURSE_ROWS = `
aabhaaree=आभारी aadhaa=आधा aahaar=आहार aailaainar=आइलाइनर aairan=आइरन aaisakrim=आइसक्रिम aaisyaado=आइस्याडो aaitabaar=आइतबार aaitee=आइटी aakaar=आकार aakhyaan=आख्यान aalochanaatmak=आलोचनात्मक
aalu=आलु aamaa=आमा aamdaanee=आम्दानी aandheebeharee=आँधीबेहरी aankhaa=आँखा aankheebhaun=आँखीभौँ aanp=आँप aaphtarasebh=आफ्टरसेभ aaraa=आरा aaraamadaayee=आरामदायी aaraamakursee=आरामकुर्सी aardrataa=आर्द्रता
aarkitekt=आर्किटेक्ट aarmaadilo=आर्माडिलो aarmabyaand=आर्मब्यान्ड aartichok=आर्टिचोक aaru=आरु aarubakhadaa=आरुबखडा aashaawaadee=आशावादी aashrayasthal=आश्रयस्थल aath=आठ aathaun=आठौँ aatmakathaa=आत्मकथा aatmawikaas=आत्मविकास
aatmawishwaasee=आत्मविश्वासी aattieko=आत्तिएको aattine=आत्तिने aautabaks=आउटबक्स aawaas=आवास aawedan=आवेदन aaweshee=आवेशी aba=अब abhinetaa=अभिनेता abhyaas=अभ्यास achaar=अचार achammako=अचम्मको
adaalat=अदालत adbhut=अद्भुत adhabainse=अधबैँसे adhairy=अधैर्य adhyaay=अध्याय adiyobuk=अडियोबुक aduwaa=अदुवा agaadi=अगाडि agaadipatti=अगाडिपट्टि agast=अगस्ट aglo=अग्लो aichchhik=ऐच्छिक
ain=ऐन ainaa=ऐना aitihaasik=ऐतिहासिक akaaunt=अकाउन्ट akshar=अक्षर aktobar=अक्टोबर aktopas=अक्टोपस akupanchar=अकुपन्चर alamalieko=अलमलिएको alamalyaaune=अलमल्याउने alchhee=अल्छी amalet=अमलेट
ambaa=अम्बा amerikaa=अमेरिका amerikee=अमेरिकी amilo=अमिलो anaar=अनार anautho=अनौठो andaa=अण्डा anggur=अङ्गुर angk=अङ्क angur=अङ्गुर anidraa=अनिद्रा anjir=अन्जिर
ansha=अंश antarwaartaa=अन्तर्वार्ता anu=अणु anubhaw=अनुभव anuhaar=अनुहार anuharoo=अणुहरू anupasthit=अनुपस्थित anusandhaan=अनुसन्धान anuwaad=अनुवाद apaartament=अपार्टमेन्ट apaartamentaharoo=अपार्टमेन्टहरू apach=अपच
apadet=अपडेट aparaadh=अपराध aparipakw=अपरिपक्व aphasaaid=अफसाइड apointament=अपोइन्टमेन्ट aprachalit=अप्रचलित apreshan=अप्रेशन april=अप्रिल apriy=अप्रिय arjentinaa=अर्जेन्टिना arjentinee=अर्जेन्टिनी arkestraa=अर्केस्ट्रा
aromaatheraapee=अरोमाथेरापी arthashaastr=अर्थशास्त्र asaadhaaran=असाधारण asaainament=असाइनमेन्ट asee=असी asnwedanasheel=असंवेदनशील aspataal=अस्पताल asthaayee=अस्थायी astreliyaa=अस्ट्रेलिया astrich=अस्ट्रिच athaar=अठार atomesan=अटोमेसन
atyaachament=अट्याचमेन्ट atyaadhunik=अत्याधुनिक aujaar=औजार aujaaraharoo=औजारहरू aunlaa=औँला aunthee=औँठी aunthi=औँठी aupachaarik=औपचारिक aushadhi=औषधि awakaash=अवकाश awishwasaneey=अविश्वसनीय awyaawahaarik=अव्यावहारिक
baabaa=बाबा baadal=बादल baadhee=बाढी baagawaanee=बागवानी baagh=बाघ baahr=बाह्र baahraun=बाह्रौँ baahulaa=बाहुला baaik=बाइक baais=बाइस baaisan=बाइसन baaj=बाज
baajaa=बाजा baakasaharoo=बाकसहरू baakhraa=बाख्रा baaklo=बाक्लो baalkonee=बाल्कोनी baaltin=बाल्टिन baaluwaa=बालुवा baan=वाण baandar=बाँदर baansuree=बाँसुरी baantaa=बान्ता baaph=बाफ
baar=बार baarbekyu=बार्बेक्यु baasasthaan=बासस्थान baasketabal=बास्केटबल baatharob=बाथरोब baatharum=बाथरुम baathatab=बाथटब baayaan=बायाँ baayaantir=बायाँतिर baayodaataa=बायोडाटा bachchaa=बच्चा bachchaaharoo=बच्चाहरू
badaam=बदाम badeebording=बडीबोर्डिङ badeesut=बडीसुट badhaarnu=बढार्नु bagainchaa=बगैँचा bahusaanskritik=बहुसांस्कृतिक baigyaanik=वैज्ञानिक baijanee=बैजनी baink=बैंक baithak=बैठक baithakaharoo=बैठकहरू bajaar=बजार
bajet=बजेट bakal=बकल baksing=बक्सिङ bal=बल balb=बल्ब baling=बलिङ banaaunu=बनाउनु bancharo=बन्चरो band=बन्द bandaa=बन्दा bandaragaah=बन्दरगाह banet=बनेट
banggalaa=बङ्गला baraabaree=बराबरी barandaa=बरन्डा baraph=बरफ bargar=बर्गर bas=बस basapaark=बसपार्क basnu=बस्नु batar=बटर battaa=बट्टा battee=बत्ती batti=बत्ती
bechnu=बेच्नु beechamaa=बीचमा bees=बीस beesaun=बीसौँ begal=बेगल beimaan=बेइमान bejod=बेजोड bekan=बेकन bekar=बेकर bekhusee=बेखुसी beking=बेकिङ belaayat=बेलायत
belaayatee=बेलायती belanaa=बेलना belchaa=बेल्चा belnu=बेल्नु belt=बेल्ट belun=बेलुन besabal=बेसबल besament=बेसमेन्ट bestaselar=बेस्टसेलर bhaadaa=भाडा bhaadaawaal=भाडावाल bhaagyamaanee=भाग्यमानी
bhaairas=भाइरस bhaalu=भालु bhaandaakundaa=भाँडाकुँडा bhaansaa=भान्सा bhaarat=भारत bhaarateey=भारतीय bhaashaa=भाषा bhaashaaharoo=भाषाहरू bhaat=भात bhaawanaaharoo=भावनाहरू bhaayolin=भायोलिन bhadr=भद्र
bhainsee=भैँसी bhakundo=भकुन्डो bhalibal=भलिबल bhantaa=भन्टा bharapardo=भरपर्दो bhautikashaastr=भौतिकशास्त्र bhautikashaastree=भौतिकशास्त्री bhawy=भव्य bhayaanak=भयानक bhayabheet=भयभीत bhedaa=भेडा bhidiyo=भिडियो
bhigan=भिगन bhilaa=भिला bhinegar=भिनेगर bhinnaharoo=भिन्नहरू bhir=भिर bhitaamin=भिटामिन bhittee=भित्ती bholi=भोलि bholyum=भोल्युम bhoogarbhashaastr=भूगर्भशास्त्र bhoogol=भूगोल bhuinkatahar=भुइँकटहर
bhuintalaa=भुइँतला bhuknu=भुक्नु bhunabhunaaunu=भुनभुनाउनु bhwaaisamel=भ्वाइसमेल bhyaaguto=भ्यागुतो bhyaan=भ्यान bib=बिब bibhar=बिभर bidaa=बिदा bigrieko=बिग्रिएको bigyaan=विज्ञान bigyaapan=विज्ञापन
bihaan=बिहान biheebaar=बिहीबार bikar=बिकर bil=बिल bilaharoo=बिलहरू bimaa=बिमा biraalo=बिरालो biraamee=बिरामी biyar=बियर blaauj=ब्लाउज blas=ब्लस blendar=ब्लेन्डर
blich=ब्लिच bluberee=ब्लुबेरी blyaakaberee=ब्ल्याकबेरी blyaakakarent=ब्ल्याककरेन्ट bndel=बँदेल boknu=बोक्नु bolaai=बोलाइ bolachaalako=बोलचालको bolnu=बोल्नु bolt=बोल्ट bonas=बोनस boso=बोसो
botal=बोतल braa=ब्रा braajil=ब्राजिल braajiliyan=ब्राजिलियन braand=ब्रान्ड braasalet=ब्रासलेट braaujar=ब्राउजर branch=ब्रन्च bras=ब्रस brek=ब्रेक brekaphaast=ब्रेकफास्ट briphakes=ब्रिफकेस
broch=ब्रोच brokaaulee=ब्रोकाउली bubaa=बुबा buddhimaan=बुद्धिमान् budheeaunlaa=बुढीऔँला buingal=बुइँगल bujhnu=बुझ्नु buking=बुकिङ bunnu=बुन्नु buphe=बुफे but=बुट butik=बुटिक
bwaaiphrend=ब्वाइफ्रेन्ड bwaanso=ब्वाँसो byaadamintan=ब्याडमिन्टन byaaj=ब्याज byaajadar=ब्याजदर byaakapyaak=ब्याकप्याक byaale=ब्याले byaalens=ब्यालेन्स byaand=ब्यान्ड byaandej=ब्यान्डेज byaat=ब्याट byaatree=ब्याट्री
byunjhanu=ब्युँझनु chaahanu=चाहनु chaaibhs=चाइभ्स chaakhalaagdo=चाखलाग्दो chaakhnu=चाख्नु chaalees=चालीस chaalnee=चाल्नी chaamal=चामल chaar=चार chaarjar=चार्जर chaaro=चारो chaatnu=चाट्नु
chadhnu=चढ्नु chakalet=चकलेट chakkee=चक्की chakkeeharoo=चक्कीहरू chakku=चक्कु chalaaunu=चलाउनु chalnu=चल्नु chamchaa=चम्चा chamero=चमेरो changaa=चङ्गा changgaa=चङ्गा chapaaunu=चपाउनु
chapastik=चपस्टिक chappal=चप्पल charaa=चरा charaaharoo=चराहरू charch=चर्च charko=चर्को chasmaa=चस्मा chatanee=चटनी chattaanaharoo=चट्टानहरू chatyaang=चट्याङ chaubaato=चौबाटो chaudh=चौध
chautho=चौथो cheel=चील cheen=चीन chek=चेक chekaaut=चेकआउट chelo=चेलो chen=चेन cheree=चेरी ches=चेस chh=छ chhaalaa=छाला chhaalaharoo=छालहरू
chhaanaa=छाना chhaannu=छान्नु chhaataa=छाता chhaatee=छाती chhaayaan=छायाँ chhaitaun=छैटौँ chhalaphal=छलफल chharito=छरितो chhepaaro=छेपारो chheumaa=छेउमा chhimekee=छिमेकी chhodidinu=छोडिदिनु
chhoraa=छोरा chhoree=छोरी chhori=छोरी chhotakareemaa=छोटकरीमा chhoto=छोटो chhuchundro=छुचुन्द्रो chhut=छुट chichyaaunu=चिच्याउनु chidhieko=चिढिएको chidhyaaune=चिढ्याउने chidiyaakhaanaa=चिडियाखाना chihaanaghaaree=चिहानघारी
chij=चिज chijakek=चिजकेक chikitsaashaastr=चिकित्साशास्त्र chilaaune=चिलाउने chilnu=चिल्नु chimtee=चिम्टी chinee=चिनी chiniyaan=चिनियाँ chintit=चिन्तित chipamangk=चिपमङ्क chipletee=चिप्लेटी chips=चिप्स
chiso=चिसो chisyaaieko=चिस्याइएको chisyaaunu=चिस्याउनु chithee=चिठी chitikkako=चिटिक्कको chitr=चित्र chitra=चित्र chittaa=चित्ता chituwaa=चितुवा chiundo=चिउँडो chiyaa=चिया chok=चोक
chornu=चोर्नु chot=चोट chuchcho=चुच्चो chuchuro=चुचुरो chulo=चुलो chumbak=चुम्बक chusnee=चुस्नी chusnu=चुस्नु chyaanal=च्यानल chyaau=च्याउ daabar=डाबर daadu=डाडु
daaduraa=दादुरा daahraa=दाह्रा daahree=दाह्री daahreejungaa=दाह्रीजुँगा daaibhing=डाइभिङ daaipar=डाइपर daaktar=डाक्टर daal=दाल daali=डाली daandaa=डाँडा daant=दाँत daantaharoo=दाँतहरू
daataa=डाटा daayaan=दायाँ daayaantir=दायाँतिर daayabitij=डायबिटिज daayaree=डायरी dadhelo=डढेलो dahee=दही dainik=दैनिक dakaitee=डकैती daksh=दक्ष dakshin=दक्षिण dakshinapashchim=दक्षिणपश्चिम
dakshinapoorw=दक्षिणपूर्व dakumentree=डकुमेन्ट्री daladal=दलदल dalahaaus=डलहाउस dalphin=डल्फिन dam=दम damakalakarmee=दमकलकर्मी damaru=डमरु dar=डर daraaeko=डराएको daraaj=दराज daralaagdo=डरलाग्दो
darbaar=दरवार darjan=दर्जन darm=डर्म darshakaharoo=दर्शकहरू darshanashaastr=दर्शनशास्त्र das=दस dasaai=डसाइ dasaun=दसौँ dashak=दशक dastabin=डस्टबिन dastapyaan=डस्टप्यान daud=दौड
daudanu=दौडनु dayaalu=दयालु deerghakaalamaa=दीर्घकालमा dejart=डेजर्ट dekhnu=देख्नु delibharee=डेलिभरी denim=डेनिम deraawaal=डेरावाल deree=डेरी deshaharoo=देशहरू desk=डेस्क det=डेट
dhaago=धागो dhaan=धान dhaaraaprawaah=धाराप्रवाह dhaaranaa=धारणा dhaarilo=धारिलो dhaatu=धातु dhairyawaan=धैर्यवान् dhak=ढक dhakelnu=धकेल्नु dhaniyaan=धनियाँ dhanu=धनु dhanurwidyaa=धनुर्विद्या
dhanush=धनुष dharke=धर्के dherai=धेरै dhilo=ढिलो dhokaa=ढोका dhol=ढोल dhukk=ढुक्क dhukur=ढुकुर dhulo=धुलो dhun=धुन dhungaa=ढुङ्गा diene=डिएनए
digo=दिगो digree=डिग्री dijaainar=डिजाइनर dijel=डिजेल dikee=डिकी din=दिन diodorent=डिओडोरेन्ट diphendar=डिफेन्डर diplomaa=डिप्लोमा dipojit=डिपोजिट disawaasar=डिसवासर disembar=डिसेम्बर
dishaa=दिशा diskas=डिस्कस ditaks=डिटक्स diunso=दिउँसो dobaato=दोबाटो doj=डोज doko=डोको doodh=दूध dooree=दूरी dori=डोरी doshee=दोषी dosro=दोस्रो
draaibhar=ड्राइभर draaibhing=ड्राइभिङ draamaa=ड्रामा draapht=ड्राफ्ट dram=ड्रम dramaharoo=ड्रमहरू dres=ड्रेस dril=ड्रिल drishy=दृश्य drutamaarg=द्रुतमार्ग dubnu=डुब्नु duee=दुई
dueetarphee=दुईतर्फी duhkhee=दुःखी dui=दुई dukha=दुःख dukhaai=दुखाइ dukheko=दुखेको dukhi=दुःखी dukhnu=दुख्नु dunggaa=डुङ्गा durghatanaa=दुर्घटना dwibhaashee=द्विभाषी eaaee=एआई
ebhokaado=एभोकाडो echaar=एचआर eershyaa=ईर्ष्या eershyaalu=ईर्ष्यालु eeshwar=ईश्वर eetaa=ईटा eghaar=एघार eghaara=एघार eghaaraun=एघारौँ ejendaa=एजेन्डा ek=एक ekataa=एकता
ekatarphee=एकतर्फी ekjimaa=एक्जिमा ekkaais=एक्काइस ekkaaisaun=एक्काइसौँ eklai=एक्लै eklo=एक्लो ekweriyam=एक्वेरियम elarjee=एलर्जी elbam=एल्बम embulens=एम्बुलेन्स entilop=एन्टिलोप entiseptik=एन्टिसेप्टिक
ep=एप ependisaaitis=एपेन्डिसाइटिस epetaaijar=एपेटाइजर episod=एपिसोड erobiks=एरोबिक्स esesarij=एसेसरिज eskaletar=एस्कलेटर etiem=एटिएम eyaraport=एयरपोर्ट gaaee=गाई gaai=गाई gaaidabuk=गाइडबुक
gaajar=गाजर gaalaa=गाला gaaun=गाउँ gaaunu=गाउनु gaayak=गायक gadhaa=गधा gadyaangagudung=गड्याङगुडुङ gagals=गगल्स gahanaa=गहना gahiro=गहिरो gahraun=गह्रौँ gaindaa=गैँडा
gajel=गजेल gajjabako=गज्जबको galph=गल्फ gamalaa=गमला gambheer=गम्भीर ganit=गणित gannu=गन्नु gaphaadee=गफाडी garjanu=गर्जनु garlaphrend=गर्लफ्रेन्ड garnu=गर्नु gathilo=गठिलो
gedaagudee=गेडागुडी geet=गीत geming=गेमिङ gestahaaus=गेस्टहाउस ghaam=घाम ghaans=घाँस ghaantee=घाँटी ghadee=घडी ghadi=घडी ghamaailo=घमाइलो ghamandee=घमण्डी ghantaa=घण्टा
ghantaipichchhe=घण्टैपिच्छे ghar=घर gharabetee=घरबेटी gharadhandaa=घरधन्दा gharajaggaa=घरजग्गा gharaphodee=घरफोडी gharraa=घर्रा ghataaunu=घटाउनु ghinalaagdo=घिनलाग्दो ghisrinu=घिस्रिनु ghodaa=घोडा ghodachadhee=घोडचढी
ghulnu=घुल्नु ghumaphir=घुमफिर ghundaa=घुँडा ghurnu=घुर्नु ghusakhoree=घुसखोरी ghutkyaaunu=घुट्क्याउनु giddh=गिद्ध gilaas=गिलास gitaar=गिटार giyar=गियर glyaamaras=ग्ल्यामरस gngato=गँगटो
gohee=गोही gol=गोल golabhendaa=गोलभेँडा golakipar=गोलकिपर golapost=गोलपोस्ट goleegaantho=गोलीगाँठो gopaneeyataa=गोपनीयता gorillaa=गोरिल्ला graahak=ग्राहक graahakamukhee=ग्राहकमुखी graaphitee=ग्राफिटी gred=ग्रेड
grepaphrut=ग्रेपफ्रुट grihakaary=गृहकार्य grik=ग्रिक gris=ग्रिस guchchaa=गुच्चा gulaabee=गुलाबी guliyo=गुलियो gun=गुण gund=गुँड gundaagardee=गुण्डागर्दी guphaa=गुफा gusaberee=गुसबेरी
gyaajetaharoo=ग्याजेटहरू gyaan=ज्ञान gyaani=ज्ञानी gyaarej=ग्यारेज gyaarentee=ग्यारेन्टी gyaas=ग्यास haaiking=हाइकिङ haailaaitar=हाइलाइटर haakim=हाकिम haans=हाँस haansnu=हाँस्नु haar=हार
haardakabhar=हार्डकभर haarmonikaa=हार्मोनिका haarnes=हार्नेस haarnu=हार्नु haasy=हास्य haat=हात haattee=हात्ती haatti=हात्ती haausamet=हाउसमेट haawaa=हावा hajaar=हजार hakee=हकी
hallaa=हल्ला hallaaunu=हल्लाउनु halukaa=हलुका hamingabard=हमिङबर्ड harar=हरर hardals=हर्डल्स hariken=हरिकेन harin=हरिण hariyo=हरियो hastaakshar=हस्ताक्षर hathaudaa=हथौडा hawaaeejahaaj=हवाईजहाज
hedabyaand=हेडब्यान्ड hedalaain=हेडलाइन hedalaait=हेडलाइट hedaphon=हेडफोन hedaset=हेडसेट hejalanat=हेजलनट helamet=हेलमेट helikaptar=हेलिकप्टर heyaradresar=हेयरड्रेसर heyarakat=हेयरकट himaal=हिमाल himaandhee=हिमआँधी
himakhand=हिमखण्ड himanadee=हिमनदी hindnu=हिँड्नु hippo=हिप्पो hirkaaunu=हिर्काउनु hiun=हिउँ hnsaaune=हँसाउने hnsilo=हँसिलो hocho=होचो hosiyaar=होसियार hostel=होस्टेल hotal=होटल
hud=हुड hulaak=हुलाक huree=हुरी hurkanu=हुर्कनु hwaaitanar=ह्वाइटनर hwel=ह्वेल hyaaking=ह्याकिङ hyaam=ह्याम hyaamstar=ह्याम्स्टर hyaandabyaag=ह्यान्डब्याग hyaandal=ह्यान्डल hyaandasam=ह्यान्डसम
iguaanaa=इगुआना ijipsiyan=इजिप्सियन ijipt=इजिप्ट ilektrisiyan=इलेक्ट्रिसियन iliptikal=इलिप्टिकल imaanadaar=इमानदार imel=इमेल inaar=इनार inabaks=इनबक्स inabhwaais=इनभ्वाइस inahelar=इनहेलर indhan=इन्धन
indiketar=इन्डिकेटर indonesiyaa=इन्डोनेसिया indrenee=इन्द्रेणी indreni=इन्द्रेणी injin=इन्जिन injiniyar=इन्जिनियर injiniyaring=इन्जिनियरिङ inpheksan=इन्फेक्सन inphluensar=इन्फ्लुएन्सर insaaiklopidiyaa=इन्साइक्लोपिडिया intarn=इन्टर्न irejar=इरेजर
itihaas=इतिहास iyaraphon=इयरफोन jaado=जाडो jaagir=जागिर jaagiraharoo=जागिरहरू jaam=जाम jaanch=जाँच jaapaan=जापान jaapaanee=जापानी jaar=जार jadeebutee=जडीबुटी jaging=जगिङ
jaguaar=जगुआर jahaaj=जहाज jalawaayu=जलवायु jalnu=जल्नु jamnu=जम्नु janaawar=जनावर janawaree=जनवरी janggal=जङ्गल janggalee=जङ्गली janmathalo=जन्मथलो jaraa=जरा jarbil=जर्बिल
jariwaanaa=जरिवाना jarman=जर्मन jarmanee=जर्मनी jarsee=जर्सी jebraa=जेब्रा jebraakrasing=जेब्राक्रसिङ jeern=जीर्ण jeewanasaathee=जीवनसाथी jeewanee=जीवनी jeewawijnyaan=जीवविज्ञान jeewawijnyaanee=जीवविज्ञानी jel=जेल
jeleephis=जेलीफिस jhalak=झलक jhamtinu=झम्टिनु jharanaa=झरना jharkieko=झर्किएको jhingemaachhaa=झिँगेमाछा jholaa=झोला jhoot=झूट jhulnu=झुल्नु jhumkaa=झुम्का jhunajhunaa=झुनझुना jhusilakeeraa=झुसिलकीरा
jhyaal=झ्याल jijnyaasu=जिज्ञासु jim=जिम jimmewaar=जिम्मेवार jimnyaastik=जिम्न्यास्टिक jins=जिन्स jipies=जिपिएस jiraaph=जिराफ jiskyaaunu=जिस्क्याउनु jitnu=जित्नु jodnu=जोड्नु joshilo=जोशिलो
josilo=जोसिलो judo=जुडो jukinee=जुकिनी julaaee=जुलाई julphee=जुल्फी jumlyaahaa=जुम्ल्याहा jun=जुन jungaa=जुँगा jus=जुस juttaa=जुत्ता jwaalaamukhee=ज्वालामुखी jwaro=ज्वरो
jyaabhalin=ज्याभलिन jyaaket=ज्याकेट jyaalaa=ज्याला kaag=काग kaagaj=कागज kaagatee=कागती kaainyo=काइँयो kaaju=काजु kaalo=कालो kaam=काम kaan=कान kaanaharoo=कानहरू
kaandh=काँध kaankro=काँक्रो kaanpnu=काँप्नु kaantaa=काँटा kaantaachamchaa=काँटाचम्चा kaanun=कानुन kaapee=कापी kaar=कार kaarakhaanaa=कारखाना kaaran=कारण kaarbohaaidret=कार्बोहाइड्रेट kaard=कार्ड
kaardiyo=कार्डियो kaarnibhal=कार्निभल kaartan=कार्टन kaartun=कार्टुन kaaryakram=कार्यक्रम kaaryakramaharoo=कार्यक्रमहरू kaatnu=काट्नु kaaulee=काउली kabaab=कबाब kabhar=कभर kachauraa=कचौरा kachhuwaa=कछुवा
kadaa=कडा kahilekaaheen=कहिलेकाहीँ kainchee=कैँची kajin=कजिन kakapit=ककपिट kakshaa=कक्षा kakshaakothaa=कक्षाकोठा kalaa=कला kalaakaar=कलाकार kalam=कलम kalej=कलेज kamaaunu=कमाउनु
kamedee=कमेडी kament=कमेन्ट kamik=कमिक kamilaa=कमिला kammar=कम्मर kampaas=कम्पास kampanee=कम्पनी kampyutar=कम्प्युटर kandisanar=कन्डिसनर kanggaaru=कङ्गारु kanjus=कन्जुस kansart=कन्सर्ट
kantenaraharoo=कन्टेनरहरू kap=कप kapaal=कपाल kapaas=कपास kapadaa=कपडा kapakek=कपकेक kaphalingk=कफलिङ्क kaphee=कफी kar=कर karaaoke=कराओके kariar=करिअर karjaa=कर्जा
karmachaaree=कर्मचारी karnar=कर्नर kasarat=कसरत kasilo=कसिलो kasmetiks=कस्मेटिक्स kasnu=कस्नु katej=कटेज kathaa=कथा kathaanak=कथानक kathaputalee=कठपुतली kayaaking=कयाकिङ kechap=केचप
keeraa=कीरा keeraaharoo=कीराहरू keeraaphatyaanggraa=कीराफट्याङ्ग्रा kek=केक keraa=केरा keraau=केराउ ketaa=केटा ketalee=केतली ketee=केटी khaajaa=खाजा khaam=खाम khaanaa=खाना
khaanu=खानु khaderee=खडेरी khairo=खैरो khajur=खजुर khalanaayak=खलनायक khaltee=खल्ती khannu=खन्नु khanyaaunu=खन्याउनु kharaab=खराब kharaayo=खरायो kharabujaa=खरबुजा kharch=खर्च
khel=खेल khelaadee=खेलाडी khelaharoo=खेलहरू khelakud=खेलकुद khelamaidaan=खेलमैदान khelaunaaharoo=खेलौनाहरू khelnu=खेल्नु khet=खेत khetabaaree=खेतबारी kheteepaatee=खेतीपाती khokee=खोकी khoknu=खोक्नु
khol=खोल kholaa=खोला kholnu=खोल्नु khop=खोप khukulo=खुकुलो khulaa=खुला khurpaanee=खुर्पानी khusee=खुसी khuttaa=खुट्टा khuttaaharoo=खुट्टाहरू kibord=किबोर्ड kikaph=किकअफ
kilaa=किला kilaaharoo=किलाहरू killaa=किल्ला kilomitar=किलोमिटर kinamel=किनमेल kinnu=किन्नु kisaan=किसान kisamis=किसमिस kishorakishoreeharoo=किशोरकिशोरीहरू kitaab=किताब kiwi=किवि klaarinet=क्लारिनेट
klaaud=क्लाउड klinik=क्लिनिक klipabord=क्लिपबोर्ड kloning=क्लोनिङ klyaam=क्ल्याम koaalaa=कोआला koch=कोच kodaalo=कोदालो kolaa=कोला kolestrol=कोलेस्ट्रोल koral=कोरल koreso=कोरेसो
kors=कोर्स kort=कोर्ट kosh=कोष koshaharoo=कोषहरू kot=कोट kotarnu=कोतर्नु kothaa=कोठा kothaaharoo=कोठाहरू kothee=कोठी kraanti=क्रान्ति kriket=क्रिकेट krim=क्रिम
krishi=कृषि kristalaharoo=क्रिस्टलहरू kriyaakalaapaharoo=क्रियाकलापहरू krosaan=क्रोसाँ kryaanaberee=क्र्यानबेरी kshamaa=क्षमा kshamataa=क्षमता kshamataaharoo=क्षमताहरू kucho=कुचो kuhinaa=कुहिना kuhiro=कुहिरो kukee=कुकी
kukhuraa=कुखुरा kukur=कुकुर kunaa=कुना kunaamaa=कुनामा kupan=कुपन kuraakaanee=कुराकानी kurilo=कुरिलो kuroop=कुरूप kursee=कुर्सी kursi=कुर्सी kusan=कुसन kwij=क्विज
kyaabin=क्याबिन kyaabinet=क्याबिनेट kyaajual=क्याजुअल kyaalendar=क्यालेन्डर kyaaloree=क्यालोरी kyaalsiyam=क्याल्सियम kyaameraa=क्यामेरा kyaampaphaayar=क्याम्पफायर kyaampas=क्याम्पस kyaampasaait=क्याम्पसाइट kyaamping=क्याम्पिङ kyaan=क्यान
kyaanadaa=क्यानडा kyaanediyan=क्यानेडियन kyaanoing=क्यानोइङ kyaap=क्याप kyaaphe=क्याफे kyaasiyar=क्यासियर laaibreree=लाइब्रेरी laaibreriyan=लाइब्रेरियन laain=लाइन laaiphagaard=लाइफगार्ड laaiting=लाइटिङ laamaa=लामा
laamakhutte=लामखुट्टे laamo=लामो labstar=लब्स्टर lachilo=लचिलो ladnu=लड्नु lagaaunu=लगाउनु lagej=लगेज lagin=लगइन lajaalu=लजालु lakaraharoo=लकरहरू lakhataraan=लखतरान lakshan=लक्षण
lakshanaharoo=लक्षणहरू lasun=लसुन lattu=लट्टु lawaj=लवज lay=लय ledeebag=लेडीबग legings=लेगिङ्स lekchar=लेक्चर lekcharar=लेक्चरर lekh=लेख lekhak=लेखक lekhnu=लेख्नु
lemanagraas=लेमनग्रास letyus=लेट्युस lichee=लिची lij=लिज lingk=लिङ्क lipastik=लिपस्टिक lipht=लिफ्ट lokakathaa=लोककथा loponmukh=लोपोन्मुख lugaa=लुगा lyaab=ल्याब lyaamp=ल्याम्प
lyaapatap=ल्यापटप maachhaa=माछा maahuree=माहुरी maaigren=माइग्रेन maaikrophon=माइक्रोफोन maaikroskop=माइक्रोस्कोप maaikrowebh=माइक्रोवेभ maail=माइल maainas=माइनस maakuraa=माकुरा maalee=माली maarch=मार्च
maarjarin=मार्जरिन maarketing=मार्केटिङ maasik=मासिक maasu=मासु maathi=माथि maato=माटो maatribhaashee=मातृभाषी maaus=माउस maauthawaas=माउथवास maayaalu=मायालु madhyadin=मध्यदिन madhyam=मध्यम
madhyaraat=मध्यरात mag=मग mah=मह maha=मह mahaasaagar=महासागर mahattwaakaangkshee=महत्त्वाकाङ्क्षी mahattwapoorn=महत्त्वपूर्ण mahilaa=महिला mahinaa=महिना mahngo=महँगो mahotsaw=महोत्सव maidaan=मैदान
majaako=मजाको makai=मकै mal=मल malam=मलम maltipleks=मल्टिप्लेक्स mam=मम mamee=ममी manapardo=मनपर्दो mancha=मञ्च mandir=मन्दिर manggalabaar=मङ्गलबार manggoliyaa=मङ्गोलिया
manggoliyaalee=मङ्गोलियाली manoparaamarsh=मनोपरामर्श manowaijnyaanik=मनोवैज्ञानिक manowijnyaan=मनोविज्ञान manych=मञ्च map=मप marich=मरिच markinu=मर्किनु maroodyaan=मरूद्यान marubhoomi=मरुभूमि masaaj=मसाज masalaa=मसला
masjid=मस्जिद maskaaraa=मस्कारा mausam=मौसम me=मे meetho=मीठो mehanatee=मेहनती mekaanik=मेकानिक mekap=मेकअप meksikan=मेक्सिकन meksiko=मेक्सिको melan=मेलन memo=मेमो
menu=मेनु merang=मेरङ metro=मेट्रो mewaa=मेवा meyonij=मेयोनिज michnu=मिच्नु midaphildar=मिडफिल्डर midiyaa=मिडिया milanasaar=मिलनसार milkasek=मिल्कसेक minet=मिनेट mirakyaat=मिरक्याट
misaaunu=मिसाउनु mitar=मिटर mithaaee=मिठाई mitra=मित्र mod=मोड moischaraaijar=मोइस्चराइजर mojaa=मोजा monitar=मोनिटर mooly=मूल्य moos=मूस moped=मोपेड motarahom=मोटरहोम
motel=मोटेल mudaharoo=मुडहरू mudraa=मुद्रा mukh=मुख mus=मुस musaa=मुसा muskuraaunu=मुस्कुराउनु muslee=मुस्ली myaanejar=म्यानेजर myaaskat=म्यास्कट naachnu=नाच्नु naadee=नाडी
naagher=नाघेर naaitaklab=नाइटक्लब naak=नाक naam=नाम naap=नाप naasapaatee=नासपाती naatak=नाटक naatakaharoo=नाटकहरू naati=नाति naatinaatinaa=नातिनातिना naatinee=नातिनी naayak=नायक
nabbe=नब्बे nadee=नदी nadi=नदी nagad=नगद najik=नजिक naksaa=नक्सा naksaaharoo=नक्साहरू naleekhuttaa=नलीखुट्टा namakin=नमकिन nang=नङ nanggraa=नङ्ग्रा naraamro=नराम्रो
nariwal=नरिवल nars=नर्स nasaknu=नसक्नु nataharoo=नटहरू natijaa=नतिजा natijaaharoo=नतिजाहरू nats=नट्स nau=नौ nawaprawartan=नवप्रवर्तन nawaun=नवौँ nedaralyaands=नेदरल्यान्ड्स neeladaam=नीलडाम
neelo=नीलो nektarin=नेक्टरिन nelapolis=नेलपोलिस net=नेट netritw=नेतृत्व nibandh=निबन्ध nidhaar=निधार nidraa=निद्रा nilnu=निल्नु niraash=निराश niraashaajanak=निराशाजनक nirdayee=निर्दयी
nirdeshak=निर्देशक nirdosh=निर्दोष nirmaan=निर्माण nishulka=निःशुल्क nobhembar=नोभेम्बर notaharoo=नोटहरू notapyaad=नोटप्याड notiphikesan=नोटिफिकेसन nudals=नुडल्स nun=नुन nunilo=नुनिलो nyaano=न्यानो
nyaapakin=न्यापकिन nyaayaadheesh=न्यायाधीश nyujilyaand=न्युजिल्यान्ड obharadraapht=ओभरड्राफ्ट obharataaim=ओभरटाइम ochhyaan=ओछ्यान oistar=ओइस्टर okhal=ओखल okhar=ओखर oo=ऊ oon=ऊन oont=ऊँट
oorjaa=ऊर्जा operaa=ओपेरा os=ओस osilo=ओसिलो oth=ओठ paaee=पाई paaijaamaa=पाइजामा paailat=पाइलट paaint=पाइन्ट paakhuraa=पाखुरा paakistaan=पाकिस्तान paakistaanee=पाकिस्तानी
paalunggo=पालुङ्गो paanch=पाँच paanchaun=पाँचौँ paandaa=पाण्डा paanee=पानी paaneejahaaj=पानीजहाज paani=पानी paapaaraajee=पापाराजी paarishramik=पारिश्रमिक paark=पार्क paarking=पार्किङ paarslee=पार्स्ली
paartanar=पार्टनर paartee=पार्टी paasaport=पासपोर्ट paasaward=पासवर्ड paastaa=पास्ता paat=पात paatalo=पातलो paathak=पाठक paathyapustak=पाठ्यपुस्तक paatr=पात्र paatro=पात्रो paaurotee=पाउरोटी
pachaas=पचास pachhaadi=पछाडि pad=पद padhaai=पढाइ padhnu=पढ्नु padonnati=पदोन्नति paglanu=पग्लनु pahalakadamee=पहलकदमी pahilo=पहिलो paidalayaatreeharoo=पैदलयात्रीहरू paisaa=पैसा paitaalaa=पैताला
pajalaharoo=पजलहरू paketamaaree=पकेटमारी pakhaalaa=पखाला pakhetaaharoo=पखेटाहरू pakranu=पक्रनु paltinu=पल्टिनु panchebaajaa=पञ्चेबाजा pandhr=पन्ध्र paniun=पनिउँ pannaa=पन्ना panyjaaharoo=पञ्जाहरू papakarn=पपकर्न
paraphyum=परफ्युम pardaa=पर्दा pareekathaa=परीकथा pareekshaa=परीक्षा pareekshan=परीक्षण parelaa=परेला parewaa=परेवा parikalpanaa=परिकल्पना parikshaa=परीक्षा parimaan=परिमाण paripakw=परिपक्व pariwaar=परिवार
pariwaaraharoo=परिवारहरू pars=पर्स paryatan=पर्यटन pasal=पसल pashchim=पश्चिम pashuchikitsaa=पशुचिकित्सा patawaaraharoo=पतवारहरू pathaar=पठार pathaaunu=पठाउनु patra=पत्र patrakaar=पत्रकार patrakaaritaa=पत्रकारिता
patrikaa=पत्रिका patyaaralaagdo=पट्यारलाग्दो paudee=पौडी paudinu=पौडिनु pedal=पेडल peedaadaayee=पीडादायी pelikan=पेलिकन penaaltee=पेनाल्टी penadraaibh=पेनड्राइभ penakilar=पेनकिलर penguin=पेन्गुइन pensil=पेन्सिल
pentee=पेन्टी peparabyaak=पेपरब्याक pestaa=पेस्ता pet=पेट petrol=पेट्रोल phaaibar=फाइबर phaail=फाइल phaailaharoo=फाइलहरू phaarmaasist=फार्मासिस्ट phaarmesee=फार्मेसी phaaundesan=फाउन्डेसन phadkinu=फड्किनु
phal=फल phalaphool=फलफूल phaloap=फलोअप pharawaard=फरवार्ड pharenahaait=फरेनहाइट pharnichar=फर्निचर pharnicharasahitako=फर्निचरसहितको phebruaree=फेब्रुअरी pheret=फेरेट phesawaas=फेसवास phijiyotheraapee=फिजियोथेरापी philipins=फिलिपिन्स
philm=फिल्म phinj=फिँज phleminggo=फ्लेमिङ्गो phlipars=फ्लिपर्स phlu=फ्लु phlyaataharoo=फ्ल्याटहरू phoharaa=फोहरा phohor=फोहोर pholdar=फोल्डर pholdaraharoo=फोल्डरहरू phon=फोन phool=फूल
phooldaani=फूलदानी photo=फोटो photograaphar=फोटोग्राफर photograaphee=फोटोग्राफी phraans=फ्रान्स phraanselee=फ्रान्सेली phrem=फ्रेम phrij=फ्रिज phrijar=फ्रिजर phrikik=फ्रिकिक phukaalnu=फुकाल्नु phukaaunu=फुकाउनु
phuknu=फुक्नु phutabal=फुटबल phutapaath=फुटपाथ phyaanknu=फ्याँक्नु phyaantaasee=फ्यान्टासी piaar=पिआर pijjaa=पिज्जा pikanik=पिकनिक pikap=पिकअप pilaates=पिलाटेस pin=पिन ping=पिङ
pingaharoo=पिङहरू pinjadaa=पिँजडा piro=पिरो pitho=पिठो piunu=पिउनु piyaano=पियानो plaanar=प्लानर plaas=प्लास plaastik=प्लास्टिक plambar=प्लम्बर plelist=प्लेलिस्ट pletapharm=प्लेटफर्म
podakaast=पोडकास्ट pokharee=पोखरी polis=पोलिस polnu=पोल्नु polyaand=पोल्यान्ड poneetel=पोनीटेल poorw=पूर्व poorwaadhaar=पूर्वाधार porchugal=पोर्चुगल porchugij=पोर्चुगिज porpois=पोर्पोइस portapholiyo=पोर्टफोलियो
posaakaharoo=पोसाकहरू poshan=पोषण post=पोस्ट praayah=प्रायः praayh=प्रायः prabhaaw=प्रभाव pradooshan=प्रदूषण praharee=प्रहरी pramaan=प्रमाण prasann=प्रसन्न prashaasan=प्रशासन prashikshaarthee=प्रशिक्षार्थी
prashn=प्रश्न prastotaa=प्रस्तोता prastuti=प्रस्तुति pratibhaashaalee=प्रतिभाशाली pratikriyaa=प्रतिक्रिया pratishataharoo=प्रतिशतहरू pratispardhee=प्रतिस्पर्धी pratiyogitaa=प्रतियोगिता prawidhi=प्रविधि prawidhipremee=प्रविधिप्रेमी prayog=प्रयोग premakathaa=प्रेमकथा
prerit=प्रेरित printar=प्रिन्टर projekt=प्रोजेक्ट projektar=प्रोजेक्टर prophesar=प्रोफेसर protin=प्रोटिन puchchhar=पुच्छर pudinaa=पुदिना puding=पुडिङ pul=पुल punah=पुनः purush=पुरुष
pusap=पुसअप putalee=पुतली puththaa=पुठ्ठा pwaankh=प्वाँख pwaankhaharoo=प्वाँखहरू pyaadal=प्याडल pyaaj=प्याज pyaaket=प्याकेट pyaanakek=प्यानकेक pyaaraaglaaiding=प्याराग्लाइडिङ pyaaraamedik=प्यारामेडिक raajahaans=राजहाँस
raajamaarg=राजमार्ग raajy=राज्य raamro=राम्रो raashiphal=राशिफल raashtriyataa=राष्ट्रियता raashtriyataaharoo=राष्ट्रियताहरू raaspaberee=रास्पबेरी raat=रात raati=राति raato=रातो raautar=राउटर ragbee=रग्बी
ramaailo=रमाइलो rananeeti=रणनीति randaa=रन्दा rang=रङ rangaharoo=रङहरू rasaayanaharoo=रसायनहरू rasaayanashaastr=रसायनशास्त्र rasaayanashaastree=रसायनशास्त्री rasid=रसिद raun=रौँ redakarent=रेडकरेन्ट rejar=रेजर
rek=रेक renakot=रेनकोट rench=रेन्च rephree=रेफ्री resham=रेशम resturent=रेस्टुरेन्ट retee=रेती rimot=रिमोट rin=ऋण rini=ऋणी ripharens=रिफरेन्स riphleksolojee=रिफ्लेक्सोलोजी
riphlektar=रिफ्लेक्टर risaaeko=रिसाएको risaaikling=रिसाइक्लिङ risepsan=रिसेप्सन risepsanist=रिसेप्सनिस्ट rishi=ऋषि ritu=ऋतु rituharoo=ऋतुहरू robot=रोबोट rojagaaradaataa=रोजगारदाता rojagaaree=रोजगारी romaanchak=रोमाञ्चक
romaanychak=रोमाञ्चक romaanychit=रोमाञ्चित rompar=रोम्पर rooparang=रूपरङ ruchiharoo=रुचिहरू rughaa=रुघा rukho=रुखो rumaal=रुमाल rumamet=रुममेट runu=रुनु rus=रुस rusee=रुसी
saabun=साबुन saadaa=सादा saahasee=साहसी saaij=साइज saaikal=साइकल saaikling=साइक्लिङ saamaanyatayaa=सामान्यतया saamagree=सामग्री saamagreeharoo=सामग्रीहरू saamunne=सामुन्ने saanchoharoo=साँचोहरू saandhe=साँढे
saanghuro=साँघुरो saanglo=साङ्लो saanjh=साँझ saano=सानो saaras=सारस saark=सार्क saarpanar=सार्पनर saat=सात saataun=सातौँ saathee=साठी saatheeharoo=साथीहरू saathi=साथी
saatnu=साट्नु saaunaa=साउना saawar=सावर sabataaital=सबटाइटल sadak=सडक sadhain=सधैँ sahaayak=सहायक sahabhaagee=सहभागी sahakarmee=सहकर्मी sahar=सहर sahasraabdee=सहस्राब्दी sahayogee=सहयोगी
sakharakhand=सखरखण्ड saknu=सक्नु salaad=सलाद salaai=सलाई salah=सलह sallaah=सल्लाह samaachaar=समाचार samaatnu=समात्नु samajhadaar=समझदार samarthakaharoo=समर्थकहरू samay=समय samaya=समय
samayanishth=समयनिष्ठ samayataalikaa=समयतालिका sambandh=सम्बन्ध sambandhaharoo=सम्बन्धहरू sambodhan=सम्बोधन samjhanu=सम्झनु sammaanajanak=सम्मानजनक samooh=समूह sampark=सम्पर्क sampatti=सम्पत्ति samudaay=समुदाय samudr=समुद्र
samwaad=संवाद sanaglaas=सनग्लास sanakee=सनकी sanaskrin=सनस्क्रिन sanchaar=सञ्चार sanggeet=सङ्गीत sanggeetakaar=सङ्गीतकार sanggeetakarmee=सङ्गीतकर्मी sanggrahaalay=सङ्ग्रहालय sangkhyaaharoo=सङ्ख्याहरू sanket=संकेत sankhyaa=संख्या
sanychaar=सञ्चार saphaa=सफा saphaaree=सफारी sarasaphaai=सरसफाइ sarjan=सर्जन sarp=सर्प sarphabord=सर्फबोर्ड sarphing=सर्फिङ sart=सर्ट sasapyaan=ससप्यान sasej=ससेज satalakak=सटलकक
sateek=सटीक satr=सत्र sattaree=सत्तरी saundary=सौन्दर्य say=सय seepaharoo=सीपहरू seknu=सेक्नु sel=सेल selibretee=सेलिब्रेटी seling=सेलिङ selphaharoo=सेल्फहरू sels=सेल्स
selsiyas=सेल्सियस semestar=सेमेस्टर seph=सेफ septembar=सेप्टेम्बर sewaamukhee=सेवामुखी shaakaahaaree=शाकाहारी shaant=शान्त shaanta=शान्त shabda=शब्द shabdaawalee=शब्दावली shabdakosh=शब्दकोश shakti=शक्ति
shangkhekeeraa=शङ्खेकीरा shanibaar=शनिबार shareer=शरीर shataabdee=शताब्दी shatkon=षट्कोण sheetal=शीतल shikshaa=शिक्षा shikshak=शिक्षक shoharoo=शोहरू shoony=शून्य shredar=श्रेडर shreemaan=श्रीमान्
shreematee=श्रीमती shukrabaar=शुक्रबार shulk=शुल्क siddhaant=सिद्धान्त sidhaa=सिधा sigal=सिगल sijan=सिजन sijanaharoo=सिजनहरू sikkaaharoo=सिक्काहरू sil=सिल silaaunu=सिलाउनु simee=सिमी
sinegag=सिनेगग singgaapur=सिङ्गापुर singk=सिङ्क sinh=सिंह sinha=सिंह sipee=सिपी sipht=सिफ्ट sirij=सिरिज sirinj=सिरिन्ज siriyal=सिरियल sirjanasheel=सिर्जनशील sisaa=सिसा
sitabelt=सिटबेल्ट sitap=सिटअप skaaidaaibhing=स्काइडाइभिङ skaarph=स्कार्फ skart=स्कर्ट skee=स्की skel=स्केल sketabord=स्केटबोर्ड sketabording=स्केटबोर्डिङ sketing=स्केटिङ skiing=स्किइङ skor=स्कोर
skrin=स्क्रिन skript=स्क्रिप्ट skru=स्क्रु skrudraaibhar=स्क्रुड्राइभर skruharoo=स्क्रुहरू skul=स्कुल skwaas=स्क्वास skwaat=स्क्वाट skwid=स्क्विड skyaalap=स्क्यालप skyaanar=स्क्यानर slaaid=स्लाइड
slobhaakiyaa=स्लोभाकिया sloth=स्लोथ smaartaphon=स्मार्टफोन smaartawaach=स्मार्टवाच smudee=स्मुदी snaatak=स्नातक snarkaling=स्नर्कलिङ snikars=स्निकर्स snobord=स्नोबोर्ड snobording=स्नोबोर्डिङ snosut=स्नोसुट snrakshan=संरक्षण
snwaad=संवाद snwedanasheel=संवेदनशील sochnu=सोच्नु sodaa=सोडा sohr=सोह्र sokh=सोख somabaar=सोमबार sophaa=सोफा sorabe=सोरबे spaa=स्पा spanj=स्पन्ज spashtawaktaa=स्पष्टवक्ता
spegetee=स्पेगेटी spen=स्पेन spenis=स्पेनिस spredasit=स्प्रेडसिट springkalar=स्प्रिङ्कलर spyaachulaa=स्प्याचुला spyaam=स्प्याम staailaharoo=स्टाइलहरू staailist=स्टाइलिस्ट staaph=स्टाफ staaraphis=स्टारफिस staaraphrut=स्टारफ्रुट
stabdh=स्तब्ध staking=स्टकिङ stant=स्टन्ट stapawaach=स्टपवाच stediyam=स्टेडियम stepalar=स्टेपलर stering=स्टेरिङ stesan=स्टेसन stesanaree=स्टेसनरी stethoskop=स्टेथोस्कोप sthaaneey=स्थानीय sthaayee=स्थायी
stich=स्टिच straaikar=स्ट्राइकर straberee=स्ट्रबेरी striming=स्ट्रिमिङ strolar=स्ट्रोलर sudhaarnu=सुधार्नु suee=सुई sugaa=सुगा suhaaunu=सुहाउनु sukhad=सुखद sukkhaa=सुक्खा sunaai=सुनाइ
sund=सुँड sundar=सुन्दर sunghnu=सुँघ्नु sungur=सुँगुर sunnieko=सुन्निएको sunnu=सुन्नु suntalaa=सुन्तला sup=सुप suparamaarket=सुपरमार्केट suparaphud=सुपरफुड surakshaakarmee=सुरक्षाकर्मी surakshit=सुरक्षित
suruchipoorn=सुरुचिपूर्ण sushee=सुशी suswaasthy=सुस्वास्थ्य sut=सुट sutakes=सुटकेस sutee=सुती suwidhaajanak=सुविधाजनक swaadisht=स्वादिष्ट swaarthee=स्वार्थी swasth=स्वस्थ swatantr=स्वतन्त्र swaynsewak=स्वयंसेवक
swetar=स्वेटर swimasut=स्विमसुट syaaksophon=स्याक्सोफोन syaal=स्याल syaampu=स्याम्पु syaandal=स्यान्डल syaandawich=स्यान्डविच syaau=स्याउ taachhnu=ताछ्नु taadhaa=टाढा taaee=टाई taaits=टाइट्स
taajaa=ताजा taal=ताल taalaa=ताला taalchaa=ताल्चा taalee=ताली taalukhuile=तालुखुइले taank=टाँक taannu=तान्नु taapakram=तापक्रम taapir=टापिर taapu=टापु taaraa=तारा
taarnu=तार्नु taas=तास taato=तातो taauko=टाउको taayar=टायर tairinu=तैरिनु talab=तलब tamaatar=टमाटर tanaaw=तनाव tandurustee=तन्दुरुस्ती tanggrinu=तङ्ग्रिनु tansilaaitis=टन्सिलाइटिस
taraaju=तराजु tarakaaree=तरकारी tarakaareeharoo=तरकारीहरू taral=तरल tarchalaait=टर्चलाइट tarkee=टर्की tarkis=टर्किस tarraaunu=टर्राउनु taskaree=तस्करी tataaunu=तताउनु tathy=तथ्य taul=तौल
tauliyaa=तौलिया tebal=टेबल teen=तीन teer=तीर tees=तीस teeto=तीतो tehr=तेह्र tekaaut=टेकआउट tenis=टेनिस tent=टेन्ट tereriyam=टेरेरियम tesro=तेस्रो
testatyubaharoo=टेस्टट्युबहरू thaailyaand=थाइल्यान्ड thaakeko=थाकेको thaal=थाल thaaun=ठाउँ thagee=ठगी thaili=थैली thakaai=थकाइ thakaaune=थकाउने thapnu=थप्नु thar=थर tharmas=थर्मस
tharmomitar=थर्मोमिटर theek=ठीक thegaanaa=ठेगाना theki=ठेकी thesis=थेसिस theulaa=ठेउला thietar=थिएटर thoolo=ठूलो thople=थोप्ले thorai=थोरै thos=ठोस thrilar=थ्रिलर
thulo=ठूलो tibhee=टिभी tighraa=तिघ्रा tikat=टिकट tim=टिम timawark=टिमवर्क timlyaahaa=तिम्ल्याहा tipot=टिपोट tips=टिप्स tisart=टिसर्ट todaphod=तोडफोड tokaai=टोकाइ
tokaree=टोकरी tokari=टोकरी toknu=टोक्नु tol=टोल topee=टोपी tophu=टोफु topi=टोपी tornedo=टोर्नेडो tost=टोस्ट tostar=टोस्टर traam=ट्राम traaphik=ट्राफिक
trak=ट्रक tralee=ट्रली trambon=ट्रम्बोन trampet=ट्रम्पेट trasit=त्रसित tredamil=ट्रेडमिल treharoo=ट्रेहरू tren=ट्रेन trikon=त्रिकोण trishul=त्रिशुल tryaak=ट्र्याक tryaas=ट्र्यास
tukaan=टुकान tulabaks=टुलबक्स tulasee=तुलसी tur=टुर tusaaro=तुसारो tuthabras=टुथब्रस tuthapest=टुथपेस्ट tuwaanlo=तुवाँलो twaailet=ट्वाइलेट tyaablet=ट्याब्लेट tyaaksee=ट्याक्सी tyaambarin=ट्याम्बरिन
tyahaan=त्यहाँ ubhinu=उभिनु uchaai=उचाइ uchaalnu=उचाल्नु uchchaaran=उच्चारण uchchastareey=उच्चस्तरीय udaan=उडान udaar=उदार udaas=उदास udnu=उड्नु udyog=उद्योग udyogaharoo=उद्योगहरू
ukaalo=उकालो ukhu=उखु ullekhaneey=उल्लेखनीय ullu=उल्लु umaalnu=उमाल्नु umer=उमेर unnaais=उन्नाइस upachaar=उपचार upakaran=उपकरण upalabdhataa=उपलब्धता upanagar=उपनगर upanyaas=उपन्यास
upatyakaa=उपत्यका upayogee=उपयोगी uphranu=उफ्रनु uthnu=उठ्नु utkrisht=उत्कृष्ट utpatyaang=उत्पट्याङ utsaahee=उत्साही utsaahit=उत्साहित uttam=उत्तम uttar=उत्तर uttarapashchim=उत्तरपश्चिम uttarapoorw=उत्तरपूर्व
waachaa=वाचा waain=वाइन waaiphaai=वाइफाइ waalaras=वालरस waalet=वालेट waastukalaa=वास्तुकला waataawaran=वातावरण waijnyaanik=वैज्ञानिक wakil=वकिल wan=वन wansee=वन्सी warkashap=वर्कशप
warsha=वर्ष warshaa=वर्षा warshaawan=वर्षावन wayaskaharoo=वयस्कहरू webasaait=वेबसाइट wetar=वेटर wibhaag=विभाग wibhaagaharoo=विभागहरू wichaaraharoo=विचारहरू wichaarasheel=विचारशील widesh=विदेश widhaa=विधा
widyaarthee=विद्यार्थी wijnyaan=विज्ञान wijnyaapan=विज्ञापन wijnyaapanaharoo=विज्ञापनहरू wikend=विकेन्ड winaash=विनाश winaashakaaree=विनाशकारी wish=विष wishay=विषय wishaya=विषय wishesh=विशेष wishwaas=विश्वास
wishwaasaharoo=विश्वासहरू wishwawidyaalay=विश्वविद्यालय witt=वित्त wriddh=वृद्ध wyaakaran=व्याकरण wyaawahaarik=व्यावहारिक wyaawasaayik=व्यावसायिक wyaayaam=व्यायाम wyanggy=व्यङ्ग्य wyawasaay=व्यवसाय wyawasaayee=व्यवसायी wyawasthit=व्यवस्थित
yaataayaat=यातायात yaatraa=यात्रा yaatruharoo=यात्रुहरू yahaan=यहाँ yo=यो yog=योग yogyataa=योग्यता yueee=युएई yujaranem=युजरनेम yunipharm=युनिफर्म yuwak=युवक
`;
const courseSpellings = new Map();
for (const row of COURSE_ROWS.trim().split(/\s+/)) {
    const i = row.indexOf('=');
    courseSpellings.set(row.slice(0, i), row.slice(i + 1));
}
const explicitKeys = { Ta: 'ट', Tha: 'ठ', Da: 'ड', Dha: 'ढ', Na: 'ण', Sha: 'ष', aM: 'अं', aH: 'अः' };
const suffixBases = new Set('ghar gaun gaaun shahar sahar desh nepal nepali nepaali japan japaan kyoto kathmandu pokhara thau thaau aama ama buwa buba bhai bahini didi dai saathi sathi mitra shikshak bidyarthi vidyarthi bidyalaya vidyalaya school skul kitab kitaab kapi kaapi kalam kagaj katha bhaashaa bhasha bhasa kura kaam pariwar parivar samaj samaya bihana din barsa barsha mahina anubhav'.split(' '));
const caseEndings = [['harusanga', 'हरूसँग'], ['harulai', 'हरूलाई'], ['haruma', 'हरूमा'], ['harule', 'हरूले'], ['haruko', 'हरूको'], ['sangai', 'सँगै'], ['sanga', 'सँग'], ['haru', 'हरू'], ['baata', 'बाट'], ['bata', 'बाट'], ['laai', 'लाई'], ['lai', 'लाई'], ['maa', 'मा'], ['ma', 'मा'], ['ko', 'को'], ['le', 'ले']];
const markKeys = { '~': 'ँ', 'ṃ': 'ं', 'ṁ': 'ं', 'ḥ': 'ः' };
function phoneticToken(src) {
    const exact = explicitKeys[src];
    if (typeof exact === 'string')
        return exact;
    // Folding only inside the word to be converted: surrounding Unicode is never normalized.
    let s = src.normalize('NFD').replace(/\u0303/gu, '~').normalize('NFC').toLowerCase();
    // Normalized ā̃ = ā + combining tilde, while ã decomposes to a + tilde.
    // Use ṅ/ñ, not accent stripping, to preserve nasal consonant distinctions.
    s = s.replace(/n~/gu, 'ñ');
    const explicitIAST = /[āīūṛṝḷṅñṭḍṇśṣṃṁḥ]/u.test(s);
    let out = '', pending = false;
    for (let i = 0; i < s.length;) {
        const v = VOWEL_KEYS.find(([k]) => s.startsWith(k, i));
        if (v) {
            out += pending ? v[2] : v[1];
            pending = false;
            i += v[0].length;
            continue;
        }
        if (markKeys[s[i]]) {
            if (!out)
                return src;
            out += markKeys[s[i]];
            pending = false;
            i++;
            continue;
        }
        const c = explicitIAST && s.startsWith('ch', i) ? ['ch', 'छ'] : CONSONANT_KEYS.find(([k]) => s.startsWith(k, i));
        if (!c)
            return src; // An unknown accented letter is not silently stripped.
        out += (pending ? '्' : '') + c[1];
        pending = true;
        i += c[0].length;
    }
    return out;
}
export function romanTokenToNepali(token) {
    if (!token)
        return '';
    if (Object.hasOwn(explicitKeys, token))
        return explicitKeys[token];
    const key = readKey(token);
    // Respect an explicit long vowel / retroflex / nasal written by the learner.
    if (Object.hasOwn(COMMON, key))
        return COMMON[key];
    if (Object.hasOwn(NAME_DICT, key))
        return NAME_DICT[key];
    const lexical = courseSpellings.get(key);
    if (lexical)
        return lexical;
    // Productive endings, but only on an explicit noun list. Do not strip arbitrary strings
    // that merely happen to end in 'ma' or 'ko'; an exact known spelling wins.
    for (const [ending, signs] of caseEndings)
        if (key.endsWith(ending)) {
            const stem = key.slice(0, -ending.length);
            if (suffixBases.has(stem))
                return romanTokenToNepali(stem) + signs;
        }
    if (/^[A-Z]{2,}$/u.test(token))
        return token; // Unrecognized acronym, not a name to guess.
    return phoneticToken(token);
}
const neDigits = '०१२३४५६७८९';
// Ordered alternation: keep URLs, email, filenames, code, decimals/versions,
// abbreviations and ellipses literal *before* inspecting their internal words.
const chunks = /`[^`\r\n]*`|(?:[a-z][a-z0-9+.-]*:\/\/|www\.)[^\s<>]+|[\w.!#$%&'*+/=?^_`{|}~-]+@[\w.-]+\.[a-z]{2,}|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[\/?#][^\s<>]*)?|v\d+(?:\.\d+)+|(?:[a-z]\.){2,}|(?:mr|mrs|ms|dr|prof|sr|jr|vs|etc)\.|[@#][\p{Script=Latin}\d_]+|\.\p{Nd}+|\p{Nd}+(?:[.,:/-]\p{Nd}+)+|\.{2,}|\|\||\||\.|[\p{Script=Latin}\u0300-\u036f]+(?:~[\p{Script=Latin}\u0300-\u036f]*)?|[0-9]+/giu;
const latinToken = /^[\p{Script=Latin}\u0300-\u036f~]+$/u;
export function romanToNepaliText(value) {
    return value.replace(chunks, (part, index) => {
        if (part === '.' || part === '|')
            return '।';
        if (part === '||')
            return '॥';
        if (/^[0-9]+$/u.test(part))
            return Array.from(part, d => neDigits[d.charCodeAt(0) - 48]).join('');
        if (latinToken.test(part)) {
            // A postposition attached directly to native script is not the separate pronoun म.
            if (index > 0 && /[\u0900-\u0963]/u.test(value[index - 1])) {
                const suffix = { ma: 'मा', maa: 'मा', lai: 'लाई', le: 'ले', ko: 'को', ka: 'का', ki: 'की', bata: 'बाट', haru: 'हरू' };
                const key = readKey(part);
                if (Object.hasOwn(suffix, key))
                    return suffix[key];
            }
            return romanTokenToNepali(part);
        }
        return part;
    });
}
// Existing name/word workspace keeps its original spelling and whitespace behavior.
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
    if (!word)
        return '';
    // Already Devanagari? Keep as-is
    if (/[\u0900-\u097F]/.test(word))
        return word;
    const lower = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!lower)
        return word;
    if (Object.hasOwn(NAME_DICT, lower))
        return NAME_DICT[lower];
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
                }
                else {
                    out += cDev + vMat;
                }
                i += vPat.length;
            }
            else if (i < lower.length) {
                // Consonant cluster: add halant (or anusvara for n before consonant)
                if (cPat === 'n' && /[kgcjtdpb]/.test(lower[i])) {
                    out += 'ं';
                }
                else {
                    out += cDev + '्';
                }
            }
            else {
                // Word-final consonant (e.g. 'ram' -> 'राम', no halant needed in Nepali)
                out += cDev;
            }
        }
        else {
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
            }
            else {
                i++;
            }
        }
    }
    return out;
}
export function transliterateText(input) {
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
export function romanizeAkshara(ak) {
    if ((/^[अआइईउऊऋएऐओऔ](?:[ंः])?$/.test(ak)) && DEV_TO_ROM[ak])
        return DEV_TO_ROM[ak];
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
        }
        else {
            res += DEV_TO_ROM[c] || c;
            // If followed by another consonant without halant, implicit a
            if (i + 1 < chars.length && chars[i + 1] !== '्' && !/[\u093E-\u094C\u0901-\u0903]/.test(chars[i + 1])) {
                res += 'a';
            }
        }
    }
    if (!hasMatra && !ak.endsWith('्') && !(/^[अआइईउऊऋएऐओऔ](?:[ंः])?$/.test(ak)))
        res += 'a';
    return res;
}
// ---------- Interactive Smooth Drawing Canvas ----------

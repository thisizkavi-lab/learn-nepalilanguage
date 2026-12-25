const shelf = (pairs, ...outline) => ({
    phrases: pairs.map(([ne, en]) => ({ ne, en })), outline
});
export const promptSupport = {
    1: shelf([
        ['मेरो स्वभाव', 'my personality'], ['मेरो बलियो पक्ष', 'one of my strengths'],
        ['अरूको नजरमा', 'in other people’s eyes'], ['मेरो लागि', 'for me'],
        ['आफ्नै अनुभवबाट', 'from my own experience'], ['पहिलेभन्दा अहिले', 'now, compared with before'],
        ['मलाई गर्व लाग्ने कुरा', 'something I feel proud of'], ['चिन्ता लाग्छ', 'I feel worried'],
        ['अझै सिक्दै छु', 'I’m still learning'], ['आफैँलाई सोध्दा', 'when I ask myself'],
        ['यो वर्ष', 'this year']
    ], 'Which part of yourself do you want to write about?', 'When did you notice it in your own life?', 'What would you like someone to understand about you?'),
    2: shelf([
        ['बिहान उठ्नेबित्तिकै', 'as soon as I get up'], ['प्रायः', 'usually'],
        ['फुर्सद मिल्दा', 'when I have some free time'], ['बिदाको दिन', 'on a day off'],
        ['बेलुकातिर', 'toward evening'], ['एक्लै हुँदा', 'when I’m alone'],
        ['साथीहरूसँग', 'with friends'], ['रमाइलो लाग्छ', 'I enjoy it'],
        ['बानी परेको छ', 'I’m used to it'], ['मन हलुका हुन्छ', 'I feel lighter'],
        ['समय मिलाएर', 'by making time for it']
    ], 'Pick one part of an ordinary day, or one thing you enjoy.', 'What do you actually do? Give one small detail.', 'Why does it suit you, or what would you change?'),
    3: shelf([
        ['नजिकको साथी', 'a close friend'], ['घरका मान्छे', 'the people in my family'],
        ['हामीबीच', 'between us'], ['सानैदेखि', 'since childhood'],
        ['मनको कुरा', 'what’s on my mind'], ['भरोसा गर्न सक्ने', 'someone I can trust'],
        ['कुरा सुनिदिनु', 'to hear someone out'], ['साथ दिनु', 'to stand by someone'],
        ['मन दुख्नु', 'to feel hurt'], ['अप्ठ्यारो परेको बेला', 'in a difficult moment'],
        ['त्यही बेला थाहा पाएँ', 'that was when I realized']
    ], 'Who is involved, and what is your connection?', 'What did one of you say or do?', 'What did that moment show you about the relationship?'),
    4: shelf([
        ['त्यो दिन', 'that day'], ['त्यति बेला', 'at the time'],
        ['मलाई अझै याद छ', 'I still remember'], ['पहिलो पटक', 'for the first time'],
        ['बाल्यकालको सम्झना', 'a childhood memory'], ['सोचेको जस्तो भएन', 'it didn’t turn out as I expected'],
        ['एकछिन त', 'for a moment'], ['त्यसपछि', 'after that'],
        ['हार नमानी', 'without giving up'], ['अहिले फर्केर हेर्दा', 'looking back now'],
        ['त्यो बेलादेखि', 'ever since then']
    ], 'Choose just one moment. Where were you?', 'What happened, or what detail comes back to you first?', 'How do you see it now?'),
    5: shelf([
        ['मेरो टोल', 'my neighborhood'], ['घरनजिकै', 'close to home'],
        ['बाटोको छेउमा', 'by the side of the road'], ['हिँडेर पुग्न सकिने', 'within walking distance'],
        ['पहिलोपल्ट पुग्दा', 'when I first arrived'], ['वरिपरि', 'all around'],
        ['भीडभाड', 'crowds and bustle'], ['चहलपहल', 'the hum of activity'],
        ['चलनचल्ती', 'local customs and ways'], ['घरजस्तै लाग्छ', 'it feels like home'],
        ['फेरि जान मन लाग्छ', 'I’d like to go back']
    ], 'Where are you taking the reader?', 'What would they notice there that they might miss on a map?', 'What draws you to the place, or makes you feel out of place?'),
    6: shelf([
        ['बाल्यकालदेखि', 'since childhood'], ['स्वाद', 'taste'],
        ['बास्ना', 'aroma'], ['पिरो', 'spicy hot'], ['अमिलो', 'sour'],
        ['कुरकुरे', 'crunchy'], ['मन पर्ने परिकार', 'a favorite dish'],
        ['सामग्री', 'ingredients'], ['सानो आँचमा', 'over low heat'],
        ['पाकेपछि', 'once it is cooked'], ['सँगै बसेर खानु', 'to sit down and eat together']
    ], 'Name the food or drink. When do you have it?', 'Describe something the reader could taste, smell or see.', 'What makes you choose it, or avoid it?'),
    7: shelf([
        ['आजकल', 'these days'], ['मनस्थिति', 'state of mind'],
        ['खुसी लाग्छ', 'I feel happy'], ['मन भारी हुन्छ', 'I feel weighed down'],
        ['मन ढुक्क हुन्छ', 'I feel reassured'], ['छटपटी', 'restlessness'],
        ['निद्रा नपर्दा', 'when I can’t fall asleep'], ['एकछिन विश्राम', 'a short rest'],
        ['मनको कुरा खोल्दा', 'when I open up'], ['बिस्तारै', 'little by little'],
        ['मलाई सजिलो हुन्छ', 'it gets easier for me']
    ], 'Name a feeling, habit or moment you want to explore.', 'How do you notice it in your body or your day?', 'If something helps or makes it harder, what is it?'),
    8: shelf([
        ['मेरो जिम्मेवारी', 'my responsibility'], ['कामको सिलसिलामा', 'in the course of my work'],
        ['सिक्दै जाँदा', 'as I keep learning'], ['अनुभव बटुल्नु', 'to gain experience'],
        ['गाह्रो लाग्ने पक्ष', 'the part I find difficult'], ['कमाइ', 'earnings'],
        ['घरखर्च', 'household expenses'], ['बचत', 'savings'],
        ['खर्च छुट्याउनु', 'to set money aside for an expense'], ['अर्को कदम', 'the next step'],
        ['अवसर पाएँ भने', 'if I get the chance']
    ], 'What are you doing now, or hoping to do?', 'Describe one actual choice, task or constraint.', 'What would a useful next step look like for you?'),
    9: shelf([
        ['मुख्य पात्र', 'main character'], ['कथावस्तु', 'plot'],
        ['एउटा दृश्य', 'one scene'], ['गीतको भाका', 'the tune of a song'],
        ['मेरो ध्यान तान्यो', 'it caught my attention'], ['बारम्बार सुन्न मन लाग्छ', 'I want to listen to it again and again'],
        ['अन्त्यसम्म', 'until the end'], ['अपेक्षा गरेभन्दा', 'compared with what I expected'],
        ['मनमा बस्यो', 'it stayed with me'], ['छुटेको पक्ष', 'an aspect that was left out'],
        ['अर्को नजरले हेर्नु', 'to see it from a different angle']
    ], 'What work, idea or trend are you talking about?', 'Pick one detail that illustrates your reaction.', 'What did it change for you, or who might see it differently?'),
    10: shelf([
        ['मेरो विचारमा', 'in my view'], ['मुख्य सवाल', 'the main question'],
        ['यसको असर', 'the effect of this'], ['विशेष गरी', 'particularly'],
        ['उदाहरणका लागि', 'for example'], ['एकातिर', 'on one hand'],
        ['अर्कोतिर', 'on the other hand'], ['सबैको अनुभव एउटै हुँदैन', 'not everyone has the same experience'],
        ['यसको एउटा सीमा', 'one limitation of this'], ['स्थानीय तहमा', 'at the local level'],
        ['यसका लागि', 'for this purpose']
    ], 'What exactly is the issue, and where do you stand?', 'Who would be affected? Give an example.', 'What is one limitation, counterpoint or practical next step?'),
    11: shelf([
        ['मन मिल्नु', 'to get along well'], ['आपसी विश्वास', 'mutual trust'],
        ['एकअर्कालाई बुझ्नु', 'to understand each other'], ['आफ्नो रोजाइ', 'one’s own choice'],
        ['मन पर्नु', 'to like someone'], ['सहज महसुस गर्नु', 'to feel comfortable'],
        ['खुलेर कुरा गर्नु', 'to speak openly'], ['दुवैको सहमति', 'agreement from both people'],
        ['आफ्नो सीमा', 'one’s personal boundary'], ['दूरीमा हुँदा', 'when apart'],
        ['परिस्थितिअनुसार', 'depending on the situation']
    ], 'What matters to you in this situation?', 'Imagine one concrete moment that shows why.', 'What might the other person want, or what boundary would matter?'),
    12: shelf([
        ['प्रिय', 'Dear (personal)'], ['आदरणीय', 'Dear / respected (formal)'],
        ['धेरै समयपछि', 'after a long time'], ['तिम्रो सम्झना आयो', 'I thought of you (familiar)'],
        ['तपाईंको सहयोगका लागि', 'for your help (respectful)'], ['एउटा कुरा सोध्न', 'to ask about something'],
        ['यस विषयमा', 'regarding this matter'], ['अनुरोध गर्न चाहन्छु', 'I would like to request'],
        ['माफी चाहन्छु', 'I apologize'], ['जवाफको पर्खाइमा', 'looking forward to a reply'],
        ['धन्यवादसहित', 'with thanks'], ['धेरै माया', 'lots of love (personal)']
    ], 'Who will read the letter? Choose a familiar or a formal greeting.', 'Why are you writing? Add the one detail the reader needs.', 'Would a request, a thank-you or a personal wish be the right ending?'),
    13: shelf([
        ['त्यस दिन बिहान', 'that morning'], ['एक्कासि', 'all of a sudden'],
        ['त्यत्तिकैमा', 'just then'], ['झल्याँस्स भएर', 'with a start'],
        ['फर्केर हेर्दा', 'when I turned to look'], ['सुइँकोसम्म पाएन', 'didn’t get even a hint of it'],
        ['मनमनै', 'to oneself'], ['कसैले नदेख्ने गरी', 'without anyone seeing'],
        ['एकछिनपछि', 'a moment later'], ['सोचेभन्दा फरक', 'different from what was expected'],
        ['बल्ल थाहा भयो', 'only then did it become clear']
    ], 'Whose eyes are we seeing through, and what do they want?', 'What changes the situation? Show their next move.', 'Which detail or decision do you want the reader to leave with?'),
    14: shelf([
        ['हत्केलामा अट्ने', 'small enough to fit in the palm'], ['बाहिरबाट हेर्दा', 'seen from the outside'],
        ['किनारमा', 'along the edge'], ['बीच भागमा', 'in the middle'],
        ['छुँदा', 'to the touch'], ['खस्रो', 'rough'], ['चिल्लो', 'smooth or glossy'],
        ['खुइलिएको', 'worn or faded'], ['साना धर्सा', 'fine lines'],
        ['उज्यालोमा हेर्दा', 'when seen in the light'], ['चलाउँदा', 'when you use it']
    ], 'What object is in front of you? Describe its size or shape.', 'Look closely or touch it. What would be hard to guess?', 'How is it used, and what signs of use can you see?')
};
// Some prompts within a shelf call for a different voice or vocabulary. Add
// specific phrases first, then deliberately reuse a few relevant category cues.
export const promptOverrides = {};
function focus(ids, cat, newPairs, keep, ...outline) {
    const entries = promptSupport[cat].phrases;
    const extra = shelf(newPairs, ...outline);
    const phrases = [...extra.phrases, ...keep.map(i => entries[i])];
    const support = { phrases, outline: outline.length ? outline : promptSupport[cat].outline };
    for (const id of ids)
        promptOverrides[id] = support;
}
focus([1], 1, [
    ['मेरो नाम', 'my name'], ['म हुर्केको ठाउँ', 'the place where I grew up'],
    ['यतिखेर', 'at the moment'], ['फुर्सदमा', 'in my free time'],
    ['मलाई मन पर्ने', 'what I like'], ['मेरो रुचि', 'my interest']
], [0, 3, 8], 'What would you like a new acquaintance to call you?', 'What fills your days?', 'Name one interest they could ask you about.');
focus([5], 1, [
    ['ऐनामा हेर्दा', 'when I look in the mirror'], ['अनुहारको भाव', 'facial expression'],
    ['आँखाको चमक', 'the sparkle in the eyes'], ['मुस्कान', 'a smile'], ['निधारमा', 'on the forehead']
], [2, 5, 7], 'What do you actually see?', 'Which small detail gives you that impression?', 'What feeling does it suggest to you?');
focus([13], 1, [
    ['व्यक्तिगत कुरा', 'a personal matter'], ['आफ्नै मनमा', 'in my own thoughts'],
    ['बताउन मन लागेमा', 'if I feel like telling someone'], ['विश्वास लागेको मान्छे', 'someone I trust'],
    ['आफूलाई सहज लाग्दा', 'when it feels comfortable to me']
], [2, 3, 9], 'You can write about privacy itself without sharing a secret.', 'What makes something feel private to you?', 'When, if ever, would you choose to share it?');
focus([31, 32, 33], 2, [
    ['घाम लागेको बेला', 'when it is sunny'], ['बादल लागेको', 'cloudy'], ['सिमसिम पानी', 'a light drizzle'],
    ['चिसो हावा', 'a cool breeze'], ['दिन ढल्दै जाँदा', 'as the day draws to a close']
], [4, 7, 9], 'Which time or weather are you describing?', 'What does it look or feel like?', 'How does it change your plans or mood?');
focus([34, 35], 2, [
    ['रङ', 'color'], ['मलाई सुहाउँछ', 'it suits me'], ['हल्का रङ', 'a light shade'],
    ['गाढा रङ', 'a deep shade'], ['विशेष अवसरमा', 'on a special occasion'], ['मन पर्ने पहिरन', 'a favorite outfit']
], [1, 3, 7]);
focus([36], 2, [
    ['घरपालुवा जनावर', 'a pet or domestic animal'], ['फुर्तिलो', 'quick and lively'], ['शान्त स्वभावको', 'gentle by nature'],
    ['हेरचाह गर्नु', 'to look after'], ['नजिक आउँदा', 'when it comes near']
], [1, 5, 7]);
focus([39, 40, 41], 2, [
    ['दैनिक प्रयोग', 'daily use'], ['चलाउन सजिलो', 'easy to use'], ['समय बचाउँछ', 'it saves time'],
    ['ध्यान भङ्ग हुन्छ', 'I get distracted'], ['सूचना खोज्न', 'to look up information']
], [0, 1, 8]);
focus([43], 2, [
    ['सपनामा', 'in the dream'], ['ब्युँझिएपछि', 'after I woke up'], ['धमिलो सम्झना', 'a hazy memory'],
    ['उस्तै सपना', 'a similar dream'], ['सपनाभरि', 'throughout the dream'], ['अचम्म लाग्यो', 'it felt strange']
], [4, 5, 9], 'What part of the dream is still clear?', 'What did you notice or feel?', 'Does it remind you of anything when you are awake?');
focus([44], 2, [
    ['भविष्यमा', 'in the future'], ['बस्न मन लागेको ठाउँ', 'a place I would like to live'],
    ['आफ्नै रोजाइको काम', 'work of my own choosing'], ['समय दिन सकूँ', 'so I can give time'],
    ['मेरो चाहना', 'my wish'], ['यदि सम्भव भयो भने', 'if it becomes possible']
], [2, 7, 10], 'Picture an ordinary day in the future you imagine.', 'What would be different from today?', 'Which detail matters most to you?');
focus([83], 4, [
    ['चिनेको बास्ना', 'a familiar smell'], ['त्यो आवाज सुन्दा', 'on hearing that sound'],
    ['जिब्रोमा बसेको स्वाद', 'a taste that lingers'], ['हातले छुँदा', 'when I touch it'],
    ['झल्झली सम्झन्छु', 'I can picture it vividly']
], [1, 2, 9]);
focus([85, 86, 87, 88], 4, [
    ['आफ्ना मान्छे', 'those close to me'], ['भन्न बाँकी', 'still left to say'], ['अहिले बुझेको कुरा', 'what I understand now'],
    ['मनमा रहिरहोस्', 'may it stay in memory'], ['समय हुँदा', 'while there is time']
], [1, 2, 9], 'Who are you imagining speaking to?', 'What would you want them to know?', 'Which ordinary moment shows why it matters?');
focus([103], 6, [
    ['सुरुमा', 'to begin'], ['स-साना टुक्रा पार्नु', 'to cut into small pieces'],
    ['तताउनु', 'to heat up'], ['हल्का भुट्नु', 'to sauté lightly'], ['बिस्तारै चलाउँदै', 'stirring gently'],
    ['स्वादअनुसार', 'to taste']
], [7, 8, 9], 'What are you making, and what ingredients do you need?', 'What do you do first and next?', 'How can you tell it is ready?');
focus([123], 7, [
    ['आफ्नै आवाज', 'my own voice'], ['फेरि सुन्दा', 'when I listen again'], ['बोल्ने गति', 'speaking pace'],
    ['एकछिन रोकिएँ', 'I paused for a moment'], ['प्रस्ट सुनियो', 'it sounded clear'], ['अर्को पटक', 'next time']
], [9, 10], 'What did you hear when you listened again?', 'Choose one point where your voice changed.', 'Is there anything you would like to try next time?');
focus([127], 8, [
    ['मातृभाषा', 'first language'], ['नयाँ शब्द', 'a new word'], ['उच्चारण', 'pronunciation'],
    ['कुरा बुझ्न', 'to understand what someone says'], ['बोल्ने मौका', 'a chance to speak'],
    ['गल्तीबाट सिक्नु', 'to learn from mistakes']
], [2, 4, 9]);
focus([128, 129, 130, 131, 132], 8, [
    ['महिनाको खर्च', 'monthly expenses'], ['घरभाडा', 'rent'], ['दैनिक खर्च', 'everyday expenses'],
    ['आपत् पर्दा', 'in an emergency'], ['कारण के भने', 'the reason is']
], [5, 6, 7, 8], 'Which money decision or cost is on your mind?', 'Give an example, real or imagined; no private figures are needed.', 'What would you prioritize, and why?');
focus([137, 141, 142], 9, [
    ['गीतको बोल', 'song lyrics'], ['लय', 'rhythm'], ['प्रत्यक्ष सुन्न', 'to hear it live'],
    ['गुनगुनाउनु', 'to hum or sing softly'], ['सम्झना दिलाउँछ', 'it brings back memories']
], [3, 5, 8]);
focus([149], 9, [
    ['मन पर्ने विषय', 'a favorite subject'], ['कक्षामा', 'in class'], ['आफैँ गरेर हेर्दा', 'when I tried it myself'],
    ['बल्ल बुझेँ', 'only then did I understand'], ['जिज्ञासा बढ्यो', 'my curiosity grew']
], [4, 8, 10], 'Name the subject.', 'Describe a lesson, question or teacher that drew you in.', 'What would you still like to learn?');
focus([150], 9, [
    ['आफ्नै शब्दमा', 'in my own words'], ['मुख्य कुरा', 'the main point'], ['लेखकका अनुसार', 'according to the author'],
    ['एउटा उदाहरण', 'one example'], ['पढिसकेपछि', 'after reading it']
], [4, 8, 9], 'In one sentence, what was it about?', 'Which detail best supports your summary?', 'What did you think of it?');
focus([151], 10, [
    ['जलवायु परिवर्तन', 'climate change'], ['खडेरी', 'drought'], ['बाढी', 'flooding'],
    ['जोखिममा परेका समुदाय', 'communities at risk'], ['दीर्घकालीन उपाय', 'a long-term measure']
], [0, 2, 4, 9]);
focus([152, 154], 10, [
    ['सूचनामा पहुँच', 'access to information'], ['गोपनीयता', 'privacy'], ['भ्रामक सूचना', 'misleading information'],
    ['प्रविधिको प्रयोग', 'use of technology'], ['जनमत', 'public opinion']
], [0, 2, 4, 6]);
focus([153], 10, [
    ['मतदान', 'voting'], ['मतदाता', 'a voter'], ['जनप्रतिनिधि', 'an elected representative'],
    ['आफ्नो मत', 'one’s vote or view'], ['मत दिनु', 'to cast a vote']
], [0, 2, 4, 7]);
focus([155], 10, [
    ['कानुनी मान्यता', 'legal recognition'], ['नियमन', 'regulation'], ['प्रतिबन्ध', 'a ban'],
    ['जनस्वास्थ्य', 'public health'], ['सम्भावित असर', 'a possible effect']
], [0, 4, 5, 6]);
focus([156], 10, [
    ['मानसिक स्वास्थ्य', 'mental health'], ['सहयोग माग्न', 'to ask for support'], ['भेदभाव', 'discrimination'],
    ['सुरक्षित वातावरण', 'a safe environment'], ['सेवामा पहुँच', 'access to services']
], [0, 2, 7, 9]);
focus([157], 10, [
    ['लैङ्गिक समानता', 'gender equality'], ['समान अवसर', 'equal opportunity'], ['असमान व्यवहार', 'unequal treatment'],
    ['निर्णयमा सहभागिता', 'participation in decisions'], ['परिवर्तन देखिएको ठाउँ', 'where change is visible']
], [0, 2, 4, 7]);
focus([177, 179, 182, 187], 12, [
    ['सञ्चै छौ?', 'How are you? (familiar)'], ['यताको खबर', 'news from my end'],
    ['हामीले सँगै बिताएको समय', 'the time we spent together'], ['तिम्रो खबर पनि लेख', 'write back with your news'],
    ['फेरि भेटौँला', 'let’s meet again']
], [0, 2, 3, 11]);
focus([178, 184], 12, [
    ['आजको म', 'the person I am today'], ['त्यो बेलाको म', 'the person I was then'],
    ['याद रहोस्', 'may this stay with you'], ['आफैँलाई', 'to myself'],
    ['सधैँ सम्झनुपर्ने कुरा', 'something worth remembering']
], [0, 2, 9], 'Which version of yourself are you writing to?', 'What question, memory or piece of advice belongs in this letter?', 'What would you like to wish yourself?');
focus([181, 183, 191], 12, [
    ['हौसला दिनुभएकोमा', 'for encouraging me (respectful)'], ['सिक्न पाएँ', 'I got to learn'],
    ['तपाईंले दिनुभएको समय', 'the time you gave me (respectful)'], ['मेरो लागि ठूलो कुरा थियो', 'it meant a lot to me'],
    ['कृतज्ञ छु', 'I am grateful']
], [1, 4, 10], 'How would you normally address this person?', 'What exactly did they do, and what difference did it make?', 'How would you thank them in your own voice?');
focus([186], 12, [
    ['गलतफहमी', 'a misunderstanding'], ['मेरो गल्ती', 'my mistake'], ['तिम्रो चित्त दुखेकोमा', 'for hurting your feelings (familiar)'],
    ['मैले भन्न खोजेको कुरा', 'what I meant to say'], ['तिम्रो कुरा पनि सुन्न', 'to hear your side too']
], [0, 8, 11], 'What happened between you?', 'Which part can you take responsibility for?', 'How would you make room for your friend to respond?');
focus([189], 12, [
    ['रिक्त पद', 'the vacant position'], ['आवेदन दिन', 'to apply'], ['सम्बन्धित अनुभव', 'relevant experience'],
    ['मेरो जिम्मेवारी थियो', 'it was my responsibility'], ['छनोट प्रक्रियाबारे', 'about the selection process']
], [1, 6, 9, 10], 'Which position are you applying for?', 'What is one relevant thing you have done?', 'How would you invite the reader to follow up?');
focus([190], 12, [
    ['किनेको मिति', 'date of purchase'], ['अर्डर नम्बर', 'order number'], ['देखिएको समस्या', 'the issue I noticed'],
    ['फिर्ता गर्न', 'to return it'], ['सट्टामा अर्को सामान', 'a replacement item'], ['लिखित जवाफ', 'a written reply']
], [1, 6, 7, 10], 'Which product or service is involved?', 'What happened, and when?', 'What specific action are you asking the company to take?');
focus([193], 12, [
    ['भाडाको कोठामा', 'in the rented room'], ['मर्मत', 'repair'], ['देखिएको समस्या', 'the issue I noticed'],
    ['असुविधा भइरहेको छ', 'it is causing difficulty'], ['हेर्न आउन', 'to come and take a look'], ['उपयुक्त समय', 'a convenient time']
], [1, 6, 7, 10], 'Where exactly is the problem?', 'What did you notice, and when?', 'What would you like your landlord to arrange?');
focus([197], 12, [
    ['सदस्यता', 'subscription or membership'], ['सेवा बन्द गर्न', 'to discontinue the service'], ['ग्राहक नम्बर', 'customer number'],
    ['अर्को भुक्तानीअघि', 'before the next payment'], ['लिखित पुष्टि', 'written confirmation'], ['लागू हुने मिति', 'effective date']
], [1, 6, 7, 10], 'Which subscription are you referring to?', 'When do you want it to end?', 'What confirmation would you like in writing?');
focus([192], 12, [
    ['सिफारिस गर्न', 'to recommend'], ['उहाँसँग काम गर्दा', 'while working with them (respectful)'],
    ['मैले प्रत्यक्ष देखेको', 'what I observed firsthand'], ['जिम्मेवारी सम्हाल्नु', 'to take responsibility'],
    ['उहाँको योगदान', 'their contribution (respectful)']
], [1, 6, 10], 'How do you know the person, and in what role?', 'What did you see them do?', 'Why does that experience matter for this opportunity?');
focus([194], 12, [
    ['उपलब्ध छ कि छैन', 'whether it is available'], ['थप जानकारी', 'further information'],
    ['मूल्य', 'price'], ['पठाउन मिल्छ कि', 'whether it can be sent'], ['कति समय लाग्छ', 'how long it takes']
], [1, 5, 7, 9, 10], 'Which product or service are you asking about?', 'What details do you need before deciding?', 'How would you like the business to reply?');
focus([196], 12, [
    ['भेट्ने समय', 'a time to meet'], ['तपाईंलाई पायक पर्ने', 'convenient for you'],
    ['मिल्ने मिति', 'a suitable date'], ['छलफल गर्न', 'to discuss'], ['समय मिलाइदिनुहोला', 'please arrange a time']
], [1, 5, 7, 9, 10], 'Who would you like to meet, and why?', 'What time or place might work?', 'How could the reader confirm or suggest a different time?');
focus([195], 12, [
    ['हाम्रो टोलमा', 'in our neighborhood'], ['स्थानीय बासिन्दा', 'local residents'],
    ['समस्या देखिएको ठाउँ', 'where the problem has occurred'], ['ध्यानाकर्षण गराउन', 'to draw attention to'],
    ['आवश्यक पहल', 'the action needed']
], [1, 6, 7, 10], 'What issue are you bringing to the official’s attention?', 'Where is it happening, and whom does it affect?', 'What concrete action are you asking for?');
focus([213], 13, [
    ['चालकको सिटबाट', 'from the driver’s seat'], ['बाटोको छेउबाट', 'from the roadside'],
    ['एकै क्षणमा', 'in the same instant'], ['मोडबाट', 'from the bend'], ['आँखैअगाडि', 'right in front of one’s eyes']
], [1, 2, 4], 'What could the first observer see or hear?', 'Now retell the same moment from the other position.', 'What did one person notice that the other could not?');

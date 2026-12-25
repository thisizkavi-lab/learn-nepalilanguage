(function () {
    'use strict';

    // Hand-inked Path2D mouth visemes (authored in logical ~28px width space)
    const MOUTHS = {
        EH: ['M-13.5 -2.8 Q-1 0.2 13.5 -3.6 Q9.5 5.8 1.5 6.3 Q-8.8 6.2 -13.5 -2.8Z', 'M-11.5 -1.8 Q-1 1 11.5 -2.6 L8.8 1.2 Q-1 4 -8.8 1.2Z'],
        AA: ['M-12 -3.8 Q0 -6.2 12 -3.8 Q10.2 8.2 0.8 9.2 Q-9.2 9.2 -12 -3.8Z', 'M-10.6 -3.8 Q0 -5.2 10.6 -3.8 L9.6 -0.8 Q-0.8 1.2 -9.6 -0.8Z', 'M-7.2 4.8 Q0 0.8 7.2 5.2 Q0.8 10.4 -7.2 4.8Z'],
        OH: ['M-7.4 0 Q-7.4 -5.4 0 -5.4 Q8.2 -5.4 7.4 0.8 Q7.2 8.2 0 8.2 Q-7.4 8.2 -7.4 0Z', '', 'M-5.2 4.4 Q-1.5 1.2 5.2 4.4 Q0 8.6 -5.2 4.4Z'],
        OO: ['M-4.8 0 Q-4.8 -4.6 0 -4.6 Q4.8 -4.6 4.8 0 Q4.8 5.2 0 5.2 Q-4.8 5.2 -4.8 0Z'],
        DD: ['M-12 -1.8 Q0 0.2 12 -2.6 Q8.2 3.8 0.8 4.0 Q-7.2 4.3 -12 -1.8Z', 'M-9.2 -1 Q0 0.6 9.8 -1.8 Q3.8 4.2 -9.2 -1Z'],
        FF: ['M-10.2 -2.8 Q0 -0.8 10.2 -2.8 Q7.2 2.6 0 2 Q-7.2 2 -10.2 -2.8Z', 'M-9.2 -1.8 Q0 0 9.2 -1.8 L6.4 1.1 L-6.4 1.1Z'],
        CH: ['M-7.4 -2 Q0 -3.6 7.4 -2 Q7.2 3.6 0.8 4.6 Q-7.2 3.6 -7.4 -2Z', 'M-6.2 -1.8 Q0 -2.6 6.2 -1.8 L5.2 1.1 L-5.2 1.1Z']
    };

    // Subtle 8fps 3-phase hand-ink boil
    const BOIL_OFFSETS = [
        [0, 0, 0],
        [0.42, -0.28, 0.0007],
        [-0.36, 0.30, -0.0006]
    ];

    // Expression choreography profiles per turn mood
    const MOODS = {
        casual:   { browLift: 0.22, browTilt: 0.05, happyEyes: false, blush: 0.00, smileCurve: 0.35 },
        greet:    { browLift: 0.55, browTilt: 0.14, happyEyes: true,  blush: 0.15, smileCurve: 0.65 },
        ask:      { browLift: 0.82, browTilt: 0.20, happyEyes: false, blush: 0.04, smileCurve: 0.30 },
        surprise: { browLift: 1.00, browTilt: 0.24, happyEyes: true,  blush: 0.12, smileCurve: 0.55 },
        warm:     { browLift: 0.38, browTilt: 0.12, happyEyes: true,  blush: 0.17, smileCurve: 0.68 },
        respect:  { browLift: 0.48, browTilt: 0.16, happyEyes: true,  blush: 0.16, smileCurve: 0.58 }
    };

    // Lesson 01 pragmatic conversation scenes with 4x-calibrated face coordinates, sampled skin tones & rigged hands
    const SCENES = {
        'l1-scene-1': {
            eyebrow: 'SCENE 01',
            title: 'Street Run-In: Kiran & Suman',
            description: 'Late afternoon near a Kathmandu chowk. Two college friends bump into each other and exchange casual greetings.',
            note: 'Notice how friends skip Namaste and reply with low-key everyday defaults like "ठिकै छ" and "खासै केही छैन".',
            beats: {
                default: {
                    image: 'assets/scenes/images/l1-scene-1.webp',
                    actors: {
                        Kiran: {
                            x: 39.5, headY: 31, facing: 1,
                            mouth: [40.4, 41.7, 1.55],
                            eyes: [39.65, 38.55, 41.35, 38.55],
                            brows: [39.6, 37.35, 41.35, 37.35],
                            skin: '#d9a374', baseOpen: true,
                            hand: { id: 's1_kiran_hand', box: [0.43188, 0.47, 0.07, 0.12556], pivot: [0.44, 0.562], style: 'talk' }
                        },
                        Suman: {
                            x: 60.5, headY: 32, facing: -1,
                            mouth: [59.75, 41.8, 1.50],
                            eyes: [58.75, 39.1, 60.45, 39.1],
                            brows: [58.7, 37.9, 60.45, 37.9],
                            skin: '#d29c6f', baseOpen: false
                        }
                    }
                }
            },
            cast: ['Kiran', 'Suman'],
            turns: [
                { id: 'l1_s1_t1', speaker: 'Kiran', beat: 'default', mood: 'greet',    ne: 'Hello, के छ bro?', rom: 'Hello, ke cha bro?', en: "Hey, what's up bro?" },
                { id: 'l1_s1_t2', speaker: 'Suman', beat: 'default', mood: 'surprise', ne: 'ए किरण! ठिकै छ यार। के छ खबर?', rom: 'E Kiran! Thikai cha yaar. Ke cha khabar?', en: "Oh Kiran! All good, man. What's the news?" },
                { id: 'l1_s1_t3', speaker: 'Kiran', beat: 'default', mood: 'ask',      ne: 'खासै केही छैन। सन्चै हो?', rom: 'Khasai kehi chaina. Sanchai ho?', en: 'Nothing much. You good?' },
                { id: 'l1_s1_t4', speaker: 'Suman', beat: 'default', mood: 'ask',      ne: 'अँ, सन्चै। के गर्दै हो आज?', rom: 'A, sanchai. Ke gardai ho aaja?', en: 'Yeah, all good. What are you up to today?' },
                { id: 'l1_s1_t5', speaker: 'Kiran', beat: 'default', mood: 'casual',   ne: 'यत्तिकै, घरतिर जाँदै।', rom: 'Yattikai, ghartira jadai.', en: 'Nothing much, just heading home.' }
            ]
        },
        'l1-scene-2': {
            eyebrow: 'SCENE 02',
            title: 'Morning Walk: Puja & Aunty',
            description: '8:00 AM outside a neighbor’s gate. Puja greets her older neighbor respectfully while Aunty replies with warm affection.',
            note: 'Even at 8:00 AM, Puja uses "नमस्ते" (not "शुभ प्रभात") and respectful "हुनुहुन्छ", while Aunty replies warmly in the "तिमी" tier ("सन्चै छौ?").',
            beats: {
                default: {
                    image: 'assets/scenes/images/l1-scene-2.webp',
                    actors: {
                        Puja: {
                            x: 37.5, headY: 33, facing: 1,
                            mouth: [38.3, 43.25, 1.40],
                            eyes: [37.75, 40.45, 39.35, 40.45],
                            brows: [37.7, 39.3, 39.35, 39.3],
                            skin: '#dba575', baseOpen: true,
                            hand: { id: 's2_puja_hands', box: [0.37625, 0.46778, 0.0375, 0.09], pivot: [0.391, 0.546], style: 'namaste' }
                        },
                        Aunty: {
                            x: 68.5, headY: 43, facing: -1,
                            mouth: [68.15, 51.9, 1.45],
                            eyes: [67.3, 49.05, 68.9, 49.1],
                            brows: [67.25, 48.0, 68.9, 48.05],
                            skin: '#d79f75', baseOpen: false
                        }
                    }
                }
            },
            cast: ['Puja', 'Aunty'],
            turns: [
                { id: 'l1_s2_t1', speaker: 'Puja',  beat: 'default', mood: 'respect', ne: 'नमस्ते आन्टी!', rom: 'Namaste Aunty!', en: 'Hello Aunty!' },
                { id: 'l1_s2_t2', speaker: 'Aunty', beat: 'default', mood: 'warm',    ne: 'नमस्ते नानी! सन्चै छ्यौ?', rom: 'Namaste nani! Sanchai chyau?', en: 'Hello dear! Doing well?' },
                { id: 'l1_s2_t3', speaker: 'Puja',  beat: 'default', mood: 'ask',     ne: 'हजुर, सन्चै छु। के गर्दै हुनुहुन्छ?', rom: 'Hajur, sanchai chu. Ke gardai hunuhuncha?', en: "Yes, I'm well. What are you up to?" },
                { id: 'l1_s2_t4', speaker: 'Aunty', beat: 'default', mood: 'warm',    ne: 'यत्तिकै, घाम ताप्दै।', rom: 'Yattikai, gham tapdai.', en: 'Just sitting here, soaking in the morning sun.' }
            ]
        },
        'l1-scene-3': {
            eyebrow: 'SCENE 03',
            title: 'Morning FM Studio: Aarati & Mantri Jyu',
            description: '7:00 AM on a Kathmandu morning radio program. Host Aarati opens the broadcast and welcomes a cabinet minister as guest.',
            note: 'This is the real setting where "शुभ प्रभात" and heavy "नमस्कार" belong: broadcasts, stage events, and ceremonial welcomes.',
            beats: {
                default: {
                    image: 'assets/scenes/images/l1-scene-3.webp',
                    actors: {
                        Aarati: {
                            x: 29.0, headY: 38, facing: 1,
                            mouth: [31.55, 54.25, 2.30],
                            eyes: [30.65, 48.75, 33.15, 48.7],
                            brows: [30.6, 46.8, 33.15, 46.8],
                            skin: '#dfac80', baseOpen: true
                        },
                        'Mantri Jyu': {
                            x: 72.0, headY: 34, facing: -1,
                            mouth: [69.9, 53.55, 2.45],
                            eyes: [68.25, 48.4, 70.85, 48.45],
                            brows: [68.2, 46.6, 70.9, 46.65],
                            skin: '#d49d72', baseOpen: false,
                            hand: { id: 's3_sir_hands', box: [0.625, 0.55556, 0.07312, 0.17444], pivot: [0.672, 0.712], style: 'namaste_right' }
                        }
                    }
                }
            },
            cast: ['Aarati', 'Mantri Jyu'],
            turns: [
                { id: 'l1_s3_t1', speaker: 'Aarati', beat: 'default', mood: 'greet',   ne: 'नमस्कार... शुभ प्रभात! आजको बिहानी कार्यक्रममा सबै श्रोतालाई स्वागत छ।', rom: 'Namaskar... Subha Prabhat! Aajako bihani karyakramma sabai shrotalai swagat cha.', en: 'Namaskar... good morning! Welcome to all listeners on today\'s morning program.' },
                { id: 'l1_s3_t2', speaker: 'Aarati', beat: 'default', mood: 'warm',    ne: 'नमस्ते मन्त्रीज्यू, हजुरलाई आजको कार्यक्रममा स्वागत छ।', rom: 'Namaste mantri jyu, hajurlai aajako karyakramma swagat cha.', en: "Namaste Minister, welcome to today's program." },
                { id: 'l1_s3_t3', speaker: 'Mantri Jyu', beat: 'default', mood: 'respect', ne: 'हजुर, धन्यवाद।', rom: 'Hajur, dhanyabad.', en: 'Thank you.' }
            ]
        },
        'l1-scene-4': {
            eyebrow: 'SCENE 04',
            title: 'The 10:30 AM Check-In: Kavi & Didi',
            description: 'Mid-morning at a neighborhood kirana shop. Didi checks in with the classic mealtime greeting, and Kavi replies warmly with "हजुरले नि?".',
            note: 'Around 10:30 AM or 8:00 PM, "खाना खानुभयो?" works as a warm "How are you?", and "हजुरले नि?" sounds warmer than stiff "तपाईंले नि?".',
            beats: {
                default: {
                    image: 'assets/scenes/images/l1-scene-4.webp',
                    actors: {
                        Kavi: {
                            x: 34.5, headY: 36, facing: 1,
                            mouth: [36.4, 50.2, 2.10],
                            eyes: [35.4, 45.45, 37.6, 45.5],
                            brows: [35.35, 43.8, 37.65, 43.85],
                            skin: '#d69d67', baseOpen: false,
                            hand: { id: 's4_kavi_hands', box: [0.35813, 0.54556, 0.06, 0.12667], pivot: [0.378, 0.654], style: 'namaste' }
                        },
                        Didi: {
                            x: 66.5, headY: 41, facing: -1,
                            mouth: [64.7, 54.45, 2.15],
                            eyes: [63.5, 50.15, 65.7, 50.2],
                            brows: [63.45, 48.4, 65.75, 48.45],
                            skin: '#d39c6b', baseOpen: false
                        }
                    }
                }
            },
            cast: ['Kavi', 'Didi'],
            turns: [
                { id: 'l1_s4_t1', speaker: 'Kavi', beat: 'default', mood: 'respect', ne: 'नमस्ते दिदी!', rom: 'Namaste Didi!', en: 'Hello Didi!' },
                { id: 'l1_s4_t2', speaker: 'Didi', beat: 'default', mood: 'ask',     ne: 'नमस्ते भाइ! खाना खायौ?', rom: 'Namaste bhai! Khana khayau?', en: 'Hello! Have you eaten?' },
                { id: 'l1_s4_t3', speaker: 'Kavi', beat: 'default', mood: 'ask',     ne: 'हजुर, भर्खर खाएँ। हजुरले नि?', rom: 'Hajur, bharkhar khaye. Hajurle ni?', en: 'Yes, I just ate. How about you?' },
                { id: 'l1_s4_t4', speaker: 'Didi', beat: 'default', mood: 'warm',    ne: 'अँ, मैले नि खाएँ।', rom: 'A, maile ni khaye.', en: 'Yeah, I ate too.' }
            ]
        },
        'l1-scene-5': {
            eyebrow: 'SCENE 05 · CAPSTONE',
            title: 'The Respect Pyramid Flip: Suman, Bikas & Uncle',
            description: 'Suman arrives at Bikas’s gate for a casual chat, then flips registers instantly the moment Bikas’s father steps onto the porch.',
            note: 'Watch turn 3: Suman shifts from casual "के छ खबर?" to "नमस्ते अंकल! के गर्दै हुनुहुन्छ?", while Uncle responds warmly with "खाना खायौ?".',
            beats: {
                casual: {
                    image: 'assets/scenes/images/l1-scene-5a.webp',
                    actors: {
                        Suman: {
                            x: 29.5, headY: 42, facing: 1,
                            mouth: [30.2, 50.75, 1.45],
                            eyes: [29.45, 48.05, 31.1, 48.05],
                            brows: [29.4, 46.95, 31.1, 46.95],
                            skin: '#dca97a', baseOpen: true,
                            hand: { id: 's5a_suman_wave', box: [0.34187, 0.50778, 0.04, 0.07222], pivot: [0.351, 0.566], style: 'wave' }
                        },
                        Bikas: {
                            x: 44.5, headY: 42, facing: -1,
                            mouth: [43.8, 50.75, 1.40],
                            eyes: [43.1, 48.1, 44.7, 48.1],
                            brows: [43.05, 47.0, 44.75, 47.0],
                            skin: '#cf9970', baseOpen: false
                        }
                    }
                },
                respect: {
                    image: 'assets/scenes/images/l1-scene-5b.webp',
                    actors: {
                        Suman: {
                            x: 36.5, headY: 43, facing: 1,
                            mouth: [39.1, 51.85, 1.40],
                            eyes: [38.55, 49.05, 39.85, 49.05],
                            brows: [38.5, 48.0, 39.85, 48.0],
                            skin: '#daa476', baseOpen: false,
                            hand: { id: 's5b_suman_hands', box: [0.385, 0.52778, 0.04, 0.09222], pivot: [0.395, 0.606], style: 'namaste' }
                        },
                        Bikas: {
                            x: 47.2, headY: 42, facing: 1,
                            mouth: [48.1, 50.85, 1.45],
                            eyes: [47.35, 48.05, 48.95, 48.05],
                            brows: [47.3, 46.95, 48.95, 46.95],
                            skin: '#d7a477', baseOpen: true
                        },
                        Uncle: {
                            x: 65.5, headY: 41, facing: -1,
                            mouth: [64.5, 51.55, 1.55],
                            eyes: [63.7, 48.55, 65.4, 48.55],
                            brows: [63.65, 47.4, 65.45, 47.4],
                            skin: '#d7a27a', baseOpen: false
                        }
                    }
                }
            },
            cast: ['Suman', 'Bikas', 'Uncle'],
            turns: [
                { id: 'l1_s5_t1', speaker: 'Suman', beat: 'casual',  mood: 'greet',    ne: 'ओइ विकास, के छ खबर?', rom: 'Oi Bikas, ke cha khabar?', en: "Hey Bikas, what's up?" },
                { id: 'l1_s5_t2', speaker: 'Bikas', beat: 'casual',  mood: 'surprise', ne: 'ए सुमन! ठिकै छ। के गर्दै हो?', rom: 'E Suman! Thikai cha. Ke gardai ho?', en: 'Oh Suman! All good. What are you up to?' },
                { id: 'l1_s5_t3', speaker: 'Suman', beat: 'respect', mood: 'respect',  ne: 'नमस्ते अंकल! कता जाँदै हुनुहुन्छ?', rom: 'Namaste Uncle! Kata jadai hunuhuncha?', en: 'Hello Uncle! Where are you heading?' },
                { id: 'l1_s5_t4', speaker: 'Uncle', beat: 'respect', mood: 'warm',     ne: 'नमस्ते बाबु! त्यही पर बजारसम्म। अनि सबै सन्चै छौ?', rom: 'Namaste babu! Tyahi para bazar samma. Ani sabai sanchai chau?', en: 'Hello son! Just down to the market over there. Is everyone doing well?' },
                { id: 'l1_s5_t5', speaker: 'Suman', beat: 'respect', mood: 'respect',  ne: 'हजुर अंकल, सबै सन्चै।', rom: 'Hajur Uncle, sabai sanchai.', en: 'Yes Uncle, everyone is doing well.' }
            ]
        }
    };

    // Inline acoustic-locked timings so lip-sync works instantaneously on both http:// and file://
    const INLINE_TIMINGS = {"l1_s1_t1":{"duration":1.08,"stepSec":0.04,"visemes":["sil","DD","DD","EH","EH","EH","EH","OH","OH","OH","DD","sil","sil","sil","sil","DD","EH","EH","CH","AA","AA","PP","PP","OH","DD","OH","sil"],"energy":[0.01,0.28,0.59,0.85,0.93,1.0,0.81,0.89,0.76,0.7,0.5,0.06,0.0,0.0,0.03,0.33,0.98,0.62,0.11,0.57,0.87,0.26,0.66,1.0,0.67,0.18,0.03]},"l1_s1_t2":{"duration":2.81,"stepSec":0.04,"visemes":["sil","EH","EH","EH","EH","EH","sil","DD","CH","AA","AA","AA","EH","EH","EH","DD","DD","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","EH","CH","AA","AA","AA","AA","AA","DD","AA","DD","DD","EH","CH","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","AA","AA","AA","AA","AA","PP","AA","AA","DD","AA","sil","sil","sil"],"energy":[0.02,0.58,0.91,0.82,0.88,0.55,0.03,0.11,0.17,1.0,0.73,1.0,1.0,1.0,0.99,0.54,0.22,0.03,0.01,0.01,0.01,0.01,0.01,0.01,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.22,0.44,0.7,0.19,0.86,0.83,0.31,0.42,0.68,0.48,0.55,0.58,0.39,0.05,0.01,0.0,0.0,0.01,0.01,0.01,0.01,0.01,0.01,0.0,0.0,0.0,0.06,0.75,0.7,0.76,0.73,0.26,0.81,0.7,0.38,0.53,0.28,0.03,0.01,0.0]},"l1_s1_t3":{"duration":1.56,"stepSec":0.04,"visemes":["sil","DD","DD","AA","AA","CH","EH","EH","EH","EH","sil","EH","EH","EH","CH","CH","EH","EH","DD","DD","AA","sil","sil","sil","sil","sil","CH","sil","AA","AA","AA","DD","EH","EH","EH","OH","DD","OH","sil"],"energy":[0.0,0.1,0.15,0.52,0.55,0.48,0.7,1.0,0.98,0.31,0.05,0.69,1.0,0.76,0.13,0.53,0.88,0.6,0.51,0.69,0.43,0.07,0.02,0.01,0.0,0.03,0.1,0.05,0.74,0.66,0.63,0.32,0.98,0.85,0.86,0.91,0.62,0.17,0.01]},"l1_s1_t4":{"duration":1.82,"stepSec":0.04,"visemes":["sil","AA","AA","AA","AA","AA","AA","DD","CH","CH","EH","EH","DD","EH","EH","DD","AA","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","AA","DD","AA","EH","EH","EH","OH","OH","OH","AA","AA","CH","CH","AA","sil","sil"],"energy":[0.03,0.99,1.0,0.97,0.85,0.89,0.85,0.22,0.13,0.48,0.83,0.83,0.35,0.29,0.79,0.65,0.21,0.01,0.0,0.0,0.01,0.01,0.01,0.01,0.01,0.01,0.0,0.0,0.0,0.07,0.32,0.63,0.78,1.0,0.83,0.45,0.83,1.0,1.0,0.82,0.5,0.28,0.17,0.15,0.03,0.0]},"l1_s1_t5":{"duration":1.64,"stepSec":0.04,"visemes":["sil","DD","DD","sil","AA","AA","DD","sil","sil","sil","sil","DD","EH","EH","EH","EH","EH","sil","sil","sil","sil","sil","DD","DD","AA","AA","DD","AA","EH","DD","EH","DD","DD","AA","AA","AA","AA","DD","DD","EH","sil"],"energy":[0.01,0.13,0.22,0.03,0.21,0.34,0.2,0.05,0.0,0.0,0.0,0.66,0.8,0.5,0.96,0.89,0.37,0.04,0.02,0.01,0.01,0.01,0.09,0.4,1.0,1.0,0.36,0.22,0.84,0.46,1.0,0.52,0.3,0.97,0.96,0.89,0.42,0.59,0.58,0.14,0.01]},"l1_s2_t1":{"duration":1.06,"stepSec":0.04,"visemes":["sil","AA","AA","AA","AA","AA","PP","PP","AA","AA","CH","sil","CH","DD","DD","EH","EH","AA","AA","DD","DD","DD","DD","EH","EH","sil","sil"],"energy":[0.0,0.94,1.0,0.81,0.8,1.0,0.84,0.74,0.46,0.64,0.26,0.04,0.66,0.68,0.67,0.52,0.44,0.66,0.53,0.22,0.31,0.53,0.48,0.59,0.5,0.07,0.0]},"l1_s2_t2":{"duration":2.81,"stepSec":0.04,"visemes":["DD","DD","AA","AA","AA","AA","AA","PP","PP","PP","AA","AA","AA","sil","CH","AA","AA","EH","EH","EH","EH","EH","EH","AA","DD","DD","AA","AA","AA","DD","DD","DD","EH","EH","EH","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","CH","CH","CH","AA","AA","AA","DD","DD","DD","CH","CH","CH","EH","EH","EH","EH","EH","EH","OH","OH","OH","OH","OH","OH","sil","sil"],"energy":[0.3,0.66,0.82,0.91,0.77,0.74,0.72,0.74,0.83,0.74,0.56,0.77,0.24,0.0,0.54,1.0,1.0,0.87,0.91,0.93,0.94,0.95,0.7,0.86,0.65,0.63,0.74,0.67,0.54,0.5,0.52,0.54,0.51,0.21,0.1,0.01,0.0,0.0,0.0,0.0,0.01,0.01,0.0,0.01,0.04,0.25,0.49,0.49,0.92,0.66,0.78,0.51,0.08,0.44,0.6,0.6,0.33,0.44,0.37,0.79,1.0,0.95,1.0,0.8,0.73,0.71,0.74,0.44,0.26,0.02,0.0]},"l1_s2_t3":{"duration":3.04,"stepSec":0.04,"visemes":["sil","DD","AA","AA","AA","CH","OO","OO","AA","AA","AA","CH","sil","sil","sil","sil","sil","sil","CH","AA","AA","AA","EH","EH","EH","CH","OO","OO","EH","EH","EH","DD","DD","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","CH","DD","DD","sil","DD","EH","EH","DD","DD","OO","OO","DD","OO","OO","DD","OO","OO","DD","CH","AA","AA","sil","sil","sil","sil","sil","sil"],"energy":[0.0,0.53,0.82,1.0,0.99,0.66,0.52,0.55,0.7,0.49,0.22,0.12,0.01,0.0,0.0,0.0,0.0,0.05,0.21,0.26,0.93,0.86,1.0,1.0,0.67,0.57,0.91,0.77,0.78,0.91,0.49,0.5,0.26,0.04,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.07,0.13,0.26,0.36,0.05,0.53,1.0,0.91,0.61,0.25,0.9,0.77,0.51,0.45,0.41,0.34,0.39,0.52,0.29,0.6,0.78,0.51,0.04,0.0,0.0,0.02,0.01,0.0]},"l1_s2_t4":{"duration":1.95,"stepSec":0.04,"visemes":["sil","DD","DD","AA","AA","sil","sil","sil","sil","sil","sil","sil","DD","AA","DD","DD","EH","EH","EH","EH","EH","sil","sil","sil","sil","sil","sil","sil","sil","sil","DD","DD","AA","AA","PP","PP","AA","sil","AA","AA","AA","AA","sil","PP","PP","DD","DD","EH","sil"],"energy":[0.03,0.15,0.45,0.53,0.33,0.01,0.01,0.0,0.0,0.0,0.0,0.05,0.55,0.76,0.18,0.56,1.0,1.0,0.87,0.46,0.14,0.05,0.02,0.02,0.01,0.01,0.01,0.01,0.0,0.01,0.26,0.51,0.42,0.53,0.45,0.57,0.19,0.07,0.96,1.0,0.71,0.08,0.0,0.09,0.59,0.58,0.42,0.15,0.02]},"l1_s3_t1":{"duration":5.36,"stepSec":0.04,"visemes":["DD","DD","AA","AA","PP","AA","AA","AA","AA","AA","sil","AA","DD","DD","AA","CH","sil","sil","sil","sil","sil","sil","sil","sil","sil","CH","OO","OO","PP","AA","AA","PP","AA","AA","AA","PP","PP","AA","DD","AA","AA","AA","AA","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","AA","AA","AA","DD","DD","OH","PP","PP","EH","DD","DD","AA","DD","DD","EH","DD","DD","AA","sil","AA","DD","DD","DD","AA","DD","sil","sil","DD","DD","AA","AA","PP","AA","AA","sil","sil","sil","PP","AA","AA","CH","CH","AA","PP","PP","EH","CH","CH","DD","OH","OH","DD","AA","AA","DD","AA","AA","EH","EH","CH","DD","CH","AA","DD","DD","sil","AA","DD","sil","DD","AA","CH","CH","AA","sil"],"energy":[0.48,0.68,0.71,0.8,0.72,1.0,1.0,0.88,1.0,0.8,0.07,0.59,0.35,0.2,0.16,0.08,0.04,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.01,0.57,1.0,1.0,0.69,0.95,0.94,0.46,1.0,1.0,0.15,0.33,1.0,0.85,0.35,0.71,0.67,0.56,0.3,0.03,0.0,0.0,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.82,0.89,0.84,0.37,0.64,0.84,0.15,0.62,0.74,0.17,0.5,0.64,0.35,0.36,0.38,0.42,0.6,0.54,0.04,0.1,0.51,0.5,0.26,0.27,0.23,0.0,0.06,0.41,0.34,0.19,0.27,0.28,0.29,0.13,0.01,0.0,0.04,0.31,0.27,0.75,0.39,0.33,0.25,0.37,0.16,0.38,0.51,0.66,0.31,0.78,0.98,0.62,0.08,0.27,0.39,0.25,0.28,0.32,0.31,0.49,0.47,0.21,0.46,0.49,0.28,0.04,0.34,0.39,0.03,0.46,0.68,0.31,0.45,0.19,0.0]},"l1_s3_t2":{"duration":3.22,"stepSec":0.04,"visemes":["sil","AA","AA","AA","PP","AA","AA","DD","sil","EH","EH","PP","AA","DD","DD","DD","DD","EH","CH","DD","OO","DD","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","AA","AA","CH","OO","DD","AA","DD","DD","AA","EH","AA","CH","AA","DD","DD","OH","DD","sil","AA","AA","DD","AA","AA","sil","sil","DD","DD","AA","PP","AA","AA","PP","AA","CH","DD","AA","DD","sil","DD","AA","sil","DD","CH","CH","AA","sil","sil"],"energy":[0.01,1.0,1.0,1.0,1.0,1.0,0.7,0.66,0.03,0.82,0.49,0.63,0.6,0.44,0.16,0.2,0.62,0.43,0.22,0.21,0.33,0.25,0.06,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.05,0.8,0.93,0.35,0.54,0.53,0.44,0.59,0.58,0.22,0.61,0.84,0.65,0.66,0.68,0.29,0.45,0.6,0.03,0.53,0.73,0.65,0.32,0.45,0.05,0.05,0.35,0.43,0.35,0.41,0.43,0.33,0.69,0.62,0.22,0.43,0.39,0.26,0.06,0.24,0.1,0.02,0.51,0.11,0.27,0.18,0.02,0.01]},"l1_s3_t3":{"duration":1.29,"stepSec":0.04,"visemes":["sil","DD","DD","AA","OO","OO","OO","AA","AA","DD","sil","sil","sil","sil","sil","sil","sil","CH","AA","DD","AA","AA","AA","DD","AA","AA","DD","AA","sil","sil","sil","sil","sil"],"energy":[0.01,0.24,0.22,1.0,1.0,0.34,0.56,0.91,0.52,0.17,0.02,0.0,0.0,0.0,0.0,0.0,0.0,0.16,0.16,0.4,0.86,0.83,0.7,0.49,0.17,0.44,0.23,0.19,0.01,0.0,0.05,0.0,0.0]},"l1_s4_t1":{"duration":0.69,"stepSec":0.04,"visemes":["AA","AA","AA","PP","PP","sil","AA","AA","DD","DD","EH","DD","EH","EH","DD","EH","sil","sil"],"energy":[0.73,0.99,0.85,1.0,0.37,0.06,0.31,0.74,0.32,0.6,0.6,0.18,0.57,0.61,0.33,0.12,0.01,0.0]},"l1_s4_t2":{"duration":1.79,"stepSec":0.04,"visemes":["sil","AA","AA","AA","AA","AA","PP","PP","AA","AA","sil","AA","AA","DD","DD","EH","EH","PP","PP","AA","AA","EH","EH","sil","sil","sil","sil","DD","DD","AA","AA","AA","DD","AA","AA","DD","DD","AA","AA","OH","DD","OH","OH","sil","sil"],"energy":[0.0,0.83,1.0,1.0,0.99,0.81,1.0,0.95,0.53,0.46,0.01,0.78,0.92,0.29,0.64,0.81,0.86,0.83,0.79,0.74,0.72,0.4,0.21,0.02,0.0,0.0,0.0,0.15,0.21,0.97,0.77,0.9,0.47,0.12,0.38,0.57,0.55,0.65,0.66,0.76,0.37,0.29,0.25,0.06,0.0]},"l1_s4_t3":{"duration":1.78,"stepSec":0.04,"visemes":["sil","AA","AA","AA","OO","OO","DD","AA","sil","sil","sil","PP","PP","AA","DD","sil","DD","AA","AA","AA","sil","DD","DD","AA","EH","DD","sil","sil","sil","sil","sil","sil","sil","AA","OO","OO","OO","DD","AA","EH","EH","DD","EH","sil","sil"],"energy":[0.02,0.86,1.0,0.73,0.88,1.0,0.59,0.36,0.07,0.01,0.02,0.26,0.75,0.86,0.18,0.0,0.3,0.98,1.0,0.39,0.05,0.12,0.38,0.28,0.21,0.21,0.05,0.01,0.0,0.0,0.0,0.0,0.01,0.46,0.81,0.61,0.8,0.43,0.62,0.87,0.55,0.67,0.28,0.02,0.0]},"l1_s4_t4":{"duration":1.2,"stepSec":0.04,"visemes":["sil","AA","AA","AA","PP","PP","PP","EH","EH","EH","DD","DD","DD","EH","EH","DD","DD","EH","EH","EH","EH","DD","DD","DD","AA","AA","AA","EH","EH","sil"],"energy":[0.0,0.6,0.95,0.85,1.0,1.0,0.88,0.78,0.74,0.58,0.44,0.45,0.58,0.93,0.91,0.44,0.67,0.85,0.77,0.87,0.22,0.18,0.36,0.68,0.72,0.57,0.54,0.31,0.14,0.01]},"l1_s5_t1":{"duration":1.33,"stepSec":0.04,"visemes":["OH","OH","EH","DD","DD","CH","DD","DD","AA","CH","CH","AA","CH","sil","sil","sil","sil","sil","sil","EH","EH","CH","AA","AA","DD","AA","AA","PP","AA","AA","DD","AA","sil","sil"],"energy":[0.63,0.75,0.4,0.66,0.59,0.11,0.54,0.58,0.45,0.37,0.38,0.24,0.14,0.06,0.02,0.01,0.0,0.01,0.04,0.71,0.83,0.22,0.72,1.0,0.17,0.4,0.98,0.86,1.0,1.0,0.5,0.12,0.02,0.0]},"l1_s5_t2":{"duration":2.5,"stepSec":0.04,"visemes":["sil","EH","EH","OO","CH","OO","OO","PP","PP","AA","AA","AA","AA","AA","DD","DD","sil","sil","sil","sil","sil","sil","sil","sil","sil","EH","EH","DD","DD","EH","AA","AA","AA","AA","EH","DD","EH","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","EH","AA","AA","AA","AA","DD","EH","EH","EH","EH","OH","DD","OH","sil","sil"],"energy":[0.01,0.7,0.9,0.7,0.6,0.41,0.73,0.72,0.49,0.94,0.92,0.97,0.74,0.63,0.35,0.1,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.08,0.21,0.58,0.14,0.95,1.0,0.92,0.62,1.0,0.87,0.48,0.16,0.03,0.01,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.06,0.72,0.86,0.85,1.0,0.8,0.47,0.83,0.82,0.8,1.0,0.7,0.35,0.16,0.02,0.0]},"l1_s5_t3":{"duration":2.11,"stepSec":0.04,"visemes":["sil","AA","AA","AA","PP","AA","AA","CH","sil","DD","EH","AA","AA","DD","sil","AA","DD","DD","AA","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","DD","AA","DD","AA","AA","AA","AA","EH","DD","EH","OO","OO","OO","DD","OO","DD","OO","OO","DD","CH","AA","sil","sil"],"energy":[0.07,0.78,0.89,0.78,0.79,0.62,0.54,0.29,0.02,0.53,0.46,0.48,0.53,0.44,0.05,0.42,0.6,0.48,0.23,0.04,0.0,0.0,0.0,0.01,0.0,0.0,0.0,0.0,0.0,0.07,0.57,0.46,0.19,1.0,0.43,0.7,1.0,1.0,0.69,0.95,0.81,0.66,0.48,0.48,0.43,0.33,0.39,0.36,0.27,0.31,0.14,0.04,0.0]},"l1_s5_t4":{"duration":4.53,"stepSec":0.04,"visemes":["sil","AA","AA","AA","AA","PP","PP","sil","sil","AA","AA","CH","DD","DD","EH","EH","PP","PP","AA","PP","PP","OO","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","OO","DD","DD","DD","DD","AA","DD","DD","EH","sil","sil","EH","PP","PP","AA","AA","AA","AA","AA","PP","PP","CH","AA","AA","AA","AA","CH","CH","AA","AA","CH","AA","AA","PP","PP","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","sil","PP","PP","AA","AA","AA","DD","sil","DD","CH","CH","CH","CH","AA","PP","PP","EH","EH","CH","CH","AA","AA","AA","CH","CH","EH","EH","CH","CH","OH","sil","sil"],"energy":[0.03,0.82,0.97,0.97,1.0,0.51,0.34,0.03,0.06,1.0,0.9,0.3,0.6,0.44,0.39,0.17,0.3,0.82,0.88,1.0,0.95,0.32,0.06,0.01,0.0,0.0,0.0,0.0,0.01,0.0,0.0,0.0,0.0,0.02,0.41,0.69,0.38,0.47,0.54,0.46,0.47,0.47,0.33,0.07,0.0,0.3,0.77,0.72,0.65,1.0,1.0,0.45,0.34,0.98,0.75,0.21,0.84,0.76,0.51,0.22,0.19,0.13,0.42,0.23,0.23,0.3,0.52,0.75,0.35,0.03,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.81,0.8,0.88,0.61,0.44,0.28,0.06,0.08,0.19,0.18,0.63,0.15,0.62,0.65,0.49,0.58,0.49,0.61,0.48,0.24,0.78,1.0,0.34,0.33,0.5,0.7,0.45,0.42,0.13,0.01,0.0]},"l1_s5_t5":{"duration":1.56,"stepSec":0.04,"visemes":["sil","DD","AA","AA","OO","OO","OO","AA","DD","AA","AA","AA","DD","AA","sil","sil","sil","sil","sil","sil","CH","CH","AA","AA","CH","AA","AA","PP","EH","EH","CH","AA","AA","DD","CH","CH","EH","sil","sil"],"energy":[0.03,0.3,1.0,0.85,0.78,1.0,0.76,0.74,0.51,0.35,0.19,0.35,0.31,0.14,0.01,0.0,0.0,0.0,0.0,0.04,0.14,0.17,0.59,0.32,0.36,0.25,1.0,0.79,0.43,0.39,0.34,0.3,0.25,0.16,0.23,0.29,0.15,0.05,0.01]}};

    let timingsPromise = null;
    function loadTimings() {
        if (!timingsPromise) {
            timingsPromise = Promise.resolve(INLINE_TIMINGS);
        }
        return timingsPromise;
    }

    // Shared sprite/plate image cache
    const spriteCache = {};
    function loadSpritePair(handId) {
        if (spriteCache[handId]) return spriteCache[handId];
        const entry = { sprite: null, plate: null };
        const spr = new Image();
        spr.src = `assets/scenes/sprites/${handId}_sprite.webp?v=2`;
        spr.onload = () => { entry.sprite = spr; };
        const plt = new Image();
        plt.src = `assets/scenes/sprites/${handId}_plate.webp?v=2`;
        plt.onload = () => { entry.plate = plt; };
        spriteCache[handId] = entry;
        return entry;
    }

    let cachedGrain = null;
    function getPaperGrain(ctx) {
        if (cachedGrain !== null) return cachedGrain;
        const tile = document.createElement('canvas');
        tile.width = 140;
        tile.height = 140;
        const tg = tile.getContext('2d');
        if (!tg) return null;
        const img = tg.createImageData(140, 140);
        const d = img.data;
        let seed = 0x51f2a9c3;
        for (let i = 0; i < d.length; i += 4) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            const v = (seed >>> 24) & 0xff;
            const shade = v > 128 ? 248 : 42;
            const alpha = Math.abs(v - 128) >> 4;
            d[i] = shade;
            d[i + 1] = shade - 2;
            d[i + 2] = shade - 5;
            d[i + 3] = alpha;
        }
        tg.putImageData(img, 0, 0);
        cachedGrain = ctx.createPattern(tile, 'repeat');
        return cachedGrain;
    }

    function drawSoftSkinPatch(ctx, x, y, w, h, skin) {
        ctx.save();
        ctx.fillStyle = skin;
        for (const [extra, alpha] of [[1.8, 0.25], [0.8, 0.55], [0, 0.97]]) {
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.roundRect(x - w / 2 - extra, y - h / 2 - extra, w + extra * 2, h + extra * 2, Math.min(w, h) * 0.42 + extra);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawClosedSmile(ctx, x, y, widthPx, skin, curveAmount, isPressed) {
        const scale = widthPx / 28;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        drawSoftSkinPatch(ctx, 0, 0.6, 30, 14.5, skin);
        ctx.strokeStyle = '#24201e';
        ctx.lineCap = 'round';
        ctx.lineWidth = isPressed ? 1.85 : 1.55;
        ctx.beginPath();
        if (isPressed) {
            // Bilabial PP closure: gently pressed lips
            ctx.moveTo(-10.5, 0.4);
            ctx.quadraticCurveTo(0, 1.4, 10.5, 0.4);
        } else {
            // Warm natural listening smile
            const bend = 2.6 + (curveAmount || 0.4) * 3.0;
            ctx.moveTo(-9.5, -0.4);
            ctx.quadraticCurveTo(0, bend, 9.5, -0.7);
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawViseme(ctx, x, y, widthPx, mouthPctW, skin, viseme, energy) {
        if (!viseme || viseme === 'sil') return;
        if (viseme === 'PP') {
            drawClosedSmile(ctx, x, y, widthPx * 1.15, skin, 0.12, true);
            return;
        }
        const shape = MOUTHS[viseme] || MOUTHS.DD;
        // DPR-independent scale boost so medium-shot faces (mouthPctW < 1.8%) have unmistakably clear lip-sync
        const boost = mouthPctW < 1.8 ? 1.38 : 1.16;
        const scale = (widthPx * boost) / 28;
        const e = Math.max(0, Math.min(1, energy || 0.5));
        const openY = 0.88 + e * 0.48;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale * openY);
        drawSoftSkinPatch(ctx, 0, 0.4, 29, 13.5 / openY, skin);
        const pen = new Path2D(shape[0]);
        ctx.fillStyle = '#4a1b17';
        ctx.fill(pen);
        ctx.save();
        ctx.clip(pen);
        if (shape[1]) {
            ctx.fillStyle = '#fffaf0';
            ctx.fill(new Path2D(shape[1]));
        }
        if (shape[2]) {
            ctx.fillStyle = '#dc7c6c';
            ctx.fill(new Path2D(shape[2]));
        }
        ctx.restore();
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.85 / Math.sqrt(openY);
        ctx.strokeStyle = '#1e1917';
        ctx.stroke(pen);
        ctx.restore();
    }

    function drawEyesOverlay(ctx, eyesPct, w, h, mouthWPx, skin, mode) {
        if (!eyesPct) return;
        const [lx, ly, rx, ry] = eyesPct;
        const r = Math.max(2.6, mouthWPx * 0.23);
        for (const [ex, ey] of [[lx * w / 100, ly * h / 100], [rx * w / 100, ry * h / 100]]) {
            ctx.save();
            ctx.translate(ex, ey);
            drawSoftSkinPatch(ctx, 0, 0, r * 2.5, r * 2.2, skin);
            ctx.strokeStyle = '#24201e';
            ctx.lineWidth = Math.max(1.3, r * 0.42);
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (mode === 'happy') {
                // Warm upward happy crescent (^ ^)
                ctx.moveTo(-r * 0.95, r * 0.25);
                ctx.quadraticCurveTo(0, -r * 0.85, r * 0.95, r * 0.25);
            } else {
                // Natural closed blink
                ctx.moveTo(-r * 0.95, 0.2);
                ctx.quadraticCurveTo(0, r * 0.55, r * 0.95, 0.1);
            }
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawBrowsOverlay(ctx, browsPct, w, h, mouthWPx, skin, liftAmt, tiltAmt) {
        if (!browsPct || Math.abs(liftAmt) < 0.08) return;
        const [lx, ly, rx, ry] = browsPct;
        const bw = Math.max(4.0, mouthWPx * 0.34);
        const bh = Math.max(2.2, mouthWPx * 0.16);
        const dy = -liftAmt * mouthWPx * 0.17;
        const pts = [[lx * w / 100, ly * h / 100, -1], [rx * w / 100, ry * h / 100, 1]];
        for (const [bx, by, side] of pts) {
            ctx.save();
            // Cover static base brow cleanly with feathered skin patch
            drawSoftSkinPatch(ctx, bx, by, bw * 2.15, bh * 2.4, skin);
            // Draw expressive lifted/arched brow
            ctx.translate(bx, by + dy);
            ctx.rotate(side * (tiltAmt || 0) * -0.18);
            ctx.strokeStyle = '#24201e';
            ctx.lineWidth = Math.max(1.3, mouthWPx * 0.085);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-bw * 0.72, bh * 0.25);
            ctx.quadraticCurveTo(0, -bh * (0.45 + liftAmt * 0.35), bw * 0.72, bh * 0.25);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawCheekBlush(ctx, eyesPct, mouthPct, w, h, mouthWPx, alpha) {
        if (!eyesPct || !mouthPct || alpha <= 0.01) return;
        const [lx, ly, rx, ry] = eyesPct;
        const my = (mouthPct[1] / 100) * h;
        const rad = mouthWPx * 0.42;
        const cheeks = [
            [(lx / 100) * w - mouthWPx * 0.18, ((ly / 100) * h + my) * 0.52],
            [(rx / 100) * w + mouthWPx * 0.18, ((ry / 100) * h + my) * 0.52]
        ];
        ctx.save();
        for (const [cx, cy] of cheeks) {
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
            grad.addColorStop(0, `rgba(216, 102, 82, ${alpha.toFixed(3)})`);
            grad.addColorStop(1, 'rgba(216, 102, 82, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rad * 1.15, rad * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawHandGesture(ctx, handCfg, w, h, activeWeight, energy, nowSec, turnElapsed) {
        if (!handCfg || activeWeight <= 0.005) return;
        const pair = spriteCache[handCfg.id];
        if (!pair || !pair.sprite || !pair.plate) return;

        const [bx, by, bw, bh] = handCfg.box;
        const dx = bx * w;
        const dy = by * h;
        const dw = bw * w;
        const dh = bh * h;
        const px = handCfg.pivot[0] * w;
        const py = handCfg.pivot[1] * h;

        let angleDeg = 0;
        let liftPx = 0;

        if (handCfg.style === 'wave') {
            // Friendly energetic wrist wave on "ओइ विकास, के छ खबर?"
            const wave = Math.sin(nowSec * 9.5);
            angleDeg = wave * 11.5 * activeWeight;
            liftPx = -Math.abs(wave) * (h * 0.003) * activeWeight;
        } else if (handCfg.style === 'talk') {
            // Conversational open-palm emphasis synced to vocal energy + organic cadence
            const beat = Math.sin(nowSec * 4.8) * 0.5 + 0.5;
            const pulse = 0.35 + energy * 0.65;
            angleDeg = (-7.5 * pulse + beat * 3.8) * activeWeight;
            liftPx = -(h * 0.0045) * pulse * activeWeight;
        } else if (handCfg.style === 'namaste' || handCfg.style === 'namaste_right') {
            // Pure calm upward Namaste lift with zero backward rotation
            const tNorm = Math.max(0, Math.min(1, turnElapsed / 0.85));
            const envelope = tNorm < 1 ? Math.sin(tNorm * Math.PI) : 0;
            angleDeg = 0;
            liftPx = -(h * 0.0042) * envelope * activeWeight;
        }

        // 1. Paint clean background plate to prevent any double-hand ghosting
        ctx.drawImage(pair.plate, dx, dy, dw, dh);

        // 2. Paint animated hand sprite pivoting cleanly around wrist/elbow
        ctx.save();
        ctx.translate(px, py + liftPx);
        ctx.rotate((angleDeg * Math.PI) / 180);
        ctx.drawImage(pair.sprite, dx - px, dy - py, dw, dh);
        ctx.restore();
    }

    // Track active player so only one scene speaks at a time
    let activeController = null;

    class ScenePlayer {
        constructor(container, sceneId) {
            this.container = container;
            this.sceneId = sceneId;
            this.scene = SCENES[sceneId];
            this.turnIndex = 0;
            this.isPlaying = false;
            this.autoAdvance = false;
            this.audio = new Audio();
            this.audio.preload = 'metadata';
            this.timings = {};
            this.images = {};
            this.prevBeatKey = null;
            this.currBeatKey = this.scene.turns[0].beat;
            this.beatFadeStart = 0;
            this.rafId = 0;
            this.nextTimer = 0;
            this.smoothEnergy = 0;
            this.handWeights = {};
            this.camZoom = 1.0;
            this.camFocusX = 0.5;
            this.camFocusY = 0.45;
            this.motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
            this.reducedMotion = this.motionPreference.matches;
            this.visible = false;
            this.disposed = false;
            this.onMotionChange = () => {
                this.reducedMotion = this.motionPreference.matches;
                this.requestPaint();
            };
            this.motionPreference.addEventListener('change', this.onMotionChange);
            if ('IntersectionObserver' in window) {
                this.visibilityObserver = new IntersectionObserver(([entry]) => {
                    this.visible = entry.isIntersecting;
                    if (this.visible) this.requestPaint();
                });
                this.visibilityObserver.observe(this.container);
            } else {
                this.visible = true;
            }
            this.ringCircumference = 2 * Math.PI * 19;

            this.renderDOM();
            this.bindEvents();
            this.loadAssets();
            this.updateUI();
            this.requestPaint();
        }

        renderDOM() {
            const s = this.scene;
            const total = s.turns.length;
            this.container.innerHTML = `
                <div class="ns-card">
                    <div class="ns-header">
                        <div class="ns-meta">
                            <div class="ns-eyebrow">${s.eyebrow}</div>
                            <h4 class="ns-title">${s.title}</h4>
                            <p class="ns-desc">${s.description}</p>
                        </div>
                        <div class="ns-controls">
                            <div class="ns-stepper">
                                <button type="button" class="ns-step-btn ns-prev" aria-label="Previous line">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                                </button>
                                <span class="ns-counter">1 / ${total}</span>
                                <button type="button" class="ns-step-btn ns-next" aria-label="Next line">
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                                </button>
                            </div>
                            <div class="ns-play-wrap">
                                <svg class="ns-ring" viewBox="0 0 44 44" aria-hidden="true">
                                    <circle class="ns-ring-track" cx="22" cy="22" r="19"></circle>
                                    <circle class="ns-ring-progress" cx="22" cy="22" r="19"
                                        stroke-dasharray="${this.ringCircumference.toFixed(2)}"
                                        stroke-dashoffset="${this.ringCircumference.toFixed(2)}"></circle>
                                </svg>
                                <button type="button" class="ns-play-btn" aria-label="Play scene">
                                    <svg class="ns-icon-play" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
                                    <svg class="ns-icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:none"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="ns-stage">
                        <canvas class="ns-canvas" aria-hidden="true"></canvas>
                        <div class="ns-bubble" role="button" tabindex="0" title="Click to replay this line">
                            <div class="ns-bubble-ne"></div>
                            <div class="ns-bubble-rom"></div>
                            <div class="ns-bubble-en"></div>
                            <div class="ns-bubble-tail"></div>
                        </div>
                        <div class="ns-pills">
                            ${s.cast.map(name => `<span class="ns-pill" data-actor="${name}">${name}</span>`).join('')}
                        </div>
                    </div>
                    <div class="ns-footer">
                        <p class="ns-note"><strong>Pragmatic note:</strong> ${s.note}</p>
                        <button type="button" class="ns-en-toggle" aria-pressed="false">Hide EN</button>
                    </div>
                </div>
            `;

            this.card = this.container.querySelector('.ns-card');
            this.stage = this.container.querySelector('.ns-stage');
            this.canvas = this.container.querySelector('.ns-canvas');
            this.ctx = this.canvas.getContext('2d', { alpha: false });
            this.bubble = this.container.querySelector('.ns-bubble');
            this.bubbleNe = this.container.querySelector('.ns-bubble-ne');
            this.bubbleRom = this.container.querySelector('.ns-bubble-rom');
            this.bubbleEn = this.container.querySelector('.ns-bubble-en');
            this.bubbleTail = this.container.querySelector('.ns-bubble-tail');
            this.prevBtn = this.container.querySelector('.ns-prev');
            this.nextBtn = this.container.querySelector('.ns-next');
            this.counterEl = this.container.querySelector('.ns-counter');
            this.playBtn = this.container.querySelector('.ns-play-btn');
            this.playIcon = this.container.querySelector('.ns-icon-play');
            this.pauseIcon = this.container.querySelector('.ns-icon-pause');
            this.ringProgress = this.container.querySelector('.ns-ring-progress');
            this.enToggle = this.container.querySelector('.ns-en-toggle');
            this.pills = Object.fromEntries(
                Array.from(this.container.querySelectorAll('.ns-pill')).map(el => [el.dataset.actor, el])
            );
        }

        bindEvents() {
            this.prevBtn.addEventListener('click', () => {
                if (this.turnIndex > 0) {
                    this.goToTurn(this.turnIndex - 1, true, false);
                }
            });

            this.nextBtn.addEventListener('click', () => {
                if (this.turnIndex < this.scene.turns.length - 1) {
                    this.goToTurn(this.turnIndex + 1, true, false);
                }
            });

            this.playBtn.addEventListener('click', () => {
                if (this.isPlaying) {
                    this.pause();
                } else {
                    if (this.turnIndex === this.scene.turns.length - 1 && this.audio.ended) {
                        this.turnIndex = 0;
                    }
                    this.playCurrent(true);
                }
            });

            this.bubble.addEventListener('click', () => {
                this.playCurrent(false);
            });
            this.bubble.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.playCurrent(false);
                }
            });

            this.enToggle.addEventListener('click', () => {
                const hidden = this.card.classList.toggle('is-en-hidden');
                this.enToggle.textContent = hidden ? 'Show EN' : 'Hide EN';
                this.enToggle.setAttribute('aria-pressed', String(hidden));
            });

            this.audio.addEventListener('ended', () => {
                if (this.autoAdvance && this.turnIndex < this.scene.turns.length - 1) {
                    this.nextTimer = window.setTimeout(() => {
                        if (!this.isPlaying) return;
                        this.goToTurn(this.turnIndex + 1, true, true);
                    }, 360);
                } else {
                    this.isPlaying = false;
                    this.autoAdvance = false;
                    this.syncPlayIcons();
                    this.updateRing(1);
                }
            });

            this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
            this.resizeObserver.observe(this.stage);
            this.resizeCanvas();
        }

        loadAssets() {
            loadTimings().then(data => { this.timings = data || {}; });
            for (const [key, beat] of Object.entries(this.scene.beats)) {
                const img = new Image();
                img.onload = () => { this.images[key] = img; this.requestPaint(); };
                img.src = beat.image;
                for (const actor of Object.values(beat.actors)) {
                    if (actor.hand) loadSpritePair(actor.hand.id);
                }
            }
        }

        resizeCanvas() {
            const rect = this.stage.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const w = Math.max(1, Math.round(rect.width * dpr));
            const h = Math.max(1, Math.round(rect.height * dpr));
            if (this.canvas.width !== w || this.canvas.height !== h) {
                this.canvas.width = w;
                this.canvas.height = h;
                this.requestPaint();
            }
        }

        goToTurn(index, playAudio, continueSequence) {
            window.clearTimeout(this.nextTimer);
            const nextBeat = this.scene.turns[index].beat;
            if (nextBeat !== this.currBeatKey) {
                this.prevBeatKey = this.currBeatKey;
                this.currBeatKey = nextBeat;
                this.beatFadeStart = performance.now();
            }
            this.turnIndex = index;
            this.updateUI();
            if (playAudio) {
                this.playCurrent(continueSequence);
            } else {
                this.pause();
            }
        }

        playCurrent(autoAdvance) {
            if (activeController && activeController !== this) {
                activeController.pause();
            }
            activeController = this;
            window.clearTimeout(this.nextTimer);

            const turn = this.scene.turns[this.turnIndex];
            this.autoAdvance = Boolean(autoAdvance);
            this.isPlaying = true;
            this.syncPlayIcons();
            this.updateUI();

            const src = `assets/scenes/audio/${turn.id}.mp3?v=4`;
            if (!this.audio.src.endsWith(src)) {
                this.audio.src = src;
            }
            this.audio.currentTime = 0;
            this.requestPaint();
            this.audio.play().catch(() => {
                this.isPlaying = false;
                this.syncPlayIcons();
            });
        }

        pause() {
            window.clearTimeout(this.nextTimer);
            this.audio.pause();
            this.isPlaying = false;
            this.autoAdvance = false;
            this.syncPlayIcons();
            this.requestPaint();
        }

        syncPlayIcons() {
            this.playIcon.style.display = this.isPlaying ? 'none' : '';
            this.pauseIcon.style.display = this.isPlaying ? '' : 'none';
            this.playBtn.setAttribute('aria-label', this.isPlaying ? 'Pause scene' : 'Play scene');
        }

        updateRing(fraction) {
            const clamped = Math.max(0, Math.min(1, fraction));
            const offset = this.ringCircumference * (1 - clamped);
            this.ringProgress.style.strokeDashoffset = offset.toFixed(2);
        }

        updateUI() {
            const turn = this.scene.turns[this.turnIndex];
            const total = this.scene.turns.length;
            const beat = this.scene.beats[turn.beat];
            const actor = beat.actors[turn.speaker];

            this.counterEl.textContent = `${this.turnIndex + 1} / ${total}`;
            this.prevBtn.disabled = this.turnIndex === 0;
            this.nextBtn.disabled = this.turnIndex === total - 1;

            this.bubbleNe.textContent = turn.ne;
            this.bubbleRom.textContent = turn.rom;
            this.bubbleEn.textContent = turn.en;

            const actorX = actor ? actor.x : 50;
            const bubbleCenter = Math.max(28, Math.min(72, actorX));
            this.bubble.style.left = `${bubbleCenter}%`;
            const tailOffsetPct = Math.max(16, Math.min(84, 50 + (actorX - bubbleCenter) * 1.45));
            this.bubbleTail.style.left = `${tailOffsetPct}%`;

            for (const name of this.scene.cast) {
                const pill = this.pills[name];
                const pos = beat.actors[name];
                if (!pill) continue;
                if (pos) {
                    pill.style.left = `${pos.x}%`;
                    pill.classList.remove('is-hidden');
                    pill.classList.toggle('is-active', name === turn.speaker);
                } else {
                    pill.classList.add('is-hidden');
                    pill.classList.remove('is-active');
                }
            }

            if (!this.isPlaying) {
                this.updateRing((this.turnIndex + 1) / total);
            }
        }

        sampleSpeechState() {
            if (!this.isPlaying || this.audio.paused) {
                this.smoothEnergy += (0 - this.smoothEnergy) * 0.25;
                return { viseme: 'sil', energy: this.smoothEnergy, t: 0 };
            }
            const turn = this.scene.turns[this.turnIndex];
            const track = this.timings[turn.id];
            const t = this.audio.currentTime || 0;
            if (!track || !track.visemes || !track.visemes.length) {
                return { viseme: 'sil', energy: 0, t };
            }
            const step = track.stepSec || 0.04;
            const exact = t / step;
            const idx = Math.floor(exact);
            const frac = exact - idx;
            const viseme = track.visemes[idx] || 'sil';
            const eArr = track.energy;
            let rawEnergy = viseme === 'sil' ? 0 : 0.55;
            if (eArr && eArr.length) {
                const e0 = eArr[Math.min(idx, eArr.length - 1)] || 0;
                const e1 = eArr[Math.min(idx + 1, eArr.length - 1)] || e0;
                rawEnergy = e0 + (e1 - e0) * frac;
            }
            this.smoothEnergy += (rawEnergy - this.smoothEnergy) * 0.42;
            return { viseme, energy: this.smoothEnergy, t };
        }

        paintBeat(beatKey, alpha, nowSec, turn, speech) {
            const img = this.images[beatKey];
            const beat = this.scene.beats[beatKey];
            if (!img || !beat) return;

            const w = this.canvas.width;
            const h = this.canvas.height;
            const ctx = this.ctx;
            const activeSpeaker = turn.speaker;
            const mood = MOODS[turn.mood] || MOODS.casual;
            const speakingNow = this.isPlaying && !this.audio.paused;

            ctx.save();
            ctx.globalAlpha = alpha;

            // Smooth Artico-style camera push toward the active speaker's face so mouth & expressions read clearly
            const speaker = beat.actors[activeSpeaker];
            const isMediumShot = speaker && speaker.mouth[2] < 1.8;
            const targetZoom = (speakingNow && !this.reducedMotion) ? (isMediumShot ? 1.16 : 1.08) : 1.0;
            const targetFX = (speakingNow && speaker) ? speaker.mouth[0] / 100 : 0.5;
            const targetFY = (speakingNow && speaker) ? Math.max(0.32, Math.min(0.62, speaker.mouth[1] / 100)) : 0.48;
            this.camZoom += (targetZoom - this.camZoom) * 0.08;
            this.camFocusX += (targetFX - this.camFocusX) * 0.08;
            this.camFocusY += (targetFY - this.camFocusY) * 0.08;
            const zoom = this.camZoom;
            // Clamp pan so image edges never pull inside the stage
            const maxPanX = w * (zoom - 1) * 0.5;
            const maxPanY = h * (zoom - 1) * 0.5;
            const panX = Math.max(-maxPanX, Math.min(maxPanX, (0.5 - this.camFocusX) * w * (zoom - 1) * 1.6));
            const panY = Math.max(-maxPanY, Math.min(maxPanY, (0.48 - this.camFocusY) * h * (zoom - 1) * 1.4));

            // Subtle 8fps 3-phase hand-ink boil during active playback
            const boilIdx = (speakingNow && !this.reducedMotion) ? (Math.floor(nowSec * 8) % 3) : 0;
            const [bx, by, brot] = BOIL_OFFSETS[boilIdx];

            ctx.translate(w / 2 + panX + bx, h / 2 + panY + by);
            if (brot) ctx.rotate(brot);
            ctx.scale(zoom, zoom);
            ctx.translate(-w / 2, -h / 2);

            ctx.drawImage(img, 0, 0, w, h);

            // 1. Paint animated hand gestures first (clean plate + pivoted hand sprite)
            for (const [name, info] of Object.entries(beat.actors)) {
                if (!info.hand || this.reducedMotion) continue;
                const isNamaste = info.hand.style === 'namaste' || info.hand.style === 'namaste_right';
                const isHeroActive = speakingNow && name === activeSpeaker && (!isNamaste || turn.mood === 'respect' || turn.mood === 'greet');
                const targetW = isHeroActive ? 1 : 0;
                const prevW = this.handWeights[info.hand.id] || 0;
                const nextW = prevW + (targetW - prevW) * (isHeroActive ? 0.22 : 0.14);
                this.handWeights[info.hand.id] = nextW;
                drawHandGesture(ctx, info.hand, w, h, nextW, speech.energy, nowSec, speech.t);
            }

            // 2. Paint facial expressions (cheek blush, eyebrows, eye blinks/crescents, phoneme+energy mouth)
            let actorIdx = 0;
            for (const [name, info] of Object.entries(beat.actors)) {
                const mouthX = (info.mouth[0] / 100) * w;
                const mouthY = (info.mouth[1] / 100) * h;
                const mouthW = (info.mouth[2] / 100) * w;
                const isSpeaker = name === activeSpeaker;

                // Subtle warm cheek blush on warm/greet/respect turns
                if (speakingNow && isSpeaker && mood.blush > 0) {
                    const blushAlpha = mood.blush * (0.55 + speech.energy * 0.45);
                    drawCheekBlush(ctx, info.eyes, info.mouth, w, h, mouthW, blushAlpha);
                }

                // Animated hand-inked eyebrows (lift with mood + vocal emphasis)
                if (!this.reducedMotion && speakingNow && isSpeaker) {
                    const emphasis = speech.energy * 0.55 + Math.max(0, Math.sin(nowSec * 3.6)) * 0.18;
                    const lift = Math.min(1.15, mood.browLift * (0.55 + emphasis));
                    drawBrowsOverlay(ctx, info.brows, w, h, mouthW, info.skin, lift, mood.browTilt);
                }

                // Eyes: happy smiling crescents on warm/greet peaks, otherwise natural staggered blinks
                if (!this.reducedMotion) {
                    const showHappyCrescent = speakingNow && isSpeaker && mood.happyEyes &&
                        ((speech.t > 0.08 && speech.t < 0.62) || speech.energy > 0.72);
                    if (showHappyCrescent) {
                        drawEyesOverlay(ctx, info.eyes, w, h, mouthW, info.skin, 'happy');
                    } else {
                        const phase = (nowSec + actorIdx * 1.47) % 3.8;
                        if (phase > 3.66) {
                            drawEyesOverlay(ctx, info.eyes, w, h, mouthW, info.skin, 'blink');
                        }
                    }
                }

                // Mouth: phoneme+energy viseme when speaking, or clean closed smile over open-mouth base art when silent/listening
                if (speakingNow && isSpeaker && speech.viseme !== 'sil') {
                    drawViseme(ctx, mouthX, mouthY, mouthW, info.mouth[2], info.skin, speech.viseme, speech.energy);
                } else if (info.baseOpen) {
                    drawClosedSmile(ctx, mouthX, mouthY, mouthW, info.skin, mood.smileCurve, false);
                }

                actorIdx++;
            }

            ctx.restore();
        }

        requestPaint() {
            if (this.rafId || this.disposed || !this.visible) return;
            this.rafId = window.requestAnimationFrame(ts => {
                this.rafId = 0;
                if (!this.visible) return;
                if (!this.container.isConnected) {
                    this.destroy();
                    return;
                }
                const w = this.canvas.width;
                const h = this.canvas.height;
                const ctx = this.ctx;
                const nowSec = ts / 1000;
                const turn = this.scene.turns[this.turnIndex];
                const speech = this.sampleSpeechState();

                if (this.isPlaying && this.audio.duration > 0) {
                    const total = this.scene.turns.length;
                    const turnFrac = Math.min(1, this.audio.currentTime / this.audio.duration);
                    this.updateRing((this.turnIndex + turnFrac) / total);
                }

                ctx.fillStyle = '#e9dcc8';
                ctx.fillRect(0, 0, w, h);

                const fadeDur = this.reducedMotion ? 1 : 380;
                const elapsed = ts - this.beatFadeStart;
                if (this.prevBeatKey && elapsed < fadeDur) {
                    const mix = Math.max(0, Math.min(1, elapsed / fadeDur));
                    this.paintBeat(this.prevBeatKey, 1, nowSec, turn, { viseme: 'sil', energy: 0, t: 0 });
                    this.paintBeat(this.currBeatKey, mix, nowSec, turn, speech);
                } else {
                    this.prevBeatKey = null;
                    this.paintBeat(this.currBeatKey, 1, nowSec, turn, speech);
                }

                const grain = getPaperGrain(ctx);
                if (grain) {
                    ctx.save();
                    ctx.fillStyle = grain;
                    ctx.fillRect(0, 0, w, h);
                    ctx.restore();
                }

                // A static frame needs no recurring canvas work. Audio stays
                // in charge of playback and can carry on while offscreen.
                if (this.isPlaying || this.prevBeatKey ||
                    Math.abs(this.camZoom - 1) > 0.002 || this.smoothEnergy > 0.015) {
                    this.requestPaint();
                }
            });
        }

        destroy() {
            this.disposed = true;
            this.visibilityObserver?.disconnect();
            this.motionPreference.removeEventListener('change', this.onMotionChange);
            window.cancelAnimationFrame(this.rafId);
            window.clearTimeout(this.nextTimer);
            this.audio.pause();
            this.resizeObserver?.disconnect();
            if (activeController === this) activeController = null;
        }
    }

    const mountedPlayers = new WeakMap();

    function mountAll(root) {
        const scope = root || document;
        scope.querySelectorAll('.nepali-scene-player[data-scene-id]').forEach((el) => {
            if (el.dataset.sceneMounted === '1') return;
            const sceneId = el.dataset.sceneId;
            if (!SCENES[sceneId]) return;
            el.dataset.sceneMounted = '1';
            mountedPlayers.set(el, new ScenePlayer(el, sceneId));
        });
    }

    window.NepaliScenePlayer = {
        mount: mountAll,
        unmount(root) {
            root.querySelectorAll('.nepali-scene-player[data-scene-mounted]').forEach(el => {
                mountedPlayers.get(el)?.destroy();
                mountedPlayers.delete(el);
                delete el.dataset.sceneMounted;
            });
        },
        scenes: SCENES
    };
})();

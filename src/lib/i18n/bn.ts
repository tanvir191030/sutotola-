export function toBengaliDigits(input: number | string): string {
  const map: Record<string, string> = {
    '0': '০',
    '1': '১',
    '2': '২',
    '3': '৩',
    '4': '৪',
    '5': '৫',
    '6': '৬',
    '7': '৭',
    '8': '৮',
    '9': '৯',
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] ?? d);
}

export function toAsciiDigits(input: string): string {
  const map: Record<string, string> = {
    '০': '0',
    '১': '1',
    '২': '2',
    '৩': '3',
    '৪': '4',
    '৫': '5',
    '৬': '6',
    '৭': '7',
    '৮': '8',
    '৯': '9',
  };
  return input.replace(/[০-৯]/g, (d) => map[d] ?? d);
}

export const CAMPUS_ONE_LINERS: readonly string[] = [
  'ল্যাব রিপোর্ট কালকে জমা। আজকে শুধু কভার পেজ বানিয়েছি।',
  'তেজগাঁওয়ের জ্যামে বসে ভাবছি, হাঁটলেই আগে পৌঁছাতাম।',
  'সিনিয়র ভাই বলেছেন চিন্তা নেই। চিন্তা তখনই শুরু।',
  'বৃষ্টি নামলেই ছাতাটা হলে কিংবা বাসায় থাকে।',
  'অ্যাসাইনমেন্ট কপি করেছি, ভুল করে বন্ধুর রোল নম্বরটাও।',
  'সকাল ৮টার ক্লাসে যেতে অ্যালার্ম ৭টা দিয়েছি। সাতটাই বন্ধ করেছি।',
];

export const CAMPUS_PERSONAS: readonly string[] = [
  'সামনের সারির সাইকেল',
  'টং-এর চায়ের কাপ',
  'বুনন নোটবুক',
  'সন্ধ্যার রিকশা',
  'ব্যাকবেঞ্চের কলম',
  'তেজগাঁওয়ের বাতাস',
  'রঙিন সুতার রিল',
  'মাঠের ঘাসফড়িং',
];

export type MoodId = 'any' | 'tong' | 'field' | 'lab';

export const MOOD_LABELS_BN: Record<MoodId, string> = {
  any: 'সব মুড',
  tong: 'চায়ের টং',
  field: 'মাঠের বিকেল',
  lab: 'রাতের পড়া',
};

export const ICEBREAKERS_BY_MOOD: Record<MoodId, readonly string[]> = {
  any: [
    'টংয়ের মালাই চা নাকি ক্যান্টিনের সিঙ্গারা — কোনটা আগে?',
    'আজকে ক্লাস কেমন গেল নাকি প্রক্সি দিয়েছো?',
    'ক্যাম্পাসের কোন জায়গাটা তোমার সবচেয়ে প্রিয়?',
    'টার্ম ফাইনালের পড়াশোনা কি শুরু হয়েছে নাকি এখনো "কাল থেকে"?',
    'সকাল ৮টার ক্লাস নাকি রাত ২টার ল্যাব রিপোর্ট — কোনটা বেশি কষ্টের?',
    'হলের খাবার নিয়ে একটা সৎ রিভিউ দাও তো!',
  ],
  tong: [
    'দুধ চা নাকি লেবু চা — টংয়ে গিয়ে কোনটা অর্ডার দাও?',
    'বিকেলে টংয়ে আড্ডা দিলে কতক্ষণ যে কেটে যায় টেরই পাওয়া যায় না!',
    'চা খাওয়ার সময় বিস্কুট নাকি কেক — কোনটা ছাড়া চলেই না?',
    'ক্যাম্পাসের কোন টংয়ের চা তোমার কাছে সেরা?',
  ],
  field: [
    'বিকেলে বুটেক্স মাঠে বসে বাতাস খাওয়ার অনুভূতিটাই আলাদা, তাই না?',
    'মাঠে খেলতে ভালো লাগে নাকি শুধু বসে আড্ডা দিতে?',
    'বৃষ্টির দিনে ক্যাম্পাস মাঠ নাকি সন্ধ্যার রোদ — কোনটা বেশি সুন্দর?',
    'আজকে ক্যাম্পাসে ছিলে নাকি বাসায়?',
  ],
  lab: [
    'ল্যাব রিপোর্ট কতদূর? নাকি এখনো কভার পেজ বানানো বাকি?',
    'রাত জেগে পড়ার সময় কফি নাকি গান — কোনটা বাঁচিয়ে রাখে?',
    'কোন সাবজেক্টটা সবচেয়ে বেশি প্যারা দিচ্ছে এই সেমিস্টারে?',
    'অ্যাসাইনমেন্ট কি নিজে লিখছো নাকি বন্ধুরটা দেখে?',
  ],
};

export interface ThisOrThatQuestion {
  id: string;
  a: string;
  b: string;
}

export const THIS_OR_THAT_QUESTIONS: readonly ThisOrThatQuestion[] = [
  { id: 'tea', a: 'টংয়ের দুধ চা', b: 'লেবু চা' },
  { id: 'class', a: 'সকাল ৮টার ক্লাস', b: 'বিকেল ৪টার ল্যাব' },
  { id: 'seat', a: 'সামনের বেঞ্চ', b: 'ব্যাকবেঞ্চ' },
  { id: 'weather', a: 'বৃষ্টিভেজা ক্যাম্পাস', b: 'শীতের সকাল' },
  { id: 'study', a: 'রাত জেগে পড়া', b: 'ভোরবেলা পড়া' },
  { id: 'snack', a: 'ক্যান্টিনের সিঙ্গারা', b: 'টংয়ের বান-চা' },
  { id: 'vibe', a: 'মাঠের আড্ডা', b: 'রুমের নীরবতা' },
  { id: 'exam', a: 'এক সপ্তাহ আগে প্রস্তুতি', b: 'পরীক্ষার আগের রাত' },
];

export interface TruthDareCard {
  id: string;
  kind: 'truth' | 'dare';
  text: string;
}

export const TRUTH_DARE_DECK: readonly TruthDareCard[] = [
  { id: 't1', kind: 'truth', text: 'শেষ কবে ক্লাসে গিয়েও কিছুই বুঝতে পারোনি?' },
  { id: 't2', kind: 'truth', text: 'ক্যাম্পাসের সবচেয়ে মজার কোনো স্মৃতি বলো।' },
  { id: 't3', kind: 'truth', text: 'অ্যাসাইনমেন্ট বা ল্যাব রিপোর্ট কি কখনো শেষ ১০ মিনিটে লিখেছো?' },
  { id: 't4', kind: 'truth', text: 'সকাল ৮টার ক্লাসের জন্য সর্বোচ্চ কয়টা অ্যালার্ম দিয়েছো?' },
  { id: 't5', kind: 'truth', text: 'তোমার মতে ক্যাম্পাসের সেরা খাবার কোনটা?' },
  { id: 't6', kind: 'truth', text: 'ক্যাম্পাসে প্রথম দিনের কথা মনে আছে? কেমন লেগেছিল?' },
  { id: 'd1', kind: 'dare', text: 'এখনই তোমার আশেপাশে থাকা ৩টা জিনিসের নাম বাংলায় লেখো!' },
  { id: 'd2', kind: 'dare', text: 'আগামী ৩টা মেসেজ একদম সাধু ভাষায় (যেমন: করিতেছি, যাইতেছি) লেখো!' },
  { id: 'd3', kind: 'dare', text: 'বুটেক্স ক্যাম্পাস নিয়ে ২ লাইনের একটা তাৎক্ষণিক ছড়া বানিয়ে পাঠাও!' },
  { id: 'd4', kind: 'dare', text: 'শুধু ইমোজি ব্যবহার করে তোমার আজকের দিনটা বর্ণনা করো!' },
  { id: 'd5', kind: 'dare', text: 'একটা দারুণ গানের ২ লাইন লিখে পাঠাও যেটা এখন মাথায় ঘুরছে।' },
];

export const QUICK_REACTIONS: readonly string[] = ['❤️', '😂', '👍', '🔥', '😮'];

export const BN_COPY = {
  meta: {
    title: 'সুতোতলা — বুটেক্স ক্যাম্পাসের বেনামী আড্ডা',
    description:
      'বাংলাদেশ টেক্সটাইল বিশ্ববিদ্যালয়ের শিক্ষার্থীদের জন্য পরিচ্ছন্ন, গোপনীয় ও নান্দনিক বেনামী আড্ডার জায়গা।',
  },

  header: {
    brandName: 'সুতোতলা',
    aboutLink: 'সম্পর্কে',
    lightLabels: {
      day: 'দিন',
      evening: 'সন্ধ্যা',
      night: 'রাত',
    },
    lightToggleAria: 'ক্যাম্পাসের আলো পরিবর্তন করুন',
    verifiedBadge: 'BUTEX ভেরিফায়েড',
    guestBadge: 'গেস্ট',
  },

  landing: {
    heroTitle: 'সুতোতলায় আজকে কে আসবে?',
    choiceButex: 'BUTEX আড্ডা',
    choiceGuest: 'গেস্ট আড্ডা',
    moodHeading: 'নাকি কোনো মুডে বসবে?',
    moods: [
      { id: 'tong', title: 'চায়ের টং', hint: 'বিকেলের চা আর হালকা গল্প' },
      { id: 'field', title: 'মাঠের বিকেল', hint: 'ক্যাম্পাস মাঠের আড্ডা' },
      { id: 'lab', title: 'রাতের পড়া', hint: 'ল্যাব রিপোর্ট আর রাতজাগা' },
    ],
    onlineTemplate: 'এখন {count} জন সুতোতলায়',
    getBadgePill: 'BUTEX ব্যাজ নাও',
    verifiedPill: 'BUTEX ভেরিফায়েড সেশন চালু আছে',
    disclaimer: 'শিক্ষার্থীদের তৈরি • BUTEX এর অফিসিয়াল সাইট নয়',
  },

  entryModal: {
    title: 'কীভাবে ঢুকবে?',
    subtitle: 'কোনো চ্যাট বা স্টুডেন্ট আইডি ডাটাবেসে সংরক্ষণ করা হয় না।',
    tabStudent: 'BUTEX স্টুডেন্ট',
    tabGuest: 'গেস্ট হিসেবে ঢুকো',
    studentIdLabel: 'BUTEX স্টুডেন্ট আইডি',
    studentIdPlaceholder: 'যেমন: 22010501080 বা 20221101045',
    studentIdHint: 'আপনার ৮ থেকে ১২ সংখ্যার BUTEX স্টুডেন্ট আইডি লিখুন',
    studentIdLengthTemplate: '{current} সংখ্যা',
    campusCheckLabel: 'ক্যাম্পাস দ্রুত যাচাই (ঐচ্ছিক)',
    campusCheckQuestion: 'বুটেক্সের মূল ক্যাম্পাস ঢাকার কোন এলাকায়?',
    campusCheckOptions: [
      { id: 'tejgaon', label: 'তেজগাঁও', isCorrect: true },
      { id: 'dhanmondi', label: 'ধানমন্ডি', isCorrect: false },
      { id: 'uttara', label: 'উত্তরা', isCorrect: false },
    ],
    filterLabel: 'কার সাথে আড্ডা দেবে?',
    filterVerifiedOnly: 'শুধু BUTEX স্টুডেন্ট',
    filterEveryone: 'সবার সাথে (গেস্টসহ)',
    studentSubmitCta: 'ভেরিফাই করে ঢুকো',
    guestBody: 'আইডি ছাড়াই এক ক্লিকে বেনামী গেস্ট হিসেবে আড্ডায় যুক্ত হও।',
    guestSubmitCta: 'গেস্ট হিসেবে আড্ডা দিন',
    closeAria: 'বন্ধ করুন',
  },

  rulesModal: {
    title: 'আড্ডায় বসার আগে',
    subtitle: 'সুতোতলাকে সবার জন্য নিরাপদ ও সুন্দর রাখতে কয়েকটি সহজ নিয়ম:',
    rules: [
      'কারও নাম, ফোন নম্বর, ফেসবুক বা ইনস্টাগ্রাম আইডি শেয়ার করা যাবে না।',
      'ভদ্রতা বজায় রাখো—অশালীন ভাষা বা হয়রানি করলে ডিভাইস স্বয়ংক্রিয়ভাবে ব্যান হবে।',
      'যেকোনো সময় "পরের জন" বা "←" চেপে আড্ডা ছেড়ে যেতে পারবে।',
      'কোনো বার্তা বা স্টুডেন্ট আইডি ডাটাবেসে সংরক্ষণ করা হয় না—ট্যাব বন্ধেই সব মুছে যায়।',
      '৩ জন ভিন্ন ব্যবহারকারী রিপোর্ট করলে অভিযুক্ত ডিভাইস ব্যান হয়ে যাবে।',
    ],
    laterCta: 'পরে',
    agreeCta: 'ঠিক আছে, চলো',
  },

  searching: {
    title: 'ক্যাম্পাসের কাউকে খোঁজা হচ্ছে...',
    subtitleVerified: 'শুধু BUTEX ভেরিফায়েড লবিতে তোমার জন্য সঙ্গী খুঁজছি।',
    subtitleEveryone: 'সুতোতলা লবিতে তোমার জন্য একজন সঙ্গী খুঁজছি।',
    cancelCta: 'অপেক্ষা করব না',
    seatYou: 'তুমি',
    seatWaiting: 'আসছে...',
    filterChipVerified: 'শুধু BUTEX স্টুডেন্ট',
    filterChipEveryone: 'সবার সাথে (গেস্টসহ)',
    switchAnyMoodCta: 'সব মুডে খুঁজো',
    moodRelaxedHint: 'একই মুডে কেউ না থাকায় এখন সবার সাথে মিলিয়ে দেখা হচ্ছে...',
  },

  chat: {
    sidebarWhoTitle: 'কে কে আছে',
    sidebarThemeTitle: 'থিম',
    peerConnectedVerified: 'অপরিচিত বন্ধু • BUTEX ভেরিফায়েড',
    peerConnectedGuest: 'অপরিচিত বন্ধু • গেস্ট',
    statusActive: 'যুক্ত আছে',
    statusTyping: 'লিখছে...',
    statusAway: 'বাইরে গেছে',
    youSubLabel: 'তুমি',
    leaveArmLabel: 'বের হবে?',
    nextButton: 'পরের জন',
    endChatButton: 'চ্যাট শেষ করুন',
    reportButton: 'রিপোর্ট',
    blockButton: 'ব্লক',
    menuAria: 'থিম, রিপোর্ট ও তথ্য',
    soundOnAria: 'সাউন্ড বন্ধ করুন',
    soundOffAria: 'সাউন্ড চালু করুন',
    gamesButton: 'মিনি গেম',
    gamesTitle: 'আড্ডার মিনি গেম',
    icebreakerTitle: 'কথা শুরু করতে পারো এখান থেকে',
    icebreakerShuffle: 'অন্য প্রশ্ন',
    replyingToSelf: 'নিজের বার্তার উত্তর দিচ্ছো',
    replyingToPeer: 'সঙ্গীর বার্তার উত্তর দিচ্ছো',
    replyAria: 'উত্তর দিন',
    reconnectedToast: 'আগের আড্ডায় সফলভাবে ফিরে এসেছো!',
    reconnectingBanner: 'আগের আড্ডায় পুনরায় যুক্ত হওয়ার চেষ্টা চলছে...',
    introFootnote: 'কোনো বার্তা সংরক্ষণ করা হয় না • শালীনতা বজায় রাখুন',
    typingIndicator: 'লিখছে...',
    msgSent: 'পাঠানো হয়েছে',
    msgSeen: 'দেখেছে',
    disconnectedNotice: 'অপরিচিত বন্ধু চ্যাট ছেড়ে চলে গেছে',
    disconnectedSub: 'চাইলে এখনই নতুন কারও সাথে আড্ডা শুরু করতে পারো।',
    inputPlaceholder: 'বার্তা লিখুন...',
    sendAria: 'পাঠান',
    backHomeButton: 'হোমে ফিরুন',
    charCounterTemplate: '{current}/৩০০',
    demoBarToggle: 'ডেমো',
    demoTriggerTyping: 'লিখছে...',
    demoTriggerWarning: 'সতর্কতা',
    demoTriggerDisconnect: 'চলে গেছে',
    demoTogglePeerTier: 'ভেরিফায়েড ↔ গেস্ট',
  },

  guards: {
    phoneBlocked:
      'নিরাপত্তার স্বার্থে চ্যাটে কোনো ফোন নম্বর বা সংখ্যায় লেখা নম্বর শেয়ার করা নিষিদ্ধ।',
    socialBlocked:
      'নিরাপত্তার স্বার্থে ফেসবুক, ইনস্টাগ্রাম, হোয়াটসঅ্যাপ, টেলিগ্রাম বা কোনো আইডি/লিংক শেয়ার করা যাবে না।',
    profanityBlocked:
      'সতর্কবার্তা: অনুগ্রহ করে শালীন ভাষা ব্যবহার করুন। বারবার নিয়ম ভাঙলে ডিভাইস ব্যান হবে।',
    rateLimited: 'একটু ধীরে পাঠান (প্রতি সেকেন্ডে সর্বোচ্চ ১টি বার্তা)।',
    tooLong: 'বার্তাটি সর্বোচ্চ ৩০০ অক্ষরের মধ্যে হতে হবে।',
    mediaBlocked: 'এখানে শুধুমাত্র সাধারণ টেক্সট বার্তা পাঠানো যাবে—ছবি বা ফাইল নয়।',
  },

  reportModal: {
    title: 'ব্যবহারকারীর বিরুদ্ধে রিপোর্ট',
    subtitle:
      'কী হয়েছে জানাও। ৩ জন ভিন্ন ব্যবহারকারী রিপোর্ট করলে অভিযুক্ত ডিভাইস স্বয়ংক্রিয়ভাবে ব্যান হবে। অপর পক্ষ জানতে পারবে না।',
    reasons: [
      { id: 'harassment', label: 'বিরক্ত বা অশালীন আচরণ করছে' },
      { id: 'contact', label: 'ফোন নম্বর বা সোশ্যাল আইডি চাইছে' },
      { id: 'spam', label: 'স্প্যাম বা অপ্রাসঙ্গিক বার্তা পাঠাচ্ছে' },
      { id: 'other', label: 'অন্যান্য নীতিমালা লঙ্ঘন' },
    ],
    confirmCta: 'রিপোর্ট করো',
    cancelCta: 'থাক',
    submittedToast: 'রিপোর্ট জমা হয়েছে। সুতোতলাকে নিরাপদ রাখতে ধন্যবাদ।',
  },
} as const;

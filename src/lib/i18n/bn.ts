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
    studentIdLabel: '১১ সংখ্যার BUTEX স্টুডেন্ট আইডি',
    studentIdPlaceholder: 'যেমন: 20221101045',
    studentIdHint: 'ফরম্যাট: বছর (৪) + ফ্যাকাল্টি (২) + বিভাগ (২) + রোল (৩)',
    studentIdLengthTemplate: '{current}/১১',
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

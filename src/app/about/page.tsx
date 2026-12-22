import Link from 'next/link';
import { SutotolaLogo } from '@/components/brand/SutotolaLogo';

const FAQS = [
  {
    q: 'সুতোতলা কি BUTEX-এর অফিসিয়াল ওয়েবসাইট?',
    a: 'না। এটি বুটেক্স শিক্ষার্থীদের জন্য তৈরি একটি আনঅফিশিয়াল কমিউনিটি আড্ডার জায়গা—বিশ্ববিদ্যালয় প্রশাসনের সাথে এর কোনো প্রাতিষ্ঠানিক সংযোগ নেই।',
  },
  {
    q: 'আমাদের চ্যাট বা স্টুডেন্ট আইডি কি কোথাও সেভ হয়?',
    a: 'কখনই না। কোনো বার্তা বা ১১ সংখ্যার স্টুডেন্ট আইডি ডাটাবেসে সংরক্ষণ করা হয় না। ট্যাব বন্ধ করলেই পুরো কথোপকথন মুছে যায়।',
  },
  {
    q: 'BUTEX ভেরিফায়েড ব্যাজ কীভাবে কাজ করে?',
    a: '১১ সংখ্যার বৈধ BUTEX স্টুডেন্ট আইডি ফরম্যাট যাচাই হলে শুধুমাত্র চলমান সেশনের জন্য তোমার নামের পাশে ভেরিফায়েড ব্যাজ দেখায় এবং তুমি চাইলে “শুধু BUTEX স্টুডেন্ট” ফিল্টারে আড্ডা দিতে পারো।',
  },
  {
    q: 'অশালীন আচরণ বা ফোন নম্বর শেয়ার করলে কী হয়?',
    a: 'ফোন নম্বর, ফেসবুক/ইনস্টাগ্রাম/টেলিগ্রাম আইডি বা লিংক স্বয়ংক্রিয়ভাবে ব্লক হয়। অশালীন ভাষা ব্যবহার করলে সতর্কবার্তা ও ৩য় বারে অটো-ব্যান, এবং ৩ জন ভিন্ন ব্যবহারকারী রিপোর্ট করলে ডিভাইস স্বয়ংক্রিয়ভাবে ব্লক হয়ে যায়।',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <main className="mx-auto max-w-[44rem] px-5 pt-6 pb-16 sm:px-6 sm:pt-10">
        {/* Top Brand Return Header */}
        <header className="mb-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 transition hover:opacity-85">
            <SutotolaLogo size={36} />
            <span className="text-lg font-semibold text-[var(--text)]">সুতোতলা</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-[12px] bg-[var(--accent)] px-4 text-sm font-medium text-white transition hover:bg-[var(--accent-press)]"
          >
            সুতোতলায় ফিরুন
          </Link>
        </header>

        {/* Intro */}
        <section className="mb-10">
          <h1 className="text-3xl font-semibold leading-tight text-[var(--text)] sm:text-4xl">
            সুতোতলা কী?
          </h1>
          <p className="mt-3 text-[15.5px] leading-[1.75] text-[var(--second)]">
            সুতোতলা হলো বুটেক্স ক্যাম্পাসের শিক্ষার্থীদের জন্য একটি নিরিবিলি, বেনামী আড্ডার জায়গা—যেখানে পরিচয় গোপন রেখেই চেনা ক্যাম্পাসের কারও সাথে বিকেলের চা, ল্যাব রিপোর্ট, কিংবা সন্ধ্যার গল্প করা যায়।
          </p>
        </section>

        {/* 3-Step How It Works */}
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold text-[var(--text)]">কীভাবে কাজ করে</h2>
          <ol className="space-y-3">
            {[
              'হোমপেজ থেকে “BUTEX আড্ডা” (১১ সংখ্যার আইডি ফরম্যাট যাচাই) অথবা এক ক্লিকে “গেস্ট আড্ডা” বেছে নাও।',
              'ভেরিফায়েড হলে “শুধু BUTEX স্টুডেন্ট” নাকি “সবার সাথে” কথা বলবে তা ঠিক করে আড্ডা শুরু করো।',
              'কথা বলার সময় ৬টি ক্যাম্পাস থিম বদলাতে পারো, আর ভালো না লাগলে যেকোনো মুহূর্তে “পরের জন” চাপো।',
            ].map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-[14px] border border-[var(--line-soft)] bg-[var(--raised)] px-4 py-3 text-sm leading-[1.65] text-[var(--text)]"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-semibold text-white">
                  {['১', '২', '৩'][i]}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section className="mb-12">
          <h2 className="mb-4 text-xl font-semibold text-[var(--text)]">সাধারণ প্রশ্ন</h2>
          <div className="divide-y divide-[var(--line-soft)] border-t border-b border-[var(--line-soft)]">
            {FAQS.map((item, idx) => (
              <div key={idx} className="py-4">
                <h3 className="text-[15px] font-semibold text-[var(--text)]">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-[1.7] text-[var(--second)]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-xs text-[var(--muted)]">
          শিক্ষার্থীদের তৈরি • BUTEX এর অফিসিয়াল সাইট নয়
        </footer>
      </main>
    </div>
  );
}

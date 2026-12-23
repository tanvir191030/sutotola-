import type { Metadata, Viewport } from 'next';
import { Noto_Sans_Bengali, Poppins } from 'next/font/google';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-poppins',
  display: 'swap',
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bengali',
  display: 'swap',
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'সুতোতলা — বুটেক্স ক্যাম্পাসের বেনামী আড্ডা',
  description:
    'বাংলাদেশ টেক্সটাইল বিশ্ববিদ্যালয়ের শিক্ষার্থীদের জন্য পরিচ্ছন্ন, গোপনীয় ও নান্দনিক বেনামী আড্ডার জায়গা।',
  authors: [{ name: 'Tanvir' }],
  creator: 'Tanvir',
  openGraph: {
    title: 'সুতোতলা — বুটেক্স ক্যাম্পাসের বেনামী আড্ডা',
    description:
      'পরিচয় গোপন রেখেই বুটেক্স ক্যাম্পাসের কারও সাথে বিকেলের চা, ল্যাব রিপোর্ট, মিনি গেম ও সন্ধ্যার আড্ডা।',
    type: 'website',
    locale: 'bn_BD',
    siteName: 'সুতোতলা',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'সুতোতলা — বুটেক্স ক্যাম্পাসের বেনামী আড্ডা',
    description:
      'বুটেক্স শিক্ষার্থীদের জন্য ১০০% এফেমেরাল ও বেনামী রিয়েল-টাইম ক্যাম্পাস আড্ডা।',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#cfe6ec' },
    { media: '(prefers-color-scheme: dark)', color: '#1b2740' },
  ],
};

// Pre-hydration lighting init prevents flash across Night (default) / Day / Evening modes
const lightInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('sutotola_light_v2');
    var mode = (saved === 'day' || saved === 'evening' || saved === 'night') ? saved : 'night';
    var root = document.documentElement;
    root.setAttribute('data-light', mode);
    if (mode === 'night') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  } catch (e) {
    var root = document.documentElement;
    root.setAttribute('data-light', 'night');
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      data-light="night"
      className={`dark ${notoSansBengali.variable} ${poppins.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: lightInitScript }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}

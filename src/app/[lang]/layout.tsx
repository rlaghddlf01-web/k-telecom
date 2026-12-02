import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import Script from 'next/script';
import '../globals.css';
import FloatingChat from '@/components/FloatingChat';
import LanguageGate from '@/components/LanguageGate';
import { LangProvider } from '@/components/LangProvider';
import TrafficTracker from '@/components/TrafficTracker';
import { dictionaryOf } from '@/lib/dictionaries';
import { t, setLang } from '@/lib/i18n';
import { DEFAULT_LANG, SOURCE_LANG, isLang } from '@/lib/langs';
import { INDEXING_ALLOWED, SITE_URL } from '@/lib/seo';

// 관리자에서 바꾼 배너·상품·헤더·푸터가 최대 60초 안에 사이트에 반영되도록 한다.
// (관리자에서 저장하면 바로 반영되도록 revalidatePath 도 함께 호출한다)
export const revalidate = 60;

// 한국어 주소(/)만 미리 만들어 두고, 다른 언어는 처음 열릴 때 만들어 저장한다.
export function generateStaticParams() {
  return [{ lang: DEFAULT_LANG }];
}

export const viewport: Viewport = {
  themeColor: '#0b1022',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  setLang(lang);
  // 원문 화면(/kr)은 관리자용이라 검색에 나오지 않게 한다
  const hidden = !INDEXING_ALLOWED || lang === SOURCE_LANG;
  const title = t('K-Telecom | 외국인 맞춤 통신·인터넷 원스톱');
  const description = t('스마트폰 단말할부, 알뜰폰 요금제, 인터넷·IPTV를 모국어로 한 번에. K-Telecom 제휴 신청');
  return {
    // 공유 미리보기 그림 주소를 절대 주소로 만들기 위한 기준 (사이트 주소를 알 때만)
    ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
    robots: hidden ? { index: false, follow: false, nocache: true } : undefined,
    title,
    description,
    // 언어 연결(hreflang)은 사이트맵과 홈 화면(page.tsx)에서 정확한 주소로 내보낸다.
    // 예전에는 여기서 모든 화면에 "홈 주소 모음"을 달아서, 요금제 같은 하위 화면이 홈의 다른 언어판인 것처럼 잘못 알렸다.
    openGraph: {
      type: 'website',
      siteName: 'K-Telecom',
      title,
      description,
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'K-Telecom' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
    // 검색 등록 소유확인: 구글 서치콘솔·네이버 서치어드바이저에서 받은 코드를 Vercel 환경변수에 넣으면 자동으로 들어간다
    verification: {
      ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
      // (2026-12-02) 네이버 서치어드바이저 = 케이텔레콤 국내용(한국인) 등록 코드. 환경변수가 있으면 그 값을 쓴다
      other: { 'naver-site-verification': process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || '6f3913153ac31659cc9c11076dae1972d036b2ec' },
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  setLang(lang);

  return (
    <html lang={lang === SOURCE_LANG ? 'ko' : lang}>
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/dist/web/static/pretendard.css"
        />
      </head>
      <body>
        <LangProvider lang={lang} dict={dictionaryOf(lang)}>
          {lang === SOURCE_LANG && (
            <div className="fixed left-2 top-2 z-[70] rounded-full bg-black/80 px-3 py-1 text-[11px] font-bold text-white">
              KR 원문 보기 (관리자용 · 검색 제외) — 한국인용 화면은 /
            </div>
          )}
          {children}
          <FloatingChat />
          <LanguageGate />
          <TrafficTracker />
        </LangProvider>
        {/* Vercel 방문 분석(Vercel 프로젝트에서 Analytics를 켜야 기록됨). 화면에는 아무것도 안 보인다. */}
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

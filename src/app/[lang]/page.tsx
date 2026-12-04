import { getLang, withLang } from '@/lib/i18n';
import { ExtraDict } from '@/components/LangProvider';
import { forKoreanBanners, hiddenForKorean } from '@/lib/content/koFilter';
import { PHONES_ENABLED, PLANS_ENABLED } from '@/lib/siteMode';
import { primeTranslations } from '@/lib/server/prime';
import type { Metadata } from 'next';
import { DEFAULT_LANG, PUBLIC_LANG_CODES, SOURCE_LANG, isLang, localizePath } from '@/lib/langs';
import { SITE_URL } from '@/lib/seo';
import SiteHeader from '@/components/SiteHeader';
import PromoStrip from '@/components/PromoStrip';
import PopupBanner from '@/components/PopupBanner';
import HeroSlider from '@/components/HeroSlider';
import PopularCategories from '@/components/PopularCategories';
import BestPlans from '@/components/BestPlans';
import TodayDeals from '@/components/TodayDeals';
import BestProducts from '@/components/BestProducts';
import PromoBanners from '@/components/PromoBanners';
import IphoneSection from '@/components/IphoneSection';
import FeaturedProducts from '@/components/FeaturedProducts';
import ShowcaseBanner from '@/components/ShowcaseBanner';
import BrandRow from '@/components/BrandRow';
import PainPoints from '@/components/PainPoints';
import ProcessSteps from '@/components/ProcessSteps';
import NewsSection from '@/components/NewsSection';
import HomeSupport from '@/components/HomeSupport';
import FeatureStrip from '@/components/FeatureStrip';
import SiteFooter from '@/components/SiteFooter';
import type { NewsItem } from '@/components/NewsSection';
import { Fragment, type ReactNode } from 'react';
import { getBanners, getEvents, getFaqsForLang, getHomeSettings, getNotices, getProducts, getSiteSettings } from '@/lib/content/load';
import { KO_HIDDEN_SECTIONS, resolveOrder } from '@/lib/content/home';
import { ht, setHomeTexts } from '@/lib/content/homeText';

/** 요금제·휴대폰을 숨기는 동안(siteMode.ts)은 그 목록으로 보내는 배너(가격·상품 홍보)도 숨긴다 */
const showBanner = (b: { link_url: string }) =>
  !((!PLANS_ENABLED && /^\/plans(\?|\/view|$)/.test(b.link_url)) || (!PHONES_ENABLED && /^\/phones/.test(b.link_url)));

async function HomePage() {
  const [strip, hero, promo, showcase, popup, phones, settings, notices, events, faqs, home] = await Promise.all([
    getBanners('top_strip'),
    getBanners('hero'),
    getBanners('promo'),
    getBanners('showcase'),
    getBanners('popup'),
    getProducts(),
    getSiteSettings(),
    getNotices(),
    getEvents(),
    getFaqsForLang(getLang()),
    getHomeSettings(),
  ]);

  // 최신 소식: 공지와 이벤트를 합쳐 게시일이 최신인 4개
  const news: NewsItem[] = [
    ...notices.map((p) => ({ post: p, href: `/support/notice/${p.id}` })),
    ...events.map((p) => ({ post: p, href: `/events/${p.id}` })),
  ]
    .sort((a, b) => b.post.date.localeCompare(a.post.date))
    .slice(0, 4)
    .map(({ post, href }) => ({
      id: `${href}`,
      title: post.title,
      desc: (post.body[0] ?? '').slice(0, 80),
      date: post.date,
      href,
    }));

  // 관리자가 정한 순서·노출·문구로 구역을 그린다
  setHomeTexts(home.texts);
  const order = resolveOrder(home);
  const lang = getLang();
  // 요금제·휴대폰을 숨기는 동안(siteMode.ts)은 그 상품이 나오는 홈 구역을 모두 가린다
  const offSections = [...(PLANS_ENABLED ? [] : ['plans', 'prepaid']), ...(PHONES_ENABLED ? [] : ['deals', 'best', 'iphone', 'featured'])];
  const hidden = [...(lang === DEFAULT_LANG ? [...home.hidden, ...KO_HIDDEN_SECTIONS] : home.hidden), ...offSections];
  // 새로 올린 휴대폰의 이름·문구는 번역 저장소에서 꺼내거나 번역해서 저장해 둔다
  const phoneExtra = await primeTranslations(phones.flatMap((p) => [p.title, p.tag, p.note, p.badge ?? '']));
  // 상단 띠배너 문구도 사전에 없으면 번역해서 저장해 둔다 (관리자가 새로 쓴 문구 포함)
  const stripExtra = await primeTranslations([strip[0]?.title ?? '']);
  const bestTexts = Object.fromEntries(['인기 스마트폰', '전체 보기', '전체', '삼성 갤럭시', '애플 아이폰'].map((k) => [k, ht(k)]));
  const sections: Record<string, ReactNode> = {
    // 부동산·K-Market 배너는 잠시 어느 언어에서도 보이지 않게 가린다. 다시 켤 때는 SisterServices(@/components/SisterServices)를 import 해서 아래 줄을 <SisterServices /> 로 바꾼다.
    sister: null,
    categories: (
      <>
        <PopularCategories />
      </>
    ),
    plans: <BestPlans />,
    prepaid: <BestPlans billing="prepaid" />,
    deals: <TodayDeals phones={phones} />,
    best: (
      <ExtraDict extra={phoneExtra}>
        <BestProducts phones={phones} texts={bestTexts} />
      </ExtraDict>
    ),
    promo: <PromoBanners banners={promo.filter(showBanner)} />,
    iphone: <IphoneSection phones={phones} />,
    featured: <FeaturedProducts phones={phones} />,
    showcase: <ShowcaseBanner banner={showcase.filter(showBanner)[0]} />,
    brands: <BrandRow />,
    pain: <PainPoints />,
    process: <ProcessSteps />,
    news: <NewsSection items={news} />,
    support: <HomeSupport phone={settings.footer.company.phone} notices={notices} faqs={faqs.filter((f) => !hiddenForKorean(f.q, f.a))} />,
    features: <FeatureStrip />,
  };

  return (
    <>
      <ExtraDict extra={stripExtra}>
        <PromoStrip banner={strip[0]} />
      </ExtraDict>
      <SiteHeader />
      <PopupBanner banner={popup[0]} />
      <main>
        <HeroSlider slides={forKoreanBanners(hero).filter(showBanner)} />
        {order.filter((id) => !hidden.includes(id)).map((id) => (
          <Fragment key={id}>{sections[id]}</Fragment>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}

// 홈 화면의 대표 주소(canonical)와 언어 연결(hreflang): 같은 홈의 다른 언어판끼리만 정확히 연결한다.
// 원문 화면(/kr)은 검색에서 빠지는 관리자용이라 달지 않는다.
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!SITE_URL || !isLang(lang) || lang === SOURCE_LANG) return {};
  const languages: Record<string, string> = Object.fromEntries(
    PUBLIC_LANG_CODES.map((code) => [code, `${SITE_URL}${localizePath('/', code)}`]),
  );
  languages['x-default'] = `${SITE_URL}${localizePath('/', 'en')}`;
  return { alternates: { canonical: `${SITE_URL}${localizePath('/', lang)}`, languages } };
}

export default withLang(HomePage);

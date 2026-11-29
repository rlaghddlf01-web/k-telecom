// 관리자에서 아직 아무것도 등록하지 않았을 때 보여주는 기본 내용 (지금 사이트에 있는 내용 그대로).
// 관리자 화면의 [기본 내용 가져오기] 버튼으로 이 내용을 DB에 복사한 뒤 수정할 수 있다.
import { MENU, UTILITY_LINKS, FOOTER_LINKS, PUBLIC_LINKS } from '@/lib/menu';
import { COMPANY } from '@/lib/site';
import type { Banner, BannerPosition, SiteSettings, ThemeKey } from '@/lib/content/types';

function banner(
  position: BannerPosition,
  order: number,
  theme: ThemeKey,
  fields: Partial<Banner> & Pick<Banner, 'title' | 'link_url'>,
): Banner {
  return {
    id: `default-${position}-${order}`,
    position,
    eyebrow: '',
    description: '',
    button_label: '',
    image_url: '',
    theme,
    sort_order: order,
    active: true,
    starts_at: null,
    ends_at: null,
    ...fields,
  };
}

export const DEFAULT_BANNERS: Banner[] = [
  banner('top_strip', 1, 'violet', {
    title: '오픈 기념 · 갤럭시 A시리즈 0원폰과 원룸 인터넷 사은품 이벤트 보기',
    link_url: '/events',
  }),

  banner('hero', 1, 'violet', {
    eyebrow: '외국인 맞춤 통신',
    title: '내 나라 말로\n한 번에 개통',
    description: '스마트폰 · 알뜰폰 · 인터넷 · IPTV를 하나의 앱에서',
    button_label: '상품 보기',
    link_url: '/#products',
  }),
  banner('hero', 2, 'sky', {
    eyebrow: '인증서 걱정 끝',
    title: '카카오톡·PASS·토스\n인증서 만들기',
    description: '내 나라 말로 한 장씩 따라 하세요',
    button_label: '안내 보기',
    link_url: '/guide/toss',
  }),
  banner('hero', 3, 'rose', {
    eyebrow: '요금제 비교',
    title: '월 1만원대로 시작하는\n알뜰폰 요금제',
    description: 'SKT·KT·LG U+ 망 요금제를 낮은 가격순으로 비교해 보세요',
    button_label: '요금제 보기',
    link_url: '/plans',
  }),

  banner('promo', 1, 'orange', {
    title: '스마트폰',
    description: '판매 준비 중 · 일시불 예정',
    button_label: '자세히 보기',
    link_url: '/phones',
  }),
  banner('promo', 2, 'blue', {
    title: '알뜰폰 요금제',
    description: '월 1~2만원대 실속형',
    button_label: '자세히 보기',
    link_url: '/plans',
  }),
  banner('promo', 3, 'rose', {
    title: '원룸 인터넷+TV',
    description: '1분 신청 · 방문 설치',
    button_label: '자세히 보기',
    link_url: '/internet',
  }),

  banner('showcase', 1, 'navy', {
    eyebrow: '스마트폰 판매 준비 중',
    title: '최신 폰을\n일시불로 만나보세요',
    description: '휴대폰 판매는 일시불로 진행할 예정입니다. 시작되면 공지로 안내해 드립니다.',
    button_label: '단말 보기',
    link_url: '/phones',
  }),
  // 홈 팝업은 기본으로 띄우지 않는다. 필요하면 관리자 > 배너에서 "팝업" 위치로 등록한다.
];

export const DEFAULT_SETTINGS: SiteSettings = {
  header: {
    logoText: 'K-Telecom',
    menu: MENU.map((m) => ({ label: m.label, href: m.href, children: m.children.map((c) => ({ label: c.label, href: c.href })) })),
    utility: UTILITY_LINKS.map((l) => ({ label: l.label, href: l.href })),
    ctaLabel: '제휴 신청',
    ctaHref: '/partnership',
  },
  footer: {
    description: '국내 체류 외국인을 위한 통신·인터넷 원스톱 서비스',
    company: {
      name: COMPANY.name,
      ceo: COMPANY.ceo,
      address: COMPANY.address,
      phone: COMPANY.phone,
      email: COMPANY.email,
      bizNumber: COMPANY.bizNumber,
      salesNumber: COMPANY.salesNumber,
    },
    links: FOOTER_LINKS.map((l) => ({ label: l.label, href: l.href })),
    publicLinks: PUBLIC_LINKS.map((l) => ({ label: l.label, href: l.href })),
    copyright: '',
  },
};

import { PHONES_ENABLED, PLANS_ENABLED } from '@/lib/siteMode';

/** 사전승낙 심사 요청(12-04)으로 없앤 페이지. 관리자에 예전 메뉴가 저장돼 있어도 화면에는 내보내지 않는다 */
const REMOVED_PATHS = ['/partnership', '/support/inquiry'];
export const isRemovedLink = (href: string) =>
  REMOVED_PATHS.some((p) => href === p || href.startsWith(`${p}/`) || href.startsWith(`${p}?`)) ||
  // 요금제·휴대폰을 숨기는 동안(siteMode.ts)은 그 안쪽 메뉴(후불·선불 요금제, 선불 충전, 단말 할부)도 빼고 "요금제"·"스마트폰" 메뉴만 남긴다
  (!PLANS_ENABLED && (href.startsWith('/plans?billing') || href.startsWith('/support/recharge'))) ||
  (!PHONES_ENABLED && href.startsWith('/phones/installment'));

export interface MenuLink {
  label: string;
  href: string;
}

export interface MenuItem extends MenuLink {
  children: MenuLink[];
}

export const MENU: MenuItem[] = [
  {
    label: '요금제',
    href: '/plans',
    children: [
      { label: '후불 요금제', href: '/plans?billing=post' },
      { label: '선불 요금제', href: '/plans?billing=prepaid' },
      { label: '선불 충전 요청', href: '/support/recharge' },
      { label: '가입 방법', href: '/plans/apply' },
      { label: '부가서비스', href: '/plans/addons' },
      { label: 'eSIM 안내', href: '/plans/esim' },
    ],
  },
  {
    label: '스마트폰',
    href: '/phones',
    children: [
      { label: '단말 목록', href: '/phones' },
      { label: '단말 할부 안내', href: '/phones/installment' },
    ],
  },
  {
    label: '인터넷·IPTV',
    href: '/internet',
    children: [
      { label: '원룸 인터넷', href: '/internet' },
      { label: 'IPTV 결합', href: '/internet/iptv' },
    ],
  },
  {
    label: '이벤트',
    href: '/events',
    children: [{ label: '이벤트', href: '/events' }],
  },
  {
    label: '고객센터',
    href: '/support/notice',
    children: [
      { label: '공지사항', href: '/support/notice' },
      { label: '자주 묻는 질문', href: '/support/faq' },
      { label: '각종 신청서식', href: '/support/forms' },
      { label: '이용자 피해예방 가이드', href: '/support/guide' },
    ],
  },
];

/** 헤더 최상단 유틸 줄 */
export const UTILITY_LINKS: MenuLink[] = [
  { label: '가입 방법', href: '/plans/apply' },
  { label: 'eSIM', href: '/plans/esim' },
  { label: '신청/배송조회', href: '/order-status' },
];

export const FOOTER_LINKS: MenuLink[] = [
  { label: '회사소개', href: '/company' },
  { label: '이용약관', href: '/terms' },
  { label: '개인정보 처리방침', href: '/privacy' },
  { label: '찾아오시는 길', href: '/location' },
];

/** 이용자 보호를 위한 공공 서비스 링크 */
export const PUBLIC_LINKS: (MenuLink & { external: true })[] = [
  { label: '통신 미환급액 조회', href: 'https://www.smartchoice.or.kr/smc/service/refund.do', external: true },
  { label: '불법스팸대응센터', href: 'https://spam.kisa.or.kr/spam/main.do', external: true },
  { label: '명의도용방지 서비스', href: 'https://msafer.or.kr/index.do', external: true },
];

/** 현재 경로가 속한 메인 메뉴 */
export function findSection<T extends MenuLink & { children: MenuLink[] }>(path: string, menu: T[] = MENU as unknown as T[]): T | undefined {
  return menu.find((m) => m.children.some((c) => c.href === path) || m.href === path);
}

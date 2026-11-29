import type { Lang } from '@/lib/langs';

/**
 * 프리티 셀프개통(고객이 직접 가입하는 프리티 화면) 주소.
 * storeAgentIdKey 는 우리 판매점 코드라서, 이 주소로 들어와 개통한 고객이 우리 실적으로 잡힌다.
 * (프리티 정산 화면에서 실적 연결을 확인했다고 대표님이 알려 주셨음)
 */
const STORE_KEY = 'PS1200942';

/** 유심(USIM)으로 가입하는 셀프개통 시작 화면 */
export const FREET_SELF_URL = `https://agent.freet.co.kr/self/custSel?usimType=U&storeAgentIdKey=${STORE_KEY}`;

/** 우리 언어 코드 → 구글 번역 언어 코드 (한국어는 번역하지 않는다) */
const GOOGLE_LANG: Partial<Record<Lang, string>> = { en: 'en', ja: 'ja', ru: 'ru', vi: 'vi', zh: 'zh-CN', th: 'th', uz: 'uz', km: 'km', ne: 'ne', my: 'my', si: 'si', mn: 'mn', bn: 'bn', kk: 'kk', ur: 'ur', tl: 'tl', id: 'id' };

/** 구글 번역 언어 코드 → 우리 언어 코드 (중계가 고객 언어를 알아낼 때 쓴다) */
export const langFromGoogle = (code: string): Lang | undefined => (Object.entries(GOOGLE_LANG).find(([, g]) => g === code)?.[0] as Lang | undefined);

/**
 * "셀프개통 시작하기" 버튼이 여는 주소.
 * 중계 주소(NEXT_PUBLIC_FREET_RELAY_HOST)가 설정되어 있으면 그 주소로 열어 고객 언어로 번역해 보여 주고,
 * 없으면 프리티 화면으로 바로 연결한다.
 */
export function freetStartUrl(lang: Lang, plan?: { name: string; network: string }): string {
  const host = process.env.NEXT_PUBLIC_FREET_RELAY_HOST;
  if (!host) return FREET_SELF_URL;
  const proto = /^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https';
  const tl = GOOGLE_LANG[lang];
  // 번역이 필요 없는 한국어 고객은 중계를 거치지 않고 프리티로 바로 연결한다 (본인인증 정보가 우리 서버를 지나가지 않게)
  if (!tl) return FREET_SELF_URL;
  const pick = plan ? `&ftplan=${encodeURIComponent(plan.name)}&ftnet=${encodeURIComponent(plan.network)}` : '';
  return `${proto}://${host}/self/custSel?usimType=U&storeAgentIdKey=${STORE_KEY}${tl ? `&tl=${tl}` : ''}${pick}`;
}

/** 요금제를 골라서 온 고객의 "셀프개통 시작하기" 주소 표시: 기본 주소 뒤에 ftplan/ftnet 을 붙여 둔다 (중계가 켜져 있을 때만 쓰인다) */
export const withPlanPick = (plan: { name: string; network: string }) =>
  `${FREET_SELF_URL}&ftplan=${encodeURIComponent(plan.name)}&ftnet=${encodeURIComponent(plan.network)}`;
export const parsePlanPick = (href: string): { name: string; network: string } | undefined => {
  if (!href.startsWith(FREET_SELF_URL)) return undefined;
  const u = new URL(href);
  const name = u.searchParams.get('ftplan');
  return name ? { name, network: u.searchParams.get('ftnet') ?? '' } : undefined;
};

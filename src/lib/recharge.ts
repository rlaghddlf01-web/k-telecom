/**
 * 선불 충전 요청: 고객이 번호와 상품을 남기면 담당자가 프리티 판매점 화면에서 "freeT 고객 가상계좌 전송"으로 입금 계좌를 문자로 보낸다.
 * 고객은 프리티 계좌로 직접 입금하고, 우리 사이트는 돈이나 카드·계좌 정보를 받지 않는다.
 * 상품·가격은 프리티 판매점 화면(선불데이터충전/음성충전)에 나온 값이며, 바뀌면 여기만 고치면 된다.
 */
export const RECHARGE_PREFIX = '[충전요청:';

/**
 * 데이터 충전 상품. `data` 는 상품 이름에 적힌 용량이고, `extra` 는 사이트 선불 요금제 정보(plans.ts)에 같은 이름·같은 가격으로
 * 이미 있는 상품에만 넣었다. 그 밖의 항목은 판매점 화면에서 확인되기 전까지 지어서 채우지 않는다.
 */
export const DATA_PRODUCT_INFO: readonly { title: string; price: number; data?: string; extra?: string[] }[] = [
  { title: '선불데이터 300M', price: 33000, data: '300MB' },
  { title: '선불데이터 안심', price: 36000 },
  { title: '선불데이터 안심 15G+', price: 39000, data: '15GB', extra: ['음성·문자 기본제공'] },
  { title: '선불데이터 1.2G', price: 38000, data: '1.2GB' },
  { title: '선불데이터 2.2G', price: 45000, data: '2.2GB' },
  { title: '선불데이터 3.5G', price: 49900, data: '3.5GB' },
  { title: '선불데이터 6.5G', price: 55000, data: '6.5GB' },
  { title: '선불데이터 11G', price: 59900, data: '11GB + 매일 2GB + 3Mbps', extra: ['음성·문자 기본제공 (부가 300분)'] },
  { title: '선불데이터 100G', price: 66000, data: '100GB + 5Mbps', extra: ['음성·문자 기본제공 (부가 300분)'] },
];

/** 접수·관리자 화면에 남는 값: "선불데이터 300M (33,000원)" 꼴 (바꾸면 서버 검증과 관리자 화면이 같이 바뀐다) */
export const productValue = (p: { title: string; price: number }) => `${p.title} (${p.price.toLocaleString('ko-KR')}원)`;

export const DATA_PRODUCTS = DATA_PRODUCT_INFO.map(productValue);

/** 요금제 카드에서 "충전하기"로 넘어온 요금제 (통신사·이름·청구 요금) */
export type RechargePlan = { network: string; name: string; price: number };

/** 이 요금제로 접수할 때 남기는 값: "KT 선불데이터선택58.5 (58,500원)" 꼴 */
export const planItemValue = (p: RechargePlan) => `${p.network} ${p.name} (${p.price.toLocaleString('ko-KR')}원)`;

const compact = (s: string) => s.replace(/\s+/g, '').toLowerCase();

/** 위 목록에 이름·가격이 같은 상품이 있으면 그 상품, 없으면 undefined */
export const matchProduct = (p: RechargePlan) => DATA_PRODUCT_INFO.find((x) => compact(x.title) === compact(p.name) && x.price === p.price);

export const VOICE_AMOUNTS = [5000, 10000, 20000, 30000, 40000, 50000] as const;

export const RECHARGE_KINDS = { data: '데이터', voice: '음성' } as const;
export type RechargeKind = keyof typeof RECHARGE_KINDS;

/** 이 화면의 한국어 문구. 서버 페이지가 번역 저장소에 미리 번역해 두고 클라이언트 폼이 useT()로 꺼내 쓴다 */
export const RECHARGE_TEXTS = [
  '선불 충전 요청',
  '충전할 번호와 상품을 남겨 주세요. 담당자가 확인한 뒤 프리티 입금 계좌를 문자로 보내 드립니다.',
  '충전할 휴대폰 번호',
  '충전 종류',
  '데이터 충전 (30일 상품)',
  '음성 충전 (잔액)',
  '상품',
  '충전 금액',
  '선택해 주세요',
  '30일 이용',
  '음성 잔액',
  '음성 통화 잔액으로 충전됩니다',
  '선택한 상품',
  '상품별 자세한 데이터·통화 제공량은 채팅으로 문의해 주세요.',
  '음성·문자 기본제공',
  '음성·문자 기본제공 (부가 300분)',
  '충전 요청 개인정보(휴대폰 번호) 수집·이용에 동의합니다. 충전 안내 문자를 보내는 데만 쓰입니다.',
  '충전 요청하기',
  '충전 요청이 접수되었습니다',
  '담당자가 확인한 뒤 입력하신 번호로 프리티 입금 계좌를 문자로 보내 드립니다. 문자를 받으면 안내된 프리티 계좌로 입금해 주세요.',
  '입금은 문자로 받은 프리티 계좌로만 해 주세요. 다른 계좌로 보내 달라는 연락은 따르지 마세요.',
  '결제 정보나 카드·계좌번호는 이 화면에서 받지 않습니다.',
  '프리티 가입자 번호만 충전할 수 있습니다. 가입자 번호가 아니면 문자가 가지 않습니다.',
  '문자가 오지 않으면 번호가 맞는지 확인한 뒤 다시 요청하거나 채팅으로 문의해 주세요.',
  '전송 중...',
  '전송에 실패했습니다. 잠시 후 다시 시도해 주세요.',
  ...DATA_PRODUCT_INFO.map((p) => p.title),
];

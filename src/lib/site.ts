import type { LucideIcon } from 'lucide-react';
import { Smartphone, CardSim, Wifi, Tv, Globe2, Truck } from 'lucide-react';

export const COMPANY = {
  name: '더윤컴퍼니 (K-Telecom 케이텔레콤)',
  brand: 'KTRS',
  ceo: '김홍일',
  phone: '070-5236-9982',
  email: 'zkfnth01@naver.com',
  address: '경기도 남양주시 진접읍 부평로48번길 140, 107-1102',
  bizNumber: '105-12-78126',
  salesNumber: '제 2023-진접오남-0680 호',
};

/** AI 전화 상담 번호 (voice-agent 가 받는 070 번호). 공식 매니저 창에 보여 준다 */
export const AI_PHONE = { number: COMPANY.phone };

export interface Category {
  label: string;
  icon: LucideIcon;
  href: string;
}

export const CATEGORIES: Category[] = [
  { label: '스마트폰', icon: Smartphone, href: '/phones' },
  { label: '알뜰폰 요금제', icon: CardSim, href: '/plans' },
  { label: 'eSIM', icon: CardSim, href: '/plans/esim' },
  { label: '원룸 인터넷', icon: Wifi, href: '/internet' },
  { label: 'IPTV', icon: Tv, href: '/internet/iptv' },
  { label: '국제통화', icon: Globe2, href: '/plans/addons' },
];

export const PROCESS_STEPS = [
  { icon: Smartphone, title: '셀프개통 신청', desc: '프리티 가입 화면에서 직접 신청합니다. 본인확인은 인증서로 합니다.' },
  { icon: Globe2, title: '가입 승인', desc: '신청한 내용이 확인되고 가입이 승인됩니다.' },
  { icon: Truck, title: '유심 배송', desc: '승인되면 유심이 택배로 발송됩니다.' },
  { icon: CardSim, title: '유심 도착 후 끼우기', desc: '유심이 도착하면 휴대폰에 끼우세요. 인식이 안 되면 안내 페이지를 확인하세요.' },
];

export const PAIN_POINTS = [
  { problem: '한국어로만 설명해서 요금제를 이해할 수 없어요', solution: '요금제와 월 납부액을 모국어로 100% 투명하게 확인' },
  { problem: '한국 휴대폰 인증이 어려워서 개통을 포기했어요', solution: '카카오톡·PASS·토스 인증서 만드는 법을 내 나라 말로 한 장씩 안내' },
  { problem: '이사할 때 인터넷 신청을 포기했어요', solution: '원룸 GiGA 인터넷+TV 1분 신청, 기사님 방문 설치' },
  { problem: '매장에 가서 1시간 넘게 기다려야 해요', solution: '매장 방문 없이 프리티 가입 화면에서 직접 셀프개통' },
];

export const NEWS = [
  { date: '8.25', title: 'K-Telecom × 아이즈모바일 사업제휴 제안', desc: '외국인 통신 원스톱 공급을 위한 B2B 파트너십을 제안합니다.' },
  { date: '8.10', title: '원룸·기숙사 전용 GiGA 인터넷 결합 상품', desc: '이사 전에 미리 신청하고 설치 일정까지 한 번에 잡으세요.' },
  { date: '8.01', title: '알뜰폰 무료 국제통화 패키지 안내', desc: '고향에 매월 무료로 전화할 수 있는 요금제를 소개합니다.' },
];

export const PARTNER_TYPES = ['단말기 할부 결합', '알뜰폰 요금제', '초고속 인터넷·IPTV', '기타 제휴'];


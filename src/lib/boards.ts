export interface Post {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** 이벤트는 기간 표기용 */
  period?: string;
  body: string[];
}

export const NOTICES: Post[] = [
  {
    id: 'open',
    title: 'K-Telecom 홈페이지 오픈 안내',
    date: '2026-11-06',
    body: [
      'K-Telecom 홈페이지가 열렸습니다.',
      '알뜰폰 요금제를 안내하고 있으며, 스마트폰과 인터넷·IPTV는 준비 중입니다. 제휴 신청과 상담문의를 받고 있습니다.',
      '온라인 가입접수와 조회 기능은 준비 중이며, 준비되는 대로 공지드리겠습니다.',
    ],
  },
];

export const EVENTS: Post[] = [
  {
    id: 'galaxy-zero',
    title: '휴대폰 판매 안내',
    date: '2026-11-06',
    period: '상시',
    body: [
      '휴대폰 판매는 현재 준비 중입니다.',
      '판매는 일시불 결제로 진행할 예정이며, 시작되면 공지로 안내해 드립니다.',
    ],
  },
  {
    id: 'room-internet',
    title: '인터넷·IPTV 안내',
    date: '2026-11-06',
    period: '상시',
    body: [
      '인터넷·IPTV 신청은 현재 준비 중입니다.',
      '신청을 받을 수 있게 되면 공지로 안내해 드립니다.',
    ],
  },
];

export const WINNERS: Post[] = [];

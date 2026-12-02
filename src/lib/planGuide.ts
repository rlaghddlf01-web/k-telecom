/** 선불·후불 요금제 구분 안내 문구 (요금제 목록 위에 보여 준다). 정책서에 있는 내용만 쓴다 */
export const BILLING_GUIDE = {
  post: {
    title: '후불 요금제',
    lead: '쓰고 난 뒤 다음 달에 요금을 내는 방식입니다.',
    points: [
      '요금제를 골라 가입하면 개통됩니다.',
      '요금 청구서는 문자(MMS)나 이메일로 받습니다.',
      '소액결제와 인앱결제는 차단됩니다.',
    ],
    fit: '매달 꾸준히 오래 쓰는 분께 맞습니다.',
    action: '후불 요금제만 보기',
  },
  prepaid: {
    title: '선불 요금제',
    lead: '먼저 충전한 금액만큼 쓰는 방식입니다.',
    points: [
      '매달 청구서가 없고, 충전한 만큼만 씁니다.',
      '이미 개통된 번호에 충전해서 이용합니다.',
      '오래 충전하지 않으면 번호가 해지될 수 있습니다.',
    ],
    fit: '쓰는 금액을 직접 관리하고 싶은 분께 맞습니다.',
    action: '선불 요금제만 보기',
  },
};

export const BILLING_GUIDE_TEXTS: string[] = [
  '선불과 후불, 어떻게 다른가요?',
  ...Object.values(BILLING_GUIDE).flatMap((g) => [g.title, g.lead, ...g.points, g.fit, g.action]),
];

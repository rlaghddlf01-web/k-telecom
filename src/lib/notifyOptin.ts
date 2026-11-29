/**
 * 가입 진행 문자 신청(알림 신청): 고객이 셀프개통을 시작하기 전에 휴대폰 번호와 언어를 남기면,
 * 충전 도우미가 프리티 판매점의 접수·개통 현황에서 같은 번호를 찾아 단계마다 그 나라 말로 문자를 보낸다.
 * 상담문의 표에 "[알림신청:vi]" 로 시작하는 글로 저장한다 (새 표를 만들지 않는다). 보낸 단계는 memo 에 "[단계:applied,approved]" 로 적는다.
 */
export const OPTIN_PREFIX = '[알림신청:';
export const OPTIN_LANG_RE = /^\[알림신청:([a-z]{2,3})\]/;
export const OPTIN_STAGE_RE = /^\[단계:([a-z,]*)\]/;

/** 단계 순서 (뒤로 가지 않는다) */
export const STAGES = ['applied', 'approved', 'shipping', 'opened'] as const;
export type Stage = (typeof STAGES)[number];
export const isStage = (v: unknown): v is Stage => STAGES.includes(v as Stage);

/** 고객·AI 에게 보여 주는 단계 이름 (한국어. AI 가 고객 언어로 풀어서 말한다) */
export const STAGE_LABEL: Record<Stage, string> = {
  applied: '셀프개통 신청이 접수되었습니다',
  approved: '가입이 승인되었습니다',
  shipping: '유심이 발송되었습니다',
  opened: '개통이 완료되었습니다',
};

export const stagesFromMemo = (memo: unknown): Stage[] => {
  const m = String(memo ?? '').match(OPTIN_STAGE_RE);
  return m ? (m[1].split(',').filter(isStage) as Stage[]) : [];
};

export const memoFromStages = (stages: Stage[]) => `[단계:${[...new Set(stages)].sort((a, b) => STAGES.indexOf(a) - STAGES.indexOf(b)).join(',')}]`;

/** 화면에 쓰는 한국어 문구. 서버 페이지가 번역 저장소에 미리 번역해 두고 이 컴포넌트가 useT()로 꺼내 쓴다 */
export const NOTIFY_TEXTS = [
  '진행 상황을 내 나라 말로 문자로 받기 (선택)',
  '가입 신청, 승인, 유심 발송, 개통 완료를 문자로 알려 드립니다. 신청하지 않아도 가입에는 영향이 없습니다.',
  '휴대폰 번호',
  '프리티 가입 화면에도 같은 번호를 입력해야 문자가 옵니다.',
  '진행 상황 문자 수신과 휴대폰 번호 저장에 동의합니다. 문자를 보내는 데만 쓰입니다.',
  '문자 받기 신청',
  '신청되었습니다. 아래에서 셀프개통을 시작하세요. 프리티 가입 화면에는 같은 번호를 입력해 주세요.',
  '010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.',
  '동의에 체크해 주세요.',
  '전송에 실패했습니다. 잠시 후 다시 시도해 주세요.',
  '전송 중...',
];

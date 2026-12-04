/**
 * 요금제·휴대폰 노출 스위치 (사전승낙 심사 기간 동안 숨김, 12-04).
 * false 이면 요금제(후불·선불)와 휴대폰 목록·상세·충전·홈 구역·AI 상담의 상품 안내가 모두 사라지고 "준비 중입니다."만 나온다.
 * 사전승낙이 나오면 두 값을 true 로 바꾸고 배포하면 원래 화면이 그대로 돌아온다. (요금제·휴대폰 데이터는 지우지 않는다)
 */
export const PLANS_ENABLED = false;
export const PHONES_ENABLED = false;

/** 숨김 중에 보여 주는 문구 (번역 키) */
export const COMING_SOON_TEXT = '준비 중입니다.';

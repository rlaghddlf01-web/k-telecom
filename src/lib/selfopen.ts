/**
 * 프리티 판매점 "온라인 셀프개통 현황"에서 가져온 개통 내역. 상담문의 표에 "[셀프개통:접수번호]" 로 시작하는 글로 저장한다
 * (새 표를 만들지 않는다). 고객 이름·연락처는 개통 안내 문자를 보내는 데만 쓴다.
 */
export const SELFOPEN_PREFIX = '[셀프개통:';
export const SELFOPEN_SMS_MARK = '[개통문자:';

export type SelfOpenRow = {
  orderNo: string;
  carrier: string;
  billing: string;
  type: string;
  name: string;
  simType: string;
  plan: string;
  contact: string;
  number: string;
  openedAt: string;
};

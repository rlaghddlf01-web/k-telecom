'use client';

import { useEffect } from 'react';

export type GuideProviderId = 'kakao' | 'pass' | 'toss';
export type GuideStepInfo = { provider: GuideProviderId; step: number; total: number };

declare global {
  interface Window {
    __ktelGuide?: GuideStepInfo;
  }
}

/** 인증서 안내에서 고객이 지금 몇 번째 화면을 보는지 채팅 상담사(김서연)가 알 수 있게 알려 둔다 */
export function useGuideStep(provider: GuideProviderId, current: number, total: number) {
  useEffect(() => {
    window.__ktelGuide = { provider, step: current + 1, total };
    return () => {
      if (window.__ktelGuide?.provider === provider) delete window.__ktelGuide;
    };
  }, [provider, current, total]);
}

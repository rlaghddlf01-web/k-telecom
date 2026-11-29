import { KAKAO_GUIDE, PASS_GUIDE, type CertGuideDef } from '@/lib/guides/cert/certGuideData';
import { TOSS_CHAPTERS, TOSS_GUIDE_STEPS } from '@/lib/guides/toss/tossGuideData';
import { TOSS_TEXTS } from '@/lib/guides/toss/tossGuideTexts';
import { TOSS_MARKER_TEXTS } from '@/lib/guides/toss/tossMarkerTexts';
import { TOSS_NOTES } from '@/lib/guides/toss/tossGuideNotes';
import { CERT_PREP } from '@/lib/guides/cert/certGuideStrings';

/**
 * 인증서 만들기 안내(카카오톡·PASS·토스)의 화면별 설명을 AI 가 읽을 글로 만든다.
 * 화면(슬라이드) 한 장마다 "몇 번째 · 어느 단계 · 무엇을 누르는지/입력하는지"가 한국어로 들어 있다.
 * AI 는 이 글을 보고 고객의 언어로 풀어서 안내한다.
 */
export type GuideProvider = 'kakao' | 'pass' | 'toss';
export const GUIDE_PROVIDERS: GuideProvider[] = ['kakao', 'pass', 'toss'];
export const isGuideProvider = (v: unknown): v is GuideProvider => GUIDE_PROVIDERS.includes(v as GuideProvider);

const NAMES: Record<GuideProvider, string> = { kakao: '카카오톡 인증서', pass: 'PASS 인증서', toss: '토스 인증서' };
const PAGES: Record<GuideProvider, string> = { kakao: '/guide/kakao', pass: '/guide/pass', toss: '/guide/toss' };

const clean = (s: string) => (s === 'GUIDE_CONGRATS' ? '인증서 발급이 끝났습니다. 축하 화면입니다.' : s);

type Step = { chapter: string; lines: string[] };

function certSteps(def: CertGuideDef): Step[] {
  return def.slides.map((slide, i) => {
    const chapter = [...def.chapters].reverse().find((c) => i >= c.start)?.title ?? '';
    return { chapter, lines: slide.markers.map((m) => clean(m.text)).filter(Boolean) };
  });
}

function tossSteps(): Step[] {
  const ko = TOSS_TEXTS.ko as Record<string, string>;
  const marks = (TOSS_MARKER_TEXTS.ko ?? {}) as Record<string, string>;
  const notes = TOSS_NOTES.ko as Record<string, string>;
  return TOSS_GUIDE_STEPS.map((s) => {
    const lines = [ko[s.title], ko[s.body], marks[s.bubble]];
    if (s.note) lines.push(ko[s.note] ?? notes[s.note] ?? '');
    lines.push(...s.markers.filter((m) => m.label).map((m) => `화면의 '${m.label}' 부분`));
    return { chapter: ko[TOSS_CHAPTERS[s.chapter].title] ?? '', lines: lines.filter(Boolean) };
  });
}

function stepsOf(provider: GuideProvider): Step[] {
  if (provider === 'kakao') return certSteps(KAKAO_GUIDE);
  if (provider === 'pass') return certSteps(PASS_GUIDE);
  return tossSteps();
}

export const guideTotal = (provider: GuideProvider) => stepsOf(provider).length;

/** 한 화면(step, 1부터)의 설명. step 을 생략하면 처음부터 끝까지 전부 */
export function guideBrief(provider: GuideProvider, step?: number): string {
  const steps = stepsOf(provider);
  const head = `${NAMES[provider]} 만들기 안내 (총 ${steps.length}장, 보기: ${PAGES[provider]})`;
  const fmt = (s: Step, i: number) => `[${i + 1}/${steps.length}${s.chapter ? ` · ${s.chapter}` : ''}] ${s.lines.join(' / ')}`;
  if (step && step >= 1 && step <= steps.length) {
    const around = [step - 2, step - 1, step].filter((i) => i >= 0 && i < steps.length);
    return `${head}\n지금 화면은 ${step}번째입니다. 앞뒤 단계도 함께 보세요.\n${around.map((i) => `${i === step - 1 ? '▶ ' : ''}${fmt(steps[i], i)}`).join('\n')}`;
  }
  const prep = provider === 'toss' ? '' : `\n준비물: ${CERT_PREP.join(', ')}`;
  return `${head}${prep}\n${steps.map(fmt).join('\n')}`;
}

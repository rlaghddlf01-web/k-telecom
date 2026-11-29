import { Suspense } from 'react';
import PageShell from '@/components/PageShell';
import { pageMeta } from '@/lib/pageMeta';
import ApplyForm from '@/components/ApplyForm';
import NotifyOptin from '@/components/NotifyOptin';
import { NOTIFY_TEXTS } from '@/lib/notifyOptin';
import { ExtraDict } from '@/components/LangProvider';
import SampleNotice from '@/components/SampleNotice';
import { getContentPage, getPlans } from '@/lib/content/load';
import PageBlocks from '@/components/PageBlocks';
import { blockTexts } from '@/lib/content/blockTexts';
import { t, withLang } from '@/lib/i18n';
import { primeTranslations } from '@/lib/server/prime';
import { FREET_SELF_URL, withPlanPick } from '@/lib/freet';

export const generateMetadata = pageMeta('가입 방법 | K-Telecom');

const WAYS = [
  '직접 가입 (셀프개통)',
  '한국 휴대폰 번호가 있으면 프리티 가입 화면에서 바로 가입할 수 있습니다. 가입 화면은 한국어라서 단계별 안내를 준비했습니다.',
  '개통 가능 시간',
  '평일 09:30~20:00, 주말·공휴일 10:00~20:00 (프리티 판매점 안내 기준). 일요일에는 신규 가입만 가능하고 번호이동은 할 수 없습니다. 셀프개통 화면은 시간대에 따라 달라질 수 있으니, 열리지 않으면 시간을 바꿔 다시 시도해 주세요.',
];

async function ApplyPage({ searchParams }: { searchParams?: Promise<{ plan?: string }> }) {
  const { plans } = await getPlans();
  // 요금제를 골라서 온 고객이면 프리티 셀프개통 버튼에 그 요금제를 실어 둔다 (중계가 켜져 있으면 프리티 요금제 화면에서 미리 선택된다)
  const planId = (await searchParams)?.plan;
  const picked = plans.find((p) => p.id === planId);
  // 아래에 붙이는 셀프개통 안내는 /plans/self 페이지의 내용을 그대로 쓴다 (관리자에서 고친 내용도 같이 반영)
  const guide = await getContentPage('/plans/self');
  const extra = await primeTranslations([...WAYS, ...NOTIFY_TEXTS, '셀프개통 안내', ...(guide ? blockTexts(guide.blocks) : [])]);

  return (
    <PageShell
      path="/plans/apply" managed
      title="가입 방법"
      lead="요금제를 고른 뒤 프리티 가입 화면에서 직접 가입합니다."
    >
      <div className="mb-8 grid gap-4">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-2 ring-brand/30">
          <p className="text-base font-black">{t(WAYS[0])}</p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t(WAYS[1])}</p>
          <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <b className="mr-1.5">{t(WAYS[2])}</b>
            {t(WAYS[3])}
          </p>
        </div>
      </div>
      <ExtraDict extra={extra}>
        <NotifyOptin />
      </ExtraDict>
      <SampleNotice />
      <Suspense fallback={null}>
        <ApplyForm plans={plans} />
      </Suspense>
      {guide && (
        <section id="self-guide" className="mt-14 scroll-mt-40">
          <h2 className="mb-6 text-xl font-black">{t('셀프개통 안내')}</h2>
          <PageBlocks blocks={picked ? guide.blocks.map((b) => (b.type === 'cta' && b.href === FREET_SELF_URL ? { ...b, href: withPlanPick({ name: picked.name, network: picked.network }) } : b)) : guide.blocks} />
        </section>
      )}
    </PageShell>
  );
}

export default withLang(ApplyPage);

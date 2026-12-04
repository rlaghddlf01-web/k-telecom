import PageShell from '@/components/PageShell';
import { pageMeta } from '@/lib/pageMeta';
import RechargeForm from '@/components/RechargeForm';
import { ExtraDict } from '@/components/LangProvider';
import { RECHARGE_TEXTS } from '@/lib/recharge';
import { getPlan } from '@/lib/content/load';
import { withLang } from '@/lib/i18n';
import { primeTranslations } from '@/lib/server/prime';
import ComingSoon from '@/components/ComingSoon';
import { PLANS_ENABLED } from '@/lib/siteMode';

export const generateMetadata = pageMeta('선불 충전 요청 | K-Telecom');

async function RechargePage({ searchParams }: { searchParams?: Promise<{ plan?: string }> }) {
  if (!PLANS_ENABLED) {
    return (
      <PageShell path="/support/recharge" title="선불 충전 요청">
        <ComingSoon />
      </PageShell>
    );
  }
  const extra = await primeTranslations([...RECHARGE_TEXTS]);
  // 요금제 카드의 "충전하기"로 넘어오면 그 요금제를 미리 골라 둔다 (선불 요금제만)
  const planId = (await searchParams)?.plan;
  const found = planId ? await getPlan(planId) : undefined;
  const plan = found && found.billing === 'prepaid' ? { network: found.network, name: found.name, price: found.promoPrice } : undefined;
  return (
    <PageShell path="/support/recharge" title={RECHARGE_TEXTS[0]} lead={RECHARGE_TEXTS[1]}>
      <ExtraDict extra={extra}>
        <div className="mx-auto max-w-2xl">
          <RechargeForm plan={plan} />
        </div>
      </ExtraDict>
    </PageShell>
  );
}

export default withLang(RechargePage);

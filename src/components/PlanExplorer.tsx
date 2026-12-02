'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import PlanCard from '@/components/PlanCard';
import Link from '@/components/LocaleLink';

import { NETWORKS, RADIOS, radioOf, type Network, type Plan, type Radio } from '@/lib/plans';
import { useLang, useT } from '@/components/LangProvider';
import { BILLING_GUIDE } from '@/lib/planGuide';

type Sort = 'recommended' | 'priceAsc' | 'priceDesc' | 'dataDesc';

const SORTS: { id: Sort; label: string }[] = [
  { id: 'priceAsc', label: '낮은가격순' },
  { id: 'recommended', label: '추천순' },
  { id: 'priceDesc', label: '높은가격순' },
  { id: 'dataDesc', label: '데이터 많은순' },
];

const DATA_NEEDS: { value: number; label: string }[] = [
  { value: 0, label: '상관없음' },
  { value: 3, label: '3GB 이상' },
  { value: 10, label: '10GB 이상' },
  { value: 20, label: '20GB 이상' },
  { value: 999, label: '무제한' },
];

const PAGE_SIZE = 30; // 데스크톱은 한 줄에 3개 → 세로 10줄

/** 페이지 번호가 많아도 한 줄에 들어가도록 처음·끝·현재 주변만 보여 준다 (0 은 줄임표) */
function pageWindow(current: number, total: number): number[] {
  const keep = new Set([1, total, current - 1, current, current + 1]);
  const out: number[] = [];
  for (let n = 1; n <= total; n += 1) {
    if (!keep.has(n)) continue;
    if (out.length && n - out[out.length - 1] > 1) out.push(0);
    out.push(n);
  }
  return out;
}

type Billing = 'all' | 'post' | 'prepaid';
const BILLINGS: { id: Billing; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'post', label: '후불' },
  { id: 'prepaid', label: '선불' },
];

export default function PlanExplorer({ plans, initialBilling = 'all' }: { plans: Plan[]; initialBilling?: Billing }) {
  const t = useT();
  const lang = useLang();
  const [network, setNetwork] = useState<Network | 'all'>('all');
  const [billing, setBilling] = useState<Billing>(initialBilling);
  const [radio, setRadio] = useState<Radio | 'all'>('all');
  // 처음 열 때는 항상 낮은 가격순으로 보여 준다
  const [sort, setSort] = useState<Sort>('priceAsc');
  const [dataNeed, setDataNeed] = useState(0);
  const [intl, setIntl] = useState(false);
  const [maxPrice, setMaxPrice] = useState(0);
  const [finderOpen, setFinderOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [prepaidType, setPrepaidType] = useState<'data' | 'voice'>('data');

  const list = useMemo(() => {
    const filtered = plans.filter(
      (p) =>
        (network === 'all' || p.network === network) &&
        (radio === 'all' || radioOf(p) === radio) &&
        (billing === 'all' || (p.billing ?? 'post') === billing) &&
        // 선불을 볼 때는 데이터 선불과 음성 선불을 나눠 보여 준다 (이름에 '데이터'가 없으면 음성형)
        (billing !== 'prepaid' || /데이터/.test(p.name) === (prepaidType === 'data')) &&
        p.dataGB >= dataNeed &&
        (!intl || p.features.some((f) => /국제(통화|전화)/.test(f))) &&
        (maxPrice === 0 || p.promoPrice <= maxPrice),
    );
    const sorted = [...filtered];
    // 같은 가격이면 데이터가 많은 요금제를 먼저 보여 준다
    if (sort === 'priceAsc') sorted.sort((a, b) => a.promoPrice - b.promoPrice || b.dataGB - a.dataGB);
    if (sort === 'priceDesc') sorted.sort((a, b) => b.promoPrice - a.promoPrice);
    if (sort === 'dataDesc') sorted.sort((a, b) => b.dataGB - a.dataGB);
    // 어떤 정렬이든 후불 요금제가 항상 먼저, 선불 요금제는 그 뒤에 (같은 묶음 안에서는 고른 정렬 그대로)
    return [...sorted.filter((p) => (p.billing ?? 'post') === 'post'), ...sorted.filter((p) => (p.billing ?? 'post') !== 'post')];
  }, [plans, network, radio, billing, prepaidType, sort, dataNeed, intl, maxPrice]);

  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const change = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <div>
      {/* 나에게 딱 맞는 요금제 찾기 */}
      <section className="rounded-2xl bg-soft p-5">
        <button
          onClick={() => setFinderOpen((v) => !v)}
          className="flex w-full items-center justify-between text-sm font-black"
          aria-expanded={finderOpen}
        >
          <span className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" /> {t('나에게 딱 맞는 요금제 찾기')}
          </span>
          <span className="text-xs font-bold text-slate-400">{finderOpen ? t('닫기') : t('열기')}</span>
        </button>

        {finderOpen && (
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            <label className="block text-xs font-bold">
              {t('필요한 데이터')}
              <select
                value={dataNeed}
                onChange={(e) => change(setDataNeed)(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
              >
                {DATA_NEEDS.map((d) => (
                  <option key={d.value} value={d.value}>{t(d.label)}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold">
              {t('월 희망 요금')}
              <select
                value={maxPrice}
                onChange={(e) => change(setMaxPrice)(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
              >
                <option value={0}>{t('상관없음')}</option>
                <option value={20000}>{t('2만원 이하')}</option>
                <option value={30000}>{t('3만원 이하')}</option>
                <option value={40000}>{t('4만원 이하')}</option>
              </select>
            </label>
            <label className="flex items-end gap-2 pb-2.5 text-sm font-bold">
              <input type="checkbox" checked={intl} onChange={(e) => change(setIntl)(e.target.checked)} />
              {t('무료 국제통화 포함')}
            </label>
          </div>
        )}
      </section>

      {/* 선불·후불 구분 안내 */}
      <section className="mt-6">
        <h2 className="text-sm font-black">{t('선불과 후불, 어떻게 다른가요?')}</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {(['post', 'prepaid'] as const).map((k) => {
            const g = BILLING_GUIDE[k];
            return (
              <div key={k} className="flex flex-col rounded-2xl bg-soft p-5">
                <h3 className="text-sm font-black">{t(g.title)}</h3>
                <p className="mt-1 text-sm font-semibold text-slate-700">{t(g.lead)}</p>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  {g.points.map((p) => (
                    <li key={p}>{t(p)}</li>
                  ))}
                </ul>
                <p className="mt-3 text-xs font-bold text-slate-500">{t(g.fit)}</p>
                <button
                  onClick={() => change(setBilling)(k)}
                  className="mt-4 w-fit rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700"
                >
                  {t(g.action)}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 필터 · 정렬 */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {BILLINGS.map((b) => (
            <button
              key={b.id}
              onClick={() => change(setBilling)(b.id)}
              aria-pressed={billing === b.id}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                billing === b.id ? 'bg-slate-900 text-white' : 'bg-soft text-slate-600 hover:text-slate-900'
              }`}
            >
              {t(b.label)}
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/10" />
          {(['all', ...NETWORKS] as const).map((n) => (
            <button
              key={n}
              onClick={() => change(setNetwork)(n)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                network === n ? 'bg-brand text-white shadow-md shadow-brand/30' : 'bg-soft text-slate-600 hover:text-brand'
              }`}
            >
              {n === 'all' ? t('전체') : n}
            </button>
          ))}
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-black/10" />
          {(['all', ...RADIOS] as const).map((r) => (
            <button
              key={r}
              onClick={() => change(setRadio)(r)}
              aria-pressed={radio === r}
              className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                radio === r ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' : 'bg-soft text-slate-600 hover:text-indigo-600'
              }`}
            >
              {r === 'all' ? t('5G/LTE 전체') : r}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs">
          <p className="text-slate-500">
            {t('총')} <b className="text-brand">{list.length}</b>
            {t('개')}
          </p>
          <select
            value={sort}
            onChange={(e) => change(setSort)(e.target.value as Sort)}
            aria-label={t('정렬')}
            className="rounded-full border border-black/10 bg-white px-3 py-2 text-xs font-bold outline-none focus:border-brand"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>{t(s.label)}</option>
            ))}
          </select>
        </div>
      </div>

      {billing === 'prepaid' && (
        <>
          <div role="tablist" className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-soft p-1.5">
            {([['data', '데이터 선불'], ['voice', '음성 선불']] as const).map(([k, label]) => (
              <button
                key={k}
                role="tab"
                aria-selected={prepaidType === k}
                onClick={() => change(setPrepaidType)(k)}
                className={`rounded-xl py-3 text-sm font-black transition-colors ${prepaidType === k ? 'bg-white text-brand shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <p className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft px-5 py-4 text-sm font-semibold text-slate-600">
            <span>{t('선불 요금제는 충전해서 쓰는 방식입니다.')}</span>
            <Link href="/support/recharge" className="rounded-full bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-dark">{t('충전 요청하기')}</Link>
          </p>
        </>
      )}
      {shown.length === 0 && billing === 'prepaid' && prepaidType === 'voice' ? (
        <div className="mt-5 rounded-2xl border border-black/10 bg-white p-6">
          <h3 className="text-base font-black">{t('음성 선불')}</h3>
          <p className="mt-2 text-sm text-slate-600">{t('음성 선불은 충전한 금액(잔액)만큼 통화·문자를 쓰는 방식입니다. 음성 잔액은 5천 원부터 5만 원까지 충전 요청할 수 있습니다.')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('개통 조건과 통화·문자 요금은 채팅으로 문의해 주세요.')}</p>
          <Link href="/support/recharge" className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-dark">{t('충전 요청하기')}</Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="py-20 text-center text-sm text-slate-400">{t('조건에 맞는 요금제가 없습니다.')}</p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id}>
              <PlanCard plan={p} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="pagination">
          <button
            onClick={() => setPage(Math.max(1, current - 1))}
            disabled={current === 1}
            className="rounded-full p-2 disabled:opacity-30"
            aria-label={t('이전')}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          {pageWindow(current, pages).map((n, i) =>
            n === 0 ? (
              <span key={`gap${i}`} aria-hidden="true" className="px-1 text-xs text-slate-400">…</span>
            ) : (
              <button
                key={n}
                onClick={() => setPage(n)}
                aria-current={n === current}
                className={`h-8 w-8 shrink-0 rounded-full text-xs font-bold ${n === current ? 'bg-brand text-white' : 'hover:bg-soft'}`}
              >
                {n}
              </button>
            ),
          )}
          <button
            onClick={() => setPage(Math.min(pages, current + 1))}
            disabled={current === pages}
            className="rounded-full p-2 disabled:opacity-30"
            aria-label={t('다음')}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, LogOut, MessageCircle, ShieldCheck } from 'lucide-react';
import Link from '@/components/LocaleLink';
import { inputClass } from '@/components/formStyles';
import { useLang, useT } from '@/components/LangProvider';
import OpenChatButton from '@/components/OpenChatButton';

type Me = {
  phone: string;
  members: { kind: string; carrier: string; plan: string; openedAt: string; status: string; cancelledAt: string }[];
  stages: string[];
  recharges: { createdAt: string; kind: string; item: string; status: string }[];
};

const STAGES = [
  ['applied', '신청 접수'],
  ['approved', '가입 승인'],
  ['shipping', '유심 발송'],
  ['opened', '개통 완료'],
] as const;

const RECHARGE_STATUS: Record<string, string> = { new: '처리 전', contacted: '처리 중', done: '완료', cancelled: '취소' };

/** 마이페이지: 번호 → 인증번호 → 내 가입 내용 */
export default function MyPage() {
  const t = useT();
  const lang = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [step, setStep] = useState<'loading' | 'phone' | 'code' | 'in'>('loading');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function load() {
    const res = await fetch('/api/mypage/me', { cache: 'no-store' });
    if (res.ok) {
      setMe(await res.json());
      setStep('in');
    } else setStep('phone');
  }
  useEffect(() => {
    load().catch(() => setStep('phone'));
  }, []);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    if (!/^010\d{8}$/.test(phone.replace(/\D/g, ''))) return setMsg(t('010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.'));
    setBusy(true);
    try {
      const res = await fetch('/api/mypage/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, lang }) });
      if (res.status === 429) setMsg(t('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'));
      else if (!res.ok) setMsg(t('잠시 후 다시 시도해 주세요.'));
      else {
        setStep('code');
        setMsg(t('인증번호를 보냈습니다. 등록된 번호라면 문자가 옵니다. 5분 안에 입력해 주세요.'));
      }
    } catch {
      setMsg(t('잠시 후 다시 시도해 주세요.'));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setBusy(true);
    try {
      const res = await fetch('/api/mypage/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, code }) });
      if (res.status === 429) setMsg(t('요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.'));
      else if (!res.ok) setMsg(t('인증번호가 맞지 않거나 시간이 지났습니다. 다시 받아 주세요.'));
      else await load();
    } catch {
      setMsg(t('잠시 후 다시 시도해 주세요.'));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch('/api/mypage/me', { method: 'DELETE' });
    setMe(null);
    setCode('');
    setStep('phone');
  }

  if (step === 'loading') return <p className="py-16 text-center text-sm text-slate-400">{t('전송 중...')}</p>;

  if (step !== 'in' || !me) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-soft p-6 md:p-8">
        <p className="flex items-center gap-2 text-lg font-black">
          <ShieldCheck className="h-5 w-5 text-brand" /> {t('내 가입 정보')}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('휴대폰 번호로 인증하고 내 가입 내용과 진행 상황을 확인하세요.')}</p>
        {step === 'phone' ? (
          <form onSubmit={requestCode} className="mt-5 space-y-4">
            <label className="block text-sm font-bold">
              {t('휴대폰 번호')}
              <input type="tel" inputMode="numeric" maxLength={13} placeholder="010-0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
            </label>
            <button disabled={busy} className="w-full rounded-full bg-brand py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60">
              {busy ? t('전송 중...') : t('인증번호 받기')}
            </button>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-5 space-y-4">
            <label className="block text-sm font-bold">
              {t('인증번호 6자리')}
              <input inputMode="numeric" maxLength={6} autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className={`${inputClass} text-center text-xl font-black tracking-[0.4em]`} />
            </label>
            <button disabled={busy || code.length !== 6} className="w-full rounded-full bg-brand py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60">
              {busy ? t('전송 중...') : t('확인')}
            </button>
          </form>
        )}
        {msg && <p className="mt-4 text-sm font-semibold text-brand">{msg}</p>}
        <p className="mt-5 text-xs leading-relaxed text-slate-500">{t('인증번호는 우리가 가입 정보를 가지고 있는 번호에만 보냅니다. 문자가 오지 않으면 가입 때 입력한 번호가 맞는지 확인하고, 채팅으로 문의해 주세요.')}</p>
      </div>
    );
  }

  const reached = new Set(me.stages);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between rounded-2xl bg-soft px-5 py-3">
        <span className="text-lg font-black tracking-wide">{me.phone}</span>
        <button onClick={logout} className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-brand">
          <LogOut className="h-4 w-4" /> {t('로그아웃')}
        </button>
      </div>

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/10">
        <h2 className="text-base font-black">{t('진행 상황')}</h2>
        <ol className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STAGES.map(([key, label]) => (
            <li key={key} className={`flex items-center gap-2 rounded-xl p-3 text-sm font-bold ${reached.has(key) ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-50 text-slate-400'}`}>
              {reached.has(key) ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="h-5 w-5 shrink-0" />}
              {t(label)}
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/10">
        <h2 className="text-base font-black">{t('가입한 요금제')}</h2>
        {me.members.length === 0 ? (
          <p className="mt-3 text-sm leading-relaxed text-slate-500">{t('아직 확인된 가입 내역이 없습니다. 개통까지는 시간이 걸릴 수 있습니다. 프리티 가입 화면에 입력한 번호와 같은 번호인지 확인해 주세요.')}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {me.members.map((m, i) => (
              <li key={i} className="rounded-2xl bg-soft p-4 text-sm">
                <p className="text-base font-black">{t(m.plan)}</p>
                <p className="mt-1 text-slate-600">
                  {[m.kind, m.carrier].filter(Boolean).join(' · ')}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t('개통일')}: {m.openedAt || '-'} · {t('상태')}: {m.status || '-'}
                  {m.cancelledAt ? ` · ${t('해지일')}: ${m.cancelledAt}` : ''}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">{t('요금제 이름과 데이터, 통화 조건은 이 사이트의 요금제 안내와 같습니다.')}</p>
        <p className="mt-1 text-xs text-slate-500">{t('프리티 공식 사이트의 "나의 가입정보"에서도 확인할 수 있습니다.')}</p>
      </section>

      <section className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/10">
        <h2 className="text-base font-black">{t('선불 충전 요청 내역')}</h2>
        {me.recharges.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t('충전 요청 내역이 없습니다.')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-black/5 text-sm">
            {me.recharges.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="font-bold">{t(r.item)}</span>
                <span className="text-xs text-slate-500">
                  {new Date(r.createdAt).toLocaleDateString()} · {t(RECHARGE_STATUS[r.status] ?? '처리 전')}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/support/recharge" className="mt-4 inline-block rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-dark">
          {t('충전 요청하기')}
        </Link>
      </section>

      <OpenChatButton className="flex w-full items-center justify-center gap-2 rounded-full border border-black/15 py-3 text-sm font-bold hover:border-brand hover:text-brand">
        <MessageCircle className="h-4 w-4" /> {t('궁금한 점은 채팅으로 물어보세요')}
      </OpenChatButton>
    </div>
  );
}

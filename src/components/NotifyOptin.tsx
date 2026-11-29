'use client';

import { useState } from 'react';
import { BellRing, CheckCircle2 } from 'lucide-react';
import { inputClass } from '@/components/formStyles';
import { useLang, useT } from '@/components/LangProvider';
import { NOTIFY_TEXTS } from '@/lib/notifyOptin';


export default function NotifyOptin() {
  const t = useT();
  const lang = useLang();
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!/^010\d{8}$/.test(phone.replace(/\D/g, ''))) return setError(t('010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.'));
    if (!agree) return setError(t('동의에 체크해 주세요.'));
    setState('sending');
    try {
      const res = await fetch('/api/notify-optin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, lang, consent: true }),
      });
      if (!res.ok) throw new Error('fail');
      setState('done');
    } catch {
      setError(t('전송에 실패했습니다. 잠시 후 다시 시도해 주세요.'));
      setState('idle');
    }
  }

  if (state === 'done') {
    return (
      <div className="mb-8 flex items-start gap-3 rounded-3xl bg-emerald-50 p-5 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <p>{t('신청되었습니다. 아래에서 셀프개통을 시작하세요. 프리티 가입 화면에는 같은 번호를 입력해 주세요.')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mb-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/10">
      <p className="flex items-center gap-2 text-base font-black">
        <BellRing className="h-5 w-5 text-brand" /> {t('진행 상황을 내 나라 말로 문자로 받기 (선택)')}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{t('가입 신청, 승인, 유심 발송, 개통 완료를 문자로 알려 드립니다. 신청하지 않아도 가입에는 영향이 없습니다.')}</p>
      <label className="mt-4 block text-sm font-bold">
        {t('휴대폰 번호')}
        <input type="tel" inputMode="numeric" maxLength={13} placeholder="010-0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        <span className="mt-1 block text-xs font-medium text-slate-500">{t('프리티 가입 화면에도 같은 번호를 입력해야 문자가 옵니다.')}</span>
      </label>
      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" />
        <span>{t('진행 상황 문자 수신과 휴대폰 번호 저장에 동의합니다. 문자를 보내는 데만 쓰입니다.')}</span>
      </label>
      {error && <p className="mt-3 text-sm font-semibold text-brand">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className="mt-4 rounded-full bg-brand px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-brand-dark disabled:opacity-60">
        {state === 'sending' ? t('전송 중...') : t('문자 받기 신청')}
      </button>
    </form>
  );
}

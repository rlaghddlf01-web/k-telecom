'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquareText } from 'lucide-react';

type Row = { id: string; created_at: string; name: string; phone: string; message: string; memo: string | null };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

/** "[셀프개통:접수번호] SKT / 후불 / … / 개통번호 010… / 일시" → { orderNo, detail } */
function split(message: string) {
  const m = message.match(/^\[셀프개통:([^\]]+)\]\s*([\s\S]*)$/);
  return m ? { orderNo: m[1], detail: m[2] } : { orderNo: '', detail: message };
}

/** 안내 문자 결과: memo 가 "[개통문자:ok] …" 이면 보냄, 그 밖의 글이면 실패 이유, 없으면 아직 */
function smsState(memo: string | null) {
  const m = (memo ?? '').match(/^\[개통문자:([^\]]*)\]/);
  if (!m) return { label: '문자 대기', cls: 'bg-slate-100 text-slate-600' };
  return m[1] === 'ok' ? { label: '안내 문자 보냄', cls: 'bg-emerald-100 text-emerald-700' } : { label: `문자 실패 (${m[1]})`, cls: 'bg-rose-100 text-rose-700' };
}

/**
 * 프리티 셀프개통 내역: 충전 도우미가 판매점 "온라인 셀프개통 현황"에서 가져온 개통 건(최근 30건).
 * 고객에게는 개통 안내 문자가 자동으로 나간다. 내역이 없으면 이 칸은 보이지 않는다.
 */
export default function SelfOpenPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);

  const load = useCallback(() => {
    fetch('/api/admin/submissions?selfopen=1')
      .then((r) => {
        if (r.status === 401) {
          onUnauthorized();
          return null;
        }
        return r.json();
      })
      .then((d) => d && setRows(Array.isArray(d.rows) ? d.rows : []))
      .catch(() => undefined);
  }, [onUnauthorized]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 120_000);
    return () => clearInterval(timer);
  }, [load]);

  if (rows.length === 0) return null;

  return (
    <section className="mb-6 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
      <div className="mb-3 flex flex-wrap items-center gap-2 text-emerald-800">
        <MessageSquareText className="h-5 w-5" />
        <h2 className="text-sm font-black">프리티 셀프개통 내역 <span className="ml-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] text-white">{rows.length}</span></h2>
        <span className="text-xs font-medium text-emerald-700/80">충전 도우미가 판매점 화면에서 가져옵니다. 개통 안내 문자는 자동으로 나갑니다.</span>
      </div>
      <ul className="space-y-2">
        {rows.map((r) => {
          const { orderNo, detail } = split(r.message);
          const sms = smsState(r.memo);
          return (
            <li key={r.id} className="rounded-xl bg-white p-3 text-sm shadow-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black">{r.name}</span>
                <span className="text-xs text-slate-500">{r.phone}</span>
                <span className="text-xs text-slate-400">{formatDate(r.created_at)} · 접수번호 {orderNo}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${sms.cls}`}>{sms.label}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{detail}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

import { NextResponse } from 'next/server';
import { workerGuard } from '@/lib/server/workerAuth';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { TABLES } from '@/lib/server/submissions';
import { SELFOPEN_PREFIX, SELFOPEN_SMS_MARK, type SelfOpenRow } from '@/lib/selfopen';

/**
 * 충전 도우미가 프리티 "온라인 셀프개통 현황"에서 읽은 개통 내역을 올리는 주소.
 * POST { rows: SelfOpenRow[] }            → 아직 저장되지 않은 접수번호만 저장하고 { created: [접수번호…] } 를 돌려준다
 * POST { sms: { 접수번호: 'ok' | 실패이유 } } → 그 건의 개통 안내 문자 결과를 기록한다
 */
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const ORDER_RE = /^[\w-]{3,40}$/;

export async function POST(req: Request) {
  const blocked = workerGuard(req, 'selfopen-worker');
  if (blocked) return blocked;
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'STORAGE_NOT_CONFIGURED' }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  const db = getSupabaseAdmin();

  try {
    if (body.sms && typeof body.sms === 'object') {
      for (const [orderNo, result] of Object.entries(body.sms as Record<string, unknown>).slice(0, 50)) {
        if (!ORDER_RE.test(orderNo)) continue;
        await db
          .from(TABLES.inquiry)
          .update({ memo: `${SELFOPEN_SMS_MARK}${str(result, 80)}] ${new Date().toISOString()}` })
          .like('message', `${SELFOPEN_PREFIX}${orderNo}]%`);
      }
      return NextResponse.json({ success: true });
    }

    const rows: SelfOpenRow[] = Array.isArray(body.rows) ? body.rows.slice(0, 100) : [];
    const created: string[] = [];
    for (const r of rows) {
      const orderNo = str(r?.orderNo, 40);
      if (!ORDER_RE.test(orderNo)) continue;
      const { data: existing, error: readError } = await db.from(TABLES.inquiry).select('id').like('message', `${SELFOPEN_PREFIX}${orderNo}]%`).limit(1);
      if (readError) throw readError;
      if (existing && existing.length > 0) continue;
      const detail = [str(r.carrier, 10), str(r.billing, 10), str(r.type, 20), str(r.plan, 60), str(r.simType, 20), `개통번호 ${str(r.number, 20)}`, str(r.openedAt, 30)]
        .filter(Boolean)
        .join(' / ');
      const { error } = await db.from(TABLES.inquiry).insert({
        name: str(r.name, 40) || '셀프개통',
        phone: str(r.contact, 20).replace(/\D/g, '').slice(0, 11),
        email: null,
        category: '기타',
        message: `${SELFOPEN_PREFIX}${orderNo}] ${detail}`,
        status: 'done',
      });
      if (error) throw error;
      created.push(orderNo);
    }
    return NextResponse.json({ success: true, created });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { workerGuard } from '@/lib/server/workerAuth';
import { isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { addStage, listOptins } from '@/lib/server/optinStore';
import { isStage } from '@/lib/notifyOptin';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 충전 도우미가 쓰는 주소 (가입 진행 문자 신청).
 * GET  → { optins: [{ id, phone, lang, stages }] }   최근 60일 신청 목록
 * POST { id, stage } → 그 신청에 보낸 단계(applied, approved, shipping, opened)를 기록한다
 */
export async function GET(req: Request) {
  const blocked = workerGuard(req, 'optin-worker');
  if (blocked) return blocked;
  if (!isSupabaseConfigured()) return NextResponse.json({ optins: [] });
  try {
    return NextResponse.json({ optins: await listOptins() });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const blocked = workerGuard(req, 'optin-worker');
  if (blocked) return blocked;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== 'string' || !UUID_RE.test(body.id) || !isStage(body.stage)) return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'STORAGE_NOT_CONFIGURED' }, { status: 503 });
  try {
    return (await addStage(body.id, body.stage)) ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}

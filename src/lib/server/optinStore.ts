import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { TABLES } from '@/lib/server/submissions';
import { OPTIN_LANG_RE, OPTIN_PREFIX, STAGE_LABEL, memoFromStages, stagesFromMemo, type Stage } from '@/lib/notifyOptin';

export type Optin = { id: string; phone: string; lang: string; stages: Stage[] };

/** 신청을 저장한다. 같은 번호가 이미 있으면 언어만 바꾼다 */
export async function saveOptin(phone: string, lang: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const db = getSupabaseAdmin();
  const message = `${OPTIN_PREFIX}${lang}]`;
  const { data: found, error } = await db.from(TABLES.inquiry).select('id').eq('phone', phone).like('message', `${OPTIN_PREFIX}%`).limit(1);
  if (error) return false;
  if (found && found.length > 0) {
    const { error: upErr } = await db.from(TABLES.inquiry).update({ message }).eq('id', found[0].id);
    return !upErr;
  }
  const { error: inErr } = await db.from(TABLES.inquiry).insert({ name: '알림신청', phone, email: null, category: '기타', message, status: 'new' });
  return !inErr;
}

/** 충전 도우미가 쓸 최근 신청 목록 (최근 60일) */
export async function listOptins(): Promise<Optin[]> {
  if (!isSupabaseConfigured()) return [];
  const since = new Date(Date.now() - 60 * 86400_000).toISOString();
  const { data, error } = await getSupabaseAdmin()
    .from(TABLES.inquiry)
    .select('id, phone, message, memo')
    .like('message', `${OPTIN_PREFIX}%`)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []).map((r) => ({ id: r.id, phone: String(r.phone), lang: String(r.message).match(OPTIN_LANG_RE)?.[1] ?? '', stages: stagesFromMemo(r.memo) }));
}

/** 단계를 기록한다 (이미 있으면 그대로) */
export async function addStage(id: string, stage: Stage): Promise<boolean> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from(TABLES.inquiry).select('memo').eq('id', id).like('message', `${OPTIN_PREFIX}%`).maybeSingle();
  if (error || !data) return false;
  const stages = stagesFromMemo(data.memo);
  if (stages.includes(stage)) return true;
  const { error: upErr } = await db.from(TABLES.inquiry).update({ memo: memoFromStages([...stages, stage]) }).eq('id', id);
  return !upErr;
}

/** AI 가 고객이 말해 준 번호로 진행 단계를 찾는다. 번호나 이름은 돌려주지 않고 단계 이름만 돌려준다 */
export async function statusByPhone(phone: string): Promise<string> {
  if (!isSupabaseConfigured()) return '진행 상황을 조회할 수 없습니다.';
  const { data, error } = await getSupabaseAdmin().from(TABLES.inquiry).select('memo, created_at').eq('phone', phone).like('message', `${OPTIN_PREFIX}%`).limit(1);
  if (error) return '진행 상황을 조회하지 못했습니다. 직원이 확인해 드린다고 안내하세요.';
  if (!data || data.length === 0) return '이 번호로 신청한 "진행 상황 문자 알림"이 없어 진행 단계를 알 수 없습니다. 프리티 가입 화면에 입력한 번호가 맞는지 확인하고, 가입 방법 화면에서 문자 알림을 신청하면 단계마다 알려 준다고 안내하세요.';
  const stages = stagesFromMemo(data[0].memo);
  if (stages.length === 0) return '문자 알림은 신청되어 있지만 아직 프리티 판매점에서 확인된 진행 단계가 없습니다. 프리티 가입 화면에서 같은 번호로 신청했는지 확인하게 하고, 판매점 확인에는 시간이 걸릴 수 있다고만 안내하세요(시간을 약속하지 않음).';
  return `확인된 진행 단계: ${stages.map((s) => STAGE_LABEL[s]).join(' → ')}. 가장 최근 단계는 "${STAGE_LABEL[stages[stages.length - 1]]}"입니다.`;
}

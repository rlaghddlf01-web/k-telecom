import crypto from 'crypto';
import { getSupabaseAdmin, isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { TABLES } from '@/lib/server/submissions';
import { OPTIN_PREFIX, stagesFromMemo, type Stage } from '@/lib/notifyOptin';
import { RECHARGE_PREFIX } from '@/lib/recharge';
import { MEMBER_PREFIX, OTP_MAX_TRIES, OTP_PREFIX, OTP_TTL_MS, type MemberInfo } from '@/lib/mypage';
import { safeEqual } from '@/lib/server/security';

const db = () => getSupabaseAdmin().from(TABLES.inquiry);
const hashCode = (phone: string, code: string) => crypto.createHash('sha256').update(`${phone}:${code}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`).digest('hex');
const parse = <T>(message: string, prefixLen: number): T | null => {
  try {
    return JSON.parse(message.slice(message.indexOf('] ') + 2)) as T;
  } catch {
    void prefixLen;
    return null;
  }
};

/** 우리 기록에 있는 번호인지 (가입현황, 문자 알림 신청, 충전 요청 중 하나라도 있으면 true) */
export async function knownPhone(phone: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  for (const prefix of [MEMBER_PREFIX, OPTIN_PREFIX, RECHARGE_PREFIX]) {
    const { data } = await db().select('id').eq('phone', phone).like('message', `${prefix}%`).limit(1);
    if (data && data.length > 0) return true;
  }
  return false;
}

/** 오래된 인증 기록을 지우고 새 인증번호를 만든다 (6자리). 아직 문자로 보내기 전이라 번호를 그대로 담아 둔다 */
export async function createOtp(phone: string, lang: string): Promise<boolean> {
  const cutoff = new Date(Date.now() - 24 * 3600_000).toISOString();
  await db().delete().like('message', `${OTP_PREFIX}%`).lt('created_at', cutoff);
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const body = JSON.stringify({ code, lang, exp: Date.now() + OTP_TTL_MS });
  const { error } = await db().insert({ name: '인증', phone, email: null, category: '기타', message: `${OTP_PREFIX}pending] ${body}`, status: 'new' });
  return !error;
}

/** 충전 도우미가 보낼 인증번호 목록 */
export async function pendingOtps(): Promise<{ id: string; phone: string; code: string; lang: string }[]> {
  const { data, error } = await db().select('id, phone, message').like('message', `${OTP_PREFIX}pending]%`).order('created_at', { ascending: true }).limit(20);
  if (error) throw error;
  const out: { id: string; phone: string; code: string; lang: string }[] = [];
  for (const r of data ?? []) {
    const o = parse<{ code: string; lang: string; exp: number }>(String(r.message), 0);
    if (o && o.exp > Date.now()) out.push({ id: r.id, phone: String(r.phone), code: o.code, lang: o.lang });
  }
  return out;
}

/** 보냈다고 기록하면서 인증번호 원문은 지우고 암호화한 값만 남긴다 */
export async function markOtpSent(id: string): Promise<boolean> {
  const { data } = await db().select('phone, message').eq('id', id).like('message', `${OTP_PREFIX}pending]%`).maybeSingle();
  if (!data) return false;
  const o = parse<{ code: string; exp: number }>(String(data.message), 0);
  if (!o) return false;
  const body = JSON.stringify({ hash: hashCode(String(data.phone), o.code), exp: o.exp, tries: 0 });
  const { error } = await db().update({ message: `${OTP_PREFIX}sent] ${body}` }).eq('id', id);
  return !error;
}

/** 인증번호가 맞는지 확인한다. 5번 틀리거나 시간이 지나면 막는다. 맞으면 한 번만 쓰도록 폐기한다 */
export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const { data } = await db().select('id, message').eq('phone', phone).like('message', `${OTP_PREFIX}sent]%`).order('created_at', { ascending: false }).limit(1);
  const row = data?.[0];
  if (!row) return false;
  const o = parse<{ hash: string; exp: number; tries: number }>(String(row.message), 0);
  if (!o || o.exp < Date.now() || o.tries >= OTP_MAX_TRIES) return false;
  if (!safeEqual(hashCode(phone, code), o.hash)) {
    await db().update({ message: `${OTP_PREFIX}sent] ${JSON.stringify({ ...o, tries: o.tries + 1 })}` }).eq('id', row.id);
    return false;
  }
  await db().update({ message: `${OTP_PREFIX}used] ${JSON.stringify({ exp: 0 })}` }).eq('id', row.id);
  return true;
}

/** 충전 도우미가 판매점 가입자현황에서 읽은 가입 내용을 번호별로 저장한다 (있으면 갱신) */
export async function upsertMembers(rows: { phone: string; info: MemberInfo }[]): Promise<number> {
  let n = 0;
  for (const r of rows.slice(0, 200)) {
    if (!/^010\d{8}$/.test(r.phone)) continue;
    const message = `${MEMBER_PREFIX}${r.phone}] ${JSON.stringify(r.info)}`;
    const { data } = await db().select('id, message').eq('phone', r.phone).like('message', `${MEMBER_PREFIX}%`).limit(1);
    if (data && data.length > 0) {
      if (data[0].message !== message) await db().update({ message }).eq('id', data[0].id);
    } else {
      await db().insert({ name: '가입현황', phone: r.phone, email: null, category: '기타', message, status: 'done' });
    }
    n += 1;
  }
  return n;
}

export type MyData = {
  members: MemberInfo[];
  stages: Stage[];
  recharges: { createdAt: string; kind: string; item: string; status: string }[];
};

/** 로그인한 고객에게 보여 줄 내용. 이름·주민번호 같은 것은 애초에 저장하지 않으므로 담기지 않는다 */
export async function myData(phone: string): Promise<MyData> {
  const members: MemberInfo[] = [];
  const { data: m } = await db().select('message').eq('phone', phone).like('message', `${MEMBER_PREFIX}%`).limit(5);
  for (const r of m ?? []) {
    const info = parse<MemberInfo>(String(r.message), 0);
    if (info) members.push(info);
  }
  const { data: o } = await db().select('memo').eq('phone', phone).like('message', `${OPTIN_PREFIX}%`).limit(1);
  const stages = stagesFromMemo(o?.[0]?.memo);
  const { data: rc } = await db().select('created_at, message, status').eq('phone', phone).like('message', `${RECHARGE_PREFIX}%`).order('created_at', { ascending: false }).limit(10);
  const recharges = (rc ?? []).map((r) => {
    const mm = String(r.message).match(/^\[충전요청:([^\]]+)\]\s*([\s\S]*)$/);
    return { createdAt: String(r.created_at), kind: mm?.[1] ?? '', item: (mm?.[2] ?? '').replace(/\s*\[언어:[a-z]{2,3}\]\s*$/, ''), status: String(r.status) };
  });
  return { members, stages, recharges };
}

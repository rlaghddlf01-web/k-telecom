import { getSupabaseAdmin } from '@/lib/server/supabaseAdmin';
import { TABLES } from '@/lib/server/submissions';
import { RECHARGE_PREFIX } from '@/lib/recharge';
import { sendSms } from '@/lib/server/koreaAiSms';

const SENT_MARK = '[안내문자발송]';

const NOT_SUBSCRIBER_TITLE = '[케이텔레콤] 충전 안내';
const NOT_SUBSCRIBER_TEXT =
  '[케이텔레콤] 요청하신 선불 충전을 처리하지 못했습니다. 입력하신 번호는 프리티 가입 번호가 아닙니다. 번호를 확인하신 뒤 다시 접수해 주세요.\n\n' +
  '[K-Telecom] We could not process your prepaid top-up. The number you entered is not a Freet subscriber number. Please check the number and submit again.';

/**
 * 충전 요청 한 건의 고객에게 "프리티 가입 번호가 아님" 문자를 보낸다.
 * 충전 요청 건에만 쓸 수 있고, 같은 건에는 한 번만 보낸다. 받는 번호는 그 요청에 저장된 번호뿐이다.
 */
export async function notifyNotSubscriber(id: string): Promise<{ success: boolean; error?: string; already?: boolean }> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from(TABLES.inquiry).select('phone, message, memo').eq('id', id).like('message', `${RECHARGE_PREFIX}%`).maybeSingle();
  if (error) return { success: false, error: 'SERVER_ERROR' };
  if (!data) return { success: false, error: 'NOT_FOUND' };
  if (String(data.memo ?? '').includes(SENT_MARK)) return { success: true, already: true };

  const sent = await sendSms({ phone: String(data.phone), message: NOT_SUBSCRIBER_TEXT, title: NOT_SUBSCRIBER_TITLE });
  if (!sent.success) return sent;

  const memo = `${data.memo ? `${data.memo}\n` : ''}${SENT_MARK} ${new Date().toISOString()}`.slice(0, 1000);
  await db.from(TABLES.inquiry).update({ memo }).eq('id', id);
  return { success: true };
}

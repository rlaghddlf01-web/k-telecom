/**
 * 한국AI통신(koreaaitel) 문자 발송 — 전화 AI 와 같은 계정을 쓴다.
 * 환경변수: CLAWOPS_API_KEY, CLAWOPS_ACCOUNT_ID, CLAWOPS_SMS_FROM (콘솔 "문자 발신번호"에 등록·승인된 번호)
 * 하나라도 없으면 보내지 않고 NOT_CONFIGURED 를 돌려준다.
 */
export function isSmsConfigured(): boolean {
  return Boolean(process.env.CLAWOPS_API_KEY && process.env.CLAWOPS_ACCOUNT_ID && process.env.CLAWOPS_SMS_FROM);
}

export async function sendSms(input: { phone: string; message: string; title?: string }): Promise<{ success: boolean; error?: string }> {
  const to = input.phone.replace(/[^0-9]/g, '');
  if (to.length < 10 || to.length > 11) return { success: false, error: 'INVALID_PHONE' };
  if (!isSmsConfigured()) return { success: false, error: 'NOT_CONFIGURED' };

  try {
    const res = await fetch(`https://api.koreaaitel.com/v1/accounts/${encodeURIComponent(process.env.CLAWOPS_ACCOUNT_ID as string)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.CLAWOPS_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        To: to,
        From: (process.env.CLAWOPS_SMS_FROM as string).replace(/[^0-9]/g, ''),
        Body: input.message,
        Type: 'lms',
        ...(input.title ? { Subject: input.title } : {}),
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (res.ok) return { success: true };
    const detail = await res.json().catch(() => null);
    return { success: false, error: String(detail?.code ?? detail?.error ?? `HTTP_${res.status}`).slice(0, 100) };
  } catch (err) {
    console.error('sms send error:', err instanceof Error ? err.name : 'unknown');
    return { success: false, error: 'NETWORK_ERROR' };
  }
}

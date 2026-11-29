import type { Metadata } from 'next';
import PageShell from '@/components/PageShell';
import MyPage from '@/components/MyPage';
import { ExtraDict } from '@/components/LangProvider';
import { MYPAGE_TEXTS } from '@/lib/mypage';
import { NOTIFY_TEXTS } from '@/lib/notifyOptin';
import { setLang, t, withLang } from '@/lib/i18n';
import { isLang } from '@/lib/langs';
import { primeTranslations } from '@/lib/server/prime';

// 로그인한 고객 본인의 화면이라 검색에 나오지 않게 한다
export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (isLang(lang)) setLang(lang);
  return { title: `${t('내 가입 정보')} | K-Telecom`, robots: { index: false, follow: false } };
}

async function MyPageRoute() {
  const extra = await primeTranslations([...MYPAGE_TEXTS, ...NOTIFY_TEXTS]);
  return (
    <PageShell path="/mypage" title="내 가입 정보" lead="휴대폰 번호로 인증하고 내 가입 내용과 진행 상황을 확인하세요.">
      <ExtraDict extra={extra}>
        <MyPage />
      </ExtraDict>
    </PageShell>
  );
}

export default withLang(MyPageRoute);

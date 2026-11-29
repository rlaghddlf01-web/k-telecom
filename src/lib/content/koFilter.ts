// 한국어 화면(/)은 한국인 고객용이라, 외국인 고객에게만 해당하는 항목은 숨긴다. (외국어 화면과 /kr 원문 화면에는 그대로 나온다)
// 문구만 바꾸면 되는 것(외국인등록증 → 신분증 등)은 locales/ko.json 에서 바꾸고, 여기서는 통째로 숨길 항목만 고른다.
import 'server-only';
import { getLang } from '@/lib/i18n';
import { DEFAULT_LANG } from '@/lib/langs';
import type { Block } from '@/lib/pages';
import type { Banner } from '@/lib/content/types';

const FOREIGN_ONLY = /(국제통화|어떤 언어를 지원|국적|모국어 선택|외국인도 셀프개통|번역 기능을 켠|한국 휴대폰이 아직 없|한국 휴대폰 번호가 없|토스 인증서는 어떻게|번역을 선택|외국인등록증 촬영)/;

/** 한국어 화면에서 숨겨야 하는 문구인지 */
export function hiddenForKorean(...texts: string[]): boolean {
  return getLang() === DEFAULT_LANG && FOREIGN_ONLY.test(texts.join(' '));
}

/** 외국인 안내 문장을 한국인이 읽는 말로 바꾼다 (신분증, 인증서 등은 한국인은 이미 알고 있다) */
const REPLACEMENTS: [RegExp, string][] = [
  [/외국인은 외국인등록증, 내국인은 /g, ''],
  [/\s?토스 인증서를 만들려면 한국 휴대폰, 한국 은행 계좌, 외국인등록증 실물이 필요합니다\./g, ''],
  [/"일반", "미성년자", "외국인" 중 나에게 맞는 것을 고르고 "다음"을 누릅니다\. 외국인은 만 19세 이상부터 온라인 개통이 가능합니다\./g, '"일반"(만 19세 이상) 또는 "미성년자" 중 나에게 맞는 것을 고르고 "다음"을 누릅니다.'],
  [/\s?인증서가 없으면 인증서 만들기 안내를 먼저 따라 하세요\./g, ''],
  [/\s?내 나라 말로 안내해 드립니다\./g, ' 안내해 드립니다.'],
  [/외국인\s?등록증(\s?\(ARC\))?/g, '신분증'],
  [/본인 명의 한국 휴대폰/g, '본인 명의 휴대폰'],
];

const koText = (s: string) => REPLACEMENTS.reduce((acc, [re, to]) => acc.replace(re, to), s);

/** 한국어 화면에서 쓰는 셀프개통 안내: 외국인 전용 블록은 빼고, 남은 글은 한국인 고객용으로 바꾼다 */
export function forKorean(blocks: Block[]): Block[] {
  if (getLang() !== DEFAULT_LANG) return blocks;
  const out: Block[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'notice':
        if (FOREIGN_ONLY.test(b.text) || /번역을 선택/.test(b.text) || /가입은 프리티 화면\(한국어\)/.test(b.text)) continue;
        out.push({ ...b, text: koText(b.text) });
        break;
      case 'cta':
        if (FOREIGN_ONLY.test(b.title + b.desc) || /인증서가 꼭 필요/.test(b.title)) continue;
        out.push({ ...b, title: koText(b.title), desc: koText(b.desc) });
        break;
      case 'links':
        if (/인증서 만들기/.test(b.heading ?? '') || b.items.every((i) => i.href.startsWith('/guide/'))) continue;
        out.push(b);
        break;
      case 'steps':
        out.push({
          ...b,
          items: b.items.map((it) => ({
            ...it,
            title: koText(it.title),
            desc: koText(it.desc),
            prep: it.prep ? it.prep.replace(/준비물:.*$/, '준비물: 본인 명의 휴대폰, 신분증, 본인인증 수단(PASS·카카오톡·토스 중 하나)') : it.prep,
            links: it.links?.filter((l) => !l.href.startsWith('/guide/')),
          })),
        });
        break;
      case 'table':
        out.push({ ...b, rows: b.rows.filter((r) => !FOREIGN_ONLY.test(r.join(' '))).map((r) => r.map(koText)) });
        break;
      case 'faq':
        out.push({ ...b, items: b.items.filter((f) => !FOREIGN_ONLY.test(f.q + f.a)).map((f) => ({ q: koText(f.q), a: koText(f.a) })) });
        break;
      case 'text':
        out.push({ ...b, paragraphs: b.paragraphs.map(koText) });
        break;
      default:
        out.push(b);
    }
  }
  return out;
}

/** 한국어 화면의 메인 슬라이드: 외국인·인증서 안내 슬라이드는 뺀다 */
export function forKoreanBanners(banners: Banner[]): Banner[] {
  if (getLang() !== DEFAULT_LANG) return banners;
  return banners.filter((b) => !/(외국인|내 나라 말|인증서)/.test([b.eyebrow, b.title, b.description].join(' ')) && !b.link_url.startsWith('/guide/'));
}

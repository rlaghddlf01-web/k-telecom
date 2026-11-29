/**
 * 프리티 가입 화면(중계)에 얹는 도움말: (1) 헷갈리는 자리에 붙는 말풍선, (2) "자주 헷갈리는 말" 용어 풀이 창.
 * 글은 한국어 원문이고, 중계가 고객 언어(18개 언어)로 번역해서 보여 준다. 번역은 이미 번역된 글이라 구글 번역이 다시 건드리지 않는다.
 * 프리티 화면의 글자는 구글 번역이 어색하게 옮기는 경우가 있어서(예: "가입신청서"→"회원 신청서"), 용어 풀이로 바로잡아 준다.
 */
export interface HelpBubble {
  /** 이 주소로 시작하는 화면에서만 */
  path: string;
  /** 붙일 자리(CSS 선택자). 라디오는 그 라벨 뒤에 붙는다 */
  sel: string;
  /** 위로 몇 칸 올라간 요소에 붙일지 (목록이 다시 그려져도 사라지지 않게) */
  up?: number;
  where?: 'beforebegin' | 'afterend';
  text: string;
}

export const HELP_BUBBLES: HelpBubble[] = [
  { path: '/self/custSel', sel: 'input[name="list"][value="F"]', text: '외국인등록증이 있는 만 19세 이상 외국인은 이 "외국인" 항목을 고르세요. (번역이 "외국 국민" 등으로 보일 수 있습니다.)' },
  { path: '/self/custSelGuide', sel: 'a[onclick*="goToOrderTypeSel"]', where: 'beforebegin', text: '신분증과 본인인증용 인증서를 미리 준비하세요. 인증서가 없으면 K-Telecom 사이트의 "인증서 만들기" 안내를 먼저 따라 하세요.' },
  { path: '/self/orderTypeSel', sel: 'input[name="list"][value="N"]', text: '새 전화번호를 받아 가입하는 것입니다. 한국 번호가 처음이면 이것을 고르세요.' },
  { path: '/self/orderTypeSel', sel: 'input[name="list"][value="M"]', text: '쓰던 번호를 그대로 쓰는 것입니다. 개통과 동시에 쓰던 통신사가 해지되어 통신이 잠시 끊길 수 있으니, 끊기지 않는 Wi-Fi 환경에서 진행하세요.' },
  { path: '/self/feeSel', sel: '.plan-item', up: 1, where: 'beforebegin', text: '요금제 아래의 "월 ○○원"이 매달 내는 요금입니다. "기본제공"은 전화·문자를 기본으로 쓸 수 있다는 뜻이고, 괄호의 "부가 300분"은 추가로 쓸 수 있는 통화량입니다. K-Telecom의 요금제 비교에서 미리 확인할 수 있습니다.' },
  { path: '/self/usimSel', sel: '#usimSerial2', up: 2, where: 'beforebegin', text: '유심 카드(또는 포장)에 적힌 숫자를 입력하세요. 편의점 등에서 새로 산, 한 번도 쓰지 않은 유심이어야 합니다. 이미 쓴 유심으로는 개통할 수 없습니다.' },
];

export const HELP_GLOSSARY: { term: string; note: string }[] = [
  { term: '개통', note: '유심이나 eSIM으로 내 번호를 실제로 쓸 수 있게 켜는 것입니다.' },
  { term: '신규가입', note: '새 전화번호를 받아 가입하는 것입니다.' },
  { term: '번호이동', note: '쓰던 번호를 그대로 쓰면서 통신사만 옮기는 것입니다.' },
  { term: '유심', note: '휴대폰에 끼우는 작은 칩(SIM 카드)입니다.' },
  { term: '유심 일련번호', note: '유심 카드에 적힌 숫자입니다. 어떤 유심으로 개통하는지 확인하는 번호입니다.' },
  { term: '요금제', note: '매달 내는 요금과 데이터·통화 조건이 정해진 상품입니다.' },
  { term: '후불', note: '쓴 만큼 다음 달에 요금을 내는 방식입니다.' },
  { term: '선불', note: '미리 충전해서 쓰는 방식입니다.' },
  { term: '기본제공', note: '전화·문자를 기본으로 쓸 수 있다는 뜻입니다. 괄호의 "부가 300분"은 추가로 쓸 수 있는 통화량입니다.' },
  { term: '인증서', note: '내가 본인임을 확인하는 전자 신분증입니다. 토스, 카카오톡, PASS에서 만들 수 있습니다.' },
  { term: '본인확인', note: '신분증과 인증서로 내가 가입자 본인인지 확인하는 단계입니다.' },
  { term: '명의', note: '가입자로 등록되는 사람의 이름입니다. 본인 명의로만 가입할 수 있습니다.' },
];

export const HELP_TITLE = '자주 헷갈리는 말';

/** 번역해야 하는 모든 한국어 글 (이 화면용 말풍선 + 용어 풀이 + 제목) */
export const helpTexts = (path: string) => [
  HELP_TITLE,
  ...HELP_BUBBLES.filter((b) => path.startsWith(b.path)).map((b) => b.text),
  ...HELP_GLOSSARY.flatMap((g) => [g.term, g.note]),
];

/** 화면에 넣을 자료(번역 적용). map 은 번역 저장소가 돌려준 {한국어: 번역} */
export function helpConfig(path: string, map: Record<string, string>, rtl: boolean) {
  const tr = (s: string) => map[s] ?? s;
  return {
    rtl,
    title: tr(HELP_TITLE),
    bubbles: HELP_BUBBLES.filter((b) => path.startsWith(b.path)).map((b) => ({ sel: b.sel, up: b.up ?? 0, where: b.where ?? 'afterend', text: tr(b.text) })),
    // 고객 언어로 번역된 말만 보여 준다 (화면이 이미 그 나라 말이라 한글을 붙이지 않는다)
    glossary: HELP_GLOSSARY.map((g) => ({ term: tr(g.term), note: tr(g.note) })),
  };
}

/** 화면에서 도는 코드: 말풍선을 자리에 붙이고, 왼쪽 아래에 "?" 버튼과 용어 풀이 창을 만든다 */
export const HELP_RUNTIME = `
(function () {
  try {
    var H = window.__ftHelp;
    if (!H) return;
    var st = document.createElement('style');
    st.textContent =
      '.ft-bubble{box-sizing:border-box;width:100%;flex:0 0 100%;clear:both;display:flex;gap:8px;align-items:flex-start;margin:10px 0;padding:10px 12px;background:#fff8e1;border:1.5px solid #ffb300;border-radius:12px;font:13px/1.5 sans-serif;color:#3e2c00}' +
      '.ft-bubble,.ft-bubble p{word-break:normal;overflow-wrap:break-word}' +
      '.ft-bubble p{margin:0;flex:1}.ft-bubble button{border:0;background:transparent;font-size:18px;line-height:1;cursor:pointer;color:#8a6d00}' +
      '#ft-help-btn{position:fixed;left:14px;bottom:14px;z-index:99999;width:46px;height:46px;border-radius:50%;border:0;background:#ff0066;color:#fff;font:700 22px sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:pointer}' +
      '#ft-help-panel{position:fixed;left:14px;bottom:70px;z-index:99999;width:min(340px,calc(100vw - 28px));max-height:60vh;overflow:auto;background:#fff;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.35);padding:14px;font:13px/1.5 sans-serif;color:#222;display:none}' +
      '#ft-help-panel h3{margin:0 0 8px;font-size:15px}#ft-help-panel dt{font-weight:700;margin-top:10px}#ft-help-panel dd{margin:2px 0 0;color:#444}';
    document.head.appendChild(st);
    var dir = H.rtl ? 'rtl' : 'ltr';

    H.bubbles.forEach(function (rule) {
      var tries = 0;
      var iv = setInterval(function () {
        if (++tries > 100) return clearInterval(iv);
        var el = document.querySelector(rule.sel);
        if (!el) return;
        clearInterval(iv);
        var anchor = (el.id && document.querySelector('label[for="' + el.id + '"]')) || el.closest('label') || el;
        for (var i = 0; i < rule.up; i++) if (anchor.parentElement) anchor = anchor.parentElement;
        // 카드가 가로로 늘어선 줄(flex/grid) 안에 끼워 넣으면 카드가 찌그러지므로, 그 줄 바깥으로 올라가서 붙인다
        // (카드를 감싼 칸이 한 개짜리 flex 일 수도 있어서 칸 수와 상관없이 flex/grid 이면 올라간다. 최대 3번)
        var row = anchor.parentElement;
        for (var hop = 0; hop < 3 && row && row !== document.body && /flex|grid/.test(getComputedStyle(row).display); hop++) {
          anchor = row;
          row = row.parentElement;
        }
        var b = document.createElement('div');
        b.className = 'ft-bubble notranslate';
        b.setAttribute('translate', 'no');
        b.setAttribute('dir', dir);
        b.innerHTML = '<span>💡</span><p></p><button type="button" aria-label="close">×</button>';
        b.querySelector('p').textContent = rule.text;
        b.querySelector('button').onclick = function () { b.remove(); };
        anchor.insertAdjacentElement(rule.where, b);
      }, 300);
    });

    var btn = document.createElement('button');
    btn.id = 'ft-help-btn';
    btn.type = 'button';
    btn.className = 'notranslate';
    btn.setAttribute('translate', 'no');
    btn.setAttribute('aria-label', H.title);
    btn.textContent = '?';
    var panel = document.createElement('div');
    panel.id = 'ft-help-panel';
    panel.className = 'notranslate';
    panel.setAttribute('translate', 'no');
    panel.setAttribute('dir', dir);
    var h3 = document.createElement('h3');
    h3.textContent = H.title;
    var dl = document.createElement('dl');
    H.glossary.forEach(function (g) {
      var dt = document.createElement('dt');
      dt.textContent = g.term;
      var dd = document.createElement('dd');
      dd.textContent = g.note;
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
    panel.appendChild(h3);
    panel.appendChild(dl);
    btn.onclick = function () { panel.style.display = panel.style.display === 'block' ? 'none' : 'block'; };
    document.body.appendChild(btn);
    document.body.appendChild(panel);
  } catch (e) {}
})();`;

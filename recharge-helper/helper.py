"""케이텔레콤 충전 도우미 (1단계: 확인까지만 하고 멈춤).

고객이 사이트에 남긴 선불 충전 요청을 가져와서, 프리티 판매점 화면에서
  1) 번호 뒤 8자리를 넣고  2) "폰번호 정보 확인"을 눌러 가입자인지 보여 주고  3) 거기서 멈춘다.
"freeT 고객 가상계좌 전송" 버튼은 사장님이 화면을 보고 직접 누른다. 이 프로그램은 절대 누르지 않는다.
"충 전" 버튼(예치금이 빠지는 버튼)도 절대 누르지 않는다.

사장님 PC 에서만 실행한다. 이지텍스 프로그램과는 완전히 별개다 (다른 키, 다른 브라우저 폴더).
"""

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from dotenv import load_dotenv
from playwright.sync_api import sync_playwright

load_dotenv()

SITE_URL = os.environ.get("SITE_URL", "https://k-telecom.vercel.app").rstrip("/")
SECRET = os.environ.get("RECHARGE_WORKER_SECRET", "")
PARTNER_CHARGE_URL = "https://partner.freet.co.kr/view/charge/agencyCreditCharge.jsp?account=1"
PROFILE_DIR = Path(__file__).with_name("profile")  # 로그인 상태가 저장되는 전용 브라우저 폴더 (비밀번호는 저장하지 않는다)

# 이 이름의 링크만 누를 수 있다. 그 밖의 버튼(전송, 충전, 로그아웃 등)은 코드로 누를 수 없게 막아 둔다.
ALLOWED_CLICKS = {"폰번호 정보 확인"}


def api(method: str, payload: dict | None = None) -> dict:
    req = urllib.request.Request(
        f"{SITE_URL}/api/recharge/worker",
        data=json.dumps(payload).encode("utf-8") if payload is not None else None,
        method=method,
        headers={"content-type": "application/json", "x-worker-secret": SECRET},
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.loads(res.read().decode("utf-8"))


SMS_TITLE = "[케이텔레콤] 충전 안내"
SMS_NOT_MEMBER = (
    "[케이텔레콤] 요청하신 선불 충전을 처리하지 못했습니다. 입력하신 번호는 프리티 가입 번호가 아닙니다. 번호를 확인하신 뒤 다시 접수해 주세요.\n\n"
    "[K-Telecom] We could not process your prepaid top-up. The number you entered is not a Freet subscriber number. Please check the number and submit again."
)


SMS_OPENED_FALLBACK = (
    "[케이텔레콤] 프리티 개통이 완료되었습니다. 개통 번호: {number}. 궁금한 점은 사이트 채팅 상담이나 070-5236-9982로 문의해 주세요.\n\n"
    "[K-Telecom] Your Freet line has been activated. Number: {number}. For questions, use the chat on our site or call 070-5236-9982."
)


def sms_text(key: str, lang: str, number: str = "") -> str:
    """고객 언어로 번역된 문자 문구를 사이트에서 받아 온다. 언어를 모르거나 받지 못하면 한국어+영어 문구를 쓴다."""
    fallback = SMS_NOT_MEMBER if key == "not_member" else SMS_OPENED_FALLBACK
    if key == "otp":
        fallback = (
            "[케이텔레콤] 인증번호는 {code}입니다. 5분 안에 입력해 주세요. 다른 사람에게 알려 주지 마세요.\n\n"
            "[K-Telecom] Your verification code is {code}. Please enter it within 5 minutes. Do not share it with anyone."
        )
    if lang:
        try:
            req = urllib.request.Request(
                f"{SITE_URL}/api/recharge/sms-text?key={key}&lang={lang}", headers={"x-worker-secret": SECRET}
            )
            with urllib.request.urlopen(req, timeout=45) as res:
                fallback = json.loads(res.read().decode("utf-8"))["text"]
        except Exception as e:
            print(f"  (번역 문구를 받지 못해 한국어+영어로 보냅니다: {type(e).__name__})")
    return fallback.replace("{number}", number)


def send_sms(phone: str, text: str, title: str) -> str:
    """한국AI통신 문자 발송. 성공하면 빈 글자를, 실패하면 이유를 돌려준다.
    한국AI통신은 해외 IP 요청을 막기 때문에 사이트(Vercel)가 아니라 한국에 있는 이 PC 에서 보낸다."""
    key = os.environ.get("CLAWOPS_API_KEY", "")
    account = os.environ.get("CLAWOPS_ACCOUNT_ID", "")
    sender = os.environ.get("CLAWOPS_SMS_FROM", "").replace("-", "")
    if not (key and account and sender):
        return "CLAWOPS_API_KEY / CLAWOPS_ACCOUNT_ID / CLAWOPS_SMS_FROM 이 .env 에 없습니다"
    body = {"To": phone, "From": sender, "Body": text, "Type": "lms", "Subject": title}
    req = urllib.request.Request(
        f"https://api.koreaaitel.com/v1/accounts/{account}/messages",
        data=json.dumps(body).encode("utf-8"),
        method="POST",
        headers={"content-type": "application/json", "Authorization": f"Bearer {key}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20):
            return ""
    except urllib.error.HTTPError as e:
        return f"HTTP {e.code} {e.read().decode('utf-8', 'replace')[:150]}"
    except Exception as e:
        return f"{type(e).__name__}: {e}"


def safe_click(page, name: str) -> None:
    if name not in ALLOWED_CLICKS:
        raise RuntimeError(f"허용되지 않은 버튼입니다: {name}")
    page.get_by_role("link", name=name).first.click()


PHONE_INPUT = "#telNoSub"  # 판매점 충전 화면의 '뒤 8자리 입력' 칸


def auto_login(page) -> bool:
    """.env 에 판매점 아이디/비밀번호가 있으면 로그인 화면에 직접 넣어 로그인한다. 비밀번호는 .env 에만 있고 어디에도 보내지 않는다."""
    uid, pw = os.environ.get("FREET_ID", ""), os.environ.get("FREET_PW", "")
    if not (uid and pw) or page.locator("#certificationId").count() == 0:
        return False
    page.fill("#certificationId", uid)
    page.fill("#certificationPw", pw)
    page.get_by_role("button", name="로그인").first.click()
    page.wait_for_load_state("domcontentloaded")
    page.wait_for_timeout(2500)
    print(f"[{now()}] 판매점에 자동 로그인했습니다.")
    return True


def open_charge_page(page, url: str = PARTNER_CHARGE_URL) -> None:
    """충전 화면을 연다. 로그인이 안 되어 있으면 사장님이 로그인할 때까지 기다린다."""
    # 판매점 화면은 부속 파일이 끝나지 않아 'load' 가 영영 안 올 때가 있다. 내용(DOM)만 뜨면 진행한다.
    page.goto(url, wait_until="domcontentloaded")
    if page.locator(PHONE_INPUT).count() == 0 and auto_login(page):
        page.goto(url, wait_until="domcontentloaded")
    if page.locator(PHONE_INPUT).count() == 0:
        print("\n열린 브라우저에서 판매점에 로그인하세요. 로그인이 끝나면 여기서 Enter 를 누르세요.")
        ask("로그인했으면 Enter: ")
        page.goto(url, wait_until="domcontentloaded")
    try:
        page.wait_for_selector(PHONE_INPUT, timeout=45000)
    except Exception:
        shot = Path(__file__).with_name("last_screen.png")
        page.screenshot(path=str(shot))
        print(f"\n번호 입력칸을 찾지 못했습니다. 주소: {page.url}  제목: {page.title()}")
        print(f"그때 화면을 저장했습니다: {shot}")
        raise


def read_cell(page, label: str) -> str:
    try:
        return page.locator(f"tr:has-text('{label}') td").first.inner_text(timeout=3000).strip()
    except Exception:
        return ""


def lookup(page, phone: str, url: str = PARTNER_CHARGE_URL) -> tuple[str, str]:
    """번호를 넣고 '폰번호 정보 확인'까지만 한다. (고객정보, 데이터상품) 칸의 글자를 돌려준다."""
    open_charge_page(page, url)
    page.locator(PHONE_INPUT).fill(phone[3:])
    safe_click(page, "폰번호 정보 확인")
    page.wait_for_timeout(2000)
    return read_cell(page, "고객정보"), read_cell(page, "데이터상품")


def check_member(page, phone: str, url: str = PARTNER_CHARGE_URL) -> str:
    info, _ = lookup(page, phone, url)
    return info or "(고객정보가 비어 있습니다. 가입자가 아닐 수 있습니다)"


# ---- 자동 모드 (--auto) -------------------------------------------------------------------------
DATA_URL = "https://partner.freet.co.kr/view/charge/agencyCreditDataM.jsp?account=1"
SEND_LINK = "freeT 고객 가상계좌 전송"  # 이 버튼과 '폰번호 정보 확인' 말고는 어떤 버튼도 자동으로 누르지 않는다 ('충 전' 은 절대 누르지 않는다)
NON_MEMBER_WORDS = ("타사", "불가", "가입자가 아")  # 예: "타사 가입자입니다. 충전이 불가한 고객입니다."
FAIL_WORDS = ("없습니다", "실패", "오류", "불가", "error")
OK_RE = re.compile(r"(전송|발송).{0,6}(완료|되었|성공)|성공|완료")


def send_account(page, ctx) -> str:
    """'freeT 고객 가상계좌 전송'을 눌러 열리는 팝업의 안내 글(팝업창 알림 + 본문)을 돌려준다. 팝업은 닫는다."""
    texts: list[str] = []

    def on_dialog(d) -> None:
        texts.append(d.message)
        d.accept()

    def on_page(pg) -> None:
        pg.on("dialog", on_dialog)

    ctx.on("page", on_page)
    try:
        with ctx.expect_page(timeout=10000) as pi:
            page.get_by_role("link", name=SEND_LINK).first.click()
        pop = pi.value
        pop.wait_for_timeout(3500)
        try:
            texts.append(pop.inner_text("body", timeout=2000))
        except Exception:
            pass
        try:
            pop.close()
        except Exception:
            pass
    except Exception:
        texts.append("(전송 팝업이 열리지 않았습니다)")
    finally:
        ctx.remove_listener("page", on_page)
    return " ".join(t.strip() for t in texts if t and t.strip())


def handle_auto(page, ctx, r: dict) -> None:
    """요청 한 건을 자동 처리한다. 확실한 경우(가입자 확인 + 전송 성공 문구 / 타사 가입자)만 상태를 바꾸고, 애매하면 '처리 중'으로 두고 사장님께 알린다."""
    print(f"\n[{time.strftime('%H:%M:%S')}] 번호 {r['phone']} · {r['kind']} · {r['item']}")
    is_data = r["kind"] == "데이터"
    # 데이터 충전은 선불데이터충전 화면, 음성 충전은 음성(잔액) 충전 화면에서 같은 방식으로 처리한다
    info, product = lookup(page, r["phone"], DATA_URL if is_data else PARTNER_CHARGE_URL)
    print(f"  고객정보: {info or '(비어 있음)'}" + (f" / 데이터상품: {product or '(비어 있음)'}" if is_data else ""))
    if any(w in info for w in NON_MEMBER_WORDS):
        api("POST", {"id": r["id"], "status": "cancelled"})
        err = send_sms(r["phone"], sms_text("not_member", r.get("lang", "")), SMS_TITLE)
        print("  → 프리티 가입자가 아님: 처리 불가로 기록하고 안내 문자를 " + ("보냈습니다." if not err else f"보내지 못했습니다 ({err})."))
        return
    if not info or info.startswith("(") or (is_data and not product):
        print("  → 가입자 정보가 분명하지 않아 전송하지 않았습니다. '처리 중'으로 표시합니다. 화면을 직접 확인해 주세요.")
        api("POST", {"id": r["id"], "status": "contacted"})
        return
    msg = send_account(page, ctx)
    print(f"  전송 결과 안내: {msg or '(없음)'}")
    if msg and OK_RE.search(msg) and not any(w in msg for w in FAIL_WORDS):
        api("POST", {"id": r["id"], "status": "done"})
        print("  → 가상계좌 문자를 보냈고 완료로 기록했습니다.")
    else:
        print("  → 전송이 성공했는지 분명하지 않습니다. '처리 중'으로 표시합니다. 고객 문자 수신 여부를 확인해 주세요.")
        api("POST", {"id": r["id"], "status": "contacted"})


SELFOPEN_URL = "https://partner.freet.co.kr/view/join/selfOpenList.jsp"
SMS_OPENED_TITLE = "[케이텔레콤] 개통 안내"


def post_json(path: str, payload: dict) -> dict:
    req = urllib.request.Request(
        f"{SITE_URL}{path}",
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={"content-type": "application/json", "x-worker-secret": SECRET},
    )
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode("utf-8"))


EXTRACT_SELFOPEN_JS = """() => {
  const t = [...document.querySelectorAll('table')].find(t => [...t.querySelectorAll('th')].some(th => th.innerText.includes('접수번호')));
  if (!t) return null;
  return [...t.querySelectorAll('tr')].map(tr => [...tr.children].map(td => td.innerText.trim().replace(/\\s+/g, ' '))).filter(c => c.length >= 11 && /^\\d+$/.test(c[0]));
}"""


def sync_selfopen(page, optins: dict | None = None) -> None:
    """판매점 '온라인 셀프개통 현황'(최근 7일)을 읽어 새 개통 건을 사이트에 올리고, 새 건의 고객에게 개통 안내 문자를 보낸다.
    읽기만 하고 판매점 화면의 어떤 것도 바꾸지 않는다."""
    page.goto(SELFOPEN_URL, wait_until="domcontentloaded")
    if page.locator("select[name=start_year]").count() == 0:
        print(f"[{time.strftime('%H:%M:%S')}] 셀프개통 현황: 로그인이 풀려 있어 건너뜁니다.")
        return
    start = time.localtime(time.time() - 7 * 86400)
    page.select_option("select[name=start_year]", str(start.tm_year))
    page.select_option("select[name=start_mon]", f"{start.tm_mon:02d}")
    page.select_option("select[name=start_day]", f"{start.tm_mday:02d}")
    page.locator("input[name=sbm]").click()
    page.wait_for_load_state("domcontentloaded")
    page.wait_for_timeout(2000)
    table = page.evaluate(EXTRACT_SELFOPEN_JS)
    if table is None:
        print(f"[{time.strftime('%H:%M:%S')}] 셀프개통 현황: 표를 찾지 못했습니다.")
        return
    keys = ["no", "orderNo", "carrier", "billing", "type", "name", "simType", "plan", "contact", "number", "openedAt"]
    rows = [dict(zip(keys, cells[:11])) for cells in table]
    if not rows:
        return
    created = set(post_json("/api/selfopen/worker", {"rows": rows}).get("created", []))
    if not created:
        return
    results: dict[str, str] = {}
    for r in rows:
        if r["orderNo"] not in created:
            continue
        contact = re.sub(r"\D", "", r["contact"])
        number = re.sub(r"\D", "", r["number"])
        shown = f"{number[:3]}-{number[3:7]}-{number[7:]}" if len(number) == 11 else r["number"]
        print(f"[{time.strftime('%H:%M:%S')}] 새 셀프개통: 접수번호 {r['orderNo']} · {r['carrier']} · {r['plan']}")
        if not re.fullmatch(r"01\d{8,9}", contact):
            results[r["orderNo"]] = "연락처없음"
            print("  → 연락처가 없어 안내 문자를 보내지 않았습니다.")
            continue
        # 문자 알림을 신청한 고객이면 그 나라 말로, 아니면(언어를 모르니) 한국어+영어로 보낸다
        opt = (optins or {}).get(contact)
        text = sms_text("opened", opt["lang"] if opt else "", shown)
        err = send_sms(contact, text, SMS_OPENED_TITLE)
        if opt and not err:
            post_json("/api/optin/worker", {"id": opt["id"], "stage": "opened"})
        results[r["orderNo"]] = "ok" if not err else err[:60]
        print("  → 개통 안내 문자를 " + ("보냈습니다." if not err else f"보내지 못했습니다 ({err})."))
    if results:
        post_json("/api/selfopen/worker", {"sms": results})


def now() -> str:
    return time.strftime("%H:%M:%S")


STAGE_ORDER = ["applied", "approved", "shipping", "opened"]
STAGE_TITLE = "[케이텔레콤] 가입 진행 안내"
seen_status: set[str] = set()


def get_optins() -> dict:
    """문자 알림을 신청한 고객 {번호: {id, lang, stages}}"""
    req = urllib.request.Request(f"{SITE_URL}/api/optin/worker", headers={"x-worker-secret": SECRET})
    with urllib.request.urlopen(req, timeout=30) as res:
        rows = json.loads(res.read().decode("utf-8")).get("optins", [])
    return {re.sub(r"\D", "", r["phone"]): r for r in rows}


def stage_from_status(status: str) -> str:
    """판매점 접수현황의 상태 글자 → 단계. 모르는 글자는 "신청 접수"로 보고, 새 글자는 화면에 찍어 두어 나중에 맞춘다."""
    if status not in seen_status:
        seen_status.add(status)
        print(f"  (접수현황 상태 글자: {status!r})")
    if "배송" in status or "발송" in status or "출고" in status:
        return "shipping"
    if "승인" in status:
        return "approved"
    return "applied"


def sync_applications(page, optins: dict) -> None:
    """판매점 "온라인접수현황"(최근 14일)에서 문자 알림을 신청한 고객의 단계를 찾아, 새 단계마다 그 나라 말로 문자를 보낸다. 읽기만 한다."""
    if not optins:
        return
    page.goto("https://partner.freet.co.kr/view/join/gaipReqList.jsp", wait_until="domcontentloaded")
    if page.locator("select[name=start_year]").count() == 0:
        print(f"[{now()}] 접수현황: 로그인이 풀려 있어 건너뜁니다.")
        return
    start = time.localtime(time.time() - 14 * 86400)
    page.select_option("select[name=start_year]", str(start.tm_year))
    page.select_option("select[name=start_mon]", f"{start.tm_mon:02d}")
    page.select_option("select[name=start_day]", f"{start.tm_mday:02d}")
    page.locator("input[name=sbm]").click()
    page.wait_for_load_state("domcontentloaded")
    page.wait_for_timeout(2000)
    table = page.evaluate(
        """() => {
          const t = [...document.querySelectorAll("table")].find(t => [...t.querySelectorAll("th")].some(th => th.innerText.includes("주문번호")));
          if (!t) return null;
          const heads = [...t.querySelectorAll("th")].map(th => th.innerText.trim().replace(/\\s+/g, " "));
          const rows = [...t.querySelectorAll("tr")].map(tr => [...tr.children].map(td => td.innerText.trim().replace(/\\s+/g, " "))).filter(c => c.length === heads.length && /^\\d+$/.test(c[0]));
          return { heads, rows };
        }"""
    )
    if not table:
        return
    heads = table["heads"]
    idx = {name: heads.index(name) for name in ("주문번호", "주문자 연락번호", "상태") if name in heads}
    if len(idx) < 3:
        print("  (접수현황 표의 열 이름이 달라 건너뜁니다)")
        return
    for cells in table["rows"]:
        contact = re.sub(r"\D", "", cells[idx["주문자 연락번호"]])
        opt = optins.get(contact)
        if not opt:
            continue
        target = stage_from_status(cells[idx["상태"]])
        sent = set(opt.get("stages", []))
        # 앞 단계를 건너뛰었으면 문자는 보내지 않고 기록만 해 둔다 (지난 단계 문자를 한꺼번에 보내지 않는다)
        for s in STAGE_ORDER[: STAGE_ORDER.index(target)]:
            if s not in sent:
                post_json("/api/optin/worker", {"id": opt["id"], "stage": s})
                sent.add(s)
        if target in sent:
            continue
        print(f"[{now()}] 문자 알림 신청 고객 단계: {target}")
        err = send_sms(contact, sms_text(target, opt["lang"]), STAGE_TITLE)
        print("  → 안내 문자를 " + ("보냈습니다." if not err else f"보내지 못했습니다 ({err})."))
        if not err:
            post_json("/api/optin/worker", {"id": opt["id"], "stage": target})
            sent.add(target)
            opt["stages"] = list(sent)


def get_json(path: str) -> dict:
    req = urllib.request.Request(f"{SITE_URL}{path}", headers={"x-worker-secret": SECRET})
    with urllib.request.urlopen(req, timeout=30) as res:
        return json.loads(res.read().decode("utf-8"))


def process_otps() -> None:
    """마이페이지 인증번호 문자를 보낸다 (보낸 뒤 서버가 원문을 지운다)"""
    pending = get_json("/api/mypage/worker").get("pending", [])
    sent: list[str] = []
    for o in pending:
        text = sms_text("otp", o.get("lang", "")).replace("{code}", str(o["code"]))
        err = send_sms(re.sub(r"\D", "", o["phone"]), text, "[케이텔레콤] 인증번호")
        print(f"[{now()}] 마이페이지 인증번호 문자 " + ("전송" if not err else f"실패 ({err})"))
        if not err:
            sent.append(o["id"])
    if sent:
        post_json("/api/mypage/worker", {"sent": sent})


MEMBER_URL = "https://partner.freet.co.kr/view/member/memberList.jsp"


def sync_members(page) -> None:
    """판매점 '가입자현황'을 읽어 마이페이지에 보여줄 가입 내용을 올린다. 읽기만 한다. 열 이름으로 찾고, 못 찾으면 건너뛴다."""
    page.goto(MEMBER_URL, wait_until="domcontentloaded")
    page.wait_for_timeout(1500)
    table = page.evaluate(
        """() => {
          const t = [...document.querySelectorAll("table")].find(t => [...t.querySelectorAll("th")].some(th => /가입번호|휴대폰|연락/.test(th.innerText)));
          if (!t) return null;
          const heads = [...t.querySelectorAll("th")].map(th => th.innerText.trim().replace(/\\s+/g, " "));
          const rows = [...t.querySelectorAll("tr")].map(tr => [...tr.children].map(td => td.innerText.trim().replace(/\\s+/g, " "))).filter(c => c.length === heads.length && /\\d{9,}/.test(c.join(" ")));
          return { heads, rows };
        }"""
    )
    if not table or not table["rows"]:
        return
    heads = table["heads"]

    def col(*words: str) -> int:
        for i, h in enumerate(heads):
            if any(w in h for w in words):
                return i
        return -1

    c = {k: col(*w) for k, w in {"phone": ("가입번호", "휴대폰", "연락"), "kind": ("구분", "유형"), "carrier": ("통신사", "망"), "plan": ("요금제", "상품"), "openedAt": ("개통일",), "status": ("상태",), "cancelledAt": ("해지일",)}.items()}
    if c["phone"] < 0:
        print(f"  (가입자현황 열 이름을 찾지 못해 건너뜁니다: {heads})")
        return
    members = []
    for cells in table["rows"]:
        g = lambda k: cells[c[k]] if c[k] >= 0 else ""
        phone = re.sub(r"\D", "", g("phone"))
        if re.fullmatch(r"010\d{8}", phone):
            members.append({"phone": phone, "kind": g("kind"), "carrier": g("carrier"), "plan": g("plan"), "openedAt": g("openedAt"), "status": g("status"), "cancelledAt": g("cancelledAt")})
    if members:
        for i in range(0, len(members), 100):
            post_json("/api/mypage/worker", {"members": members[i : i + 100]})
        print(f"[{now()}] 가입자현황 {len(members)}건을 마이페이지용으로 올렸습니다.")


def sync_progress(page) -> None:
    """접수현황(신청·승인·유심 발송)과 개통 현황을 차례로 읽고, 문자 알림을 신청한 고객에게 단계 문자를 보낸다"""
    optins = get_optins()
    sync_applications(page, optins)
    sync_selfopen(page, optins)
    sync_members(page)


def auto_main() -> None:
    if not SECRET:
        sys.exit(".env 에 RECHARGE_WORKER_SECRET 이 비어 있어요 (.env.example 참고)")
    print("자동 모드: 30초마다 새 충전 요청을, 5초마다 마이페이지 인증번호를 확인해 처리합니다. 끄려면 이 창을 닫거나 Ctrl+C 를 누르세요.")
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(str(PROFILE_DIR), headless=False)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.set_default_timeout(20000)
        errors = 0
        last_sync = 0.0
        last_charge = 0.0
        open_charge_page(page, DATA_URL)  # 로그인이 안 되어 있으면 여기서 사장님이 로그인할 때까지 기다린다
        try:
            while True:
                try:
                    try:
                        process_otps()
                    except Exception as e:
                        print(f"[{now()}] 인증번호 처리 오류: {type(e).__name__}")
                    if time.time() - last_charge >= 30:
                        last_charge = time.time()
                        for r in api("GET").get("rows", []):
                            handle_auto(page, ctx, r)
                    if time.time() - last_sync > 600:  # 10분마다 셀프개통 현황을 가져온다
                        last_sync = time.time()
                        try:
                            sync_progress(page)
                        except Exception as e:
                            print(f"[{time.strftime('%H:%M:%S')}] 셀프개통 현황 가져오기 오류: {type(e).__name__}: {str(e).splitlines()[0] if str(e) else ''}")
                            if "has been closed" in str(e):
                                print("브라우저 창이 닫혔습니다. 종료합니다 (자동 재시작이 새로 켭니다).")
                                return
                    errors = 0
                except Exception as e:
                    errors += 1
                    print(f"[{time.strftime('%H:%M:%S')}] 오류({errors}/5): {type(e).__name__}: {str(e).splitlines()[0] if str(e) else ''}")
                    if errors >= 5:
                        print("오류가 계속되어 멈춥니다.")
                        return
                time.sleep(5)
        except KeyboardInterrupt:
            print("\n종료합니다.")
        finally:
            ctx.close()


def ask(prompt: str) -> str:
    try:
        return input(prompt).strip().lower()
    except EOFError:
        return "q"


def main() -> None:
    if not SECRET:
        sys.exit(".env 에 RECHARGE_WORKER_SECRET 이 비어 있어요 (.env.example 참고)")
    rows = api("GET").get("rows", [])
    if not rows:
        print("처리할 충전 요청이 없습니다.")
        return
    print(f"처리할 충전 요청 {len(rows)}건")

    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(str(PROFILE_DIR), headless=False)
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.set_default_timeout(20000)
        for r in rows:
            print("\n" + "=" * 60)
            print(f"번호: {r['phone']}   종류: {r['kind']}   상품/금액: {r['item']}")
            info = check_member(page, r["phone"], DATA_URL if r["kind"] == "데이터" else PARTNER_CHARGE_URL)
            print(f"프리티 화면 고객정보: {info}")
            print("→ 가입자가 맞으면 화면에서 'freeT 고객 가상계좌 전송' 버튼을 직접 누르세요. (프로그램은 누르지 않습니다)")
            while True:
                a = ask("[d] 전송했음(완료)  [x] 처리 불가(가입자 아님 등)  [s] 건너뜀  [q] 그만 : ")
                if a == "d":
                    api("POST", {"id": r["id"], "status": "done"})
                    print("완료로 기록했습니다.")
                    break
                if a == "x":
                    sms = ask(f"{r['phone']} 고객에게 '프리티 가입 번호가 아닙니다' 문자를 보낼까요? [y] 보냄  [n] 문자 없이 : ") == "y"
                    api("POST", {"id": r["id"], "status": "cancelled"})
                    print("처리 불가로 기록했습니다.")
                    if sms:
                        err = send_sms(r["phone"], sms_text("not_member", r.get("lang", "")), SMS_TITLE)
                        print("안내 문자를 보냈습니다." if not err else f"문자는 보내지 못했습니다 ({err}). 직접 안내해 주세요.")
                    break
                if a == "s":
                    break
                if a == "q":
                    ctx.close()
                    return
        ctx.close()
    print("\n끝났습니다.")


if __name__ == "__main__":
    try:
        auto_main() if "--auto" in sys.argv else main()
    except Exception as e:  # 창이 바로 닫혀 오류를 못 보는 일이 없도록 멈춘다
        print(f"\n오류로 멈췄습니다: {type(e).__name__}: {str(e).splitlines()[0] if str(e) else ''}")
        ask("창을 닫으려면 Enter: ")

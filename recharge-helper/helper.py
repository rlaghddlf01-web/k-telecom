"""케이텔레콤 충전 도우미 (1단계: 확인까지만 하고 멈춤).

고객이 사이트에 남긴 선불 충전 요청을 가져와서, 프리티 판매점 화면에서
  1) 번호 뒤 8자리를 넣고  2) "폰번호 정보 확인"을 눌러 가입자인지 보여 주고  3) 거기서 멈춘다.
"freeT 고객 가상계좌 전송" 버튼은 사장님이 화면을 보고 직접 누른다. 이 프로그램은 절대 누르지 않는다.
"충 전" 버튼(예치금이 빠지는 버튼)도 절대 누르지 않는다.

사장님 PC 에서만 실행한다. 이지텍스 프로그램과는 완전히 별개다 (다른 키, 다른 브라우저 폴더).
"""

import json
import os
import sys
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


def safe_click(page, name: str) -> None:
    if name not in ALLOWED_CLICKS:
        raise RuntimeError(f"허용되지 않은 버튼입니다: {name}")
    page.get_by_role("link", name=name).first.click()


PHONE_INPUT = "#telNoSub"  # 판매점 충전 화면의 '뒤 8자리 입력' 칸


def open_charge_page(page) -> None:
    """충전 화면을 연다. 로그인이 안 되어 있으면 사장님이 로그인할 때까지 기다린다."""
    # 판매점 화면은 부속 파일이 끝나지 않아 'load' 가 영영 안 올 때가 있다. 내용(DOM)만 뜨면 진행한다.
    page.goto(PARTNER_CHARGE_URL, wait_until="domcontentloaded")
    if page.locator(PHONE_INPUT).count() == 0:
        print("\n열린 브라우저에서 판매점에 로그인하세요. 로그인이 끝나면 여기서 Enter 를 누르세요.")
        ask("로그인했으면 Enter: ")
        page.goto(PARTNER_CHARGE_URL, wait_until="domcontentloaded")
    try:
        page.wait_for_selector(PHONE_INPUT, timeout=45000)
    except Exception:
        shot = Path(__file__).with_name("last_screen.png")
        page.screenshot(path=str(shot))
        print(f"\n번호 입력칸을 찾지 못했습니다. 주소: {page.url}  제목: {page.title()}")
        print(f"그때 화면을 저장했습니다: {shot}")
        raise


def check_member(page, phone: str) -> str:
    """번호를 넣고 가입자 확인까지만 한다. 화면의 '고객정보' 칸 글자를 돌려준다."""
    open_charge_page(page)
    page.locator(PHONE_INPUT).fill(phone[3:])
    safe_click(page, "폰번호 정보 확인")
    page.wait_for_timeout(1500)
    try:
        return page.locator("tr:has-text('고객정보') td").first.inner_text(timeout=4000).strip() or "(고객정보가 비어 있습니다. 가입자가 아닐 수 있습니다)"
    except Exception:
        return "(고객정보를 읽지 못했습니다. 화면을 직접 확인하세요)"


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
            info = check_member(page, r["phone"])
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
                    res = api("POST", {"id": r["id"], "status": "cancelled", "notify": sms})
                    print("처리 불가로 기록했습니다.")
                    if sms:
                        print("안내 문자를 보냈습니다." if res.get("notified") else f"문자는 보내지 못했습니다 ({res.get('notifyError')}). 관리자 화면에서 직접 안내해 주세요.")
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
        main()
    except Exception as e:  # 창이 바로 닫혀 오류를 못 보는 일이 없도록 멈춘다
        print(f"\n오류로 멈췄습니다: {type(e).__name__}: {str(e).splitlines()[0] if str(e) else ''}")
        ask("창을 닫으려면 Enter: ")

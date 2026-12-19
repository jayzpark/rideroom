"""커밋 전 비밀 정보 검사.

저장소에 올라갈 파일(스테이징된 파일, 없으면 추적 중인 전체 파일)에서
API 키·토큰·비밀번호·개인 키·실제 메일 주소·전화번호 형태를 찾는다.
하나라도 나오면 종료 코드 1로 커밋을 막는다.
사용: python3 tests/check_secrets.py        (커밋 전 자동: git config core.hooksPath .githooks)
"""
import re, subprocess, sys

PATTERNS = [
    ("구글 API 키", r"AIza[0-9A-Za-z_\-]{35}"),
    ("OpenAI/Anthropic 키", r"\bsk-(?:ant-)?[A-Za-z0-9_\-]{20,}"),
    ("GitHub 토큰", r"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{20,}"),
    ("AWS 키", r"\bAKIA[0-9A-Z]{16}\b"),
    ("Slack 토큰", r"\bxox[baprs]-[A-Za-z0-9\-]{10,}"),
    ("개인 키 파일", r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    ("JWT 토큰", r"\beyJ[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{10,}"),
    ("비밀 값 대입", r"(?i)(?:api[_\-]?key|apikey|secret|password|passwd|pwd|token|bearer)['\"]?\s*[:=]\s*['\"][^'\"\s]{8,}['\"]"),
    ("URL 속 키", r"[?&](?:key|api_key|token|access_token)=[A-Za-z0-9_\-]{16,}"),
    ("메일 주소", r"[A-Za-z0-9._%+\-]+@(?!users\.noreply\.github\.com|anthropic\.com|example\.com)[A-Za-z0-9.\-]+\.[A-Za-z]{2,}"),
    ("전화번호", r"\b01[016789]-?\d{3,4}-?\d{4}\b"),
]
SKIP_EXT = (".png", ".jpg", ".jpeg", ".gif", ".webp", ".mp4", ".zip")
SELF = "tests/check_secrets.py"


def files():
    out = subprocess.run(["git", "diff", "--cached", "--name-only", "--diff-filter=ACM"], capture_output=True, text=True).stdout.split()
    return out or subprocess.run(["git", "ls-files"], capture_output=True, text=True).stdout.split()


bad = []
for f in files():
    if f == SELF or f.lower().endswith(SKIP_EXT):
        continue
    try:
        text = open(f, encoding="utf-8", errors="ignore").read()
    except OSError:
        continue
    for name, pat in PATTERNS:
        for m in re.finditer(pat, text):
            line = text.count("\n", 0, m.start()) + 1
            bad.append(f"{f}:{line}  {name}  ({m.group(0)[:6]}…)")
if bad:
    print("비밀 정보로 보이는 내용이 있어 커밋을 막았어요:")
    print("\n".join(bad))
    print("키·비밀번호는 파일에 넣지 말고 앱 화면(브라우저 저장)이나 환경 변수로만 다뤄 주세요.")
    sys.exit(1)
print("비밀 정보 검사 통과")

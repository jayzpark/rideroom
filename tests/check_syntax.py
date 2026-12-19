"""index.html 안의 마지막 <script> 블록을 꺼내 node로 문법 검사."""
import re, subprocess, sys, tempfile, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
js = re.findall(r"<script>([\s\S]*?)</script>", html)[-1]
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
    f.write(js)
r = subprocess.run(["node", "--check", f.name])
print("OK" if r.returncode == 0 else "문법 오류")
sys.exit(r.returncode)

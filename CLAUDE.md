# 라이드룸 (RideRoom) — Claude Code 작업 안내

두 사람이 태블릿으로 쓰는 개인용 실내자전거 앱. Zwift·Kinomap처럼 블루투스로 자전거를 연결하고, 실사 영상·3D 지도를 보며 타고, 서로 경쟁한다.
사용자와의 대화·UI 문구는 모두 **한국어**로 쓴다.

## 🔒 보안 규칙 (반드시 지킬 것) — 이 저장소는 공개(Public)다
- **API 키·비밀번호·토큰·개인 키를 절대 파일에 쓰거나 커밋하지 않는다.** 코드, 주석, CLAUDE.md, 커밋 메시지, 테스트 파일 모두 포함. 예시가 필요하면 `YOUR_API_KEY` 같은 자리표시자만 쓴다.
- 사용자 키(예: 구글 Maps 키)는 앱 화면에서 입력받아 **태블릿 브라우저 localStorage에만** 저장한다(`rideroom-gkey`). 코드에 기본값으로 넣지 않는다.
- **사용자 개인 정보(실명, 가족·거주·건강·직업 등 생활 정보, 실제 메일·전화번호, 실제 나이·체중)를 저장소에 쓰지 않는다.** 대화에서 알게 된 사정도 CLAUDE.md·커밋 메시지에 옮기지 않는다. 기능 설명은 일반적인 표현으로만.
- 커밋 전 `python3 tests/check_secrets.py`를 실행해 통과해야 한다. 세션 시작 시 `git config core.hooksPath .githooks`로 커밋 훅을 켠다(커밋할 때 자동 검사). `.claude/settings.json`의 훅도 커밋·푸시 전에 같은 검사를 돌린다. GitHub에서도 푸시마다 `.github/workflows/secret-scan.yml`이 검사한다.
- 사용자가 채팅에 키·비밀번호를 붙여 넣으면 파일에 쓰지 말고, 노출되었으니 해당 서비스에서 키를 폐기·재발급하라고 안내한다.
- 웹 주소로 열 때 index.html 맨 위의 보안 정책(CSP)이 허용한 서버 외의 접속을 막는다. 새 외부 서버를 쓰면 그 목록에 추가하고, three.js·maplibre 버전을 바꾸면 importmap의 `integrity`와 `SRI` 해시도 새로 계산한다.
- 강제 푸시(`git push --force`)는 사용자 확인 없이 하지 않는다.

## 배포·실행
- 앱 전체가 **`index.html` 한 파일**(HTML+CSS+JS, 빌드 없음). GitHub Pages에 올려 태블릿 Chrome에서 `https://<아이디>.github.io/<저장소>/`로 연다.
- 블루투스(Web Bluetooth)와 유튜브 임베드는 **https 웹 주소에서만** 동작한다. `file://`로 열면 유튜브 오류 153(리퍼러 없음)이 난다.
- 아이패드 Safari는 Web Bluetooth 미지원 → Bluefy 앱 안내.
- 데이터 저장: 브라우저 `localStorage` 키 `rideroom-v1`(riders, rides, vids, cust, myWO, vst), 옵션은 `rideroom-opt`, 경로 캐시 `rideroom-route-<코스id>`, 구글 키 `rideroom-gkey`. Claude 아티팩트 안에서는 `claude.use('db')`가 있으면 db를 쓰고(riders/*, rides/*, prefs/videos, prefs/workouts) 없으면 localStorage로 폴백 — GitHub 버전에서는 항상 localStorage. **저장 키·필드 이름을 바꾸면 기존 기록이 사라지므로 바꾸지 말 것.**

## 기기: 이고진 906R
- 좌식(리컴번트) 실내자전거, 드럼 마그네틱 14단계, 블루투스 내장(Zwift·Kinomap·Yafit 호환 → FTMS 0x1826 추정).
- 연결 시 0x2ACC(기능), 0x2AD6(저항 범위), 0x2AD8(파워 범위)을 읽어 ERG/SLOPE/RES 지원 여부를 판단하고, 컨트롤 포인트(0x2AD9) 응답이 실패(0x80, result≠1)면 다른 방식으로 자동 전환(`onCtlFail`).
- 실제 906R로 **아직 연결 테스트를 못 했다.** 사용자에게 받은 '지원/없음' 표시 결과가 오면 그에 맞춰 조정할 것.
- 속도는 기본 '파워 기반 가상 속도'(코스 경사 반영). 좌식 보정: 추정 FTP ×0.92(옵션 `rc`).
- '조용 모드'(신호음·음성 작게)는 사용자에게 중요한 기능이므로 유지.

## 코드 구조 (index.html 안 `<script>` 블록 하나, 전역 노출 없음)
- 개인 맞춤: `ftpOf`, `maxHR`(남 Tanaka/여 Gulati), `ZN`(파워 존), `weekGoal`(주 150분)
- 운동: `WO`(자유·회복·지구력·템포·인터벌·HIIT·FTP 램프/20분 테스트) + `myWO`(사용자 제작). `DIF` 난이도, `TM` 목표 방식(erg/slope/res/guide), `VM` 영상 속도(var/orig)
- 코스: `CO`(20개, `V`=기본 유튜브 영상 [id,제목,촬영속도]), `TH` 테마, `gradeAt`(합성 경사), `komOf`(KOM 구간), `WP`(실제 경유 좌표) → `fetchRoute`(routing.openstreetmap.de 자전거 경로, 실패 시 경유점 직선)
- 풍경: `scn` = map(MapLibre 4.7.1 + OpenFreeMap liberty + AWS terrarium 지형) / yt(YouTube IFrame API) / video(로컬 MP4) / anim(캔버스 `drawScene`). 구글 포토리얼 3D는 사용자 API 키 있을 때만(`opt.mapk==='google'`, **미검증**)
- 주행 루프: `startRide` → 1초마다 `step()` → `finish()`(저장·성과·XP·배지) / `closeRide()`
- 영상 동기화: `vidSync`(속도 EMA, 재생/정지 히스테리시스, 배속 변경 4초 제한). `S.adm`=영상 직접 조작 모드(광고 건너뛰기·화질·±10초·장면 막대)
- 동기부여: 음성(`say`, speechSynthesis), 효과음(`beep`), 미션(`MISS`), KOM, PR(`PRK`), 레벨/XP(`lvl`), 배지(`BADGES`), 고스트(`makeGhosts`), 팀 목표
- 블루투스: `connectTrainer`, `parseIBD`(0x2AD2), `parseCPS`(0x2A63), `connectHR`, `setERG/setGrade/setRes`
- 계기판 표시 모드: `setHud('full'|'mini'|'hide')`
- 시뮬레이션: 자전거 미연결 시 확인 후 슬라이더로 체험, **기록 저장 불가**

## 테스트
- `tests/sim_test.py`: 사본에 테스트 훅(`window.__t.run(n)` = step n회)을 주입해 Playwright로 시뮬레이션 주행·종료·삭제를 돌리고 스크린샷을 남긴다. 실행: `pip install playwright && playwright install chromium && python tests/sim_test.py`
- 변경 후 최소한 스크립트 문법 검사: `python tests/check_syntax.py` (node 필요)
- 유튜브·지도 타일·경로 서버는 네트워크가 막힌 환경에서는 테스트 불가 → 폴백 동작만 확인되고, 실제 표시는 사용자 태블릿에서 확인받아야 한다.

## 알려진 한계 / 하지 말 것
- 유튜브 화질 강제 불가(API 폐지), 광고 자동 건너뛰기 불가(교차 출처 + 정책 위반) — 다시 요청받으면 이유를 설명할 것.
- 저항 RES 단계 값 인코딩은 기기마다 다를 수 있음(현재 0x2AD6 범위를 선형 매핑).
- 코스 경유 좌표(`WP`)는 대략적 — 실제 자전거길과 어긋날 수 있음.
- 운동 기록은 태블릿 브라우저에만 있으므로 브라우저 데이터 삭제 시 사라짐. 백업/내보내기 기능은 아직 없음(다음 후보).

## 다음 작업 후보
- 906R 실제 연결 결과 반영, 기록 백업(JSON 내보내기/가져오기), 지도 경로 정밀화, 실제 지형 고도를 경사에 반영

# 라이드룸 (RideRoom) — Claude Code 작업 안내

두 사람이 태블릿으로 쓰는 개인용 실내자전거 앱. Zwift·Kinomap처럼 블루투스로 자전거를 연결하고, 실사 영상·3D 지도를 보며 타고, 서로 경쟁한다.
사용자와의 대화·UI 문구는 모두 **한국어**로 쓴다.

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

## 진행 중: 게임풍 3D 월드 (브랜치 `world3d-wip`)
사용자 요청(2026-12-17): "가상 3D가 부족하다. 적어도 GTA6 느낌의 가상공간으로, 해당 지역과 닮게. 스스로 가상 주행하며 피드백·개선을 반복해 달라."
- `world3d.js`(별도 파일, Three.js r160 UMD를 jsdelivr에서 로드) — `RRWorld.start({...})`/`RRWorld.stop()`. index.html의 `startWorld(C)`가 호출, 풍경 옵션 `scn==='world'`가 기본값(영상 있는 코스는 yt).
- 구성: 실제 경로(`WP`/OSM)→Chaikin 스무딩→코스 거리로 스케일→5m 재샘플 도로, 도로 단면 리본 지형(`OFF` 오프셋, 테마별 `makeSide`), 물 평면(노멀맵 애니메이션), 하늘 셰이더+구름 스프라이트, 먼 산맥 링/스카이라인, 나무·건물·가로등·난간·돌담 인스턴싱, 다리(`br`: 금문교 ggb, 시마나미 cable), 강 횡단 다리(`xbr`), 랜드마크(`LM`: 에펠탑·개선문·남산타워·63빌딩·빅벤·런던아이·카를교·성비투스·팔마 대성당·할슈타트 교회·타마 댐·한라산·게이랑에르 폭포), 페달 밟는 라이더 모델·고스트 라이더, 추적 카메라, 그림자, 느리면 자동 품질 저하.
- 지역 설정은 `REG[코스id]`(th 테마, wat 물 쪽 L/R, hill, trees, bld 건물 스타일 `BSTY`, lm 랜드마크 좌표, far 원경).
- 상태: 제주·금문교·한강·파리에서 빌드/렌더 오류 없음 확인. 도로 면 뒤집힘(파랗게 보이던 문제) 수정 완료, 카메라 순간이동 스냅 추가 — **수정 후 스크린샷 재확인 필요**.
- 테스트: `tests/world_mk.py`(로컬 three.min.js와 테스트 훅을 넣은 사본을 /tmp/wt에 생성) → `/tmp/wt`에서 `python3 -m http.server 8766` → `python3 tests/world_shots.py jeju,ggb,han,paris 60` (스크린샷 /tmp/wt/<코스>.png). three.min.js는 `npm install three@0.160.0` 후 build/에서 복사. 헤드리스는 `--use-angle=swiftshader`.
- 남은 일(우선순위): ① 20개 코스 모두 스크린샷 점검·수정 반복 ② 각 지역 닮게 다듬기(지형 모양, 건물 밀도, 색감, 랜드마크 위치/크기) ③ 시각 품질(포스트 효과·하늘·물 반사·도로 디테일·차량/사람 등 생동감) ④ 태블릿 성능 확인 ⑤ 검증 후 main에 합치기(사용자 확인 받고).

## 사용자 요청 대기: 유튜브 영상
- 요청: 각 영상을 실제 라이딩 시작 시점으로 설정, 광고 있는 영상은 광고 없는 영상으로 교체, 라이더 시점·적당한 길이·광고 없는 영상이 있는 지역 추가.
- 제약: 작업 환경에서 youtube.com 접속이 막혀 있어 영상 재생으로 시작 시점·광고 유무를 확인할 수 없었다. 광고는 업로더 수익 설정·시청자 상황마다 달라 웹 검색만으로는 확인 불가. 사용자가 태블릿에서 확인한 시작 시점은 앱의 '미리보기로 찾기'로 저장되며(`vst`), 영상 목록은 `CO[].V`.

## 다음 작업 후보
- 906R 실제 연결 결과 반영, 기록 백업(JSON 내보내기/가져오기), 지도 경로 정밀화, 실제 지형 고도를 경사에 반영

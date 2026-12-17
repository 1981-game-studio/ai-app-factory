# 봉쇄왕 — 상세 작업 관리 인덱스

## LK-IMPORT-001 (진행 중)
- 범위: `apps/lockdown-king` 및 봉쇄왕 문서만. 기존 앱 변경 금지.
- 기준: v0.12-ui, 로컬 Git commit `710cc26d0c869efa155d7b028a39b60f518bcd04` (139 files). Bundle: `lockdown-king-v0.12-ui-import.bundle`; SHA-256 `5e7caddf7fdb34a95b9ec26d2bc06a1754cc27be30cf2158dfa8d4070d0b85e9`.
- GitHub 직접 Git 전송은 현재 작업 환경의 DNS 제약으로 실패. 원격에는 본 문서 및 기획 요약만 우선 등록. 전체 소스는 인증된 기존 checkout에서 bundle fetch + cherry-pick으로 가져온다. Bundle은 별도 제공이며 저장소에 아직 없다.
- 검수: 프로젝트/원화/음원/10개 JSON 맵/기획서/작업 지시서 포함, ZIP 및 Git bundle 무결성, 범위·비밀정보 검토. 기존 웹 테스트 기록은 제공되지만 이번 등록에서 재실행하지 않았다.
- 전체 원본 문서: `apps/lockdown-king/docs/LOCKDOWN-KING-GAME-DESIGN.md`, `LOCKDOWN-KING-WORK-ORDER.md`, `CHANGELOG.md` (import 이후).

## 다음 순서
1. LK-IMPORT-002: 전체 소스 import, 저장소 diff 검토. Factory registry는 실제 Godot 빌드/test 방식 검증 후 등록; 기존 CI를 우회하거나 약화하지 않음.
2. LK-QA-001: Godot import/컴파일/헤드리스 smoke, Python 웹 스위트 12종 재실행, 실제 영구 저장 및 실기기 검증.
3. LK-FX-001: 걷기 프레임, 봉쇄·구조·파손 이펙트. 게임 규칙 보존, 화면 잘림/필수 UI 스크롤 금지.
4. LK-PLATFORM-001: 다국어, 광고/IAP 테스트 어댑터; 실제 광고 ID, 결제, 출시·서명은 별도 승인.

매 작업 기획/작업 지시서/변경 이력 갱신, 전용 브랜치, 실제 커밋, PR, 정확한 head CI 확인. Factory required checks 통과 전 병합 금지. 현재 APK 빌드·원격 전체 소스·CI·실기기 검증 미완료.


## LK-IMPORT-001A — 웹판 우선 전송
- v0.12-ui 원본 preview.html, README.md 및 내장 런타임 원화/음원 8개를 GitHub blob API로 전송. 로컬 Git blob SHA와 일치 확인.
- 직접 Git 전송은 여전히 DNS 오류. 남은 Godot GDScript/scene/project, 원본 아트, 맵, 테스트 및 전체 문서는 아직 원격 미반영. 이 상태는 완전한 Godot 프로젝트 등록이 아니다. README.md는 원본 그대로 보존한 과거 이력이며 현재 원격 파일 목록과 다를 수 있다.
- 웹판은 단일 HTML로 오프라인 실행 가능. 이번 커밋에 대한 Factory/Godot 검증 및 실기기 검증 미실시. Draft 유지, 병합 금지. 사용자에게 모바일 터미널 작업을 요구하지 않는다.

## LK-IMPORT-001B — 원본 복구 및 맵 데이터 전송 (2026-12-15 KST)
- 파일 라이브러리에서 원본 ZIP(138 files) 및 Git bundle(139 files, commit 710cc26)을 복구하고 bundle verify/fetch 성공. ZIP과 bundle 사이에는 .gitignore 추가 및 CHANGELOG.md 차이가 있으므로 Git bundle을 원격 초기 등록의 기준으로 사용한다.
- 원격 preview.html의 configs를 원본 JSON 형식으로 복원한 10개 스테이지 파일을 등록. 각 Git blob SHA가 bundle 기준과 모두 일치한다. 게임 규칙과 원화는 변경하지 않는다.
- 복구 ZIP 기준 웹 테스트: UI 4종 뷰포트 별도 통과. art/campaign/difficulty/economy/environment_art/lobby_art/missions/modes/preview/settings 10개 스위트 재실행 종료코드 0. 나머지 special_enemies 및 병렬 UI 재실행은 시간 제한으로 결과 미확정. Godot 실행기 부재.
- GitHub 직접 접속 DNS 오류 지속. GDScript/scene/project, 나머지 원화, 테스트 및 전체 문서 미반영. 다음 작업 LK-IMPORT-002 유지; 모든 원본 등록 및 검증까지 Draft 유지, 병합 및 APK 빌드 금지.

## LK-IMPORT-002A — Godot 설정 및 검증 도구 복원 (2026-12-15 KST)
- 기준 bundle 710cc26을 다시 checkout. Godot 프로젝트 설정/scene/.gitignore, smoke 2개, 웹 회귀 테스트 2개, 에셋 생성 도구 3개 및 Godot 검증 스크립트 1개 등 원본 11개 파일의 blob SHA 일치 확인 후 등록(누계 31/139).
- 로컬 원본에서 test_special_enemies.py 및 test_ui.py 재실행 성공. 이전 미확정 2개 웹 스위트 보완 완료. 현재 head에서 CI나 Godot 실행 검증을 수행했다는 뜻은 아님.
- main.gd와 미전송 에셋/테스트/전체 문서는 아직 남아 있다. project.godot과 scene은 원본이지만 main.gd 미등록 상태이므로 현재 원격 프로젝트는 실행 불가. Godot 실행기 부재 및 GitHub DNS 오류 지속.
- 다음: LK-IMPORT-002B main.gd 우선 등록, 나머지 원본 등록 및 SHA 대조. 완전한 import와 required checks 성공 전 Draft 유지. 기존 앱/CI/registry 변경 금지.

## LK-IMPORT-002B — 핵심 게임 로직과 런타임 음원 복구 (2026-12-15 KST)
- 원본 bundle 710cc26의 scripts/main.gd (51,441 bytes, 1,304 lines)를 무손실 압축 전송·복원하고 원본 blob SHA fbf9c05224e556a7c3bbb7df26591dcbc81c420d 일치 확인.
- door.wav 및 alert.wav를 원본 생성 규칙대로 복원하여 두 파일 모두 원본 blob SHA 일치 확인. main.gd의 명시적인 res:// preload 에셋 및 10개 stage JSON이 원격에 존재하도록 복원한다.
- 누계 34/139 원본 파일. 게임 로직 변경 없음. Godot 엔진 실행 및 CI 검증은 아직 미실시. 원본 아트/전체 문서/추가 테스트 및 이력 파일 미등록.
- 다음 LK-IMPORT-002C: 남은 원본 파일 등록 및 런타임 자원 검증, Godot import/smoke 실행. 전체 import 및 required checks 전 Draft 유지; APK 빌드·병합 보류.

## LK-IMPORT-002C — 원본 테스트 및 이력 복구 (2026-12-15 KST, 부분 완료)
- 원본 bundle 710cc26을 다시 checkout하고 전체 139개 원본 파일 확보. 원본 웹 회귀 테스트 12종 실제 재실행: 12/12 종료코드 0 (preview 10개 맵, campaign, economy, missions, modes, difficulty, special_enemies, settings, art, environment_art, lobby_art, ui). Godot/실기기/CI 결과가 아님.
- 원본 테스트 소스 3개(test_art.py, test_environment_art.py, test_lobby_art.py)와 기존 테스트 이력 63개를 원본 blob SHA와 대조 후 커밋 8c46409ab0b5327898683fc833adb53ddef5908c로 등록. 누계 100/139개(71.9%). 기존 앱/게임 규칙/CI/registry 변경 없음.
- 남은 39개: 원본 아트 및 아이콘, 일부 테스트 소스와 이전 테스트 이력, 아트 생성 도구, 프로젝트 내부 전체 기획/작업 지시서/CHANGELOG. 특히 test_lobby_art.py는 아직 누락된 1024px 아이콘이 필요하므로 원격 전체 테스트 통과를 주장하지 않는다.
- 다음 LK-IMPORT-002D: 나머지 39개를 원본 SHA 및 파일 모드까지 대조하여 복원. 이후 LK-QA-001: Godot 4.4.1 import/parse/smoke, CI와 실제 저장/실기기 검증. 직접 Git 전송 DNS 오류 및 Godot 실행기 부재. 전체 import 및 required checks 전 Draft 유지, 병합/APK 금지.
- LK-FX-001 수용 기준: 실제 방향별 걷기 프레임, 봉쇄 시 문 충격 및 상태 식별, 구조 성공 시 피드백, 파손 경고. 일시정지/설정/게임 종료와 기존 규칙 및 저장 호환성을 유지하고 4개 뷰포트와 기존 12종 회귀를 재검증. QA 게이트 이후 착수.

## LK-IMPORT-002D — 회귀 테스트 및 아트 도구 추가 복구 (2026-12-15 KST, 부분 완료)
- 라이브러리 bundle SHA-256 및 commit 710cc26 재확인. 기존 등록 100개 원본 blob과 모드 확인. 추가 11개 원본 blob SHA 모두 일치: campaign/economy/settings/difficulty 테스트 4개, art_v010/v011/v012 도구 3개, 과거 art 및 Godot 결과 4개. 커밋 7e6e828, 3171ca6. 누계 111/139 (79.9%).
- 원본 checkout에서 이번에 추가한 4개 웹 테스트 직접 재실행, 모두 종료코드 0. Godot verify_godot.sh 실행 결과 127 (엔진 미설치); 과거 Godot 결과도 동일한 미실행 기록이므로 통과로 계산하지 않음.
- 미등록 28개: PNG 6개(원본 콘셉트 4개, 1024 아이콘, 구형 agents), 프로젝트 내부 문서 3개, 테스트 3개(missions/modes/preview), art 생성 도구 1개, 이전 테스트 이력 15개. 대용량 원본 PNG는 원격 blob 조회 404이고 직접 Git 전송 DNS 해결되지 않음. 대체 이미지 생성이나 해시 불일치 허용 금지.
- 다음 LK-IMPORT-002E: 미등록 원본 28개 복원 및 전체 SHA/모드 대조. 특히 1024 아이콘과 원본 아트 복원 우선. 현재 범위는 원본 복구로 한정, 게임 규칙 및 기존 앱/CI/registry 미변경. Draft 유지, 병합/APK 빌드 보류.

## LK-IMPORT-002E — 전체 텍스트 원본 및 문서 복원 (2026-12-15 KST, 부분 완료)
- 원본 bundle 710cc26 checkout에서 미션/모드/preview 테스트 3개, 생성 도구 1개, 과거 회귀 기록 15개, 프로젝트 내부 기획/상세 작업/변경 이력 3개를 추가 복구 (총 22개). 커밋 2f1b6e4, b9bc879, 33ed01d, 959e9a0, 8b5fc34. 모든 추가 blob은 원본 SHA 일치 확인. 누계 133/139 (95.7%).
- 원본과 원격의 등록된 133개 경로/모드/blob SHA 정렬 목록을 FNV-1a 64bit로 대조하여 12f286a818c31803 일치 확인. 원격 목록 누락 여부 확인, Python 웹 테스트 12개 모두 등록 완료. 이번 로컬 checkout에서 missions/modes/preview 3개 재실행 모두 통과 (10개 스테이지 포함). Godot verify_godot.sh 종료 127: Godot 실행기 없음.
- 미등록 원본은 아래 PNG 6개뿐이며 모두 로컬 bundle에 보존됨. 별도 원본 PNG ZIP 및 manifest 생성, 원격 직접 전송 불가로 미등록. 변환/대체 금지.
  - assets/art/agents.png — 9469bd36e3716036316568c4dbe325c08b00f63b
  - assets/art/app-icon-1024.png — 4de5ee4af581e7ebc41fc80508dfe14d83f4b0fb
  - assets/art/source/character-concepts.png — 1c546611f2752163b19fbf2581fffbe1053fa545
  - assets/art/source/character-turnarounds.png — fac6cc982a577459cd93a96e4ddf1d5b4883978d
  - assets/art/source/laboratory-tiles.png — cd1f436db68ec2eafc21534f18517d4b18585ff6
  - assets/art/source/lobby-poster.png — 1f2fe3792d5f546a732a5059336b4a12ba466fae
- 다음 LK-IMPORT-002F: 인증된 Git 환경에서 원본 bundle의 6개 PNG를 복구 후 139개 파일의 경로/모드/SHA 전체 확인. 현재 필수 런타임 리소스는 확보했으나 test_lobby_art.py에 필요한 1024 아이콘 누락. 이어서 LK-QA-001 Godot 4.4.1 import/parse/smoke 및 웹 회귀·CI·실기기 검증. 게임 규칙 및 기존 앱/CI/registry 변경 없음. Draft 유지, 병합/APK 보류.

## LK-IMPORT-002F — 인증 Git 환경용 원본 복구 도구 및 전체 회귀 (2026-12-15 KST, 원격 등록 대기)
- bundle verify 성공, 원본 commit 710cc26 checkout 139개 확인. 원본 PNG ZIP CRC 및 6개 blob SHA 일치. 원격 PR head b43e543의 프로젝트 파일 133개와 기존 검증값 12f286a818c31803 재확인.
- 원본 checkout에서 Python 웹 회귀 12개를 모두 실제 재실행: 전부 종료 0. Godot verify_godot.sh 종료 127(실행기 없음). 직접 GitHub 접속은 DNS 실패. 원격/CI/실기기 통과 아님.
- 별도 handoff ZIP lockdown-king-LK-IMPORT-002F-handoff.zip (SHA-256 22f59eae40612f38473449c61c982679919bfeded6eb32ec17f3da37f30b91d2) 생성: 원본 PNG ZIP, 139개 기준 manifest, restore.py, README. 실제 133개를 가진 로컬 테스트 저장소에서 dry run 및 6개만 커밋, 최종 139개 경로/모드/SHA 정확히 일치, 재실행 무변경 확인. 실제 원격 push는 미실행.
- 인증된 checkout에서 해당 ZIP을 저장소 밖에 풀고 지정 feature 브랜치로 전환 후 restore.py --repo <checkout> --commit --push 실행. 변경 경로나 기준 SHA 불일치 시 중단, 강제 push 금지. 이후 PR head/139개 검증 및 LK-QA-001 Godot/CI. 기존 앱/CI/registry 변경 없음. Draft 유지, APK/병합 보류.

## LK-013 작업 지시
- 복구 기준은 수정 전 f51de70이다. 별도 원본 checkout에서 002F manifest와 경로·모드·blob 139건을 대조한다. 패키지 부재 시 미완료로 기록하고 대체하지 않는다.
- 4.4.1 import, parse, smoke 2종 및 웹 12종 실행. 걷기, 이벤트 연출, 환경, HUD 순서로 양쪽 구현과 회귀 확인 후 각각 커밋한다. 4개 화면 크기에서 스크롤과 입력을 확인한다. APK와 병합 제외.

## LK-013 검증 요약
구현 e398e9d 기준 Godot 4.4.1 검사와 smoke 통과, 웹 11/12 통과. 002F 패키지 부재로 PNG 6개와 전체 검증 보류. 상세 결과는 apps/lockdown-king/docs/LOCKDOWN-KING-WORK-ORDER.md 참조.

## LK-014 신규 제작 지시
사용자 변경 요청에 따라 누락 PNG 6개를 제작한다. 구형 agents는 v012 규격으로 재빌드한다. 기존 6종 4방향과 타일 배치를 지키고 1024 아이콘과 세로 포스터를 확보한다. 002E SHA와 개별 비교하고 원본과 다른 파일을 명시한다. 기존 133개와 합한 139개 경로 무결성 및 웹 12종, Godot 4.4.1을 재검증한다.

## LK-014 제작 결과
기존 133개 경로와 추가 6개를 합한 139개 파일의 무결성을 확인했다. agents.png는 원본과 일치하며 5개는 대체 제작본이다. 웹 12/12 및 Godot 4.4.1 smoke 통과. 개별 SHA와 생성 방식은 앱 내부 작업 지시서에 기록했다.

## LK-017 구역 테마와 지원 장비
Godot과 웹에 동일한 구역 순서와 지원 장비를 구현한다. 시작 전 효과를 예고하고 작전 중 사용 가능·잔여 시간·소진을 구분한다. 유인이 꺼져 있으면 연장 기회를 보존한다. 가속 및 보호는 80틱이며 일시정지 중에는 소모되지 않는다. 재시작하면 초기화한다. 기존 경로·터치 영역·저장 형식을 유지하고 10구역 대응, 중복 사용, 효과 만료, 기존 회귀 및 화면 경계를 검증한다.

### LK-017 검증 결과
cac7c79에서 Godot 4.4.1 import 및 컴파일, 지원 장비, 캠페인 10단계, 설정 smoke와 headless 다시 그리기 통과. 웹은 기존 12종과 test_sectors.py까지 13종 통과. 4개 크기에서 브라우저 클릭으로 보호 장비를 켜고 캔버스 경계를 확인했다. 리뷰에서 상단 벽 배치와 압력 피해 구역 대응을 확인했다. Android 실기기는 미검증이다.

## LK-015 상세 지시
6종 × 4방향 각각의 발 위치에 맞춰 관절 기준점을 지정한다. 이동 진행률로 교대 동작을 계산하고 정지 시 원본 한 장을 그린다. 웹과 Godot에서 동일한 보폭과 좌표를 사용한다. 이동 속도, 경로, 충돌, 저장값은 유지한다. 24개 자세의 양발 교대와 정지 복귀, Godot 컴파일·smoke, 웹 12종을 확인한다.

### LK-015 검증 결과
64843c6에서 Godot 4.4.1 import 및 check-only, 캠페인 10단계와 설정 smoke, headless 재그리기 통과. Chromium 웹 12/12 통과. test_art.py로 24개 자세의 발 교대, 하단 픽셀 변화와 정지 복귀를 검사했다. 리뷰 후 좌우 지지점 검사를 추가했다. 4개 화면 크기에서 UI 경계 및 입력을 확인했다. 실제 기기의 프레임 속도는 측정하지 않았다.

## LK-016 저장 검증 지시
- Godot 4.4.1은 임시 사용자 디렉터리, Chromium은 별도 임시 프로필을 사용한다. 실제 저장 경로와 localStorage에 기록하고 다른 프로세스에서 읽는다.
- 1구역 클리어와 강화, 설정 변경 후 재시작하여 값과 보상 중복을 확인한다. 잘못된 설정 자료로 다시 시작해 캠페인 보존을 검사한다. 기존 smoke 및 관련 회귀를 실행한다. 실기기 결과와 구분한다.

### LK-016 검증 결과
Godot 4.4.1 Linux import, check-only, 캠페인 10단계, 설정 및 프로세스 3회 재시작 통과. 초기 오디오 종료 오류에 대응해 테스트 종료 전 대기를 0.5초로 조정했다. 리뷰 후 기존 smoke에도 임시 사용자 폴더를 적용했다. Chromium은 file URL 접근 제한으로 로컬 HTTP 요청에 Playwright가 HTML을 제공했다. 실제 프로필 3회 실행과 settings, economy, missions 통과. 양쪽 모두 보상 중복 방지와 잘못된 설정값의 기본값 복귀를 확인했다. Android 실기기 및 파일 URL 저장은 미검증이다.

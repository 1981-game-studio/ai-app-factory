---
document_id: ONE-TILE-DEVELOPMENT-PLAN
app_id: one-tile
document_type: WORK-ORDER
version: 1.0.0
status: IN_REVIEW
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---

> 전환 기록: 아래 초기 작업지시의 상태 표는 역사적 기준이며 현재 진행 상태가 아니다. 최신 WORK-STATUS와 PR/CI를 확인한다.

# 한 칸의 기적 — 개발 작업 지시서 (활성 인계)
기준: 2026-12-19 KST / 신규 앱 후보 one-tile / 기획 문서 작성 단계.
상세 게임·데이터·UI 계약: [ONE-TILE-GDD.md](../ONE-TILE-GDD.md). 레벨 제작·난이도·생성/검증: [ONE-TILE-LEVEL-DESIGN.md](../ONE-TILE-LEVEL-DESIGN.md). 본 문서는 현재 상태, 작업 순서, 검증·인계 기준이다. 구현 후 이력은 ONE-TILE-WORK-HISTORY.md를 생성해 분리한다.

## 1. 작업 계약
- 저장소 1981-game-studio/ai-app-factory, 기본 main, 앱 예정 경로 apps/one-tile. 독립 신규 게임. AGENTS.md, docs/AI-OPERATIONS.md 및 앱 지침 우선. 승인 없이 다른 앱, 공통 모듈, CI, 보호 규칙, 릴리스 설정 변경 금지.
- 현재 요청은 기획서/작업지시서/레벨링 상세 설계서 push뿐. **아직 구현·앱 등록·APK 빌드·스토어 배포하지 않는다.** 사용자가 이 문서를 기준으로 개발 시작/“ㄱㄱ”를 요청한 경우에만 다음 P0부터 진행. 최신 main·PR 상태를 확인하고 전용 branch에서 작업.
- 실제 호스트 subagent가 허용되면 planner/designer/developer/reviewer/security/tester/release 역할 분담. 불가할 때 동일 검토를 순차 수행하고 증거를 구분. 한 단계 한 독립 PR, 정확한 head의 Factory required checks 성공 및 리뷰 후 자동 병합 활성화(가능 시 squash). 금지: 실패/대기 검사 우회, force push, 다른 앱 PR 병합.
- 앱 ID one-tile / package com.factory.onetile / 버전 0.1.0·versionCode 1 제안(공개 상품명·패키지 외부 충돌은 출시 전 확인). 현 registry 확인에서 동일 app ID/패키지 없음. 실제 등록 전 재확인. 같은 앱 ID와 버전 단조 증가 유지.
- 1회 유효 이동/실시간/원자 판정/출발 칸 비워짐/무제한 무료 재시도를 절대 계약으로 한다. 광고/유료·추가 조작으로 핵심 난이도 우회하지 않는다.
- 기존 게임 콘텐츠/IP/그래픽/레벨 재사용 금지. 사용자 승인 전 실광고·분석·서명·출시·유료 서비스·서버 금지.
- 기술 선택: Java 17 + 로컬 Canvas/WebView, JS ES modules, Node 22, 기존 Gradle/SDK. MVP는 deterministic grid, 실제 물리 엔진은 사용하지 않음. P0에서 현재 템플릿/빌드 계약 대조 후 차이가 있다면 보고; 공통 모듈 수정은 별도 승인.

## 2. 현재 상태 및 바로 다음 작업
| ID | 상태 | 단계 | 산출물 |
|---|---|---|---|
| P0 | 대기(다음) | 앱 스캐폴딩·테스트 골격 | 독립 앱/registry/설정/단일 화면·테스트 |
| P1 | 대기 | 코어와 레벨 생성/검증 기반 | core·schema·solver·seeded generator proof·difficulty report·fixtures |
| P2 | 대기 | 플레이 UI/레이아웃 | 입력·상태·결과·재도전·pause·Fold |
| P3 | 대기 | 10개 도시 레벨/아트/음향 | C01~10, 튜토리얼, 플레이 테스트 |
| G1 | 대기 | 재미 검증 게이트 | 테스트 관찰·결정(계속/수정/중단) |
| P4 | 대기 | 철도·수로 및 30레벨 | R01~10/F01~10, 전수 solver |
| P5 | 대기 | 진행/저장/KO·EN·QA | 로컬 기록·월드 UI·환경/복구 |
| P6 | 대기 | 광고 테스트(별도 요청) | test ads 변형, 정책·콜백 검증 |
| G2 | 대기 | 내부 출시 후보 검증 | debug APK, unsigned AAB, 실기기 기록 |
| P7 | 보류 | 100레벨 확장/마을 수집/일일 도전/출시 | G2 + 별도 승인 이후 |
현재 baseline 문서만 존재. 상태는 실제 PR/CI 증거가 확인된 후 갱신. 다음 작업은 P0(사용자 개발 지시 후)이며 이전 앱의 작업과 섞지 않는다.

## 3. 단계별 상세 실행 사양
### P0 — 신규 앱 등록/골격 (1~2일 목표)
- 최신 main의 앱 registry, create-app.mjs, Android template와 타깃 앱 규약/SDK를 필요한 부분만 확인. 예: `node scripts/create-app.mjs one-tile --platform android --name 'One Tile' --application-id com.factory.onetile --description 'Real-time one-move rescue puzzle' --category game`. 템플릿이 생성하는 version, 언어, 공유 모듈, test 경로는 실제 구현 내용(0.1.0, code1, ko/en 목표, 준비된 언어만 등록)에 맞춰 정리. registry와 Gradle 값 일치, app-specific AGENTS 생성, 개인정보·릴리스 false, ads/analytics false, testBannerPrepared false.
- 구조: 앱 wrapper, 번들 HTML/Canvas 진입점, pure core / input / renderer / levels / storage / locale / audio / UI, test.mjs 및 fixtures. 빌드 가능 최소 화면(가짜 레벨 플레이 성공이라고 표시하지 않음), 네트워크 없는 로컬 진입, 안전한 navigation/권한.
- 완료: registry validate, 대상 테스트/빌드, APK install 가능 산출물 확인, 다른 앱 미변경. 미실행 실기기 별도 기록.

### P1 — 결정론적 코어·레벨 schema·solver·생성/평가 기반 (2~4일 목표; 작은 proof 포함)
- GDD 3/7절 그대로 구현. 20Hz integer tick, 한 명령 atomic, 이동 전 점유/예약, 포트 그래프, 동시 이동·swap 충돌·위험·구조·종료 순서, stable ID, event 중복 방지 및 결과 확정 guard. DOM/mtime/random 의존 없는 테스트 가능한 core API.
- 입력/출력/정규화 상태 hash/레벨 revision/재생 기록 계약을 고정. 초기 C01~C03용 작은 fixture JSON + schema 검증. 골든 해답과 기대 상태, 무이동 실패, 불법 이동·정답·잘못된 타이밍 fixture. CLI solver (예정 tools/validate-levels.mjs)로 모든 합법 이동×tick 및 무조작 검사, 예상 stars 이벤트와 비교. 종료·실행 상한·유일 ID·규칙·좌표 검사.
- [레벨링 상세 설계서](../ONE-TILE-LEVEL-DESIGN.md) §6~8: 소규모 seeded template generator proof(성공 상태 역설계), solver 연속 min/3별 유효 창, 중복 signature, validation budget/UNKNOWN reject, D/D3 난이도 report 구현. P1은 소량 fixture와 CLI 골격만, 대량 생성은 G1 이후. 자동 생성→실제 플레이 검토→승인 catalog 분리, 런타임 생성 금지.
- 완료: 타이밍/프레임 패턴 30/60fps·순서 변화에서 동일 command/tick의 결과 일치, 유효 창·3별 검증. 랜덤 seeded property 100+ 사례, 불가능/누락 데이터는 명시 실패, 도달 시간·충돌 경계 포함. CLI를 test.mjs에 연동. 구현되지 않은 기능은 테스트 통과로 꾸미지 않는다.

### P2 — 조작·플레이 UI·라이프사이클 (2~4일)
- 세로 보드와 HUD(남은 시간/1회 이동/목표), 합법 소켓 고스트, drag→pointerup 다음 tick commit. tap 대체, pointer ID 고정, 터치 다중·취소·resize 무효화. UI와 draw 좌표/insets 일치.
- PREVIEW→RUNNING↔PAUSED→TERMINAL→RESULT, 무료 재도전, 명확한 종료·실패 원인·다음 잠금, 결과 자동 전환 금지. Android 뒤로가기/blur/resume에서 tick 중단, 수동 재개.
- 완료: 320×568,360×640,390×844,412×915,673×780,780×673, 저높이 분할 화면 자동 브라우저/실기기 별도. 보드·목표·버튼 가시성, 스크롤 없음, 44px 이상 터치 목표·포커스·대비, 모션 감소, 100회 재도전 listener/메모리 검사 및 프레임 독립 판정. 실제 WebView 검수 미실행이면 명시.

### P3 — 첫 월드 및 재미 검증용 원화 (3~5일)
- GDD C01~C10 레벨을 각자 JSON으로 작성. C01~03 최소 유도, C04 타이밍, C05~10 독립. 좌표·tick·별/체인 해답을 CLI로 검증, 무조작 성공 및 허위 연쇄 금지. 각 레벨 유효 창 초반 750ms/이후 500ms 이상 목표.
- 독립 미니어처 원화 후보: 타일 3종, 차량 2종, 보드 1종부터. 컨셉 비교 후 원화/아이콘·사운드 provenance, 작은 화면 가독성·접지·포트 정합 확인. 캐릭터가 아닌 세상 변형 집중. UI/사운드/스냅·콤보 연출은 core 판정과 분리.
- 완료: 10개 전수 solver/수동 클리어·실패·재도전, 최소 20명 관찰 권장(무단 추적/개인정보 수집 금지), 3초 이해·첫 판·연속 플레이 목표 기록, 유지/재설계·중단 의사결정. G1 전에 20개 추가 콘텐츠 대량 생성 금지. D/D3와 입력 창, 후보 수를 레벨별 report에 기록하고 수동 검수 후 난이도 곡선 보정.

### P4 — 30레벨 확장 (1~2주, G1 통과 후)
- R01~10: 포트/차량 옵저버 및 고정된 철도 경로, 단일 구조물 이동. F01~10: 고정 source, 정해진 tick 간격 셀 전파, 연결 통로·제방, 종료 tick까지 보호구역 유지. fluid/실제 구조 시뮬레이터 도입 금지.
- 신규 규칙별 pure handler + 기존 레벨 회귀, UI/아이콘·효과음 차별화. 30레벨 전체 solver 통과·수동 결과 검사 및 D/D3 리포트, 카탈로그 승인. 생성 도구는 설계 지원과 회귀용; 후보 수를 출시 수로 보고하지 않는다. 중복/불가능 자동 제거, 원화 승인 전 placeholder를 출시 품질로 취급 금지.

### P5 — 로컬 진행·접근성·QA (3~5일)
- max stars/score, 해금 순서, 결과 중복 및 데이터 마이그레이션·파손/저장 실패 처리. KO/EN 실제 텍스트/긴 문자열, 설정·소리·진동·reduced motion, 안전 영역. 개인정보 안내문과 표준 빌드 네트워크/권한 검토.
- 테스트: 종료/재실행·background·잠금·화면 변경·저장 공간 오류·미지 schema·시간 변경(후속 일일 도전 시)·오프라인. 진행/점수 유실 시 자동 숨김 금지; 복구 안내. 앱 초기 로딩과 30/60fps profiling(기기/OS/조건 기록). 100회 재시작 회귀.

### P6 / G2 / P7 — 단계적 수익화와 출시 준비
- P6은 별도 광고 테스트 요청/승인 후만. 기존 packages/ads 규약 대조, 필요시 isolated .adtest 변형에 test ID/UMP만. 메뉴·결과 고정 배너, 선택 보상형 힌트(후속) 취소/실패/중복·동의 거부·오프라인 무손실. 강제 전면 광고 없음. 표준 app registry ads/analytics/release false 유지.
- G2: 30레벨 전수 + 표준 빌드 및 디버그 APK 실기기 설치, Fold·기기 QA 영상/스크린샷(개인정보 제거), 성능과 접근성, 등록 데이터·권한·라이선스 검증. 실제 통계는 동의·승인 기반 별도 확보. 명확한 보류/통과 판단. 내부 출시 후보이지 배포 아님.
- P7: 최초 30개 ID/순서 보존, 레벨링 상세 설계서에 따라 100레벨(각 월드 최종 20)·후속 300레벨 확대, 오프라인 생성 pool 수동 선별, 신규 handler별 개별 PR. 최고 별 누적 기반 cosmetic 마을 복구/수집(능력치 영향 없음), 검증된 일일 도전, 사용자가 승인한 분석·스토어 등록·실광고·서명·배포 각각 별도. 기존 공통 CI/build protection 약화 금지.

## 4. 필수 QA 매트릭스
| 그룹 | 최소 케이스 / 수용 기준 |
|---|---|
| 입력 | 유효 1회, 두 번째·대각·멀리·잠금·점유·호환 불가·경계·빠른 연타·취소·멀티터치 거부; 잘못된 이동 0회 소비 |
| 시뮬레이션 | 동일 seed/명령 tick 재생 해시 동일, simultaneous/swap/교차 충돌, 출구·위험 동시, 마지막 tick 성공 우선(위험 선행), pause tick 불변 |
| 레벨/solver | 모든 shipped 레벨 최소/최고별 해 있음, 무조작 실패, 시간창, 고유 ID·좌표·포트·enum·정답 revision, 유한 실행 |
| 결과·저장 | 목표 min/max, required 실패, 고유 이벤트만 점수, 결과 1회, max 진행, 재시작·파손·마이그레이션·저장 실패 |
| UI/UX | 기기 크기/insets/Fold/접기·펼치기, 접근성, 한국어/영어, 버튼/보드 잘림 없음, scroll 없음, 광고가 게임 입력 가리지 않음 |
| 성능·앱 | 30/60fps·백그라운드 복귀·오디오·100회 재도전·실기기 CPU/메모리, 기기/OS/조건 기록; 네트워크 없어도 완전 플레이 |
| 보안/릴리스 | 권한 최소, WebView 지역 번들 격리, 무단 통신/분석 없음, 라이선스, 광고 test only, signing/publish false |

## 5. 공통 검증·PR·작업 증거
앱 등록 이후 repo root에서:
```sh
node scripts/validate-apps.mjs
node scripts/test-app.mjs one-tile
node scripts/build-app.mjs one-tile
```
- 대상 app test.mjs에 unit/fixture/solver/경계/저장·UI 테스트 연결. 실제 브라우저가 없으면 미실행과 CI 범위를 기록. Android build는 Factory 기본 도구/경로: apps/one-tile/app/build/outputs/apk/debug/app-debug.apk 및 .../bundle/release/app-release.aab(미서명). APK/AAB는 CI run과 exact SHA 검증 후에만 링크. 문서 전용 PR(기획/레벨링 포함)에서는 대상 앱 테스트/빌드 N/A이며 Factory required checks는 그대로 요구.
- PR 본문에 scope/app ID, branch/head, 변경 경로, AC, 역할별 결과, 실행 명령·pass/fail/N/A, CI run/job/아티팩트, 실기기/보안 미검증, repair count, 다음 단계 기록. 실제 head SHA 이후 검증 결과만 적용. 필수 CI 성공 확인과 main 후속 CI 확인을 구분한다. PR auto-merge 실패 시 정확한 오류/PR URL 보고, 체크 대기 중 수동 병합 금지.
- Action/test 실패 시 최초 의미 있는 에러+주변 로그만 조회, 원인 fix 후 관련 테스트 재실행 및 same PR 갱신, 최대 3회 repair. 인프라·권한 장애는 명시하고 중단. CI 성공은 실제 설치/플레이와 구분.
- 컨텍스트 최적화: 작업 지시서+최신 main/PR만 읽고 같은 SHA/파일 원문 반복 금지. 필요 구간/diff만, 이미지 base64 반복 금지, 원화 원본과 축소 접촉 시트/해시 검증, CI/PR 결과는 번호·head·결론·URL만. 이전 상세 이력은 HISTORY로 분리(삭제 금지). 요구 검증·보안/접근성 절약 금지.
- 산출물 공용 저장소 유지, 불필요한 바이너리 커밋 금지. 공개 저장소에는 사용자 개인정보·인증정보·유료 라이선스 자료·내부 기술 등 절대 포함하지 않는다.

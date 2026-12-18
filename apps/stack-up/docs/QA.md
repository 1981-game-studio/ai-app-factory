# Stack Up — 출시 전 QA (S11)

## 범위와 상태
- S10 #233 main 3ae90c0350d39a45d6f6ef372d9972de9d8e1285, CI 6/6 성공.
- S11a: 네이티브 screen bridge의 menu 누락, active 요청 중복, 포커스/키보드/폭 변경 시 배너 제어, 작은 화면 보호 수정. #234 head e13a606442d0c79f0aad3ed40065da44077e8684 CI 6/6 성공, main 90525e2332ffb1239ecf75b4e5731f793869cc06 병합·push CI 5/5 성공. 실제 기기 결과는 OPEN.
- 표준 APK 광고 SDK/인터넷/광고 브릿지 없음. .adtest만 샘플 광고/UMP. 실광고, 스토어 출시, 구매/미션 코인 지급 승인 없음.

## 자동 회귀 계약
| ID | 검증 | 방식 |
|---|---|---|
| A01 | home/result에서만 배너 허용, hud/modal/menu 차단 | Java 소스 계약 및 JS 화면 전달 VM |
| A02 | 동일 active ID 재호출 무시, 취소된 ID 지연 응답 및 중복 성공 무시 | Java 소스 계약 및 JS VM |
| A03 | 보상 실패/취소/오프라인 기본 코인 유지, 완료 시 1회만 2배 | JS VM, SDK 실제 QA 별도 |
| A04 | 포커스/키보드/폭 변화 시 광고 숨김, 작은 창 footer 미예약 | Java 소스 계약, 실제 렌더 별도 |
| A05 | 미션 진행/게임 판정/PERFECT/BGM/다국어 회귀 | 기존 전체 게임 테스트 |
| A06 | 표준 APK와 테스트 광고 APK 격리 및 API36 lint | Android CI 및 APK 검증 |

## 2026-12-17 자동 검증 재실행
- 최신 main f9c2fe0463ed1d09eeeac85daa5134c87611c2bb의 HTML blob d2f5613aea0da9c331417ef63e3de2ef7b7aa7ff, 테스트/Java/manifest/분석 모듈을 추출·해시 일치 확인. `node stack-qa/apps/stack-up/test.mjs` 종료 0 (36 PASS 그룹, VM/정적/분석). 첫 실행은 scratch 분석 파일 누락으로 중단되어 해당 원본 추출 후 재실행; 코드/테스트 수정 없음.
- 표준 [Android CI](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49537500507) unsigned AAB artifact 16878196622, [샘플 광고 CI](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49537500617) .adtest APK artifact 16878286369 확인(미만료). 신규 수동 빌드 없음.
- A01~A06 자동 계약 PASS. 실제 브라우저 실행 불가: Chromium launcher는 있으나 브라우저 실행 파일과 Playwright 다운로드가 없음. Android adb/emulator/물리 기기 없음. 실제 렌더·TalkBack·SDK/동의·청취·FPS 및 D01~D10 모두 OPEN. 실제 장치가 확보되면 이 체크리스트를 사용한다.

## 실제 기기 체크리스트 (전부 OPEN)
테스트 APK는 PR CI 산출물, 실제 설치/스크린샷/로그/FPS 기록 후 판정. 장치와 OS, WebView 버전, 화면 dp/언어, 네트워크, 빌드 SHA, 재현 단계, 기대/실제 결과를 기록한다.

| ID | 조건 | 기대 결과 | 상태 |
|---|---|---|---|
| D01 | 360×640 / 390×844 / 432×932 dp | 홈/결과/설정 잘림 없음, 메뉴 본문만 스크롤 | OPEN |
| D02 | Fold 외부/내부, 600×700 / 720×540 / 740×360 dp, 플레이 도중 펼침·접힘 | 타이머/입력 유지, 화면 재계산, 잘못된 터치 방지 | OPEN |
| D03 | 안전 높이 699/700dp, 폭 319/320dp, 키보드, 회전 | 기준 미달 광고 공간 없음, 충분한 창에서만 별도 footer, 이전 폭 광고 숨김 | OPEN |
| D04 | ko/en/ja 및 기기 자동, 시스템 글자 확대, TalkBack | 번역·레이블·포커스·버튼 동작, 글자 잘림 없음 | OPEN |
| D05 | UMP 초기/거부/허용/설정 변경, no-fill, 비행기 모드, 지연 | 동의 전 광고 요청 금지, 게임 진행 가능 | OPEN |
| D06 | 결과 광고 연타, 취소 후 스킨 메뉴, 뒤로가기, 앱 백그라운드, 복귀 | 기본 코인 보존, 정상 완료 1회만 추가, 메뉴 배너 없음 | OPEN |
| D07 | 1/5/10/20/50 콤보, 4월드, 6스킨, reduced motion | 큰 PERFECT, 실제 회복 표시, 읽기/입력 가림 없음, 음향·진동 검수 | OPEN |
| D08 | 200층 이상 10분 플레이, 5회 재시작/백그라운드 | 입자/착지/음원 상한, 메모리/프레임 로그 기록, 크래시 없음 | OPEN |
| D09 | 자정/시간대/역행, 강제 종료/재실행 | 미션 날짜 잠금·재개, 누적/코인/스킨/언어 복원 | OPEN |
| D10 | 일반 APK 및 .adtest 각각 설치 | 광고 없는 일반 버전 정상, 테스트 광고만 .adtest 표시 | OPEN |

## 결함 처리/출시 게이트
P0 크래시/데이터 손실/중복 지급/동의 위반: 출시 차단. P1 입력/화면 잘림/광고 메뉴 오노출: 수정 후 동일 장치 재시험. P2 시각/번역 개선: 기록 후 검토. 실기기 검증 결과 없이 완료 또는 출시 승인으로 표시하지 않는다.

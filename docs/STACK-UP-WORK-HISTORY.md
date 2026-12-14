# 스택업 작업 이력
활성 인계: [STACK-UP-WORK-ORDER.md](STACK-UP-WORK-ORDER.md) / [기획서](STACK-UP-GAME-DESIGN.md).

## 2026-12-14 KST — 재개 기획
- 요청: 스택업 작업 재개, 점프업과 같은 기획서/상세 작업 지시서 관리. 독립 게임 유지.
- 확인 기준 main 59bd1fdecbb73d47e683480ff340c41113b20064. 앱 apps/stack-up, v0.8.0 versionCode 8. 조회 시 open PR 목록에 스택업 없음. 기존 전용 기획/지시서 없음.
- 근거: 앱 README, app/build.gradle, index.html의 판정/저장/화면/보상 함수, MainActivity.java, test.mjs, store/listing.json, AGENTS.md, AI-OPERATIONS.md, 점프업 활성 인계 문서(운영 방식만).
- 변경: GAME-DESIGN, WORK-ORDER, WORK-HISTORY 신규 작성. 게임 코드/리소스/버전/광고·출시 설정 변경 없음. 신규 가격·아트·기능은 제안, 테스트/승인 전 출시 확정 아님.
- 순차 기획/디자인/리뷰/보안 검토: 기존 ID/저장·무료 스킨·월드·광고 계약 유지, 독립 IP, 기기 화면/광고 경계와 단계별 수용 기준 지정. 별도 서브에이전트 미사용.
- 테스트: 기존 test.mjs 읽기만 수행, 로컬 실행·Android 실기기·새 APK 빌드 미수행. PR/CI 및 병합은 GitHub 실제 결과 기준으로 별도 확인.
- 다음: 문서 PR 필수 CI/병합 확인 후 S00 기준선 및 실화면 감사.

- 추가 사용자 요청: 인게임 개선 우선. INGAME-WORK-ORDER 신규 작성, S04 메뉴 개선은 S07 이후로 이동. 연출 수치는 검수 후보. 실제 인게임 코드 미변경.

## 2026-12-14 KST — S00 인게임 기준선 (1차)
- #206 병합 d45ba8ba5b969f4962e3de883c73a248ad9abd7c, PR Factory required checks 성공 [run 49306107441](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49306107441). 문서 전용 병합이므로 앱 실행 결과로 해석하지 않음. 조회 시 main push run 미확인.
- 마지막 앱 변경 e0bfe4877e333b3cdabd9c9e9d490ea9c40e0f43(AndroidX 테스트광고 빌드 설정), v0.8.0. 이력 조회 기준 최신 실기기 APK는 검증하지 못함.
- 정적 감사: (1) #app max-width 480px 및 고정 top 118/184px HUD: 짧은 창/Fold와 타이머 겹침 위험, 실제 캡처 필요. (2) canvas click 입력 및 Space, 명시적 주 포인터/취소 추적 없음. (3) tick dt 최대 .05초를 elapsed에도 적용하므로 50ms 초과 활성 프레임 누락 시간 발생. (4) miss에서 finish 즉시 호출, 결과 오버레이로 낙하 연출 가려질 가능성. (5) native Activity 시스템 안전 영역 및 뒤로가기 별도 처리 없음. (6) 23개 가시 블록, 160 입자/8 링 상한 확인, 실제 프레임 성능 미측정.
- 테스트 추가: gameplay-baseline.test.mjs는 실제 HTML script를 Node VM에서 실행하며 DOM/Canvas/광고 브릿지만 모킹. 3모드, X/Z, 5콤보, 종료/기록/코인 1회, 일시정지/숨김, 200층 실제 배치/월드 저장, 모션 감소, 선택 광고 실패/중복/취소/늦은 콜백. 기존 test.mjs에서 실행. 렌더링 및 화면 배치는 검증하지 않음.
- 순차 개발/리뷰/보안 검토: 테스트 전용, 외부 의존성/프로덕션 코드/광고 변경 없음. 로컬 체크아웃과 외부 네트워크 접속 불가로 실제 Chromium 캡처 및 로컬 대상 테스트 미실행. CI 결과 확인 전 통과 주장 금지. 실화면 감사 미완료; S00은 부분 진행 유지.
- 다음: 이 PR 필수 CI/병합 확인 후 실제 체크아웃에서 Chromium 및 Fold 실화면 감사, 이후 S01 안전영역/HUD.

## 2026-12-14 KST — S01 전체 화면 및 HUD
- #207 PR CI 6/6 성공, main ea06f9b311815f387b9ebaa5d886dbe36e6cc3fc 병합 확인. S00 실화면 감사는 별도 미완료.
- Android 11+ 상태바 뒤까지 배경/캔버스 확장, 상태바 투명·밝은 아이콘, 상단 안전 영역 CSS 전달(페이지 로드/인셋 변경 시). 측면 컷아웃과 하단 시스템 영역은 네이티브 root 여백으로 보호. API24~29는 일반 상태바/기본 시스템 여백 유지. 표준 빌드 FrameLayout, 테스트 광고 root에 공통 인셋 처리 적용; 배너 가용 높이에서 상태바 높이 차감. 배너·보상·SDK 격리 규칙 유지.
- 480px 폭 제한 제거, HUD 세계 진척과 타이머를 동일 흐름에 배치, 지속 콤보 표시, 짧은 가로/Fold에서는 2열 HUD. 알림은 플레이 중앙 상단에서 하단 쪽으로 이동. 기존 판정/place/tick/finish/draw 함수 및 내장 WebP 2종 동일 확인. 카메라/입력/게임오버 변경은 다음 단계.
- 테스트: 기존 순수 함수 추출 계약 유지, 정적 CSS/인셋/광고 레이아웃 계약 및 VM 콤보/상단 인셋 콜백 테스트 추가. 순차 리뷰 및 보안 검사: 외부 의존성/네트워크/권한/실광고/점수 변경 없음. 실제 CI 결과 확인 전 통과 주장 금지. 실제 Chromium/Android/Fold, 시스템 폰트, 전체 화면 배너와 뒤로가기/리사이즈는 아직 미검증. 뒤로가기/포인터는 S02와 함께 검수.
- 다음: 필수 CI 및 병합 확인 후 S02 입력·타이머, 실화면 QA는 S00/S01 공통 추적. 수동 APK/AAB 미실행.

## 2026-12-14 KST — S02 터치 입력 및 타이머
- #208 PR CI 6/6 성공·main 병합 33cf6df1883e02d46bb5ac9316179527650dc9a5 확인.
- 기존 click 기반 배치를 주 포인터 down/up으로 변경. 캔버스 안에서 정상 해제 시 1회만 판정; 부 포인터, 중복 해제, 캔버스 외부 해제, cancel/lostcapture, resize, 모달·홈·재시작·정산·숨김·포커스 이탈에서 폐기. Space 유지(버튼/입력 요소 기본 동작 보존); 키보드 판정 시 진행 중 터치 해제.
- 타임 어택 활성 시계는 performance.now와 rAF의 동일 단조 시간축으로 계산, 기존 .05초 렌더/이동 dt 상한과 분리. 시작/재개 시 기준 초기화, pause 직전 활성 시간 정산, 60초 이후 입력 거절 및 1회 결과, 타이머 초기 표시 리셋. 네이티브 focus/pause에서 고정 JS 콜백으로 게임 일시정지. 블록 이동 속도/판정/점수/코인/월드/그래픽/광고 로직 보존. 저프레임 실제 움직임 체감은 별도 검수.
- VM 등록 이벤트 회귀: 중복/멀티터치/취소/캡처 상실/외부 해제/리사이즈/모달/blur/hidden/Space 및 10초 지연 프레임·30초 정지 제외·60초 경계/만료 입력·재시작. 기존 광고 정리 정적 검사도 유지. 소스 비교로 기존 판정/정산 본문·draw·WebP 2종 동일 확인. 로컬 실행 및 실제 WebView/Fold 터치/타이머/뒤로가기 QA 미수행; PR CI 대기.
- 다음: S02 필수 CI 및 병합 확인 후 S03 실패 연출. S00~S02 실제 화면·기기 QA 별도 추적. 수동 APK/AAB 미실행.

## 2026-12-14 KST — S03 게임오버 연출 및 결과
- #209 PR CI 6/6 성공, main d96e21ea29e6e3c793e430d4b7b9c1f2a9933a75 병합 확인.
- MISS/콤보 종료/시간 만료 공통 ending 상태: 입력·시계 즉시 정지, 기존 최고기록 및 score+perfects*2 코인 즉시 1회 저장. 실패 블록 실제 이탈 방향으로 낙하, 기존 탑/월드 유지, 종료 원인 표시. 750ms 뒤 결과 표시, 모션 감소/숨김/포커스 이탈 즉시 결과. 결과 자동 이탈/자동 재도전 없음. 연출 중 버튼 및 직접 호출 방어, Android 뒤로가기 소비; 플레이→일시정지, 모달→이전, 결과→홈, 홈→앱 종료. API33+ back callback, 이전 API fallback.
- 결과는 단일 반응형 레이아웃, 짧은 넓은 창 2열, 작은 창 왕관 생략 및 축약, 상세 기록 패널. 기존 스킨/홈/재도전/선택형 광고 유지; 네이티브 배너 정책 그대로. 접근 가능한 단일 결과 스크롤은 극소 창 대비 유지, 중첩 스크롤 추가 없음.
- VM 회귀 추가: 749/750ms 경계, 정산 즉시 저장·중복 방지, 낙하 진행/방향, 숨김·포커스·리사이즈·모션 감소, 종료 3경로, 뒤로가기/상세/재시작, 연출 중 광고 미호출. 소스 비교: 내장 WebP 2종, resolvePlacement/draw/광고 지급 콜백 동일, 결과 DOM ID 유일·div 균형 확인. 네트워크/권한/가격/보상/이어하기 변경 없음.
- 로컬 테스트·실제 Chromium/Android/Fold/애니메이션/광고 슬롯/뒤로가기 검수 미실행; CI 및 기기 검수 별도. manifest 변경 첫 API Action failed 후 파일 상태 확인 및 1회 재시도로 성공. 수동 APK 미실행.
- 다음: S03 정확한 head CI·병합 확인 후 S05 난이도/손맛 분석. S00~S03 실화면 QA 병행 추적.

### S03 CI 복구 1차
- #210 최초 head 0ca2bc1: Test apps/registry/web 성공, required gate/Android/test-ads 실패. 세 실패 공통 원인 MainActivity.onBackPressed의 Android Lint GestureBackNavigation. API33+ OnBackInvokedCallback 등록은 이미 존재.
- API24~32에서만 legacy override가 handleGameBack을 실행하도록 명시적 SDK 분기, 해당 메서드에 한정한 GestureBackNavigation lint 예외와 근거 주석. 전역 lint 비활성화 없음. API33+ 등록 경로 유지. 두 SDK 경로의 정적 회귀 검사 추가.
- 동일 PR에서 재검증. CI 통과 전 병합 금지. S05는 읽기 전용 기준선 분석만 허용, 다음 구현은 #210 병합 이후.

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

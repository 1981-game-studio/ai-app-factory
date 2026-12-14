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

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

---
document_id: RENTKIT-WORK-ORDER
app_id: rentkit
document_type: WORK-ORDER
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 구현 작업지시 (승인 전 초안)
|ID|우선|담당|선행조건|작업 및 완료기준|
|---|---|---|---|---|
|TASK-001|P0|Codex|기획 승인|create-app 스크립트/registry 표준으로 Android 스캐폴드. 새 앱만 추가, 빌드·테스트 가능|
|TASK-002|P0|Codex|001|도메인/SQLite/주택·공간·항목 CRUD; 무결성 및 재시작 테스트|
|TASK-003|P0|Codex|002|입퇴거 독립 점검 및 사진 복사, 예외·삭제·프로세스 종료 검증|
|TASK-004|P0|Codex|003|비교·진행률·하자 UI, KO/EN 및 접근성 검증|
|TASK-005|P0|Codex|004|미리보기·PDF 저장/공유, 한글·다중 페이지·민감 정보 선택 검증|
|TASK-006|P0|Codex/사용자|005|전수 회귀 테스트, privacy 검토, CI, 명시적 요청 시 debug APK 실기기 테스트|
|TASK-007|P1|Codex|006 및 승인|계약일·선택 정보·로컬 알림, 별도 승인된 백업 형식|
|TASK-008|P2|ChatGPT/Codex|사용성 확인|시장/스토어/유료화 검토 후 승인된 기능만 구현|

각 구현 PR은 main 최신 작업 상태를 확인하고 `node scripts/test-app.mjs rentkit`, `node scripts/build-app.mjs rentkit` 및 필요한 registry 검증 실행. exact head Factory required checks 성공 필요. 도구·서명·출시 승인 변경 금지. 관련 [QA](QA.md) 기준 충족과 상태/이력 기록 후 다음 작업.

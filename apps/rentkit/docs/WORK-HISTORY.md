---
document_id: RENTKIT-WORK-HISTORY
app_id: rentkit
document_type: WORK-HISTORY
version: 1.1.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-31
---
# 작업 이력
2026-12-22: 신규 렌트/입퇴거 점검 앱 기획 작성. PhotoKit/PDFKit/DateKit과 독립적인 문제 해결 흐름을 제안. 네이티브 Android, 데이터 기기 내 보관, 입퇴거 사진 비교, 선택적 PDF 공유를 P0으로 정의. 계약 관리·백업은 P1. 신규 앱 등록이나 기존 앱 변경 없음. UI/UX 및 개인정보·QA는 독립 읽기 전용 검토 의견을 반영. 최종 제품 및 출시 승인 미확정.

2026-12-31: 0.1.0 초기 Android 프로젝트와 앱 등록, SQLite 주택/공간/항목 CRUD 및 입·퇴거 상태/메모 저장 구현. 사진, 비교 화면, PDF는 후속. 테스트 및 CI 확인은 PR 근거 참조. 실기기 검증, 서명, 스토어 승인 미완료.

CI 1차: 컴파일 성공, GestureBackNavigation Lint 오류 발생. 구버전 직결 콜백 대신 AndroidX Activity의 OnBackPressedDispatcher를 사용하도록 수정. Lint 검사 설정은 변경하지 않음.

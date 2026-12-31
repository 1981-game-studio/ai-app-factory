---
document_id: RENTKIT-README
app_id: rentkit
document_type: README
version: 1.1.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-31
---
# RentKit — 입주부터 퇴거까지
Android 독립 앱 신규 기획. 대상은 전월세 세입자이며 임대인·관리업체용 서버 제품은 제외한다. 입주 당시 상태를 같은 항목의 퇴거 기록과 비교하고 필요할 때 보고서로 내보낸다. 제품명·앱 ID는 가칭, 상표와 스토어 경쟁은 미확인이다.

공통 [문서 표준](../../../docs/DOCUMENT-STANDARD.md), [품질 기준](../../../docs/QUALITY-STANDARD.md), [운영 규칙](../../../AGENTS.md)을 따른다. RentKit은 Android 앱으로 등록되며 PhotoKit/PDFKit(파일 단위 처리), DateKit(날짜 계산)과 목적이 다르다.

|문서|내용|
|---|---|
|[PRODUCT-DESIGN](PRODUCT-DESIGN.md)|기능·MVP·후속 범위|
|[UI-UX](UI-UX.md)|화면·접근성|
|[ARCHITECTURE](ARCHITECTURE.md)|기술 및 데이터 보호|
|[QUALITY-STANDARD](QUALITY-STANDARD.md)|합격 기준|
|[WORK-ORDER](WORK-ORDER.md)|Codex 인계|
|[WORK-STATUS](WORK-STATUS.md)|현재 상태|
|[WORK-HISTORY](WORK-HISTORY.md)|결정 기록|
|[QA](QA.md)|검증 계획|
|[RELEASE](RELEASE.md)|출시 조건|

비게임 앱이므로 GDD 대신 PRODUCT-DESIGN을 사용하고 ART-DESIGN/LEVEL-DESIGN은 비적용(UI 시각 원칙은 UI-UX에 포함). 0.1.0 초기 개발 범위는 주택/공간/항목 CRUD 및 입퇴거 텍스트 점검이다. 사진, 비교 화면, PDF는 미구현이다. 출시 승인 및 실제 검증 근거는 별도 관리한다.

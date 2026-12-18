---
document_id: FACTORY-DOCUMENT-STANDARD
app_id: factory
document_type: DOCUMENT-STANDARD
version: 1.2.0
status: IN_REVIEW
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# AI App Factory 문서 관리 표준

- 적용 범위: 모든 앱 및 신규 프로젝트.
- 목적: 문서화를 통한 앱 품질 향상, 추적성, 역할 간 인계 및 중복 작업 방지.
- 공통 정책은 루트 docs/, 앱별 문서는 apps/<app-id>/docs/에 둔다.
- 파일명은 영문 대문자와 하이픈, 확장자는 .md. 앱 접두사, 날짜, 버전, FINAL/NEW 금지. 앱 ID는 디렉터리로 구분한다.
- 표준 파일: README.md, GDD.md, UI-UX.md, ART-DESIGN.md, LEVEL-DESIGN.md, ARCHITECTURE.md, QUALITY-STANDARD.md, WORK-ORDER.md, WORK-STATUS.md, WORK-HISTORY.md, QA.md, RELEASE.md. 비게임 앱은 GDD 대신 PRODUCT-DESIGN.md를 사용하며 비적용 문서는 README에 사유를 기록한다.
- 상세 문서는 주제별 하위 디렉터리에 배치하고 README에서 링크한다. 기존 경로는 참조 검증 후 안내 링크로 전환한다. 서로 다른 원본을 임의 덮어쓰지 않는다.
- 문서 ID는 APP-ID-DOCUMENT-TYPE, 항목 ID는 REQ/GDD/UI/ART/LVL/ARCH/TASK/BUG/QA/IMP/ADR-NNN. 기존 ID 유지. 앱 내 유일성을 보장한다.
- YAML front matter 필수: document_id, app_id, document_type, version (SemVer), status, owner, reviewer, updated_at (YYYY-MM-DD). 공통 문서 app_id는 factory.
- 문서 상태: DRAFT, IN_REVIEW, APPROVED, DEPRECATED. 작업 상태: IMPLEMENTING, VERIFYING, VERIFIED 등은 개별 작업에 기록한다. 승인 및 검증 근거 없는 상태 승격 금지.
- 문서 본문: 목적, 범위, 요구사항/설계, 완료 기준, 검증 근거, 관련 문서. 작업지시에는 담당, 선행조건, 작업 ID, 우선순위 포함.
- ChatGPT는 기획/설계/감리, Codex는 구현/테스트/빌드/PR, 사용자는 최종 의사결정과 실기기 검증 담당. 모델 변경은 사용자 사전 승인 필요.
- 현재 상태와 상세 이력 분리. Git 이력 유지. 문서와 코드의 불일치는 근거와 함께 기록.
- CI 검증 요구: 명명 규칙, 필수 문서, 메타데이터, 링크, ID 중복, 검증 상태 정합성. Codex가 검사 구현 및 테스트 후 별도 PR로 검증한다. 기존 필수 체크를 약화하지 않는다.
- 전환 기간에는 기존 경로와 신규 경로를 구분하고 중복 편집을 금지한다. 링크 및 참조 검증 전 원본 삭제 금지.

## 기타 문서 관리
필수 12종과 독립적인 기타 문서는 apps/<app-id>/docs/extra/ 아래에 배치한다. 필수 문서에 강제 편입하지 않는다.

| 경로 | 용도 |
|---|---|
| extra/catalog/ | 캐릭터, 코스튬, 아이템 목록 |
| extra/research/ | 시장, 경쟁 앱, 기술 조사 |
| extra/reports/ | 분석 및 평가 보고서 |
| extra/reference/ | 참고 자료 및 외부 자료 |
| extra/ideas/ | 신규 기능 및 개선 아이디어 |
| extra/misc/ | 기타 독립 문서 |
| archive/ | 폐기 및 대체 문서 |

기타 문서 수는 제한하지 않는다. 문서명, 메타데이터, 버전, 담당자, 기존 ID 및 Git 이력을 보존한다. README에 실제 문서 링크를 등록한다. 빈 폴더는 생성하지 않는다. 원본 참조 조사, 내용 보존, 링크 수정 및 검증 후 기존 경로를 정리한다. 검증 전 원본 삭제 금지. 기존 7개 일반 분류 제안은 이 정책으로 대체한다.

---
document_id: ONE-TILE-README
app_id: one-tile
document_type: README
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# one-tile 문서 진입점

공통 [문서 표준](../../../docs/DOCUMENT-STANDARD.md) 및 [품질 기준](../../../docs/QUALITY-STANDARD.md)을 따른다.

## 필수 문서
- [GDD](GDD.md)
- [UI-UX](UI-UX.md)
- [ART-DESIGN](ART-DESIGN.md)
- [LEVEL-DESIGN](LEVEL-DESIGN.md)
- [ARCHITECTURE](ARCHITECTURE.md)
- [QUALITY-STANDARD](QUALITY-STANDARD.md)
- [WORK-ORDER](WORK-ORDER.md)
- [WORK-STATUS](WORK-STATUS.md)
- [WORK-HISTORY](WORK-HISTORY.md)
- [QA](QA.md)
  - [P3 도시 10판 검증](qa/P3.md)
- [RELEASE](RELEASE.md)

## 필수 문서 상세 관리
필수 문서는 핵심 방향, 정책, 요약 및 색인만 관리한다. 상세 내용은 해당 문서명과 동일한 소문자 디렉터리(예: gdd/, ui-ux/, work-order/, qa/)에 기술한다. README는 전체 색인으로 유지한다. 상세 문서 변경 시 상위 요약을 동기화하고 실제 파일 링크를 등록한다. 기존 원문 분리는 참조 및 내용 보존 검증 후 진행한다.

## 기타 독립 문서
`extra/catalog/`, `extra/research/`, `extra/reports/`, `extra/reference/`, `extra/ideas/`, `extra/misc/`로 분류한다. 폐기 및 대체 문서는 `archive/`에서 관리한다. 실제 문서 이동 및 링크 검증 후 색인을 추가한다. 빈 디렉터리는 생성하지 않는다.

기존 원본은 참조 검증 전 보존한다. 신규 문서는 초안 및 기존 기록을 포함하며 최신 구현, CI, 실기기 결과와 대조해야 한다.

## 실제 상세 자료 위치

- [art-design/](art-design/)
- [extra/](extra/)
- [gdd/](gdd/)
- [level-design/](level-design/)
- [ui-ux/](ui-ux/)
- [work-order/](work-order/)

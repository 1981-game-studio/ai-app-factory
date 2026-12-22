---
document_id: PROJECT-DUSK-WORK-ORDER
app_id: project-dusk
document_type: WORK-ORDER
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 작업 지시

## 범위
이번 작업: 신규 app docs 12종 및 상세 문서, 브랜치·PR. 기존 앱·공용 코드·registry·워크플로 변경 금지. 다음 로드맵은 승인 후 실시하며 미구현/미검증.
| ID | 우선 | 단계 | 선행 | 담당 |
|---|---|---|---|---|
| TASK-001 | P0 | 기획/엔진 검토 및 승인 | 이번 PR | 사용자/ChatGPT |
| TASK-002 | P0 | 신규 앱 등록/greybox 벤치 | TASK-001 | Codex |
| TASK-003 | P1 | 전투 코어/적 3종 | TASK-002 통과 | Codex |
| TASK-004 | P1 | 6방+보스/아트 vertical slice | TASK-003 | Codex, 아트 검수 사용자 |
| TASK-005 | P1 | 강화/정산/저장/UI 완성 | TASK-004 | Codex |
| TASK-006 | P2 | 실기 성능/접근성/밸런스 | TASK-005 | 사용자/Codex |
| TASK-007 | P3 | 출시 후보/보안/스토어 승인 | TASK-006 | 사용자/Codex |
상세 [로드맵](work-order/ROADMAP.md). 각 PR은 관련 task/QA ID, exact head, required checks 및 남은 blocker 기록.

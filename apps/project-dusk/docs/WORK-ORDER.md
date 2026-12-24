---
document_id: PROJECT-DUSK-WORK-ORDER
app_id: project-dusk
document_type: WORK-ORDER
version: 1.1.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 작업 지시

## 범위
기획 PR #288 병합 후 사용자 P0 구현 승인. 이번 작업 TASK-002: 기존 docs 보존, 앱 독립 scaffold 및 registry에 신규 항목 1개 추가, 단일 방 기본 전투/조작/벤치. 기존 앱·공용 코드·워크플로 변경 금지. APK 생성·서명·출시는 제외. [P0 작업 범위](work-order/P0-PROTOTYPE.md).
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

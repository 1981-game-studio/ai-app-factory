---
document_id: JUMP-UP-LEVEL-DESIGN
app_id: jump-up
document_type: LEVEL-DESIGN
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# LEVEL-DESIGN
고도 진행과 타이밍 난이도 중심. 기존 2026-12-13 시뮬레이션에서 35ms 오차 모델 클리어 93.8%, 50ms 0.3%로 보고됨. 사람의 실제 성능으로 해석하지 않는다. 우주/달/최종 구간, 보스 및 이벤트의 피로도와 입력 지연을 실기기에서 측정한다. 추가 판정 완화는 사용자 검증 후 결정. [기존 밸런스 분석](../../../docs/JUMP-UP-GAMEPLAY-RECHECK.md).

## 검증
기존 상세 문서와 최신 구현 대조 및 실기기 검수 필요. 이 문서는 신규 구현이나 출시 승인을 의미하지 않는다.

## G12 고도별 커서 교란
초반은 기존 조작을 학습하고 구름층 이후 고도별 환경 기믹을 순차적으로 적용한다. 고도에 따라 발생 빈도를 높이고 다섯 보스 및 연습에 반영한다. [구간별 규칙과 검수 기준](gdd/GAUGE-HAZARDS.md).

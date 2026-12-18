---
document_id: STACK-UP-LEVEL-DESIGN
app_id: stack-up
document_type: LEVEL-DESIGN
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# LEVEL-DESIGN
클래식 무한, 타임어택 활성 60초, 콤보 챌린지 비PERFECT 종료. X/Z 교대, 허용오차 4, 속도 min(320,110+score*3.3), 5연속 PERFECT마다 해당 축 최대 10 회복. 월드 0/50/100/200층. 기존 3600판 시뮬레이션은 전역 허용오차 확대가 경제와 해금에 과도한 영향을 준다고 보고했다. 수치 변경 보류, 첫 5~10층 학습과 입력 피드백 검증 우선. 49/50/99/100/199/200층, ±4/±5, 4/5/10 콤보 및 저프레임 회귀 검증.

## 근거 및 검증
- [제품 기획](../../../docs/STACK-UP-GAME-DESIGN.md)
- [인게임 상세 지시서](../../../docs/STACK-UP-INGAME-WORK-ORDER.md)
- [난이도 분석](../../../docs/STACK-UP-DIFFICULTY-REPORT.md)
기존 문서의 설계 및 보고된 기준선이며 최신 구현/실기기 결과는 별도 확인한다. 신규 기능 승인이나 출시 판정이 아니다.

---
document_id: LOCKDOWN-KING-QA
app_id: lockdown-king
document_type: QA
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# QA 검증 계획
## 앱별 핵심 시나리오
미션 1~4 진입 및 완료, 네 번째 미션 크래시 회귀, 실패/재시작, 목표 안내, 저장 복구.
## 공통 테스트
- QA-001: 신규 설치 및 오프라인 실행.
- QA-002: 일반 화면 및 Fold 화면에서 조작과 레이아웃 검증.
- QA-003: 백그라운드 복귀, 재실행 및 저장 데이터 유지.
- QA-004: 핵심 플레이 반복, 실패 및 재시도, 크래시 확인.
- QA-005: 음소거, 접근성, 텍스트 가독성.
기존 QA ID와 충돌 여부를 확인하고 필요시 신규 ID를 할당한다.
## 검증 방법
Codex: node scripts/test-app.mjs lockdown-king, node scripts/build-app.mjs lockdown-king, PR의 Factory required checks 및 산출물 확인. 사용자: 실기기 검증.
## 결과
모든 신규 시나리오 미실행. 실행 환경, 커밋, 기대/실제 결과, 증거 링크 및 결함 ID 기록 필요.

---
document_id: ONE-TILE-QA
app_id: one-tile
document_type: QA
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# QA 검증 계획
## 앱별 핵심 시나리오
첫 10판 규칙 학습, 해답 존재 및 고유성, 이동/시간 제약, 월드 전환, 저장 복구.
## 공통 테스트
- QA-001: 신규 설치 및 오프라인 실행.
- QA-002: 일반 화면 및 Fold 화면에서 조작과 레이아웃 검증.
- QA-003: 백그라운드 복귀, 재실행 및 저장 데이터 유지.
- QA-004: 핵심 플레이 반복, 실패 및 재시도, 크래시 확인.
- QA-005: 음소거, 접근성, 텍스트 가독성.
기존 QA ID와 충돌 여부를 확인하고 필요시 신규 ID를 할당한다.
## 검증 방법
Codex: node scripts/test-app.mjs one-tile, node scripts/build-app.mjs one-tile, PR의 Factory required checks 및 산출물 확인. 사용자: 실기기 검증.
## P3 자동 검증 · 2026-12-19
Node 22에서 저장소 루트의 `node scripts/validate-apps.mjs`, `node scripts/test-app.mjs one-tile` 통과. JDK 17과 Gradle 8.13에서 `node scripts/build-app.mjs one-tile`로 debug APK, lintDebug, 미서명 release AAB 빌드 성공. 실기기 설치 결과는 포함하지 않는다.

Lint 오류 0개, 기존 Manifest의 API 호환성 경고 2개. [P3 변경 전후 재생 시간·레벨별 시간창·난이도·화면](qa/P3.md)에 상세 검증을 기록한다.

## 실기기 및 관찰
QA-001~005 실기기 검증, G1 사용자 관찰, 품질 점수 산정은 미실시다.

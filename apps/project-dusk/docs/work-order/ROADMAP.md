---
document_id: PROJECT-DUSK-ROADMAP
app_id: project-dusk
document_type: ROADMAP
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 단계별 개발 로드맵

일정은 1인+AI 작업의 노력 추정(확정 아님). 단계별 결과로만 진행 결정; 아트 제작 및 실기 피드백에 따라 연장 가능.
| 단계 | 추정 | 구현 및 산출물 | 통과 게이트 |
|---|---|---|---|
| P0 기술/조작 | 3~5 작업일 | 독립 scaffold·registry 계약, 회색방/조이스틱·회피, 타일 충돌/카메라, 기기 벤치 | 한 손 입력, max 부하 목표, offline; 엔진 결정 |
| P1 전투 코어 | 5~8일 | 결정적 tick/auto-attack, 적 3종, 회피/피격, room state, node regression | 실제 한 방 재미, 피해 판정/프레임 독립 |
| P1 vertical slice | 7~12일 | 숲 타일/원본 sprite·FX/audio, 6방/분기/보스, 튜토리얼, HUD | start→boss→clear/dead, original art review |
| P1 MVP 마감 | 4~7일 | 강화 6종/영구 3종, 프로필/체크포인트/정산, 결과/설정/접근성 | 모든 MVP 범위, save recovery, stable restart |
| P2 품질 | 5~10일 | 1,000 seed/실기 3기기/초보 5명, 성능 프로파일, 난이도 개선 | QA 증거와 90/100 목표 검수, critical 0 |
| P3 RC | 3~7일 | release lint/test/build, 원본 리소스 권리, 스토어 자료, 정책 확인 | exact PR head CI, 사용자 실기 및 별도 출시 승인 |

P0 실패 시 기능 추가 중단, 원인 측정/경량화 및 2회 재평가 후 엔진 ADR 검토. 출시 이후 지역/클래스 확장, 제작/멀티는 성과 및 사용자 의사결정에 따름. 광고는 별도 승인 없이는 계획 단계에도 적용하지 않음.
실제 실행 지시: 등록 전 scaffold 보존 전략 확정, 이후 루트 node scripts/validate-apps.mjs; node scripts/test-app.mjs project-dusk; node scripts/build-app.mjs project-dusk --verify-only. APK는 명시적 실기 요청/RC에서만 생성. [작업 지시](../WORK-ORDER.md), [QA](../QA.md).

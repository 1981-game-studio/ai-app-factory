---
document_id: PROJECT-DUSK-QUALITY-STANDARD
app_id: project-dusk
document_type: QUALITY-STANDARD
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 품질 표준

공통 [품질 기준](../../../docs/QUALITY-STANDARD.md) 배점과 목표 90/100 유지. 구현 전 점수 없음.
| 항목 | 배점 | 평가 근거 |
|---|---:|---|
| 재미 |25| 5명 이상 실제 플레이, 경로 선택/회피/재도전 이유 기록 |
| 그래픽 |20| 원본 아트 프레임 검수, 실제 화면과 텔레그래프 구별 |
| UI/UX |20| 한 손 조작 4/5 초보 성공, 양 손 모드, 인셋, 접근성 |
| 콘텐츠·밸런스 |15| 6방 완주/3종 적/보스 패턴·6개 강화, 1,000 seed 검사 |
| 성능·안정성 |15| 10분 벤치, pause/back/저장 복구, crash/ANR 0 |
| 사운드·연출 |5| 타격/예고 동기화, 설정 반영, 라이선스 |
## REQ-001 출시 차단
진행 불가, 저장/정산 손실 또는 중복, 보안 결함, 불공정 패턴, 필수 CI 실패는 점수와 무관하게 차단. 기기별 FPS/메모리 목표는 [아키텍처 상세](architecture/ENGINE-AND-RUNTIME.md), 측정 결과는 [QA](QA.md). 자동 검사와 실기 검증/스토어 승인 구분.

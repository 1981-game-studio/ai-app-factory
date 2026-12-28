---
document_id: PROJECT-DUSK-QA
app_id: project-dusk
document_type: QA
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# QA 및 검증 계획

| ID | 수용 기준/테스트 | 방법 |
|---|---|---|
| QA-001 | 문서 12종·상세 링크·front matter·ID·변경 경로 | PR diff 및 수동/자동 구조 확인 |
| QA-002 | 동일 seed/입력에서 동일 상태, 1000개 seed 방 연결/유효 spawn/출구 | Node simulation |
| QA-003 | 공격 범위/LOS/쿨다운/경계, 회피 무적 onset/end, 중복 타격 및 터널링, 보스 phase 전환 및 동시 사망은 플레이어 사망 우선 | Node tick tests |
| QA-004 | 이동 release/cancel, 다른 pointer 무시, 회피 버튼과 이동 충돌 없음, 선택/백그라운드 pause, Back·fold, 안전 영역 | Node adapters/Android 실기 |
| QA-005 | 비용 부족 분기, 후보 고갈, 방 보상 중복, 죽음·클리어 정산 1회, 중단 복구/손상/이전 버전/저장 공간 부족 | Node + 실제 프로세스 종료 |
| QA-006 | airplane mode cold boot/full run, 앱 권한/네트워크/외부 navigation 없음 | manifest/Android 실기 |
| QA-007 | 3개 실기(저사양, 일반, 폴더블), 10분/최대 부하 fps, p95, 메모리, 배터리/발열 관찰 | 프로파일 로그 + 캡처 |
| QA-008 | 5명 초보 조작 4명 이상 60초 내 학습, 안전/위험 분기 이해, 6~10분 플레이 시간 목표, 색/모션/음향 설정 | 관찰 및 피드백 |
| QA-009 | asset 출처/프레임/텔레그래프 검수, 음향 동기 | 리소스 manifest/시각 검수 |
| QA-010 | 등록 후 Factory test/build --verify-only, required checks exact SHA, 기존 앱 영향 없음 | CI |
현재 증거: 정책/코드/registry/문서 검사 스크립트 읽기. 신규 앱 대상 runtime test/build, device, score, APK는 미실시/해당 없음. scripts/validate-docs.mjs는 기존 one-tile/jump-up/stack-up/lockdown-king 경로만 검증하므로 신규 문서 검사로 과대해석 금지. docs-only PR의 앱 runtime matrix는 제외될 예상이며 Factory required checks와 documents workflow는 PR 결과로 별도 확인. 증거는 PR에서 head/CI/repair(최대3회) 상태 확인. [품질](QUALITY-STANDARD.md).

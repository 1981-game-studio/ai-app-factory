---
document_id: PROJECT-DUSK-QA
app_id: project-dusk
document_type: QA
version: 1.1.0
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
P0 범위: QA-003의 기초 전투/회피/경계, QA-004 입력/고정 tick/일시정지 일부를 Node 및 대표 UI 검사로 검증한다. QA-006은 manifest/asset 보안 정적 검토, QA-010은 CI exact head로 검증한다. QA-002의 6방, QA-005의 영구 저장, QA-007/008/009의 기기 및 아트 평가, QA-003 보스 패턴은 후속이다. 기기 성능은 앱의 프레임 지표를 제공하되 PSS 및 10분 실측은 아직 미실시. docs validator는 기존 4개 게임만 검사하며 PR 별도 scope 검증을 유지한다. [P0 작업 범위](work-order/P0-PROTOTYPE.md), [품질](QUALITY-STANDARD.md). PR의 exact head와 CI 결과를 근거로 한다.

P0 로컬 증거: Node 17개 통과(시드 1,000×2, 일반 방 100개 terminal, 고정 tick/회피/충돌/입력 및 Android 로컬 자산 정적 계약). 전체 registry 메타데이터와 신규 앱 파일 검사 통과. 로컬 Gradle/Android SDK 미설치로 Android 검증은 CI 위임. 실제 Chromium 실행 파일 부재로 브라우저 실구동은 미확인.

---
document_id: PROJECT-DUSK-P0-PROTOTYPE
app_id: project-dusk
document_type: P0-PROTOTYPE
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# TASK-002 P0 실행 범위

- 앱 ID project-dusk, com.factory.projectdusk, v0.1.0/1, Android offline. 기존 폴더의 docs는 그대로 보존하고 scaffold 파일만 새로 직접 구성하여 create-app 스크립트의 기존 폴더 충돌 회피. registry 기존 항목 불변, 새 항목 하나만 추가. 광역 공유 변경 없음.
- 한 손 세로형 단일 테스트 룸: 조이스틱 이동/자동 타깃 공격/회피/예고 공격 AI/타일 충돌/HP/잔불(해당 런 표시만)/클리어 또는 사망/재시작. 간단한 자체 픽셀 스타일 placeholder, 벤치 프리셋 및 rAF 프레임 통계. 아트 완성본이 아니다.
- 고정 60Hz 시뮬레이션, 결정적 seed, 타이밍 테스트, 입력 취소/회피 쿨다운/벽/피격/terminal 테스트. Android 로컬 HTTPS 리소스와 network/navigation/file/content 차단, INTERNET 권한/원격 SDK 없음.
- 명시적 보류: 6방 맵, 분기·성장·저장, 보스·완성 아트, 실기 최적화, 정식 튜토리얼/현지화 확장/출시 기능. P0의 개별 수치는 실기 조정 가능.
- 자동 테스트/정적 보안 검토/Factory required checks 통과와 실제 기기에서 터치, WebView 부팅, fps/p95/PSS/발열 등 벤치 통과는 별도 게이트다. 앱이 아직 검증된 60FPS를 보장하지 않는다. 기기 실측 전 엔진 확정 및 P1 전환 보류.
- CI: Factory required checks, 앱별 테스트 및 lint/unit verify. APK/AAB는 명시적 기기 테스트/RC 이전 배포하지 않는다.

P0 초기 밸런스: 일반 모드 뿌리 추적자 3마리 HP 28, 스트레스 모드 12마리 HP 84. 일반 모드는 기본 규칙 관찰용으로 의도적으로 쉽고 무입력 클리어 가능; 스트레스 모드에서는 회피/이동 검증 가능. 스트레스 실행은 정상 종료될 수 있으므로 10분 물리 벤치는 반복 실행하거나 P1 장기 부하 fixture를 추가하여 측정한다. FPS 표시는 브라우저 rAF 구간 통계이며 PSS/열/ANR은 Android 실제 기기에서 별도 기록한다.

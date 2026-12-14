# Godot 공통 프레임워크 상세 작업지시서
2026-12-14 | GD-000 문서 등록 단계 | [기획서](GODOT-FRAMEWORK-DESIGN.md) | [로드맵](GODOT-FRAMEWORK-ROADMAP.md)
## 정책
Cocos CC 작업은 중단하고 GD 작업으로 대체. 기존 앱, registry, CI 설정은 초기 변경 금지. 기획→작업지시서→구현→테스트→PR→필수 체크→병합→이력 순서. AGENTS.md 및 AI-OPERATIONS.md 준수. 개발자/리뷰/보안/테스트 역할별 증거 기록, 실제 서브에이전트 없으면 순차 검토. 실패 수정 최대 3회. 전체 소스 반복 조회, 불필요한 이미지 분석, APK 자동 빌드 금지. 빌드/SDK/실결제/출시는 별도 게이트. 신규 게임 미선정.
## 작업 목록
| ID | 작업 | 선행 | 완료 기준 | 상태 |
|---|---|---|---|---|
| GD-001 | 엔진/호스트 버전 검증 | 문서 등록 | 공식 stable/플러그인 호환성, 실제 설치 가능 호스트, godot --version, 템플릿/SDK 조건, 라이선스 기록 | TODO |
| GD-002 | godot-smoke 생성 | 001 | project.godot/Main.tscn/GDScript/UID, Compatibility/portrait, headless import 오류 없음, 실행 확인 | TODO |
| GD-003 | 자동 테스트 및 headless 검증 | 002 | 순수 GDScript test runner, 실패 exit code, import/parse/runtime 로그 검사, headless smoke | TODO |
| GD-004 | Android export spike | 003 | preset/SDK/JDK/템플릿/ABI/package ID 검증, 별도 승인 후 debug export 및 기기 설치 여부 기록 | TODO |
| GD-005 | CI 및 registry 통합 설계 | 003,004 | 선택적 경로 실행, 버전 고정, 비용/캐시/출력 검사, 기존 Factory checks 보존, 별도 PR | TODO |
| GD-006 | 공통 addon 동기화 | 002,003 | 버전/UID 보존, 반복 동기화 동일, 두 프로젝트 import, 외부 경로 의존 없음 | TODO |
| GD-007 | 화면/lifecycle | 006 | Boot/Main/Game/Result, back/pause/resume, 전환 중복 및 signal 해제 | TODO |
| GD-008 | 화면 및 입력 | 007 | portrait, 16:9/20:9, safe area, touch cancel/멀티터치, 한손 조작 | TODO |
| GD-009 | 로컬 저장 | 006 | 정상/손상/이전 버전 migration, 재시작, 임시 파일 복구 | TODO |
| GD-010 | 사운드/진동 | 007 | mute/volume, background, 미지원 플랫폼, 자원 해제 | TODO |
| GD-011 | 다국어 | 007 | ko/en/ja, 누락 키 fallback, 긴 문구/폰트/레이아웃 | TODO |
| GD-012 | 풀링/이펙트 | 007 | 재사용/초기화, timer/tween 정리, 반복 성능 측정 | TODO |
| GD-013 | 광고 인터페이스/mock | 007,009 | banner/보상형, 성공/취소/timeout/중복 callback, 강제 광고 OFF | TODO |
| GD-014 | 결제 인터페이스/mock | 009 | 조회/구매/복원/pending/cancel/중복 지급, mock 구분 | TODO |
| GD-015 | 테스트 SDK 연동 | 004,013,014 | 별도 승인, Godot/SDK/target API 호환, test IDs/샌드박스, 개인정보 동의 검토 | TODO |
| GD-016 | 신규 게임 템플릿 추출 | 006~014 | 독립 프로젝트 복제, addon 재사용, headless test 성공, 승인 시 export | TODO |
| GD-017 | 개발/QA 가이드 | 016 | 설치/빌드/검증/asset/라이선스/광고/결제/업그레이드 절차 | TODO |
| GD-018 | 첫 게임 선정 및 기획 | 017 | 유사작 검증, MVP 범위, 게임별 기획 및 작업지시서/로드맵 | TODO |
## GD-001 상세 지시
공식 다운로드의 안정 버전과 동일 버전 export templates 확인. 4.8 stable을 후보로 검토하되 AdMob/Billing 지원 및 실제 host 설치 여부 확인 후 버전 결정. OS/CPU/실행권한, godot 실행 파일 및 --version, --help, Android JDK/SDK 조건과 CLI 접근성 확인. 설치 불가 시 명령 및 근거만 docs/GODOT-CI-CD-GUIDE.md에 남기고 BLOCKED. 이 단계에서는 APK 생성하지 않는다.
## 검증 및 이력
DONE에는 커밋/PR/CI/명령/결과 증거 필요. 미등록 앱에는 기존 test-app/build-app 명령 미실행. CI와 실기기 검증 구분. 기존 기능/보안/릴리즈 정책 변경 금지.
2026-12-14: Cocos 계획 대체, Godot 신규 기획. 엔진 설치/빌드/구현 미검증. 다음 GD-001.

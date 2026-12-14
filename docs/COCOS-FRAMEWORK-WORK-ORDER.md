# Cocos 공통 프레임워크 상세 작업지시서
- 2026-12-14 / 상태: 기획 등록 단계
- 기준: main / 전용 feature branch / [설계](COCOS-FRAMEWORK-DESIGN.md) / [로드맵](COCOS-FRAMEWORK-ROADMAP.md)
- 게임 선정 보류. Jump Up 등 기존 앱 유지. APK 자동 빌드/출시/실광고/결제 활성화 금지. Android debug smoke 빌드는 별도 실행 단계에서만 수행한다.
## 공통 실행 규칙
AGENTS.md, AI-OPERATIONS.md 준수. 작업마다 계획→구현→리뷰→보안→테스트→PR→필수 CI→병합 확인→이력 등록. 작업 상태 TODO/IN_PROGRESS/BLOCKED/DONE; DONE에는 커밋, 테스트, PR, CI 증거 필요. 한 작업에서 실패 수정 최대 3회. 필요한 도구/SDK/권한 부재는 BLOCKED로 기록. 실제 서브에이전트 미지원 시 역할별 순차 검토. 전체 소스 반복 조회 및 불필요한 이미지 분석 금지.
## 작업 목록
| ID | 작업 | 선행 | 검증/완료 조건 | 상태 |
|---|---|---|---|---|
| CC-001 | 에디터/SDK 버전 및 환경 검증 | 문서 등록 | OS, 설치 경로, 에디터/엔진/JDK/SDK/NDK 버전과 라이선스 및 재현 명령 기록 | TODO |
| CC-002 | cocos-smoke 프로젝트 생성 | 001 | 에디터의 공식 2D 템플릿 생성, .meta/settings 보존, cache 제외, preview 오류 없음 | TODO |
| CC-003 | Android 빌드 스파이크 | 002 | 명시적으로 승인된 debug 빌드 성공, 패키지 ID/SDK/ABI 확인, 실기기 설치 여부 구분 | TODO |
| CC-004 | CI 통합 설계 및 검증 | 003 | CLI 옵션/GUI 환경/runner 비용, 실패 exit code, artifacts, 변경 경로 검증; 기존 factory checks 유지 | TODO |
| CC-005 | 공유 코어 동기화 | 002 | TS 계약/어댑터 분리, 버전 고정, 반복 동기화 결과 동일, UUID 및 에디터 import 검사 | TODO |
| CC-006 | 화면/lifecycle | 005 | Boot/Main/Game/Result, pause/resume/back, 중복 전환 방지, 리스너 해제 | TODO |
| CC-007 | 해상도/입력 | 006 | portrait, safe area, 16:9/20:9, 작은 화면, touch cancel, 한손 조작 | TODO |
| CC-008 | 저장/설정 | 005 | 신규/기존/손상 저장, migration, 재시작, 초기화 테스트 | TODO |
| CC-009 | 오디오/진동 | 006 | mute, volume, background, 미지원 기기 fallback 및 자원 정리 | TODO |
| CC-010 | 다국어 | 006 | ko/en/ja, 누락 키 fallback, 긴 문자열/글꼴 검증 | TODO |
| CC-011 | 오브젝트 풀/이펙트 | 006 | 재사용/초기화/해제, 장시간 반복 및 프레임 성능 측정 | TODO |
| CC-012 | 광고 mock 및 인터페이스 | 006,008 | 배너 가시성, 보상 성공/취소/실패/timeout/중복 callback, 인게임 금지 | TODO |
| CC-013 | 결제 mock 및 인터페이스 | 008 | 상품/구매/복원, pending/cancel/error, 중복 지급 방지 | TODO |
| CC-014 | 실제 광고/결제 어댑터 검증 | 003,012,013 | 테스트 ID/샌드박스만 사용, 현재 SDK 호환성과 개인정보/스토어 정책 검토, 별도 승인 | TODO |
| CC-015 | 템플릿 추출 | 005~013 | 새로운 독립 프로젝트에서 core 재사용, preview/단위 테스트; Android 검증은 승인 시 | TODO |
| CC-016 | 개발 가이드 및 QA 정리 | 015 | 설치/실행/빌드/버전업/리소스/광고/결제 문서, 테스트 및 미검증 항목 기록 | TODO |
| CC-017 | 첫 상용 게임 선정/기획 | 016 | 유사작 조사, 기획서, 작업지시서, 로드맵 별도 작성; 구현은 선정 이후 | TODO |
## 상세 첫 작업 CC-001
공식 Cocos 다운로드 및 3.8 문서에서 설치 버전 확인. 실제 사용 가능한 Windows/macOS/Linux 호스트 및 Android 빌드 환경 확인. 에디터 설치, 프로젝트 생성 및 preview 가능 여부를 기록. CLI 도움말과 지원 옵션을 실제 설치본으로 확인. 버전 선택 이유 및 설치 비용, 라이선스, 경로와 재현 절차를 docs/COCOS-CI-CD-GUIDE.md에 추가한다. 설치 환경이 없으면 문서/명령만 제공하고 성공 처리 금지. APK 생성하지 않는다.
## 테스트/품질
순수 TS 로직의 정상/오류/경계 테스트, 에디터 console 오류, Android lifecycle 및 화면 inset, 저사양 프레임/메모리를 별개로 검증한다. 광고/결제 테스트는 mock 및 sandbox와 production을 구별한다. 신규 게임 등록 이전 기존 test-app/build-app을 미등록 앱에 실행하지 않는다.
## 이력
2026-12-14: 최초 기획. 구현/실행/빌드 미검증. 다음 작업 CC-001. 문서 PR 및 CI 결과는 실제 확인된 링크로 별도 기록.

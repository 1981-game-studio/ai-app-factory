# 1981 Game Studio — Cocos 공통 게임 프레임워크 기획서
- 작성일: 2026-12-14 / 상태: 설계 초안, 구현 미착수
- 관련: [작업지시서](COCOS-FRAMEWORK-WORK-ORDER.md), [로드맵](COCOS-FRAMEWORK-ROADMAP.md)
## 목표 및 범위
신규 세로형 2D 한손 캐주얼 게임을 빠르게 출시할 수 있는 재사용 기반을 구축한다. 기존 Jump Up 및 모든 기존 앱은 변경하지 않는다. 퇴근왕은 보류, 수리왕은 후보이며 개발 승인으로 간주하지 않는다. 첫 검증 앱은 상용 게임이 아닌 cocos-smoke(가칭)로 한다. 서버/계정/랭킹은 제외한다.
## 기술 결정
Cocos Creator 3.8 LTS + TypeScript를 우선 후보로 하며 설치 가능한 에디터 패치 버전, 엔진, JDK, SDK, NDK, Gradle 호환성을 실제 검증 후 고정한다. Android 우선, Web preview는 개발용, iOS는 후속 검증. 720x1280 설계 해상도는 시작값으로 사용하고 실제 비율에 대응한다. 물리 기능은 필요할 때만 사용한다. 에디터 라이선스와 사용 조건, 서드파티 SDK 조건은 도입 시 기록한다.
## 구조(안)
- prototypes/cocos-smoke/: 에디터에서 생성한 실제 프로젝트, 앱 등록 전 검증
- packages/cocos-game-core/: 엔진 독립 계약/로직 및 엔진 어댑터 원본
- templates/cocos-casual-game/: 검증된 프로젝트로부터 추출하는 템플릿
- 향후 apps/<game-id>/: registry 및 빌드 지원 완료 후 등록
Cocos assets 하위에 버전 고정된 공통 코드를 복사/동기화하는 방식을 우선 검증한다. 외부 workspace import, symlink, npm 패키지 직접 참조가 에디터 및 네이티브 빌드에서 정상이라고 가정하지 않는다. .meta UUID 보존, 프로젝트 settings 및 생성물 제외 정책을 검증한다.
## 공통 기능 및 계약
| 모듈 | 책임 |
|---|---|
| lifecycle/navigation | Boot/Main/Game/Result, pause/resume, back, 중복 전환 방지 |
| viewport/input | edge-to-edge 배경, safe inset UI, 한손 터치, cancel/multitouch 처리 |
| storage | 버전 있는 로컬 저장, 손상 복구, migration, 설정과 게임 데이터 분리 |
| audio/haptic | BGM/SFX 분리, 볼륨/무음, pause/resume, 진동 옵트아웃, 미지원 fallback |
| localization | ko/en/ja 키 기반 텍스트, fallback, 글꼴/레이아웃 검증 |
| pool/effects | prefab 재사용, tween/particle 정리, 최대 동시 객체 수 제한 |
| ads | banner/rewarded/interstitial 계약, test/mock, timeout 및 중복 보상 방지 |
| billing | 상품 조회/구매/복원 계약, pending/cancel/failure, 중복 지급 방지 |
| analytics | 기본 비활성 no-op, 필요 시 별도 승인 및 개인정보 검토 |
게임 규칙과 점수/시간 계산은 엔진 독립 로직으로 작성한다. 엔진 노드/씬과 광고 SDK 직접 호출은 어댑터에 한정한다. mock 성공을 실결제 성공으로 오인하지 않는다.
## UX 및 수익화
세로 전체 화면, 시스템 안전영역 내 조작/UI, 터치 목표 최소 48dp 권장. 화면 전환 중심으로 구성하고 모달 최소화. 인게임 배너 없음, 메인/상점/결과 배너는 게임별 설정. 보상형 광고만 사용자 동의로 실행하고 실패 시 원래 플레이 가능. 강제 전면 광고 기본 OFF. 광고 제거 상품은 배너/강제 광고 제거 범위를 명시하며 선택형 보상 광고는 별도 유지 가능. 결제 검증/복원 및 소비 처리의 실제 플랫폼 정책은 SDK 도입 때 검증하며 오프라인 저장만으로 유료 구매를 확정하지 않는다.
## 빌드/보안/검증
기존 factory registry, scripts, workflows를 초기에는 변경하지 않는다. 에디터 생성 프로젝트에서 preview와 Android debug 빌드를 검증한 뒤 별도 승인 범위로 CI 통합을 설계한다. CLI GUI/라이선스/러너 환경은 실제 검증 대상. 자동 CI에서 전체 기존 앱 재빌드를 유발하지 않도록 경로 정책을 확인한다. 유료 서비스, live 광고, signing, 배포, 보호 규칙 변경 금지. 비밀키 및 개인정보 커밋 금지. 테스트는 순수 TS 단위 테스트, 에디터 smoke, 실기기 lifecycle/화면/광고 mock 검사로 구분한다.
## 완료 정의
정확한 버전/재현 절차, preview/Android 검증 증거, 공통 모듈 계약과 테스트, 신규 템플릿 재사용 smoke가 모두 존재해야 기반 완료로 판정한다. 문서 작성만으로 구현 완료라고 하지 않는다.

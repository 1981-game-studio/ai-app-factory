# 1981 Game Studio — Godot 공통 게임 프레임워크 기획서
2026-12-14 | 설계 기준: Godot 4.x + GDScript | 구현 미착수
관련: [작업지시서](GODOT-FRAMEWORK-WORK-ORDER.md), [로드맵](GODOT-FRAMEWORK-ROADMAP.md).
## 엔진 변경 결정
신규 게임의 기본 엔진을 Cocos Creator에서 Godot으로 변경한다. AI/Codex 중심 텍스트 기반 개발, GUI 없는 검증/내보내기, MIT 라이선스 및 2D 지원을 우선한다. [Cocos 기획 PR #175](https://github.com/1981-game-studio/ai-app-factory/pull/175)는 비교 이력으로 보존하며 신규 구현에 사용하지 않는다. 기존 Jump Up 및 기존 앱은 유지한다. 수리왕은 후보, 퇴근왕은 보류, 상용 신규 게임은 미선정.
## 기술 표준
- Godot 4.x stable Standard(GDScript), Compatibility 렌더러 우선. 4.8 stable은 2026-12-14 기준 공식 다운로드 확인 후보이며, 플러그인 및 실제 host 검증 후 정확한 엔진/내보내기 템플릿 버전 고정. 미검증 최신 버전 강제 금지.
- Android 우선, 데스크톱/웹은 개발 preview, iOS는 후속 별도 검증. 세로 720x1280 논리 해상도 시작값, stretch 및 safe area 처리.
- scene(.tscn), resource(.tres), script(.gd), project.godot, UID 파일은 Git 추적. .godot/ cache, export 산출물, signing 정보 제외. 엔진 MIT 및 타사 라이선스 고지.
- 오프라인 우선, 계정/서버/실시간 랭킹 제외. Godot 기본 physics, Tween, AnimationPlayer, particles 사용; 불필요한 자체 엔진 구축 금지.
## 저장소 구조 제안
prototypes/godot-smoke/ : 독립 검증 프로젝트, 기존 registry 미등록.
packages/godot-game-core/ : addons/studio_core 소스 및 단위 테스트.
templates/godot-casual-game/ : smoke 검증 후 추출.
apps/<game-id>/ : registry 및 CI 통합 검증 이후 첫 실제 게임.
공통 addon은 버전 고정 복사/동기화로 res://addons/studio_core/에 배치한다. res:// 외부 접근을 가정하지 않으며 .uid 파일 및 resource 경로 일관성을 검증한다. 다른 기존 앱/공통 패키지 변경 없음.
## 구조 및 기능
Boot → Main → Game → Result를 SceneTree로 전환한다. 화면 UI는 Control/Container, 게임 세계는 Node2D, 재사용 객체는 PackedScene. 전역 서비스는 필요한 것만 Autoload에 배치, signal로 통신. 순수 게임 규칙은 RefCounted 또는 Resource 기반으로 분리하고 deterministic RNG 주입. 기본 게임 루프 및 결과 정산은 광고/결제와 분리.
| 모듈 | 범위 |
|---|---|
| lifecycle/navigation | 화면 전환, pause/resume, Android back, signal 정리 |
| viewport/input | portrait edge-to-edge 배경, 안전 영역 UI, touch/mouse, cancel, 멀티터치 |
| storage | user:// 버전형 저장, 임시 파일/복구, migration, 설정 분리 |
| audio/haptic | BGM/SFX AudioBus, 볼륨/무음, vibration opt-out, background 대응 |
| localization | TranslationServer, ko/en/ja, 키 fallback, 폰트/줄바꿈 |
| pooling/effects | PackedScene 재사용, Tween/Timer/particle 정리, 메모리/프레임 측정 |
| ads | adapter, no-op/mock, banner/rewarded, 취소/timeout/중복 보상 |
| billing | adapter, mock, 구매/복원/pending/실패/중복 지급 방지 |
| analytics | 기본 no-op, 별도 승인 전 외부 전송 없음 |
UI는 전체 화면 전환을 우선하고 터치 목표 48dp 권장. 상태바까지 배경 확장, 조작 요소는 안전 영역 내 배치. 다양한 비율과 작은 화면을 테스트.
## 수익화 정책
인게임 배너 없음, 메인/캐릭터/상점/결과 배너는 게임 설정으로 제어. 선택형 보상 광고, 강제 전면 광고 기본 OFF. 광고 실패는 플레이를 막지 않는다. 구매 복원, pending, consume/ack 및 신뢰 가능한 검증은 플랫폼 정책에 맞춰 별도 검증. 로컬 mock 성공을 실제 구매로 처리하지 않는다. 공식 GodotGooglePlayBilling 우선 검토, AdMob은 Poing Studios 등 제3자 플러그인의 엔진/SDK 호환성 및 라이선스 검증 후 선택. 테스트 광고/샌드박스만 사용. 개인정보/동의/스토어 정책 및 현재 target SDK 요구 확인 후 출시 별도 승인.
## CI / 보안
동일 엔진 버전과 export templates 고정. 초기 검증은 standalone headless import 및 smoke 실행. 예: godot --headless --path prototypes/godot-smoke --editor --import ; godot --headless --path prototypes/godot-smoke --quit-after 120 (프로젝트 생성 이후 실제 명령 검증). Android export는 preset/JDK/SDK/Gradle 설정과 승인된 실행 환경 필요. Linux CI에서 에러 로그 및 종료 상태 확인; 단순 종료 코드만 성공 근거로 삼지 않는다. registry/CI 통합은 영향 평가 후 별도 PR. 필수 Factory checks 및 기존 앱 보존. 비밀키 커밋 금지, release signing/live ads/유료 서비스/스토어 배포 금지.
## 완료 조건
정확한 엔진 버전 및 설치 증거, headless/로컬 실행, 핵심 모듈 단위 테스트, 신규 템플릿 재사용, 승인된 Android smoke 및 장치 검증 결과. 미실행은 미검증으로 보고. 기획만으로 개발 완료 판단 금지.
## 공식 자료
- https://godotengine.org/download/archive/4.8-stable/
- https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html
- https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_android.html
- https://docs.godotengine.org/en/stable/tutorials/platform/android/android_in_app_purchases.html
- https://store.godotengine.org/asset/poingstudios/admob/

# 덕후 용사 키우기 / Otaku Hero

Phase 1: 독립 Godot 4.x 프로토타입. 기존 Factory Android registry 및 Jump Up 빌드는 변경하지 않는다.

## 확정 기획 및 작업 재개
- [게임 상세 기획서 v2.1](../../docs/OTAKU-HERO-GDD.md)
- [A안 캐릭터 및 아트 제작 규격](../../docs/OTAKU-HERO-ART-GUIDE.md)
- [인트로·타이틀·시네마틱 기획](../../docs/OTAKU-HERO-CINEMATIC-GUIDE.md)
- [인게임·몬스터·레벨링·보스전 설계](../../docs/OTAKU-HERO-BATTLE-DESIGN.md)
- [보스 콘셉트 및 제작 가이드](../../docs/OTAKU-HERO-BOSS-ART-GUIDE.md)
- [무기·방어구·방어](../../docs/OTAKU-HERO-EQUIPMENT-DESIGN.md)
- [레벨링·경제·밸런스](../../docs/OTAKU-HERO-LEVELING-DESIGN.md)
- [스킬·수집·콘텐츠](../../docs/OTAKU-HERO-CONTENT-DESIGN.md)
- [제품 UX·상점·오디오](../../docs/OTAKU-HERO-PRODUCT-UX-DESIGN.md)
- [기술·저장·QA·릴리스](../../docs/OTAKU-HERO-TECH-QA-DESIGN.md)
- [자동사냥·방치 상세 설계](../../docs/OTAKU-HERO-AUTO-FARM-DESIGN.md)
- [광고·인앱결제 상세 기획](../../docs/OTAKU-HERO-MONETIZATION-DESIGN.md)
- [광고·인앱결제 작업 지시서](../../docs/OTAKU-HERO-MONETIZATION-WORK-ORDER.md)
- [개발 일정 및 실행 순서](../../docs/OTAKU-HERO-DEVELOPMENT-PLAN.md)
- [마스터 개발 작업 지시서 v2.2](../../docs/OTAKU-HERO-WORK-ORDER.md)

주인공은 A안 친근한 코믹 SD 김덕후(32세). 실제 A안 스프라이트는 아직 미적용. 현재 OH-001: Android debug export preset 및 CI 구현, 실제 APK 산출물 확인 대기. 진행 상태와 완료 기준은 작업 지시서를 우선 확인한다.

## 실행
Godot 4.x 표준(GDScript) 에디터에서 project.godot을 열고 F6 대신 F5로 실행한다. CLI:
```sh
godot --headless --path prototypes/otaku-hero --editor --import --quit
godot --headless --path prototypes/otaku-hero --script res://tests/smoke.gd
godot --path prototypes/otaku-hero
```

## 범위
- 720x1280 세로형 Compatibility 렌더러.
- 자동 공격, 골드, 공격력/속도 강화, 6초 수동 스킬, 망상 게이지 및 8초 x4 각성.
- 30개 스테이지, 5단계마다 30초 보스전, 실패 시 안전한 일반 사냥 및 재도전.
- 15킬 후 전직명 변경(별도 외형은 미구현), 임시 도형 그래픽 및 피격 숫자.
- 로컬 진행 저장(스테이지 중간 진행/각성 상태는 재시작 시 초기화).
- 네트워크, 광고, 결제, 외부 에셋 없음. 광고/결제/배포는 후속 승인 및 검증.
- 오프라인 보상, 정식 스프라이트, 다국어, Android export preset/SDK/CI는 구현했으며 실제 CI 검증 중.

## 완료 기준
headless import 및 smoke 테스트 통과, 에디터 플레이와 모바일 실기기/빌드 별도 검증. 현재 저장소에 독립 소스를 추가하는 단계이며 실행 검증은 Godot 설치 환경이 필요하다. 영문 UI는 프로토타입 임시 표기다. 밸런스 수치는 임시 가설이며 실제 테스트 후 JSON 설정으로 이동한다.

## Android debug APK
Godot 4.5.1 export templates, OpenJDK17, Android SDK platform35/build-tools35.0.0 준비 후 Godot Editor Settings의 Android/Java 경로 지정. 프로젝트 build 폴더 생성 후 `godot --headless --path prototypes/otaku-hero --export-debug Android build/otaku-hero-debug.apk`. 독립 GitHub Actions `Otaku Hero prototype checks`에서 APK signature/package/ABI/permissions 검사 및 SHA256SUMS 포함 `otaku-hero-debug-apk` artifact(14일 보관). CI 성공 및 artifact 확인 전 APK 생성 완료로 보지 않는다. CI마다 임시 debug key가 달라 이전 빌드에 업데이트 설치 불가할 수 있음(앱 삭제 시 세이브 유실 주의). 릴리스 서명/광고/결제 없음. 공식 Godot 4.5 Android export: https://docs.godotengine.org/en/4.5/tutorials/export/exporting_for_android.html

### Development CI policy (2026-12-14)
Automatic PR checks run Godot import, regression and scene smoke only. Android APK export is disabled by default; manually dispatch `Otaku Hero prototype checks` with `build_apk=true` only when explicitly requested. Existing debug artifacts and signing configuration remain unchanged.

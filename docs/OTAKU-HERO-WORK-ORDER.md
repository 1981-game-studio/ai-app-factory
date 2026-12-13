> **프로젝트 상태: 무기한 보류 (ON HOLD) — 2026-12-14 사용자 지시.**
> 모든 신규 기능 개발, 기획 확장, 그래픽 제작, APK 빌드, 병합 및 출시 작업을 중단한다. 기존 코드·문서·에셋·브랜치·PR은 보존한다. 미완료 작업을 자동 재개하지 않으며, 사용자의 명시적인 재개 지시가 있을 때만 다시 진행한다. 기존 일정은 동결한다. Jump Up 등 다른 프로젝트에는 적용하지 않는다.

# 덕후 용사 키우기 — 개발 작업 지시서 (MASTER WORK ORDER)
버전 2.2 / 2026-12-13 / 1981 GAME STUDIO
대상 repo: 1981-game-studio/ai-app-factory / 프로젝트: prototypes/otaku-hero
기획 기준 [GDD](OTAKU-HERO-GDD.md), [ART GUIDE](OTAKU-HERO-ART-GUIDE.md). 추가 기준 [CINEMATIC GUIDE](OTAKU-HERO-CINEMATIC-GUIDE.md), [BATTLE DESIGN](OTAKU-HERO-BATTLE-DESIGN.md). [BOSS ART GUIDE](OTAKU-HERO-BOSS-ART-GUIDE.md) 추가. 사용자 확정 A안, Godot 4.x. 문서 우선이지만 현재 코드·CI와 다르면 실제 상태를 확인하고 차이를 기록한다.

추가 상세 기준: [EQUIPMENT](OTAKU-HERO-EQUIPMENT-DESIGN.md), [LEVELING](OTAKU-HERO-LEVELING-DESIGN.md), [CONTENT](OTAKU-HERO-CONTENT-DESIGN.md), [PRODUCT UX](OTAKU-HERO-PRODUCT-UX-DESIGN.md), [TECH QA](OTAKU-HERO-TECH-QA-DESIGN.md). 하위 작업과 추적표는 11~12절.

추가 기준: [자동사냥](OTAKU-HERO-AUTO-FARM-DESIGN.md), [수익화 기획](OTAKU-HERO-MONETIZATION-DESIGN.md), [수익화 작업 지시](OTAKU-HERO-MONETIZATION-WORK-ORDER.md), [개발 일정/실행 순서](OTAKU-HERO-DEVELOPMENT-PLAN.md). 일정표의 의존관계 해석 및 실행 큐를 우선 적용한다. 신규 하위 작업 AF-01~05, AD-01~04, IAP-01~05, REV-01~02는 각 전용 문서의 DoD 기준, 모두 PENDING(승인 필요는 BLOCKED). 기존 부모 작업과 중복 구현 금지.

사용자 2026-12-13 일반 개발 및 그래픽 중간 승인 생략 요청 확정. 확정 A안/기존 기획 범위 내에서 자체 품질 검수 후 다음 작업 진행. 기존 아트 가이드의 마스터 승인 게이트는 개발팀 자체 검수 게이트로 해석하며 별도 사용자 응답을 기다리지 않는다. 실광고·실결제·운영 배포·서명·유료 서비스·보호 정책 등은 중앙 규칙 별도 승인 유지. 집중 일정 DEVELOPMENT PLAN v2.0 우선.

## 0. 작업 재개

**2026-12-14 사용자 지시 (최우선): 일반 개발 중 APK 빌드 금지.** PR/Push에서는 Godot import/parse, 모델·회귀·에셋 테스트, 메인 scene smoke만 수행한다. Android Java/SDK/templates 설치, export/서명/검증/artifact 업로드는 사용자 명시 요청 시에만 workflow_dispatch의 build_apk=true로 실행한다. 과거 일정표 및 APK 게이트의 반복 빌드 관행보다 우선하며, 기존 APK와 수동 내보내기 설정은 보존한다. Jump Up 등 타 프로젝트 CI는 변경하지 않는다.
 지시 (ChatGPT / Codex 공통)
1. AGENTS.md, docs/AI-OPERATIONS.md, 이 문서의 현재 상태/다음 작업을 읽는다. 기획서/아트 가이드에서는 현재 작업에 필요한 절만 조회한다.
2. PR #159 및 최신 head의 Actions 상태 확인. 이미 병합되었으면 main의 최신 상태에서 새 브랜치, 미병합이면 해당 PR 범위 및 충돌 여부 확인 후 이어서 작업한다. 병합/승인 규칙은 중앙 지침 우선.
3. 다음 PENDING 작업 중 의존관계를 만족하는 관련 기능 묶음를 선택. 코드/이미지 전체 반복 조회 금지. 변경 파일과 필요한 인터페이스만 읽는다. 기존 Jump Up 및 타 앱은 수정하지 않는다.
4. 완료 기준과 검증 방법을 먼저 정하고 구현 → 자체 리뷰 → 보안/라이선스 → 테스트 → PR/CI 확인. 실제 subagent 없으면 순차 리뷰이며 위임했다고 보고하지 않는다.
5. 각 작업 상태/증거/남은 문제를 이 문서의 현황 또는 별도 작업 이력에 간결히 남긴다. 테스트 실패/누락을 완료로 표시 금지. 최대 3회 복구, 권한/환경 제약은 명시. 대형 로그/이미지 대신 핵심 오류 및 파일 링크.
6. 이미지 생성은 승인 A안 마스터와 비교, Python Pillow 자동 검사 우선, 필요한 contact sheet 1개만 사용. 파일 업로드 요청은 정확한 이름·경로를 명시한다. 일반 아트 승인 대기 없이 자체 검수하며 중앙 규칙의 별도 승인 항목은 임의 승인하지 않는다.
7. 기존 중앙 merge gate 및 보호 규칙을 준수. 라이브 광고·결제·배포·서명·유료 서비스/보호 정책 변경은 별도 승인. Godot 테스트 통과만으로 APK/실기기 검증 완료라고 하지 않는다.
8. 다음 재개용 프롬프트: "OTAKU HERO 작업 재개. docs/OTAKU-HERO-WORK-ORDER.md 읽고 최신 PR/CI 확인 후 다음 미완료 작업 1개 구현·검증·push. A안 유지, 점프업 수정 금지."

## 1. 현재 상태 (실제 증거)
- PR: https://github.com/1981-game-studio/ai-app-factory/pull/159 (문서 작성 직전 open/draft, main 미병합).
- 검증된 기존 head aa771042e1c504261a77a3f81a4ece7522daf54c: 2026-12-13 조회 기준 Validate app registry / Otaku Hero prototype checks / Factory merge gate 모두 success. 신규 문서 커밋 이후에는 최신 head에서 다시 확인 필요.
- 기존 구현: project.godot, main.tscn, main.gd, battle.gd, tests/smoke.gd, README, .gitignore, 독립 Godot 검증 workflow. 30스테이지, 자동 공격, 골드, 공격/속도 강화, 6초 스킬, 망상 게이지, 8초 x4, 5스테이지마다 보스/실패 파밍, 15킬 후 전직명, 로컬 저장. 임시 도형, 임시 영문 UI. 플레이어 HP/실제 전직 외형/오프라인 보상/정식 아트/Android export 미구현.
- 문서 head bb56dfd61a7fb82e707f098ff21bfd86c9fab585의 세 CI도 success 확인. 이후 연출/전투 기획 업데이트는 최신 head에서 검증 필요.
- 문서 head ab40cca750a6254e18e79b43d1b3d57f13afe6ba의 세 CI 모두 success 확인. 보스 아트 기획 업데이트 이후 최신 head 재검증 필요.
- 보스 아트 문서 head fac6d0a62b8f734cdb92f4bb8c459ca212a3918b의 세 CI 모두 success 확인. 페이즈 기획 변경은 최신 head 검증 필요.
- 페이즈 설계 head 9706ef4cca2b51a7f780397cf5ec1097ecc72b2a는 이전 상태 조회에서 세 CI 모두 success. 이번 상세 기획 업데이트 이후 최신 head 재검증 필요.
- 장비/레벨링/수집·콘텐츠/제품 UX/기술 QA 5종 상세 문서 추가. 구현은 미착수.
- v2.0 head 0c980002442bd2cf6d781e64923a4c6ed78c7c0d의 3개 CI 모두 성공 확인. 자동사냥/수익화/일정 문서 신규 head는 재검증 필요.
- 기존 CI는 headless import/전투 테스트/main scene smoke만 확인. APK 산출물, 설치 및 실기기 검증 없음.
- 사용자 선택 A안 확정. 기획/아트/작업 지시서 작성. 이전 대화의 디자인 합본 이미지는 저장소에 아직 없음.
- 다음 최우선: OH-002 실기기 확인, ART-00/01 캐릭터 마스터/스프라이트, OH-003 잔여 계약 및 EQ-02/AF-01/02/OH-006 확장. OH-001 완료. ART-00 병행 가능, 마스터 자체 검수 후 승인 대기 없이 진행. 다른 프로젝트/배포/라이브 광고는 범위 밖.

## 2. 단계 및 작업 상태
상태: VERIFYING=구현 Push 후 CI/산출물 확인 대기, DONE=해당 범위 증거 있음, PENDING=미착수/미완료, BLOCKED=명시한 의존/승인 대기. 문서 작성은 코드 구현과 별개.
| ID | 단계/작업 | 선행 | 상태 |
|---|---|---|---|
| OH-000 | 독립 Godot 프로토타입/기본 smoke | 없음 | DONE (기존 head CI) |
| OH-001 | Android debug APK export/CI | 000 | DONE (e808df9, run 49116559105, verified artifact) |
| OH-002 | 실기기 첫 플레이/레이아웃/성능 | 001 | PENDING |
| OH-003 | 로직/데이터/저장 분리 및 안정화 | 000 | IN_PROGRESS (save/XP verified; weapon inventory smoke passed; general claim/event contracts remain) |
| ART-00 | A안 기준 원화/턴어라운드 승인 | A안 선택 | PENDING |
| ART-01 | 기본 3모션/자동 검증 | ART-00 승인 | PENDING |
| OH-004 | SpriteFrames 기반 실제 전투 렌더링 | ART-01,003 | PENDING |
| ART-02 | 전직/각성/추가 모션 | ART-00 승인 | PENDING |
| ART-03 | 일반 적3/보스1 | ART-00 스타일 | PENDING |
| BOSS-ART-01 | 슬라임 킹 마스터/표정/비례 | ART-00 | PENDING |
| BOSS-ART-02 | 슬라임 킹 기본 18프레임 | BOSS-ART-01 승인 | PENDING |
| BOSS-ART-03 | 슬라임 킹 특수/격파/등장 44프레임 | BOSS-ART-02 | PENDING |
| BOSS-ART-04 | 챕터 2~10 보스 순차 제작 | BOSS-ART-03,OH-010 | PENDING |
| ART-04 | 배경/VFX/UI/사운드 초기 세트 | ART-00 스타일 | PENDING |
| OH-005 | 각성 연출/상태머신 | 004,ART-02,04 | PENDING |
| OH-006 | 전투 확장/보스/플레이어 HP/스킬4 | 003,004 | PENDING |
| OH-007 | 레벨/전직2/무기/특성2 | 003,ART-02 | PENDING |
| OH-008 | UI/다국어/튜토리얼/접근성 | 004,005,006,007 | PENDING |
| OH-009 | 오프라인 보상/저장 회복 | 003 | PENDING |
| CIN-01 | 시작 라우터/타이틀/저장 분기 | 003 | PENDING |
| CIN-02 | 타이틀 및 인트로 원화 6장 | ART-00 승인 | PENDING |
| CIN-03 | 인트로 플레이어/튜토리얼 연결 | CIN-01,02; UX-02 구현 | PENDING |
| CIN-04 | 각성/보스/전직 컷인 | OH-005~007,ART-02~04 | PENDING |
| OH-010 | 첫 완성 APK/플레이테스트 | 002,005~009,CIN-01~04,BOSS-ART-01~03,AF-01~03/05,LV-02,QA-02 최종 | PENDING |
| OH-011 | 피규어 군단/도감 | 010 | PENDING |
| OH-012 | 덕후방/가구 | 011 | PENDING |
| OH-013 | 던전/미션/돌발 이벤트 | 010 | PENDING |
| OH-014 | 챕터/전직/특성 확장/환생 | 011~013 | PENDING |
| OH-015 | 수익화 어댑터/테스트 광고 | 010,SDK 검증 | PENDING |
| OH-016 | 구매/복원/검증/상품 정책 | 015,별도 승인 | BLOCKED |
| OH-017 | 출시 QA/스토어 자료/실제 배포 | 014~016 또는 범위 재승인 | BLOCKED |
| OH-018 | 하이라이트 공유/계정/랭킹/라이브 | 출시 이후 별도 승인 | PENDING |

## 3. P0 — 설치 가능한 프로토타입
### OH-001 Android debug export (완료)
- 기존 Godot 4.5.1 고정 및 Compatibility 유지. 실제 Godot export 문서/SDK 요구 조건 확인, 버전 맞는 export templates/JDK/SDK 설치. 기존 Factory Android registry는 Godot을 지원하지 않으므로 먼저 별도 debug workflow로 격리. 기존 required gate나 릴리스 워크플로 변경 금지.
- 파일: prototypes/otaku-hero/export_presets.cfg, .github/workflows/otaku-hero-prototype.yml 또는 독립 개발 APK workflow, README. Android 패키지 ID 제안 com.factory.otakuhero, 기존 충돌 확인, portrait, 테스트용 versionName 0.1.0 / versionCode1. arm64-v8a 우선 및 필요시 armeabi-v7a. min/target SDK는 현재 지원/스토어 요구 확인 후 결정. 서명 키/secret 커밋 금지.
- PR 빌드에는 비밀정보 없이 디버그 APK만 생성. Godot headless import → smoke → main scene → export-debug → APK 존재/크기/package/manifest/signature 검사 → CI artifact upload. 동일 SDK/템플릿 버전 고정. 실패 시 첫 원인 로그 기록.
- 검증 명령 예: godot --headless --path prototypes/otaku-hero --editor --import; godot --headless --path prototypes/otaku-hero --script res://tests/smoke.gd; godot --headless --path prototypes/otaku-hero --export-debug Android build/otaku-hero-debug.apk. 실제 preset 이름과 폴더 존재 확인. apk 검증은 apksigner/aapt(사용 가능한 SDK 도구). 에러 로그 grep + exit status 보존(set -o pipefail).
- DoD: 정확한 head의 Godot/Factory CI 통과, APK artifact 존재 및 설치용 링크 확인, debug 서명/만료일/해시·패키지 ID 기록. 설치/실기기 확인 전에는 구분 보고. 사용자 설치 후 피드백 기록. main은 중앙 규칙 충족 전 병합 금지.
### OH-002 실기기
720x1280 및 360x640/긴 화면/태블릿 크기 테스트, 세이프 영역/내비게이션 바, 버튼 터치, 스테이지5 보스/재도전, 각성, 앱 백그라운드·재실행/저장, 저사양 모드. Android 설치·기기 모델/OS/FPS/메모리/스크린샷 1~2개 기록. 사용자가 실기기 확인하는 경우 실제 확인 결과만 반영. APK 미확보 시 BLOCKED.

## 4. P1 — 엔진 정비와 A안 그래픽
### OH-003 데이터 및 로직
- scripts/core, battle, growth, save, platform; scenes/battle, ui; data, locales, tests 분리. 기존 main.gd UI 및 Arena 시각 코드는 점진 이전, 한 PR에서 불필요한 대규모 리팩터 금지.
- BattleModel(RefCounted) API tick(delta), attack/skill/awaken, upgrade, retry, snapshot/restore. UI는 signal 또는 typed event를 소비. 모델에서 Node, tween, SFX 의존 제거. 이벤트에 unique id/type/source/target/damage/tick. 보상 1회, 일관된 timeout/kill 순서. 렌더와 모델 틱 분리.
- data/balance.json, monsters.json, stages.json, skills.json 도입. schemaVersion, ID/타입/수치 범위/참조 검사; 오류 시 개발 테스트 fail, 사용자 저장 손상 시 기본값/백업 정책. 현재 숫자를 golden test로 유지 후 밸런싱.
- SaveService: 버전1 읽기→새 버전, 타입 검증, 상한/하한, 임시 파일 기록/백업/원자적 교체, background/exit/주기 저장. 중간 상태 복원 정책 문서화. 테스트: 잘못된 JSON/누락/미래 버전/음수/초대형/저장 실패, 기존 세이브 보존.
- DoD: 기존 30 stage 회귀 테스트 + seeded simulation + malformed data tests, 현재 UI 플레이 회귀, no duplicate rewards. 20분 simulation에서 수치 음수/NaN/무한루프 없음.
### ART-00 ~ ART-04
세부 규격은 ART GUIDE가 권위 문서. 산출물/검수:
- ART-00: A안 정면, 우측 3/4, 측면, 후면 마스터; 기본 표정/팔레트/pivot 참조. 사용자 선택 A안과 얼굴·통통한 체형·안경·남색 츄리닝·가방 일치. 원화 자체 품질 검수 전 양산 금지. 합본 원본 또는 A 패널을 사용자가 제공하거나 실제 등록 가능하면 경로/출처 기록. 승인 원본을 재생성본으로 몰래 교체 금지.
- ART-01: otaku_base idle6, attack8, hit4; 투명 RGBA/256 셀, 피벗 통일. Python 검사 스크립트와 manifest, Godot 적용 및 실제 화면 확인. 기본 모션이 부자연스러우면 추가 모션 보류.
- ART-02: walk/victory/defeat/gag_glasses, cosplay_hero, awaken_black_dragon start/idle/attack/end, 컷인. 전직/각성 동일 인물 비교; 변신 종료 복귀 확인.
- ART-03: slime/box_mimic/dust_monster/giant_slime; idle/attack/hit/death, 보스 예고/등장. 최소 고유 개그 각 1개. 보스는 BOSS ART GUIDE 및 BOSS-ART-01~04 순서로 제작. ART-03의 보스 범위는 BOSS-ART-01~03으로 완료 판정하며 중복 작업 금지. BOSS-ART-04는 OH-014 범위. 합본 콘셉트 원본은 아직 저장소에 없고 개별 에셋은 미제작.
- ART-04: 숲 4레이어, 각성 배경, slash/impact/critical/delivery_box/black_dragon/aura, UI 아이콘, 코믹 BGM/각성 BGM 및 주요 SFX. 에셋 라이선스 기록. 원화/프레임/배경을 한 번에 생성해서 품질 떨어뜨리지 않음.
- DoD: 자동 이미지 검증 + Godot import/실기기 가독성 + 승인 원화 일관성. 미승인 소재 staging. 이미지는 커밋이 실제 성공했는지 확인.
### OH-004 실제 렌더
- Arena.draw 임시 캐릭터를 CharacterView/EnemyView, SpriteFrames/AnimationPlayer, 패럴랙스 배경, EffectPool/AudioBus로 단계적 교체. 타격 이벤트-attack frame 동기화, 프레임 누락 시 명시 placeholder. 공격 속도 상한에서 시각 모션 생략/압축 가능, 실제 피해 이벤트 무손실.
- 데미지 숫자/파티클 객체 재사용, max count 설정, 보스/각성 배경 경계 없이 전환. 렌더 프레임과 combat state 분리.
- DoD: idle/attack/hit 3모션, 적 1종 이상, 숫자/넉백, 화면비 회귀, 실제 캐릭터 화면 확인, 20분 메모리/프레임 점검.

## 5. P2 — 첫 완성 게임 루프
### OH-005 각성
상태 NORMAL/READY/TRANSFORM/AWAKENED/RETURN. 게이지 충전/소모와 전투 배율은 모델, 컷인/오라/BGM은 표현. 게이지100 조건, 8초 x4 기본, 자동/수동 옵션, 중복 금지, 종료 후 이전 전직/코스튬 복원. 화면 흔들림/플래시/진동 설정 준수, 연출 스킵과 앱 중단 처리. 테스트: 경계99/100, 중복/동시 스킬, 타이머 종료, 보스 전환/백그라운드. DoD: 사용자에게 3분 안에 시그니처 경험, 실제 모션/각성 복귀 확인.
### OH-006 전투 확장
BATTLE DESIGN의 몬스터 역할, 이동 연출, 30초 보스/패턴 예고, 슬라임 킹 3페이즈(60/30%)/분열/폭주/찍기 및 가드 규격을 구현한다. 자동 성장으로도 통과 가능, 수동 대응은 이점. 초기 적3/보스1, 30단계 유지. 플레이어 HP/방어/적 공격 추가, 죽음/타임아웃→안전 파밍; 최고 도달/현재 구간 분리. 분열 보스는 명확한 예고, 패턴 쿨타임. 스킬4(택배/흑염룡/응원봉/이불킥), 타겟/계수/쿨타임 data. 데미지 숫자/치명/콤보/효과음. DoD: 자동 성장으로 클리어 가능, 수동은 이점, 보스 30초 동시 경계/다중 처치/파밍 보상 테스트. 무한 파밍/이벤트 중복 지급 없음.
### OH-007 성장
BATTLE DESIGN의 캐릭터 XP/골드 강화/스테이지 3축 분리, 초기 XP 공식, 단계별 시뮬레이션을 적용한다. 경험치/Lv/전직 조건, 첫 전직 Lv30 목표(시뮬레이션 조정), 무기 최소10 후보, equip/upgrade/보유 효과, 중2병/아이돌 특성2, 성장 1/10/MAX 구매. 골드/포인트 트랜잭션 atomic, 잔고 음수 불가. 기존 15킬 전직 사용자 마이그레이션 규칙 명시. 데이터 아이템 ID/전직/스킬 참조 검사. DoD: 첫 강화 1분, 첫 전직 10분 내 목표 검증, 실제 코스프레 외형 적용, 저장 복원, 구매 일괄 계산과 단일 반복 일치.
### OH-008 UX/i18n
메인 전투+성장, 덕질/피규어/덕후방/상점 탭(미해금 상태), 장비/설정 별도 화면. 한국어 기본, en/ja locale keys와 fallback. 폰트 라이선스 및 glyph 확인. 안전 영역·가로/세로 비율, 48dp, 터치 피드백. 튜토리얼 첫 공격→강화→스킬→각성→보스→전직, 스킵/재보기/완료 저장. 설정 BGM/SFX/진동/이펙트/화면 흔들림. DoD: 한국어 누락/잘림 없음, 영어/일본어 smoke, 버튼 의미 명확, 모델 진행 정책 일관, 백버튼 처리.
### OH-009 오프라인
마지막 안전 구간과 수익률 저장, max8h, 음수/미래/시간 조작 대응, 오프라인 중 보스/각성/유료재화 없음. 보상 계산과 claim ID/잔고 저장 원자적. 팝업에서 수령/나중에 정책, 재실행 중복 금지. 광고는 아직 없음. 테스트 0초/1분/8h/초과/시간 역행/강제종료/두 번 수령/저장 실패. DoD: 보상 예상값 일치, 복귀 중 전투 중복 계산 없음.
### CIN-01~04 시작/시네마틱 구현
CINEMATIC GUIDE의 상태 분기 및 6컷 스토리보드, 완료 기준 준수. CIN-01 라우터/타이틀; CIN-02 승인 A안 원화; CIN-03 스킵/다시 보기/저장/튜토리얼; CIN-04 각성·전직·보스 연출. 실제 보상 중복 금지, 타이머 정책 검증. OH-001 임시 APK에 필수 아님, OH-010 첫 완성 APK에는 필수.
### OH-010 첫 완성 APK
빌드+설치 검증, 20분 연속 전투, 저사양30fps/중급60fps 목표, 메모리 및 thermal 관찰, 0~30분 목표 UX 기록. 사용자 실플레이 피드백, 개그/성장/각성 체감 평가. 첫 APK는 001의 임시 그래픽 빌드와 구분. 콘텐츠 부족은 명시; 무조건 30단계/기본 루프/실제 A안/각성/저장 우선.

## 6. P3 — 수집 및 라이브 확장
### OH-011 피규어
피규어 inventory/level/slots3, 고유 공격·버프, 편성 시 모델 경계 반영, 조각/중복 합성, 보유 효과, 도감 최초 보상. 초기 3~5종 후 20종. 점프업 캐릭터 재사용은 라이선스/규격 확인. DoD: 중복 슬롯/미소유 장착/소비 초과 방지, 시너지 상한, 도감 1회, 전투 동료 구분.
### OH-012 덕후방
원룸 그리드 또는 고정 슬롯, 획득/배치/회수/배치 저장, 효과 미리보기. 컴퓨터·침대·진열장·게임기 우선, 가구 버프 상한. 방 전환 중 전투 지속. DoD: 중복 배치/없는 아이템/좌표 충돌 검사, 버프 저장 복구, 메인 성능 영향 확인.
### OH-013 콘텐츠
골드/피규어/각성 던전/일일 보스, 흑역사 업적, 일일/주간 미션, 돌발 이벤트(택배/최애/품절 초기). 쿨타임/단일 이벤트, 튜토리얼·보스·각성 충돌 방지, 시각/사운드. DoD: 보상 중복/시간 역행/클리어 조건, 유료 강제 없음.
### OH-014 확장
10챕터/1000스테이지, 적30/보스10, 전직6/각성6/특성6/스킬30/장비100/피규어20/방3/던전4는 목표. 리소스·테스트에 따라 단계 조정. 수치 커브/재화 source-sink/BigNumber 및 1/7/30일 simulation. 환생 보존/초기화 항목, 미리보기/확인/atomic. DoD: 진행 불가 구간/수치 overflow/무한 버프 없음, 보스 기믹과 개그 차별화, 새 콘텐츠 데이터 추가로 동작.

## 7. P4 — 수익화 및 출시 (별도 승인 게이트)
OH-015: AdService 인터페이스, fake adapter, test SDK 호환성, rewarded only, 동의/오류/취소/네트워크 없음/중복 콜백. 기본 보상은 항상 유지, 광고 후 추가 1회. 강제 전면 광고 금지. 라이브 광고 ID/비용/운영 데이터 금지(승인 전).
OH-016: BillingService, 직접 구매 코스튬/각성 스킨/광고 보상권 우선, 가격 조회/취소/복원/환불/중복 영수증/오프라인 복구. 검증 신뢰 경계와 서버 필요성 평가, 소비성 구매는 안전한 검증 미확보 시 제외. 출시 지역별 확률형/동의/개인정보/스토어 최신 규정 확인. 실결제/상품 등록/유료 서버 별도 승인.
OH-017: Android AAB/서명/스토어 정보/아이콘/스크린샷/개인정보·등급·라이선스, 국가/언어별 검수. 현재 정책과 SDK 요구 확인. 비밀정보 외부 관리. 개발 빌드와 배포 구분. 실기기·결제·개인정보·접근성·성능/장기 밸런스 통과 및 소유자 승인 후 실제 배포.
OH-018: 각성/보스/전직 9:16 하이라이트 공유(사용자 트리거, 개인정보 제외, 라이선스 음악), 계정/클라우드 저장/랭킹/길드/시즌은 비용·보안 설계 및 승인 후. 로컬 세이브를 서버 신뢰 자료로 간주하지 않는다.

## 8. 테스트 매트릭스/공통 Definition of Done
| 항목 | 필수 테스트 |
|---|---|
| 전투 | 공격 간격/피해/치명/처치·보상 1회/보스 타임아웃 및 재도전/스테이지 종료/페이즈 경계 및 다중 임계점·보상 1회 |
| 각성 | 게이지/중복/지속/배율/복귀/일시정지/다중 스킬 |
| 경제 | 잔고/상한/일괄 강화/합성/중복 보상/큰 수치 |
| 저장 | 이전 버전/손상/백업/재실행/시간 경계/오프라인 1회 |
| 그래픽 | manifest, RGBA/셀/pivot/bbox, 모션/실제 화면/승인 일관성 |
| UI | 터치/세이프 영역/폰트/로케일/뒤로가기/스킵/설정 |
| 성능 | 20분 실기기, 과도한 노드/텍스처/오디오/메모리 증가 없음 |
| 보안 | 무단 네트워크/권한/키 없음, 라이선스 및 SDK 검증, 지급 중복 방지 |
| CI | 정확한 head, Godot headless import + tests + runtime smoke, Factory required checks, APK 작업은 실제 artifact |
모든 작업은 변경 범위 최소화, 소스 리뷰, 실행한 테스트 명령/결과, 실패/미검증 명시, PR URL/head SHA/Actions/artifact 확인, 문서 갱신까지. CI가 아직 실행 중이면 pending으로 보고. 자동 병합은 중앙 규칙에 따라 승인 요건 및 required checks 충족 때만, draft/미검증 상태 유지. 스토어/실광고/서명은 포함 금지.

## 9. 제안 디렉터리 구조 (점진 전환)
prototypes/otaku-hero/
  project.godot / export_presets.cfg
  scenes/{battle,character,awakening,ui,growth,figure,room,shop}
  scripts/{core,battle,growth,economy,save,platform}
  assets/{characters,monsters,bosses,backgrounds,effects,audio,ui}
  data/{balance,characters,evolutions,skills,monsters,stages,...}.json
  locales/{ko,en,ja}.csv 또는 Godot 호환 단일 translations.csv
  tests/{smoke,combat,save,economy,data}
  tools/validate_sprites.py
  README.md
공통 game-studio-core는 실제 두 게임 이상 재사용 필요성이 확인되면 추출. 기존 Jump Up 기술 스택을 전환하지 않는다.

## 10. 상태 기록 템플릿
- 작업 ID/날짜/브랜치/PR:
- 완료 범위 및 변경 파일:
- 승인/가정:
- 검증 명령 및 결과(로컬/CI/실기기 구분):
- head SHA/Actions/artifact:
- 발견 결함/복구 횟수/남은 위험:
- 상태 및 다음 1개 작업:
상세 이력은 필요 시 docs/otaku-hero/history/YYYY-MM-DD.md에 분리. 마스터 문서는 최신 핵심 상태만 유지한다.

## 11. 상세 하위 작업 지시 (v2.0 통합)
아래 ID는 기존 OH/ART/CIN 작업의 하위 실행 단위다. 부모는 모든 필수 하위 작업 및 기존 DoD를 충족해야 DONE. 같은 기능을 중복 구현하지 않는다. 현 시점 모든 하위 ID는 PENDING, REL-02와 실광고/실결제/서버는 승인 전 BLOCKED. 선택 작업을 제외하려면 범위 변경 근거와 사용자 승인을 기록. 선행은 해당 하위 기능의 완료를 의미하며 부모 전체를 기다릴 필요는 없다. 각 ID별 변경 파일/테스트/증거를 상태 템플릿에 기록. 모듈 경로는 제안이며 현재 코드의 점진 전환을 허용한다.

| 작업 ID / 부모 | 선행 | 구현 지시 및 산출물 | 개별 완료 기준 |
|---|---|---|---|
| QA-01 / OH-003 | OH-000 | tests/model, data validator, fixture, seed runner, Godot CI | 잘못된 데이터/참조 실패, 기존 smoke 회귀 |
| SAVE-01 / OH-003 | OH-000 | scripts/save: v1 migration, backup/tmp/restore, transactional claim API | 손상/미래 버전/강제 종료/저장 실패 보존 |
| LV-01 / OH-007 | OH-003 | progression.json, XP/레벨/전직/포인트/해금 모델 | XP 이월, 해금 1회, v1 migration, Lv30 외형 연결 |
| EQ-01 / OH-007 | OH-003 | equipment/loot tables, 인벤토리, 무기10, 슬롯/첫 보상 | 미소유/슬롯/드롭/저장/최초 보상 테스트 |
| EQ-02 / OH-006 | OH-003,EQ-01 | DEF/HP/가드/보호막, 2세트 데이터, 가드 UI | 피해 순서/상한/가드 성공/실패/세트/자동 통과 |
| SK-01 / OH-006,007 | OH-003,LV-01 | skills/traits 데이터, 슬롯4, 스킬4, 특성2, 포인트/자동 | 쿨타임/대상/중복/포인트/세이브, 기존 택배 스킬 회귀 |
| EQ-03 / OH-007 | EQ-01 | 강화/합성/잠금/분해/추천/도감, 장비 비교 화면 | 원자 소비, 용량 초과, 장착/잠금 보호, 결과 미리보기 |
| EQ-ART-01 / ART-04 | ART-00,EQ-01 정의 | 무기10 아이콘/필수 장착 외형, 기본 방어구 2세트 | 승인 A안 유지, pivot/레이어, Godot 적용 |
| LV-02 / OH-010 | LV-01,EQ-01~03,SK-01,OH-005,006,009 | 실제 모델 headless 30분/1h simulation, seed 정책/CSV | 각성/전직 목표와 p10/50/90, 정체 원인, 밸런스 조정 |
| UX-01 / OH-008,CIN-01 | OH-003 | 라우팅/설정/메인/성장 화면, safe area/back | 중복 화면/구독 없음, 메인 전투 지속, 실제 화면비 |
| UX-02 / OH-008 | UX-01,LV-01,EQ-01,SK-01 | 튜토리얼/해금/ko,en,ja/접근성, 폰트 | 스킵/재접속/번역 누락/가드 선해금/터치 |
| AUD-01 / ART-04 | ART-00 | AudioBus, 전투/각성 BGM, 기본 타격/강화/경고 SFX | 음소거/동시 재생/복귀/출처 |
| AUD-02 / CIN-04,OH-010 | AUD-01,CIN-02 | 타이틀/인트로/보스/방 BGM(방은 후속), 전직/각성 SFX/진동 | 라이선스 및 설정, 전환/스킵/pause/저사양 |
| QA-02 / OH-002,010 | OH-001 (초기), R1 통합 기능 완료 (최종, OH-010 DONE 전) | 단말/OS/화면비별 smoke, 20분 성능/복귀/오프라인 | 실제 FPS/메모리/결함 및 APK 설치 기록 |
| FG-01 / OH-011 | OH-010 | 피규어 3~5종, 슬롯3/조각/도감/전투 동료 | 중복 장착/보상/소환 cap/저장/개그 |
| ROOM-01 / OH-012 | FG-01 | 방 고정 슬롯6, 가구/효과/저장/UI | 배치 충돌/취소/효과 상한/전투 계속 |
| DUN-01 / OH-013 | OH-010 | 골드 던전/attempt ID/티켓/결과 | 실패/강제종료/일자 경계/일반전 복귀 |
| MIS-01 / OH-013 | OH-010 | 미션/업적/claimLedger/일일·주간 | 시간 역행/중복 수령/미해금 목표 배제 |
| EVT-01 / OH-013 | OH-010 | 택배/컴백/품절 이벤트, cooldown/경고 | 보스/튜토리얼 충돌, 단일 이벤트/지급 |
| UX-03 / OH-011~015 | FG-01,ROOM-01,DUN-01,MIS-01 | 피규어/방/던전/도감/게임재화 상점 화면 | 빈/잠금/오류/부족/성공 상태, back/locale |
| EQ-04 / OH-014 | EQ-03,EQ-ART-01,LV-02 | 6계열/8등급/장비100 목표/세트/보스 무기 | 계열별 균형, 확정 첫 보상, 아트/레이어 |
| SK-02 / OH-014 | SK-01,LV-02 | 6계열/각성6/스킬30 후보, 각성 강화 | 무한 각성/연쇄 방지, DPS/효율 검증 |
| FG-02 / OH-014 | FG-01 | 피규어20 및 도감/시너지 | 각 고유 모션/권리/수급 |
| ROOM-02 / OH-014 | ROOM-01 | 3테마/추가 가구, 배치 그리드 | 범위/충돌/저장/버프 |
| DUN-02 / OH-014 | DUN-01,MIS-01 | 던전4/탑, mode state/보상 | 독립 진행/최초 보상/일자 |
| EVT-02 / OH-014 | EVT-01 | 나머지 이벤트, 로케일/VFX | 충돌/중첩/알림/설정 |
| LV-03 / OH-014 | LV-02,EQ-04,SK-02 | 장기 BigNumber/환생/초월/1·7·30·90일 시뮬레이션 | 초기화/보존/claim, 장기 경제/오버플로 |
| MON-01 / OH-015 | R1 fake, R2 test SDK | 게임재화 상점, fake AdService, 테스트 SDK/동의/보상 | 기본 보상 유지, 취소/중복/오프라인, 강제 광고 없음 |
| MON-02 / OH-016 | R1 fake, R2 테스트 환경 승인 | BillingService/상품/복원/환불/검증 | test 구매·복원·중복·취소, 검증 없는 소비성 제외 |
| QA-03 / OH-017 | R2,LV-03,해당 MON | 장기 회귀/성능/보안/권리/접근성/개인정보 | 차단·중대 결함0 목표, 잔여 위험 기록 |
| REL-01 / OH-017 | QA-03 | 아이콘/실제 스크린샷/카피/릴리스 후보 및 정책 확인 | 승인 범위·권리·locale·artifact·롤백 계획 |
| REL-02 / OH-017 | REL-01,사용자 승인 | 서명/AAB/스토어 게시(별도 승인) | 정확한 서명/버전/스토어 확인 |
| LIVE-01 / OH-018 | R3,별도 승인 | 9:16 하이라이트 공유/사용자 트리거 | 개인정보·음원/용량/실패/실기기 |
| LIVE-02 / OH-018 | 별도 서버·비용 승인 | 계정/클라우드/랭킹/시즌 설계 및 검증 | 인증/권한/복구/비용/삭제/서버 검증 |
OH-001 완료. OH-002와 OH-003 기반 작업을 다음으로 진행한다. QA-02 초기 실행과 ART-00/003은 이후 병렬 가능. 실제 에셋 승인과 실기기 결과 없이는 R1 완료 불가. 장기 기능 미구현 상태에서 출시 수량 목표를 달성했다고 보고하지 않는다.

## 12. 기획 범위 추적 및 문서 우선순위
| 기능 범위 | 세부 설계 권위 문서 | 구현 ID |
|---|---|---|
| 제품/세계관/출시 목표 | GDD | OH-010,014,017 |
| 주인공/일반 적/배경/이펙트 | ART GUIDE | ART-00~04,EQ-ART-01 |
| 보스 외형/개그/프레임 | BOSS ART GUIDE | BOSS-ART-01~04 |
| 전투/몬스터/보스 페이즈 | BATTLE DESIGN | OH-003~006 |
| 시작/컷인/전직 연출 | CINEMATIC GUIDE | CIN-01~04 |
| 무기/방어/강화/드롭 | EQUIPMENT DESIGN | EQ-01~04 |
| XP/경제/환생/시뮬레이션 | LEVELING DESIGN | LV-01~03 |
| 스킬/특성/각성/피규어/방/던전/미션/이벤트 | CONTENT DESIGN | SK,FG,ROOM,DUN,MIS,EVT |
| UI/다국어/오디오/상점/브랜드 | PRODUCT UX DESIGN | UX,AUD,MON,LIVE-01 |
| 엔진/저장/QA/보안/릴리스 | TECH QA DESIGN | SAVE,QA,REL,LIVE-02,OH-001 |
| 자동사냥/절전/오프라인 | AUTO FARM DESIGN | AF-01~05 |
| 광고/인앱결제 | MONETIZATION DESIGN/WORK ORDER | AD-01~04,IAP-01~05,REV-01~02 |
| 일정/개발순서/게이트 | DEVELOPMENT PLAN | R0~R4,전체 ID |
세부 문서가 GDD의 일반 설명보다 구체적일 때 해당 영역 세부 문서를 따른다. 충돌 시 사용자 확정 A안/강제광고 금지/중앙 보호 규칙 최우선. 장비100종은 기존 출시 목표, 200종은 확대 후보. 첫 완성 APK에는 실제 A안, 슬라임 킹 3페이즈, 30 stage, 무기10 및 기본 방어/가드, 스킬4/특성2, 전직2, 인트로/타이틀/저장/오프라인, 초반 시뮬레이션을 포함. 피규어/방/던전 등 R2 기능은 구현 전 안내 숨김. 첫 APK와 첫 완성 APK와 정식 출시를 구분한다.


## 13. 실행 일정
[DEVELOPMENT PLAN](OTAKU-HERO-DEVELOPMENT-PLAN.md)의 주차별 일정 및 15단계 우선 큐 적용. 집중 개발 기준 2026-12-14 시작, R0 1일/R1 2주/R3 4~6주 도전 목표(실제 검증/작업량에 따라 연장). 실제 일정은 단말 검증/아트 자체 검수/공수에 따라 재산정. 다음 작업은 OH-002, ART-00/01, EQ-02/AF-01/02 잔여 및 OH-003 잔여 계약. 실제 배포는 별도 승인.


## 14. OH-001 구현 기록 (2026-12-13)
- export_presets.cfg 추가, Godot 4.5.1 prebuilt debug export, Java 17 / Android 35 / build-tools 35.0.0, arm64, com.factory.otakuhero, 0.1.0. 기존 독립 workflow에 export, apksigner/aapt 및 체크섬, 14일 artifact 추가. 실제 서명 키/라이브 광고/결제 없음.
- CI 임시 디버그 키는 빌드마다 달라 기존 APK 덮어쓰기 설치가 실패할 수 있음; 삭제 시 로컬 저장 손실 주의. 지속 테스트 서명은 별도 안전한 개발 키 관리 설계 필요.
- 순차 자체 검토(실제 subagent 미사용), 로컬 Android SDK/Godot 실행 검증 없음. 최신 CI 및 APK artifact 확인 후 OH-001 DONE 판정, 실기기 OH-002는 별개. 이전 계획 head 5bab8c1과 최신 code head를 혼동하지 않음.


### OH-001 검증 완료 증거 (2026-12-13)
- Head e808df91a566d86bb0726c935f3462620248af24: registry, Godot prototype checks, Factory merge gate 모두 success. SDK 설치, import, battle smoke, main scene, APK export/signature/package/ABI/permissions/checksum 및 artifact upload 통과.
- [Actions run 49116559105](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49116559105), [artifact 16677361978](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49116559105/artifacts/16677361978), ZIP 27,653,958 bytes, 보관 2026-12-27 22:40 KST까지. 실제 설치/플레이 OH-002 미검증. 임시 SVG 아이콘은 출시용 원화 아님.
- 수정 3회: sdkmanager 경로/bootstrap, ETC2/ASTC import, 임시 프로젝트 icon 등록. 검증 기준 완화 없음. 이후 문서 변경 head의 CI 결과는 별도.


### OH-003 / SAVE-01 / QA-01 기반 구현 (2026-12-13)
- 1183fe527d4f1d827cb008a66143422ffc696edd: balance.gd로 기존 P1 공식/상한 분리, save_service.gd의 v2 envelope/v1 호환, 임시 파일 검증/교체/이전 정상본 백업/손상 복구/미래 버전 보호, UI 저장 실패 안내 및 앱 pause 시 모델 정지. smoke.gd에 정상/비정상 저장 회귀 추가. 기존 APK workflow 사용. 현재 코드 CI 확인 대기.
- 외부 JSON 콘텐츠 schema/참조 검증, 범용 보상 claim transaction, 손상 초기화 UX 및 실제 기기 파일 교체/앱 복귀 검증은 아직 미완료. 손상/미래 저장은 원본 보존 및 쓰기 차단. OH-003 전체 DONE 아님. OH-002 실기기 확인 별개. 기존 임시 디버그 서명키 차이로 업데이트 설치 제한 가능.


### 2026-12-13 저장/레벨/장비 1차 구현
- SAVE-01: 822bf0f 저장 테스트 실패(JSON 숫자 타입 비교) → 943029e 정규화 수정 및 Godot smoke/Android export 성공. 499768b에서 저장·경험치·전직 테스트 재검증, run 49117260901 APK artifact 16676979145 확인. 강제종료 실제 기기 및 범용 트랜잭션은 잔여. 전체 SAVE-01 완료 처리하지 않음.
- LV-01: data/progression.json, progression.gd, stage kill XP, 잔여 XP 이월, Lv30/100 명칭 전직, XP UI, Lv100 프로토타입 cap, 기존 세이브 total_kills×4 추정 이관. head 499768b APK 성공. 포인트/기본 스탯/콘텐츠 해금 및 실제 전직 외형 미완료.
- EQ-01: 56188d9, data/weapons.json 10종 및 6계열 프로필, equipment.gd 개별 instance/용량/유효성/선택/ATK 보너스, 최초 클리어 보상 1회 및 기존 stage 이관, 세이브 정규화, 자동 테스트. run 49117586934의 Godot smoke 성공, Android export 확인 대기. 일반 확률 드롭/방어 슬롯/장비별 공격 방식/잠금 UI/강화/실제 아트는 미구현. EQ-01 전체 완료 아님.
- OH-002 실제 기기 검증과 ART-00/01은 여전히 미완료. 중간 승인 없이 자체 검수하고 기존 보호 규칙 준수. 위 코드는 모두 Jump Up과 격리.


### 2026-12-14 방어/자동사냥/페이즈 전투 1차 구현
- Head 7ccbcff67dd122df02efb4f0ef57f71dc11b4488: data/armor.json, defense.gd, player HP/DEF, 카드보드·덕질 입문 2세트 통째 장착(개별 슬롯·부분 세트 미구현), 수동 가드 70%/자동 40% 경감, 6초 쿨다운, 보호막, 적 공격, 패배 시 안전 일반 stage 이동. 방어 K=100+10*stage 초기 가설, 전투별 HP 회복 정책 임시. 개별 장비·회피/흡혈/반격/다양한 방어 효과는 잔여.
- AF-01/02 일부: 자동 돌파/선택 일반 stage 반복, 성장 10% 및 60초 이후 자동 재도전 옵션, 자동 스킬/각성/가드 토글, 설정 저장 및 레거시 호환. 현재 스킬 1종, 효율/절전/오프라인/자동 성장 미구현. 자동 스킬/각성/재도전 기본 OFF, 자동 가드 ON. 반복 사냥과 패배 후 재진입의 세부 정책은 추가 검수 필요.
- OH-006 일부: stage30 슬라임 킹 HP60/30% 3페이즈, phase2 미니 슬라임 2개(별도 HP, 타격 대상, 추가 보상 없음), phase3 공격 주기/특수 공격 변경, 경고/가드, HP 리필 없음, 폭발적 피해의 phase skip, 격파 cleanup. 그래픽은 임시 도형이며 실제 스프라이트/사운드/4스킬/독립 미니언 공격 패턴은 잔여.
- CI run 49129987931에서 battle/save/progression/equipment/defense/farm/phase 회귀 테스트 통과, APK 검증 진행 중. 이전 APK 56188d9 run 49117586934 artifact 16676904931 성공 확인. OH-002 단말 확인 미완료. EQ-02/AF-01/AF-02/OH-006 전체 DONE 아님. Jump Up 무변경.


### 2026-12-14 ART-01 / OH-004 그래픽 1차 구현
- A안 문서 기반 자체 벡터 아틀라스: 기본/코스프레/흑염룡 3외형 × 대기6/공격8/피격4=54프레임, 슬라임/박스 미믹/먼지/슬라임 킹 P1~P3 각6=36프레임, 숲 배경. 실제 이전 생성 A안 원본은 저장소에 없으며 최종 PNG 마스터 및 확정 일러스트 아님. Lv100 중2병 검사 별도 그래픽 미구현(코스프레 임시 공유). data/art_manifest.json 참조.
- arena.gd: SpriteFrames/AtlasTexture, 발점(128,220), 모델 hit/hurt 이벤트, 공격 접촉 프레임 및 기본 타격 예측, 피격/각성/가드 표시, 적/보스 페이즈/미니언, 배경 비율 유지. 전투 결과는 기존 모델이 계산. 몬스터 별 공격/죽음 모션, 마스터 턴어라운드, 전직2 외형, 파라랙스, 완성 아트·실기기 시각 QA는 미완료.
- 코드 5aa270f에서 프레임45/46 셀 경계 검사 실패 → cd5743e9627513ee1186951330db843cece1c4cf 각성 마검 길이 수정. run 49130590767의 전투/아트 프레임 수·크기·알파 경계 회귀 테스트 통과. Android export는 기록 시점 실행 중. 전체 ART-00/01/02/03/04 및 OH-004 완료 아님. 기존 7ccbcff APK run 49129987931 artifact 16682832162 성공 확인. 다음: 실제 고품질 마스터 및 모션, 무기별 외형, 스킬4종, 오프라인 보상/저장. Jump Up 무변경.


### 2026-12-14 SK-01 / EQ-ART-01 / EQ-04 일부 구현
- data/skills.json, skill_book.gd: 택배 폭격(6s/Lv1), 흑염룡(12s/Lv10), 응원봉 연타(8s/Lv5), 이불킥(9s/Lv15). 고정 4슬롯, 독립 쿨타임, 전역 자동 및 슬롯별 토글, 저장 호환, 잠금/무효 슬롯 검사. 연타는 새 적에게 넘어가지 않고 광역은 기존 미니언/보스에만 적용. 스킬 포인트/강화/특성2계열/슬롯 재배치는 미구현.
- weapon_atlas.svg 10종, 기존 54프레임에 구워진 무기를 분리, 손 위치·팔 회전과 함께 표시. 계열별 기본 공격 피해/간격과 색/광역 링/빔 등 임시 FX 적용. 전용 모션은 공유 스윙 기반, 별도 프레임/치명/반격 등 계열 고유 효과 및 최종 아트 미완료. data/art_manifest.json에 규격 기록. 기존 무기 카탈로그 그대로 사용.
- a19c775 run 49131493440의 Godot smoke 테스트 성공 확인. 이후 광역 피해를 받은 미니언 2마리의 개별 HP 보존 보강 및 회귀 테스트(9eac87b), manifest 651bb54. 최신 코드/manifest CI 및 APK 확인 대기. 이전 그래픽 APK cd5743e run 49130590767 artifact 16682773634 성공 확인. 단말/화면 레이아웃/밸런스 미검증. SK-01/EQ-ART-01/EQ-04 전체 완료 아님. 다음: OH-009/AF-05 오프라인 보상과 저장 일관성, AF-03 효율·절전, 타이틀/인트로. Jump Up 무변경.


### 2026-12-14 UI 전면 개편 우선 (실기기 피드백)
- 사용자 제공 실제 화면: 9:16 레터박스, 회색 기본 컨트롤, 작은 도형형 캐릭터/배경, 설정과 전투 혼재. 기능 추가보다 상용 게임 UI/아트 개선을 우선. 기존 전투/저장 모델 유지.
- UI-01 1차: ui_skin.gd 및 main.gd 개편, 한국어 주요 HUD, 색상별 HP/XP/망상 게이지, 전투/장비/스킬/설정 4탭, 무기/방어구 및 반복사냥 목록, 슬롯별 자동 스킬/자동 전투 설정. 다른 탭에서도 모델 진행. 화면 expand, Android immersive(시스템 바 숨김), 모바일 safe area 여백 적용, 전투 캐릭터 확대/각성 과도한 암전 완화/가벼운 파티클. 실제 단말 전체화면/한글 폰트/터치/시각 검수 미완료. 기존 SVG 아트는 여전히 임시 그래픽, 최종 고품질 원화/다중 레이어 배경/아이콘/ko-en-ja 로케일은 잔여.
- CI 57107ba0334e65955e8ee68809613eb5e0a9a62d run 49132843306: import, 전투 회귀, 메인 scene, UI smoke(3개 창 크기 요청, 경계/탭/장착/스킬 토글/사냥 연결) 모두 success. Java/Android SDK/export/upload 모두 skipped. 최초 Skin 이름 충돌 수정. headless 테스트는 실제 단말 검증 아님. APK 요청 금지 정책 유지, 새 APK 없음. 다음 최우선: 고품질 원화/스프라이트 및 다층 숲 배경/타격 연출, UI 세부 디자인 및 실제 단말 검증은 사용자 빌드 요청 이후. Jump Up 무변경.


### 2026-12-14 고품질 아트 전환 기반
- 이전 A안 합본 원본을 대화 파일에서 다시 확인(생성 ID dfd3afdf-37d3-4173-8d6a-84efa4b296fd). 친근한 코믹 SD의 둥근 얼굴/더벅머리/안경/츄리닝/미소녀 티셔츠/배/슬리퍼/백팩 디자인 고정. 이전 단순 SVG는 최종 아트가 아님.
- illustrated_art.gd: 외형별 1536x768 RGBA PNG(256 셀, 6열3행, 대기6/공격8/피격4), 프레임 경계 및 발점 검사, 18개 손 위치/각도 JSON 검사, 검증된 외형 단위로 자동 적용. 기존 SVG fallback 유지. PNG 원본은 아직 repo에 등록되지 않았으며 원화/스프라이트 제작 및 실제 에셋 등록/검수 별도.
- forest_far/mid/ground.svg로 3레이어 분리, 제한된 카메라 이동으로 깊이감 부여, 동일 규격 PNG 교체 지원. 현재 숲은 기존 벡터 기반 분리이며 최종 고품질 일러스트 아님. art_manifest.json 8024fbe에 기록.
- 코드 a9b4e6b763f03235e64dbf110544a1832e0ec66c run 49133503859 import/모델/아트 geometry/scene/UI smoke 전부 통과. Java/Android SDK/export/upload skipped. APK 신규 빌드 금지 정책 유지. PNG 원본이 들어오기 전 ART-00/01/04 DONE 처리 금지. 새 이미지 원본은 art/source에 보관 후 정규화/앵커 검증하여 runtime assets에 배치. Jump Up 무변경.


### 2026-12-14 일러스트 기본형 스프라이트 제작 진행
- 기본형 원본 대기 6프레임 및 공격8/피격4 생성, RGBA 256x256 셀/6열3행 1536x768 아틀라스 18프레임으로 정렬. 발점 y220, 셀 경계/최소 높이 로컬 검사 통과. 프레임별 무기 손좌표/각도 JSON 작성(시각 추정이며 실제 무기 겹침 및 단말 검증 필요). 임시 산출물 otaku_hero_base_18_pack.zip은 대화 작업 공간에만 존재하고 GitHub 바이너리 등록은 아직 없음.
- 코스프레/각성 시안 생성 결과에 제목/패널/이펙트가 섞여 있어 런타임 아틀라스로 채택하지 않음. 각각 독립 투명 18프레임 시트 제작 후 정규화 필요. 사용자와 합의한 일괄 ZIP 업로드 원칙 유지(중간 업로드 불필요). ART-01 최종 완료 아님, APK 빌드 금지 유지.

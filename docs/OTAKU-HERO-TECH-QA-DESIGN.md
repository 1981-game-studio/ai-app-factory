# OTAKU HERO — 기술·저장·QA·릴리스 상세 설계 v1.0
2026-12-13 / [GDD](OTAKU-HERO-GDD.md) / [WORK ORDER](OTAKU-HERO-WORK-ORDER.md). 구현 및 출시 준비 기준. 실제 최신 스토어/SDK 규정은 해당 작업 시 공식 출처 검증. 사용자 별도 승인 없이 운영 배포, 실광고, 결제, 유료 서버, 키/보호 설정 변경 금지.

## 1. 아키텍처/런타임
Godot 4.5.1 stable 고정(검증된 기존 CI), GDScript, Compatibility, portrait, offline first. 모듈: AppRouter/Settings/Localization, BattleModel/Encounter/Skill/Awakening/Defense, Growth/Equipment/Inventory/Economy, Figure/Room/Mission/Dungeon/Event, ContentRepository/SaveService, Audio/EffectPool, PlatformAds/Billing/Analytics interfaces. 순수 RefCounted 모델에는 Node/Tween/SDK 의존 금지; UI는 모델 명령과 event stream 소비. Autoload는 세션/라우팅/설정 등 소유권 명시. Event {id,tick,type,source,target,payload}, 전투 결과와 보상은 모델에서 확정. UI/애니메이션 재생 실패로 결과 달라지지 않음.
고정 또는 분할 delta, 초대형 delta 제한, 백그라운드 pause, deterministic RNG seed와 저장 정책. 렌더 프레임 독립, 피해/타이머/페이즈 경계 golden test. data JSON schemaVersion 및 IDs, locale/asset/reward references, 숫자 범위 및 누락 검증, 유효하지 않은 콘텐츠는 CI fail. runtime fallback은 명시 및 안전 상태. BigNumber 도입 전 long curve 금지, 현 int/float 범위 테스트. 모듈 공유 추출은 2개 프로젝트 이상 검증 후. Jump Up/Factory 기존 앱 변경 금지.
## 2. 저장/마이그레이션
user://, schemaVersion, revision, lastSavedUtc, player{level,xp,stats,stage,current/best/safe,prestige}, wallets, inventory/equipment, skills/traits/awakening, figures/rooms, missions/codex/claimLedger, unlock/tutorial/intro, settings, offline snapshot 및 RNG 상태(필요시). 세션 내 임시 HP/타이머/연출은 저장 정책에 따라 안전 파밍/재도전으로 복귀, 일관성 유지. 모든 구매/보상/강화/환생은 validate→apply→persist→publish, 실패 시 이전 상태 복원 및 재시도. tmp→검증→기존 backup→rename, 플랫폼별 원자 교체 확인. 저장 실패 알림, 손상 시 backup, 둘 다 손상 시 사용자 확인 후 새 게임. 미래 버전은 덮어쓰지 않음. migration v1→v2 보존 및 테스트 fixture, 낮은 버전 업그레이드 단방향. pause/exit/5초 autosave 가설, 모든 중요 claim 즉시 저장. 중복 이벤트 ID는 적절한 범위/보존, 무한 ledger 성장 방지하되 중복 방지 기록 삭제 금지. 기기 로컬 파일은 보안 경계 아님. 개인정보/토큰/실제 키 저장 금지.
오프라인: 마지막 안전 stage의 실측/모델 수익률, max8h, 음수·미래→0 및 상한, 소수 잔여 정책, XP/골드 기본, 유료/최초 보상 없음. pending offline claim과 잔고 동일 revision, 앱 강제종료/재진입 중복 방지. 최초 실행/시간 역행/재설치/저장 실패 테스트. 백업/복구·데이터 초기화는 명시 확인, 계정/클라우드 후속 별도 승인.
## 3. 빌드/CI/환경
OH-001: 기존 Godot 버전과 export templates 일치, JDK/Android SDK 공식 요구 확인, 독립 export_presets + debug CI. 패키지 ID com.factory.otakuhero 제안(충돌 검사), versionCode 증가, portrait, arm64, 대상 SDK 실제 요구 검증. PR은 무비밀 debug APK. import/parse, headless smoke, unit/model/data/sprite tests, main scene smoke, export, apksigner/aapt/manifest/package 검증, APK artifact/checksum 및 만료일 기록. CI는 정확한 head SHA와 Factory required checks 확인; 성공하지 않은 merge 금지. 기존 release/보호 규칙 변경 금지. AAB/릴리스 서명은 사용자 별도 승인. iOS는 Mac/Xcode/서명 환경 및 별도 승인 필요, 초기 범위 제외.
## 4. 품질·테스트 매트릭스
| 범위 | 필수 검증 |
|---|---|
| 모델 | 자동 공격, HP/crit/defense, cooldown/phase/timer 동시 경계, 가드, spawn cap, reward once |
| 성장/경제 | XP 이월, 해금, 강화 MAX, 비용/재고, drop 분포, 큰수, 환생 |
| 저장 | v1 fixture, invalid/negative/huge/future, backup, write fail, pause/kill/reopen |
| 콘텐츠 | 참조/locale/assets, figure slots, room collision, dungeon ticket, mission claim, event cooldown |
| 시각 | RGBA/cell/pivot/bbox, 승인 A안/보스, 실제 animation/scale, 저사양 effects |
| UX | first launch/skip/back/restore, 360x640/720x1280/tall/tablet, safe area, ko/en/ja, 터치 |
| 오디오 | mute/volume, 반복/최대 동시, pause/resume, 권리 |
| 광고/구매 | fake adapters, timeout/cancel/no network/consent/duplicate/recovery/refund, live 제외 |
| 성능 | 중급60fps/저사양30fps 목표, 20분 연속 전투, 메모리/열/배터리, 앱 복귀 |
| 개인정보 | 최소 권한, SDK 데이터 흐름, 동의/철회/초기화, secret scan, 라이선스 |
| 릴리스 | 정확한 빌드 artifact, 패키지/버전/서명, 실제 기기 설치, 스토어 자료/정책, 승인 |
실제 단말/OS/화면비/테스트 데이터/결과/로그/스크린샷 기록. 자동 테스트와 실기기 수동 QA 분리. 차단 결함: crash, save 손실, 중복 결제/보상, 진행 막힘, 보안/라이선스, 무단 배포. 중대 결함 0 목표, 나머지 우선순위/수용 사유 기록. FPS는 실제 기기 측정, headless FPS로 주장 금지. 오프라인/비행기모드/저장공간 부족/앱 강제종료/저사양 검증. 첫 30분 플레이테스트에서 재미/개그/각성/전직 도달 시간 확인. LV 시뮬레이터 별도.
## 5. 개인정보·운영·수익화 경계
초기 네트워크/계정/광고/분석 없음. 로그에는 개인식별/결제 영수증/토큰 금지. SDK 도입 시 실제 수집 데이터·권한·동의·지역별 정책 검토. 어린 이용자 가능성 및 등급/광고 요구를 출시 전 확인, 사용자 동의 없는 추적 금지. 분석은 필요 최소 event(튜토리얼 완료/첫 각성/보스 시도/실패/전직/세션/crash), 도입 승인 전 local debug만. KPI는 가설 D1 40/D7 15/D30 5%, 첫 각성90%, tutorial85%, crash-free99.5%; 표본/기간/측정 정의 기록. 광고 및 결제 어댑터는 fake→test SDK→별도 승인 live, callback/idempotency/동의 거부/복원 검증. 소비성 결제/서버 신뢰 경계 없으면 출시 제외.
후속 계정/클라우드/랭킹/길드/시즌: 비용/데이터 최소/삭제/복구/충돌/인증/보안 설계 및 승인. 로컬 수치를 랭킹 신뢰자료로 사용 금지. 서버 없는 출시 우선. 콘텐츠 원격 업데이트/운영 이벤트는 서명/버전/롤백/실패 fallback 설계 이후.
## 6. 릴리스 게이트 및 산출물
R0 임시 APK: 기본 전투+설치, 디자인 미완료 명시.
R1 첫 완성 APK: A안/슬라임 킹 3페이즈/30 stage/각성/전직/무기/가드/인트로/저장/오프라인/초반 시뮬레이션, 기기 QA. 피규어/방은 확장 목표, 미구현이면 해금 안내 숨김.
R2 콘텐츠 베타: 피규어/방/던전/미션/이벤트/장비/특성, 10챕터는 단계 확장. R3 출시 후보: 목표 콘텐츠 또는 사용자 승인된 축소 범위, 다국어, 안정성/경제/QA/권리/스토어. R4 출시: 명시 사용자 승인+정책+서명/스토어 절차. 수익화는 선택 범위, 미검증 상품 제외 가능. iOS 및 라이브는 별도.
QA-01 테스트 하네스/data/CI, QA-02 단말/성능/초기 회귀, QA-03 장기/보안/라이선스/접근성, REL-01 스토어 자료/릴리스 후보, REL-02 실제 출시(승인 대기). 버그 severity/재현/수정/test/commit 기록. 모든 PR의 정확한 head/Actions/artifact 링크, 이전 head 성공을 새 head 성공으로 보고 금지. 릴리스 노트, 버전/세이브 마이그레이션, 장애 시 이전 빌드/데이터 호환 롤백 계획. 실제 사용자 지원/개인정보 문의 경로는 출시 전 승인 후 명시.

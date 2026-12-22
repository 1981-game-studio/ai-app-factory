---
document_id: PROJECT-DUSK-ENGINE-AND-RUNTIME
app_id: project-dusk
document_type: ENGINE-AND-RUNTIME
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 엔진 ADR 및 런타임 설계

## ADR-001 — 후보 비교 (정성 평가, P0에서 벤치마크)
| 후보 | 장점 | 비용/위험 | 결론 |
|---|---|---|---|
| JS Canvas2D + Java WebView | Jump Up과 동일 계열, test.mjs와 Gradle 유지, 작은 앱 범위 | 타일맵·조명 등 직접 구현, 기기별 WebView 성능 편차 | P0 우선 |
| Godot | 2D 씬·타일·조명 및 에디터 생산성 | export, Gradle literal registry 검증, 별도 테스트/CI/에디터 관리 필요 | 성능/제작성 실패 시 ADR 재검토 |
| Unity | 에디터 및 리소스 생태계 | 외부 도구/라이선스·빌드 및 CI 통합 부담 | MVP 보류 |
| Java native Canvas/GL | 플랫폼 제어/성능 가능성 | 순수 JS/Node 테스트 재사용 감소, 엔진·툴 작업 증가 | 보류 |

가칭 appId project-dusk, applicationId com.factory.projectdusk(레지스트리 중복 사전 확인, 소유자 승인 전 확정 아님). Node 22/JDK17/Gradle 8.13/AGP8.12.1/min24/compile·target36 기준은 Jump Up app/build.gradle 및 루트 README에서 확인; 구현 직전 재검증. 최신 SDK/정책 준수 여부는 출시 전에 별도 검증.
## ARCH-003 — 디렉터리 및 인터페이스 (후속 구현)
- app/src/main/java/.../MainActivity.java: WebView 설정, 앱 lifecycle/Back/인셋. 표준 빌드 의존성 최소화.
- app/src/main/assets/index.html + styles.css: 메뉴/HUD/접근성, ES modules 로딩; 로컬 origin 리소스 제공, 파일/콘텐츠 접근 차단 상태에서 로딩 가능 여부 P0 검증(필요 시 제한적인 로컬 origin 핸들러, 보안 별도 검토).
- assets/game/: engine.mjs (순수 createRun/step/serialize), combat.mjs, room.mjs, rng.mjs, data/*.mjs, input.mjs, render.mjs, audio.mjs, save.mjs, ui.mjs. 엔진은 DOM, performance.now, Math.random 직접 호출 금지. renderer는 읽기 전용 snapshot 및 FX 이벤트만 소비.
- test.mjs: Node assert 기반 pure simulation 및 데이터/manifest 경계 검증, 외부 의존성 불필요. UI/Android 테스트는 별도.
- 앱 등록은 실제 test/build 파일 갖춘 후 별도 PR. scripts/create-app.mjs는 이미 docs-only 앱 루트가 존재하면 mkdir 충돌하므로 직접 실행 금지. 다음 작업에서 격리된 임시 생성/문서 보존과 등록 계약 검증 방식을 승인받아 구현. 공용 스크립트 변경은 별도 승인 필요.
## ARCH-004 — 시뮬레이션·성능
rAF 렌더링, 고정 1/60s tick, 누적 5틱 상한 후 잔여 시간 폐기(백그라운드 멈춤 후 catch-up 금지). 모든 판정은 tick, input timestamp를 tick에 매핑하고 같은 tick stable entity ID 순서. 순서: input → intent/AI → movement, wall → combat telegraph/hit → death → reward → transitions → snapshot/FX. 상태 HOME/READY/PLAY/CHOICE/PAUSED/CLEAR/DEAD/RESULT; CHOICE·PAUSED 시간 동결, terminal settlement 멱등. RNG substream(map/combat/reward) seeded uint32, 렌더 RNG 분리, 입력 로그로 결과 재현.
충돌: tile grid AABB, 원형 hitbox/부채꼴 및 시야, swept 이동/투사체 checks, uniform grid broadphase. AI는 idle/chase/windup/active/recover/dead FSM, 경로/LOS tick stagger, 적 최대 12, projectile 32, particles 128, 동시에 active light 4; 초과 시 시각 파티클만 감소, 게임 상태 변경 금지. 타일 chunk cache, y-sort visible sprite, atlas batching, low-resolution light buffer/gradient 캐시, nearest-neighbor, 화면 밖 culling. 렌더 224×400 기준 적응형 해상도; DPR 무제한 확대 금지. HUD CSS px와 월드 좌표 변환 명시적, letterbox 터치 무시.
P0 벤치: 빈 룸/최대 부하/폴더블 60Hz 기기 10분씩, 목표 median FPS ≥58, p95 frame interval ≤20ms, 100ms 초과 프레임 <1%, 안정 상태 메모리 150MB 이하 목표(측정 정의 PSS), crash/ANR 0. 반복 3런 메모리 증가 ≤10MB 목표. 실패 시 profiling→light/FX tier 축소, logic 유지→WebGL prototype; 두 번의 개선 후에도 기준 실패 시 Godot 전환 ADR·별도 승인(기존 공용 빌드 변경 금지).
## ARCH-005 — 저장 및 보안
버전된 단일 로컬 프로필 key project-dusk-v1: settings, 심지, 영구 강화, best, nextRunId, activeRunId, lastSettledRunId. 체크포인트는 각 방 진입/완료 및 선택 확정 시 seed/방/HP/강화/RNG 상태를 같이 저장. 프로세스 사망 뒤 마지막 체크포인트에서 PAUSED, 입력 초기화. 결과 정산은 runId별 멱등, 재화/settled ID 한 번의 durable write, 성공 후 결과 화면; 실패는 재시도 안내(이전 프로필 유지), 중복 보상 금지. invalid schema/unknown version 검증, 알려진 이전 버전만 마이그레이션; backup 복구 또는 사용자 고지/확인 후 초기화. 로컬 저장은 악의적 파일 변경 방지 수단이 아니며 서버 권위 없음.
Android INTERNET 권한 미포함, cleartext/mixed content/network/file/content 접근 차단, 외부 navigation 차단, JavaScript는 패키징된 코드만, 동적 eval/원격 코드/불필요한 JS bridge 금지. 필요한 진동/오디오 lifecycle는 좁은 고정 API로 검토. exported launcher만, debug 외 WebView debugging off, allowBackup=false 검토, pause/resume/destroy, 보안 통제 유지. 개인정보, 분석/광고 SDK, 계정 없음. 외부 아트/폰트/음원은 provenance 기록 후 번들; 실기/스토어 정책은 별도 확인.
## 근거
[루트 README](../../../../README.md), [Jump Up Gradle](../../../jump-up/app/build.gradle), [Jump Up Activity](../../../jump-up/app/src/main/java/com/factory/jumpup/MainActivity.java), [registry validator](../../../../scripts/registry.mjs), [build script](../../../../scripts/build-app.mjs), [required gate](../../../../.github/workflows/factory-merge-gate.yml). 참고 경로는 설계 근거이며 기존 앱 변경 대상이 아니다. [QA](../QA.md).

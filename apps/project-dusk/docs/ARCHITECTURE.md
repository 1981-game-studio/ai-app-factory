---
document_id: PROJECT-DUSK-ARCHITECTURE
app_id: project-dusk
document_type: ARCHITECTURE
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 기술 아키텍처

## ARCH-001 — 엔진 선정 제안
Android Java Activity + 안전한 로컬 WebView + 자체 경량 ES module/Canvas2D 2D 엔진. 기존 Jump Up의 Java 17, AGP 8.12.1, Gradle 8.13, compile/target SDK 36, min 24, 로컬 JS/Canvas 및 Node 테스트 흐름과 정합성이 높고 외부 게임 SDK가 불필요하다. Godot/Unity 등은 검토 후보이나 현재 Factory 빌드 계약과 맞추려면 새로운 export/CI/테스트 통합이 필요하다. 엔진은 실제 60FPS 검증을 통과해야 확정. 독립적인 순수 게임 로직과 renderer 인터페이스로 WebGL 교체 여지를 둔다.
## ARCH-002 — 범위
입력→tick simulation→events→render/UI/audio, 프로필 저장 서비스와 Android lifecycle 분리. 로컬 자산만 사용하고 계정·네트워크·광고·분석 없음. 등록 후 기존 app scripts에 맞춰 test.mjs, settings.gradle, app/build.gradle 준비. 이번 PR은 docs-only, registry 및 기존 앱/템플릿/공용 패키지 불변.
상세 [엔진 비교 및 구현 구조](architecture/ENGINE-AND-RUNTIME.md). [QA](QA.md).

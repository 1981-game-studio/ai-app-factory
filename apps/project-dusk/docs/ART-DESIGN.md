---
document_id: PROJECT-DUSK-ART-DESIGN
app_id: project-dusk
document_type: ART-DESIGN
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 아트 방향

## ART-001 — 오리지널 스타일
정통 탑다운 3/4 픽셀 아트. 숲은 짙은 이끼/청회색, 따뜻한 등불 주황, 위협은 자주빛과 흰 외곽선. 원근감은 Y-sort/전경 가림(캐릭터/텔레그래프 가릴 때 투명화), 부드러운 로컬 조명과 접지 그림자. 캐릭터는 커다란 후드와 등불 가방, 적은 뿌리/가시/돌갑옷 등 각기 다른 실루엣. 기존 작품의 아트·맵·캐릭터·음악을 추출하거나 모사하지 않는다.
## ART-002 — 리소스 가이드
16px 타일, 캐릭터 32×48, 일반 적 32~48px, 보스 96px 기준, logical canvas 224×400 기준에서 정수 확대/letterbox(불가 시 균일 확대). PNG atlas, 투명 여백/발 anchor 통일, 캐릭터 4방향 idle 4/walk 6/attack 6/dodge 4/hit 2/death 6 frames 가안, 좌우 대칭은 필요한 경우만 사용. 최소 애니메이션: 적별 idle/move/telegraph/attack/hit/death와 보스 3개 패턴. 배경 1개 지역 타일/장식 20~30개, 타격/회피/획득/잔불 연출 4종, 원본 제작 또는 라이선스 검증한 루프 1개 및 SFX 6종. 로딩 없이 패킹, 색 일관성, 가독성 우선. 각 asset의 출처/저작권·사용 조건·수정 기록 manifest, 독립 원본 유지; 원작 스크린샷을 런타임 리소스로 사용 금지.
## 수용 기준
공격 예고는 FX보다 상단 레이어에 표시, 피격 및 회피가 실제 시뮬레이션과 동기화, 모션 감소 설정 시 대체 표시. 100%/실제 게임 크기 프레임 검수와 기기 가독성 검증 후 승인. 이번 PR은 제작/아트 검수 미실시. [품질](QUALITY-STANDARD.md).

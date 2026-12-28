---
document_id: RENTKIT-QUALITY-STANDARD
app_id: rentkit
document_type: QUALITY-STANDARD
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 품질 게이트
|항목|배점|근거|
|---|---:|---|
|점검/비교 기능 완결성|30|REQ-001~005 수용 테스트|
|저장·복구 신뢰성|25|중단·오류·재시작·마이그레이션|
|개인정보·보안|20|manifest/데이터 흐름/공유 테스트|
|사용성·접근성|15|KO/EN, 큰 글꼴, TalkBack, 실기기|
|PDF 및 성능|10|페이지/글꼴/사진/저사양 프로파일|

목표 90/100, 실측 전 점수 산정하지 않는다. 데이터 손실, 개인 정보 무단 전송, 충돌, 필수 CI 실패는 점수와 무관하게 출시 차단. 비행기 모드 핵심 흐름 100%, 유효 테스트 전체 통과, 20장 사진 케이스 OOM/잘린 본문 없음, 실기기 확인 및 일반 빌드 INTERNET 권한 없음. 실제 시간·메모리 기준은 P0 실측 후 확정.

# OTAKU HERO — 수익화 상세 작업 지시서 v1.0
[기획서](OTAKU-HERO-MONETIZATION-DESIGN.md) 기준. 모든 신규 작업 PENDING, 실광고/결제/출시 및 유료 백엔드는 별도 승인 전 BLOCKED. OH-015/016 및 MON-01/02의 하위 작업; 중복 구현 금지.
| ID | 선행 | 구현/산출물 | 완료 조건 |
|---|---|---|---|
| AD-01 | R1, SAVE-01 | scripts/platform/ads, fake/null adapter, placement JSON, reward service/ledger, global full-screen mutex | 기본보상 독립, 한도/쿨다운, earned/close 순서/중복, 저장 실패 |
| AD-02 | AD-01 | Godot/AdMob 호환성 검토, test IDs, consent/privacy options, Android debug preset 분리 | 공식 SDK 요구/권리 확인, 동의 거부/철회, test 광고 실제 기기, no live |
| AD-03 | AD-01,AF-05,해당 콘텐츠 | offline/daily/equipment/figure/dungeon/boost UI와 보상 연결 | snapshot 고정, 전투 정지/재개, 한도/실패/취소, 미해금 숨김 |
| AD-04 | AD-02/03 | 실기기 QA/SDK 데이터 흐름/스토어 정책/수익·경제 검증 | 중복 지급0, 기본 보상 유지, 성능/동의/테스트 증거 |
| IAP-01 | R1,SAVE-01 | fake BillingService, products.json, entitlement store, 구매/복원 UI | pending/no grant, 중복, 가격 없음, 소유 표시, 기본 게임 유지 |
| IAP-02 | IAP-01,승인된 테스트 환경 | 공식 Godot Billing 호환 검토, Android 테스트 SDK, Play 테스트 계정 | 실제 테스트 구매/보류/취소/이미 소유/재연결, ack 기한 |
| IAP-03 | IAP-01/02 | 구매 검증, entitlement transaction, ack retry, query/restore/refund/reconcile | 토큰 중복 방지, 앱 중단/재설치/기기교체, 환불/오프라인 상태 구분 |
| IAP-04 | AD-01,IAP-03 | 광고 보상 패스 및 코스튬/각성 권한, 구매 미리보기 | 동일 한도/쿨다운, 외형 성능 동일, 환불 후 복귀 |
| IAP-05 | IAP-02~04 | 보안/라이선스/스토어/개인정보/실기기 QA, 검증 경계 보고 | 중복/잘못된 지급0, 검증 실패 상품 제외, 테스트 증거 |
| REV-01 | AD-04,IAP-05 또는 승인 축소 | 수익 가설/경제 및 이탈 지표, 가격/상품/한도 승인안 | 무과금 진행 검증, 실제 지표와 가설 구분 |
| REV-02 | REV-01,REL-01,별도 사용자 승인 | 실제 광고 설정/상품 등록/출시 설정/지원 절차 | 명시 승인, 정책 재확인, 정확한 release artifact, 롤백/비활성화 |
광고 테스트는 공개 테스트 IDs만, 실제 광고/비용 미발생. Play 테스트 트랙/상품/라이선스 테스터 등록은 별도 계정 권한/승인. 앱/CI에 비밀키 금지. IAP-03 검증이 불충분하면 IAP-04/05 출시 보류, 광고만 또는 무수익 출시 가능(범위 승인). R1에는 SDK 없음. 실제 구현 및 단말 테스트 증거를 별도 기록하고 CI 성공만으로 광고/결제 검증 완료 표시 금지.
## 테스트 행렬
광고: no fill/timeout/no network/consent deny/revoke/close without earned/earned twice/close first/app kill/save failure/day rollover/pause nested/pass shared cap. 결제: product missing/가격 locale/pending→purchased/cancel/duplicate token/invalid product/ack failure/restore/new device/refund/offline/query failure/owned skin disabled. fake 자동화, 테스트 SDK 단말, release policy review 분리. 모든 PR에 head/CI/단말/로그 비식별/미검증 항목.

# OTAKU HERO — 광고·인앱결제 상세 기획 v1.0
2026-12-13. Android 우선, iOS 후속. [작업 지시서](OTAKU-HERO-MONETIZATION-WORK-ORDER.md). 가격/횟수/수익은 가설이며 실광고·상품 등록·결제·출시 승인 아님.
## 1. 정책
선택형 rewarded ads 및 영구 외형 직접 구매 우선. 강제 전면, rewarded interstitial, 앱오픈, 전투/결과 배너 미사용. 기본 보상/핵심 성장 무료, 광고 실패/취소/동의 거부로 불이익 없음. 광고 클릭/설치 보상 금지. 보상은 게임 내 비양도성, 현금화 불가. R0/R1 SDK 없음, R2 이후 fake/test, R3 승인 시 출시. 모든 광고와 결제는 전투/타이머 함께 정지 후 복귀, 한 번에 하나.
## 2. 보상 광고
| placement | 해금 | 추가 보상 | 일일 한도 |
|---|---|---|---:|
| offline_bonus | 복귀 | 동일 오프라인 snapshot 골드/XP 추가 1배, snapshot당 1회 | 2 |
| daily_gift | Lv15+첫 보스 | 안전 구간 일반 적20마리분 골드 | 1 |
| equipment_bonus | 장비+첫 보스 | 사전 명시 강화 재료 | 2 |
| figure_bonus | 피규어 | 선택한 해금 피규어 조각3 | 1 |
| dungeon_extra | 던전 | 해당 던전 입장권1 | 1 |
| farm_boost | Lv30 | 온라인 사냥 골드+50%,15분 | 1 |
전역 최대6 성공/일, 성공 간격60초 가설. 슬롯별 합8이나 전역 한도 우선. 패스 대체도 동일 상한 공유. 최초5분/튜토리얼/보스/각성/던전 진행 중 노출 및 호출 금지. 일자/쿨다운 저장, 역행 방어(로컬은 보안 경계 아님), attempt 시작일 귀속. 기본 수령 버튼과 광고 선택 동등 가시성. 실패는 성공 한도 미차감, 요청 backoff. 자동 호출 금지.
IDLE→LOADING→READY→SHOWING→EARNED/DISMISSED/FAILED→SETTLING. 고정 reward snapshot/attempt ID, earned callback에만 지급, close로 지급 금지. 콜백 순서 역전/중복, 저장 실패 retry, 앱 pause/중복 탭 처리. 기본 수령과 추가 지급 ledger 별도. 완료 증거 유실 시 추정 지급 금지, 지원 안내. 고가 보상은 서버 SSV 검토 후 별도 승인.
## 3. 직접 구매 상품
| ID | 상품 | KRW 제안 | 유형 |
|---|---|---:|---|
| otaku_starter_style | 입문 츄리닝/안경/칭호 | 3300 | 비소모성 |
| otaku_skin_delivery | 택배 용사 코스튬 | 4400 | 비소모성 |
| otaku_skin_legend | 전설 덕후 코스튬 | 9900 | 비소모성 |
| otaku_awaken_blackdragon | 각성 외형/컷인/FX/BGM | 15000 | 비소모성 |
| otaku_reward_pass | 광고 보상 패스 | 12000 | 비소모성 |
| otaku_room_theme | 방 테마 | 9900 | 비소모성, 방 구현 후 |
코스튬/스킨 성능 차이 없음. 입문팩은 소모 재화 섞지 않음. 소유/미리보기/장착/복원 표시. 광고 보상 패스는 위 보상 슬롯에서 광고 없이 버튼으로 수령, 동일 해금/한도/쿨다운, 자동 지급/무한 보상 아님. 향후 추가 placement 적용 여부 명시. 실제 가격은 Play 표시 가격, 지역별 조정. 다이아 소모성 판매, 구독, 시즌패스, 유료 확률형은 초기 제외. 출시 상품은 실제 에셋/검증 완료 범위만 승인.
## 4. 결제 상태·검증
BillingService: product query, launch, purchase update, query owned on startup/resume/restore, acknowledge, retry/reconcile. PENDING 지급/ack 금지. PURCHASED → 제품/패키지/구매 토큰/상태 검증 → entitlement 및 idempotency 영구 저장 → acknowledge → 완료. Google Play 구매 완료 후 3일 ack 기한 준수, ack 실패 재시도. 이미 지급되면 재지급 없이 ack 재시도. 비소모성 consume 금지. 복원은 소유 권한 복구, 재화 재지급 아님. 취소/네트워크/상품 없음/보류 안내, 기존 저장 유지. 환불·회수는 성공적으로 조회한 스토어 상태 및 검증 결과로 권한 회수, 오류/일시 오프라인을 환불로 간주 금지. 권한 회수 시 기본 외형 복귀. 토큰/영수증/키 로그 금지.
서버 검증 우선 권장. 초기 서버 없는 비소모성은 플랫폼 검증의 한계/조작 위험 평가 및 승인 후만; 안전성/복원/환불 정합성을 확보 못하면 IAP 출시 제외. 소비성/구독은 신뢰 가능한 백엔드 및 별도 비용 승인 전 제외. 스토어 서비스 계정 키 앱/저장소 내 금지. 구매 권한과 게임 세이브 분리, 복원/기기 교체 테스트.
## 5. SDK/정책
Godot 4.5.1 호환 Google Play Billing 공식 Godot 플러그인 후보, AdMob Android 플러그인은 라이선스/유지보수/SDK/Gradle 호환성 검증. 버전은 도입 시 최신 요구 확인. 개발은 test ads 및 Play license tester/internal testing 승인 후, 실제 광고 클릭 금지. UMP 등 동의 상태와 privacy options, 연령/대상/지역/스토어 데이터 공개, 개인정보처리방침/광고 SDK 데이터 조사. 동의 거절에도 게임 기본 기능. 한국/일본/영어권 지역별 검토. iOS StoreKit/ATT는 별도. 실제 결제/광고 IDs/계정 등록/서명/배포/비용 별도 승인.
공식 참조(2026-12-13 확인): https://developers.google.com/admob/android/rewarded ; https://developers.google.com/admob/android/test-ads ; https://developer.android.com/google/play/billing/integrate ; https://developer.android.com/google/play/billing/backend ; https://docs.godotengine.org/en/stable/tutorials/platform/android/android_in_app_purchases.html . 구현 및 출시 직전 재확인.
## 6. 수익 모델 및 측정
광고 월 gross=DAU*실제 성공 노출/일*30*eCPM/1000. IAP gross=MAU*월결제율*ARPPU. 가설 DAU1000/MAU3000, 광고3회/eCPM8000원, 결제2%/ARPPU10000원 → 광고720000원+IAP600000원=132만원 gross/월. 실수익 아님; fill/지역/환불/세금/수수료/운영비 별도. 패스 구매자가 광고 노출을 대체하는 효과 포함해 시뮬레이션. 광고 실패율/완료율/빈도/보상 중복, 결제 완료/복원/환불, D1/D7, 진행시간 비교. 분석은 동의/승인 후 최소 데이터. 수익보다 이탈/재미/성장 공정성 우선.

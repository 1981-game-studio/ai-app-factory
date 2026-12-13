# OTAKU HERO — 장비·방어 상세 설계 v1.0
2026-12-13 / [GDD](OTAKU-HERO-GDD.md) / [BATTLE](OTAKU-HERO-BATTLE-DESIGN.md) / [LEVELING](OTAKU-HERO-LEVELING-DESIGN.md).
설계 기준이며 구현 완료 아님. 모든 계수·확률·수량은 초기 실험값. P1 기존 코드는 유지한다.

## 1. 장비와 전투 스타일
A안 김덕후의 얼굴/체형/안경 유지, 생활용품→코스프레→판타지 장비로 성장. 외형과 성능 분리, 동일 장비 강제 없음.
| 슬롯 | 스탯 | 외형 |
|---|---|---|
| weapon | ATK, 공격 방식 | 무기 |
| head | HP/DEF | 투구 |
| face | crit/적중 | 뿔테 안경 변형 |
| chest | DEF | 츄리닝/갑옷 |
| legs | HP/DEF | 바지 |
| feet | 회피/공속 | 삼선 슬리퍼/신발 |
| back | 특수 능력 | 덕질 가방/날개 |
| accessory | 각성 효율 | 키링/반지 |
| 무기계열 | 피해계수 | 기본간격(s) | 특성 |
|---|---:|---:|---|
| 응원봉 idol | .8 | .65 | 연타 |
| 대검 chuunibyou | 1.45 | 1.15 | 광역 강타 |
| 키보드 gaming | .95 | .8 | 치명+5%p |
| 건틀릿 model | 1.05 | .9 | DEF+5%, 반격 |
| 지팡이 anime | .9 | .95 | 광역/회복 |
| 장난감 블래스터 military | .7 | .6 | 원거리 |
무기별 피해계수/간격은 기초 스탯에 적용, 공속 하한 .18초. 같은 등급의 초당 피해 및 생존/광역 효율 비교. 원거리라도 무한 안전 사냥 금지(적 접근/투사체). 공격 중 무기 교체는 다음 공격 경계에서 반영, 타이머 초기화 악용 금지.

## 2. 등급 및 첫 챕터
common/일반 회색, uncommon/고급 녹색, rare/희귀 파랑, epic/영웅 보라, legendary/전설 금, mythic/신화 적, transcendent/초월 청록, creator/창조 다색. 등급명과 아이콘 병행. 단계별 형태/VFX 변화.
| ID | 이름 | 계열/획득 |
|---|---|---|
| cheap_lightstick | 싸구려 응원봉 | idol/기본 |
| striped_slipper | 삼선 슬리퍼 | model/미션 |
| selfie_stick | 셀카봉 | gaming/일반 |
| toy_wood_sword | 장난감 목검 | chuunibyou/튜토리얼 |
| rolled_poster | 두루마리 포스터 | idol/고급 |
| carton_greatsword | 택배박스 대검 | chuunibyou/미니보스 |
| mechanical_keyboard | 기계식 키보드 | gaming/희귀 |
| magical_staff | 마법소녀 지팡이 | anime/희귀 |
| model_gauntlet | 조립식 로봇 건틀릿 | model/희귀 |
| slime_king_scepter | 슬라임 킹의 홀 | anime/챕터보스 최초 확정 |
첫 APK 30 stage 검증용 최종보스에서 홀 지급, 정식 출시 stage100에서 지급. 최초 보상 ID를 난이도와 저장 버전별 명시, 반복 드롭과 구별. 초기 방어구 2세트: 택배박스(머리/상의/하의/신발/등/액세서리)와 덕질 입문(동일 6슬롯). 출시 추가 흑염룡/최애의 응원/전설 덕후. 2/4/6개 장착 시 보너스 가설(택배: HP+10%, DEF+10%, 가드 후 보호막 HP5%; 덕질: ATK+5%, 공속+5%, 게이지 획득+10%). 동일 슬롯 중복 계산 금지, 서로 다른 세트 혼합 허용. 세트 효과는 장착된 정의 ID만 적용. 출시 기준 기존 장비100종을 현실적인 필수 목표로 유지, 확대 목표 무기60+기타140=200종/세트20종(보스 무기10종 포함)은 출시 범위 검토 후 확정.

## 3. 방어/가드
DEF 감소율=min(.75,DEF/(DEF+K)), K는 stage 구간별 데이터(초기 테스트 1000, 초반 스탯 스케일에 따라 조정). BATTLE의 damageReduction은 이 결과값을 사용. 적용 순서: 공격 유효성→회피 RNG→기본 감소→가드→보호막→HP→반격/흡혈 후처리. 회피 상한 .25 초기, 보스 특수 회피 가능 여부 명시. 유효 비회피 피해 최소1(보호막 흡수 시 HP 피해0 가능). 가드 수동 성공은 남은 피해 70% 감소, 자동 40% 가설; 기본 가드 쿨다운 6초, 경고 중 한번 예약, 공격 발생 시 소모, 페이즈 변경/격파 시 예약 해제. 가드 미사용 유저도 성장으로 통과 가능. 방어구 없이 기본 가드 제공. 보호막 상한 최대HP30%, 동일 소스 갱신, 전투 종료 정리. 재생/흡혈/반격은 발동 간격·상한을 두며 반격에서 다시 반격/흡혈 무한 연쇄 금지. 부상/죽음 후 안전 파밍, 장비 소실 없음.
## 4. 획득/인벤토리/성장
초반 보상 직접 지급, 일반 사냥/보스/던전은 drop table. 가설 일반 처치 2% 장비 드롭, 드롭 내 common 75/uncommon 23/rare 2%; 미니보스 30% 드롭, 조건부 common40/uncommon50/rare10%; 챕터 최초 전용 100% 별도. 실제 확률과 획득 주기는 LEVELING의 시뮬레이션으로 조정, 상위 등급은 해금 후 별도 테이블. 무료 드롭과 유료 구매 분리, 유료 랜덤은 초기 제외. seeded RNG 및 테이블 합계 검사.
인벤토리 100칸 기본 제안, itemInstanceId와 definitionId 분리. 용량 초과 시 보상함 보관/안내, 무단 삭제 금지. 장착/잠금/희귀 이상 자동 분해 제외, 자동 분해 기본 off, 등급/결과 미리보기. 자동 추천 공격/방어/균형, 사용자 확인 후 적용, 세트 효과/특성 반영. 정렬/필터/비교, 장착 장비 변경 미리보기.
강화 +1~100, 실패/파괴 없음, 골드/재료 가격은 level/rarity curve. 시작 예시 cost=round(20*1.15^enhanceLevel*rarityMultiplier); 상위는 큰 수 도입. 동일 정의 3개 합성→상위 후보(정확한 결과 미리보기, RNG 없이 초기), 장착/잠금 재료 제외; 강화 이전은 동일 계열에서 명시 재료/비용으로 무손실 여부 안내. 진화/초월은 후속, 별도 recipe와 확정 결과. 도감 최초 획득 1회(보유 효과와 착용 효과 분리). 강화·합성·분해·획득·최초 보상은 단일 저장 트랜잭션 및 claim ID. 잔고/용량/중복 ID 검증. 환생 시 장비 및 강화 유지.
## 5. 아트/데이터/UI/테스트
equipment.json {schemaVersion,id,slot,family,rarity,baseStats,weaponProfile,setId,iconId,layerId,dropTableId,unlock}; equipment_sets.json {id,thresholds,effects}; loot_tables.json {id,entries,weight}; recipes.json {id,inputs,outputs,cost}; inventory save {instanceId,definitionId,enhanceLevel,locked,equippedSlot}. 참조·확률·슬롯 검증.
아이콘 투명 PNG 128x128 초기, 무기/방어구 레이어 256셀 pivot 및 hand/head/back anchor, 공격 프레임·레イヤ 순서 고정. MVP 합성 스프라이트 허용, 6개 무기 계열의 모션 재사용/변형은 ART GUIDE 검수. 장비 화면: 캐릭터 미리보기/8슬롯/목록/능력 차이/강화/합성/도감. 전투는 별도 모델로 진행.
EQ-01 정의/인벤토리/무기10/초기 드롭, EQ-02 방어/가드/2세트, EQ-03 강화/합성/분해/추천/도감, EQ-04 계열·아트·세트 확대. OH-006/007/014와 연동. 테스트: 미소유/잘못된 슬롯/잠금/용량/중복 지급/음수/강화 상한/합성 보존, 피해 계산 및 가드 경계, 세트 혼합, RNG 분포, 모든 계열의 자동 보스 승률, 저장 마이그레이션/중단 복원. 실제 수치 검증 전 밸런스 완료 표시 금지.

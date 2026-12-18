---
document_id: ONE-TILE-LEVELING-SPEC
app_id: one-tile
document_type: LEVEL-DESIGN
version: 1.0.0
status: IN_REVIEW
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-19
---
# 한 칸의 기적 — 레벨링·자동 생성 엔진 상세 설계서
> v0.1 / 2026-12-19 KST / 구현 전 명세
> 상위 규칙: [ONE-TILE-GDD.md](../ONE-TILE-GDD.md) · 실행 순서: [ONE-TILE-WORK-ORDER.md](../ONE-TILE-WORK-ORDER.md)
> 핵심 목표: 빠른 차량을 피하는 게임이 아니라, 한 번의 구조 변경으로 더 많은 대상을 안전하게 만드는 실시간 전략 퍼즐. 아래 파라미터는 초기 튜닝 가설이며 실제 플레이 지표로 확정한다.

## 1. 레벨링 절대 계약
1. 한 시도에 한 번만 상하좌우 인접 빈 호환 소켓으로 구조 타일을 이동한다. 출발 칸은 비워진다. 대각선 이동·교환·회전·캐릭터 직접 이동·추가 이동·광고로 이동 횟수 늘리기 금지.
2. 세계는 실시간 진행(20Hz 결정론적 core). 드래그 중 시간 흐름, 잘못된 입력은 미소비, 성공한 이동만 토큰 1→0, 예약 입력 취소 정책 및 동시 충돌·위험·구조 순서는 GDD 준수.
3. 스테이지 목표 달성은 관찰할 수 있어야 하고 원인과 결과가 설명되어야 한다. 카메라 밖에서 위험 발생, 컬러만으로 구분, 갑작스러운 속도 변화, 숨은 규칙·정답 강제 광고·프레임 의존 판정 금지.
4. 한 번의 유효 입력 후 결과가 펼쳐지는 과정의 재미를 최우선. 12~18초 시뮬레이션/최대 1.5초 프리뷰, 실패 후 무료 재도전. 어려워도 실제 시도 시간을 늘리기보다 생각거리와 조합을 늘린다.
5. 정답 하나만 강요하지 않는다. 서로 다른 이동이 같은 목표를 만족하면 유효 해답으로 인정. 최소 목표를 만족하면 다음 레벨을 해금하고 상위 별은 선택적 재도전 동기로 사용.
6. 출시 전 레벨은 authored JSON + 자동 검증을 통과한 고정 카탈로그만. 자동 생성기는 **오프라인 개발 도구**이며 사용자 기기에서 미검증 레벨을 무한 생성하지 않는다. 타깃 레벨 ID/seed/revision이 바뀌면 복원·재생 호환 계약을 검토한다.

## 2. 단계적 콘텐츠 로드맵
### 2.1 첫 30레벨 유지
초기 기획의 3월드×10개를 바꾸지 않는다. 기존 C01~C10, R01~R10, F01~F10은 최초 출시 후보의 안정 식별자 및 순서로 고정한다. P3 첫 10레벨 완성→G1 재미 검증→P4 추가 20레벨. 100레벨 계획은 후속 목표이지 MVP 의무가 아니다.
| 전역 번호 | 월드/챕터 | stable ID | 교육·플레이 목적 | 단계 |
|---|---|---|---|---|
| 1~10 | 작은 교통 도시 I | C01~C10 | 이동, 출발 칸 소실, 타이밍, 기본 연쇄 | P3 |
| 11~20 | 장난감 철도 I | R01~R10 | 방향 포트, 열차 간격, 순서/충돌 | P4 |
| 21~30 | 물방울 마을 I | F01~F10 | 수로, 제방, 고정 tick 전파, 보호 | P4 |
| 31~40 | 작은 교통 도시 II | C11~C20 | 여러 자동차·필수/보조 목표, 입력 창 계획 | 후속 |
| 41~50 | 장난감 철도 II | R11~R20 | 노선/열차 순서가 바뀌는 연쇄, 복수 후보 | 후속 |
| 51~60 | 물방울 마을 II | F11~F20 | 수로 이동의 양면성, 보호 구역 조합 | 후속 |
| 61~80 | 건설 현장 | B01~B20 | 추상 지지대/낙하물 연결과 예측, 실제 구조물 공학 모사 금지 | 후속 |
| 81~100 | 우주 기지 | S01~S20 | 장난감 컨베이어/연결/에너지 통로, 복합 목표 | 후속 |
- 월드 단위는 최종 각 20레벨이지만 출시된 ID와 번호를 재정렬하지 않음. 홈 월드 화면에서는 I/II로 묶을 수 있으나 전역 순서·저장 키는 고정. 잠긴 챕터 미리보기는 승인된 UI 범위에서만.
- B/S는 주제만 승인 후보, 핵심 규칙·상태 전이·검증기를 먼저 정의한 뒤 제작. 새로운 handler를 승인·구현·검증하기 전 B/S 자동 생성 금지. 신규 콘텐츠로 기존 코어/레벨 판정과 저장을 바꾸면 별도 migration·회귀 통과 필요.
- 출시 규모 목표(사업 가설): 10 직접 설계→30 수작업 검증→후속 100(생성 후보 100+ 중 선별)→후속 300(후보 1,000+ 중 선별)→일일 도전은 검증된 pool에서 제공. 후보 수 ≠ 채택/출시 수.

### 2.2 10레벨 챕터의 리듬 (sawtooth)
| 챕터 내 순서 | 유형 | 난이도 의도 |
|---|---|---|
| 1~2 | 교육·복습 | 신규 규칙 1개 이내, 명확한 목표, 넓은 입력 창 |
| 3~4 | 적용 | 기존 규칙의 방향/배치 변화, 첫 시간차 |
| 5 | 쉬어가기 | 힌트 없이 단순한 만족스러운 연쇄, 실패 부담 감소 |
| 6~7 | 조합 | 여러 개체/목표, 출발·도착 양쪽 고려 |
| 8~9 | 응용 | 후보 이동 추가, 보조 목표/시간차 혼합 |
| 10 | 마스터 | 핵심 규칙만으로 시각적으로 큰 연쇄, 정답 창을 지나치게 좁히지 않음 |
다음 월드 진입 시 새로운 규칙은 낮은 난이도로 소개. 20레벨 월드는 2개 챕터로 나눈다. 기존 챕터의 고난도보다 신규 월드 첫 레벨을 쉽게 시작한다. 3연속 고난도 금지(휴식 레벨 확보). 실패 상당량이 위치가 아닌 조작 실수라면 속도 대신 UI/입력 창 개선.

## 3. 레벨 난이도 파라미터
보드는 4×5(튜토리얼), 기본 5×6, 최대 6×6; 이동 가능한 타일 최대 6개; actor 최대 8개(초기 화면 가독성 목표는 6개 이내). 실제 동작/포트/목표는 GDD schema로 정의하며 화면 크기와 분리. 수치는 편집기 권장 범위, 테스트 전 실제 난이도·잔존율로 단정하지 않는다.
| 파라미터 | 입문 (E) | 초급 (N) | 중급 (I) | 상급 (A) | 마스터 (M) |
|---|---:|---:|---:|---:|---:|
| 목표 적용 구간 | 1~3 및 월드 신규 | 4~30 | 31~50 | 51~80 | 81~100 |
| 보드(행×열) | 5×4 | 6×5 | 6×5 | 6×6 | 6×6 |
| 이동 타일 수 | 1 | 1~2 | 2~4 | 4~5 | 4~6 |
| 서로 다른 합법 이동 후보 G | 1~2 | 2~4 | 3~6 | 5~8 | 6~10 |
| 구조/보호 목표 수 | 1 | 1~3 | 2~4 | 3~5 | 3~6 |
| 동시 활성 actor 목표 | 1 | 1~2 | 2~3 | 3~4 | 4~6 |
| 위험/경로 충돌 종류 | 1 | 1~2 | 2 | 2~3 | 3~4 |
| 요구 chain 이벤트 수 | 1 | 1~2 | 2~3 | 2~4 | 3~5 |
| 동시 적용 규칙 수 | 1 | 1~2 | 2 | 2~3 | 3+ |
| 최소 클리어 해답의 권장 연속 usable window | ≥3s | ≥1.5~3s | ≥1.5~3s | ≥1~2s | ≥0.75~1.5s |
| 3별 해답의 권장 연속 usable window | ≥2s | ≥1.5s | ≥1s | ≥0.75s | ≥0.5s |
- G는 적어도 한 tick에서 실행 가능했던 서로 다른 source→destination 집합 수. 렌더에 보이는 장식 타일은 후보로 세지 않는다. GDD의 절대 하한은 초반 750ms, 일반 500ms의 연속 유효 구간; 위 목표는 그보다 엄격한 제작 권장값. 어떤 레벨도 초반 바닥/일반 바닥을 위반하지 않는다. 3별 또한 각 적용 구간 하한 준수.
- 입력 창은 인지 가능한 단서가 나타난 이후의 usable window로 검사. 20Hz에서 연속 tick 수×50ms. preview는 시뮬레이션 시간에서 제외. UI의 단서 이미지만 보고 의미상 공정한지 수동 검수(자동 solver는 시각 가독성 판단 불가). 사용자 조작을 위한 명확한 pre-cue 제공.
- 속도 증가 단독으로 난이도를 올리지 않음. actor travelTicks, spawn 간격, 정답 타일 방향, 출발 위험, 분기 우선순위, 목표 수, 후보 수, 필요한 구조 연쇄, 보조 목표를 조합한다. 한 레벨에서 동시에 2개 이상 새 규칙 학습시키지 않는다.

## 4. 초기 30레벨 제작 계약
좌표와 tick 정답은 P1/P3/P4에서 실제 fixture로 확정한다. 아래는 제작용 메커니즘과 목표/오류 피드백이며 기존 상용 레벨을 모사하지 않는다. 필수 안전 목표와 별 2/3은 level JSON로 별도 선언. 레벨마다 무이동 실패·해답·3별·잘못된 선택 의미가 있어야 함.
### 4.1 작은 교통 도시 C01~C10
| ID | 상황 | 핵심 학습/수용 기준 |
|---|---|---|
| C01 | 빈 도로 소켓 | 1대, 타일 1개, 목적지 1곳 명확; 첫판 성공 직관 |
| C02 | 출발 칸도 길 | 이동하면 source가 빈 상태가 됨을 강조, 필수 차량 경로 보존 |
| C03 | 두 대의 약속 | 동일 연결로 2대 순차 구조, 중복이 아닌 2회 구조 이벤트 |
| C04 | 먼저 보내고 옮기기 | A가 source를 통과한 뒤 B가 target에 접근, 기다려야 함 |
| C05 | 양쪽 빈 소켓 | 다른 합법 이동이 다른 결과, 포트·위험 단서 명시 |
| C06 | 갈림길 | 방향 포트와 분기 우선순위, 각 차량 고유 목적지 |
| C07 | 교차점 시간차 | 동시에 접근하는 두 차량, collision 순서가 예측 가능 |
| C08 | 보조 차량 | 필수 1 + 보조 2, 완벽 구조는 선택 도전, 최소 성공 혼동 금지 |
| C09 | 순서의 역전 | 이동 전후 두 경로에 영향, source 제거 때문에 잘못된 시도 실패 |
| C10 | 마지막 한 칸 | 3개체/목표 복합, 단 한 번 이동 후 시각적 큰 연쇄; 지시 없이 해결 |
### 4.2 장난감 철도 R01~R10
| ID | 상황 | 핵심 학습/수용 기준 |
|---|---|---|
| R01 | 빈 레일 | 철도 포트 규칙을 1대/쉬운 창으로 소개 |
| R02 | 곡선의 방향 | 곡선 포트 고정, 회전/직접 열차 조작 금지 |
| R03 | 연속 통과 | 동일 구간을 적정 간격으로 2대 사용 |
| R04 | 다른 출구 | 적합한 소켓과 방향으로 경로 연결 |
| R05 | 휴식 다리 | 직관적인 2구조 연쇄, 좁은 타이밍 요구 없음 |
| R06 | 공유 레일 | 동시 접근 충돌, 같은 셀/정면 교환 금지 |
| R07 | 먼저 온 열차 | 빠른 열차와 느린 열차 시작 시점 조합 |
| R08 | 두 개의 목표 | 필수/선택 구조, 상위 별 조건 명시 |
| R09 | 출발 칸의 손실 | 먼저 통과해야 할 레일을 기다렸다 옮김 |
| R10 | 마지막 연결 | 3대 이상 또는 복수 목표, 레일 포트와 타이밍 종합 |
### 4.3 물방울 마을 F01~F10
| ID | 상황 | 핵심 학습/수용 기준 |
|---|---|---|
| F01 | 첫 물길 | 물 source와 흐름 방향, 고정 tick, 보호 구역을 쉽게 소개 |
| F02 | 작은 제방 | 제방 이동으로 전파 차단, target 지형 호환 |
| F03 | 안전한 배수 | 셀 전파를 다른 통로로 연결, 수위 대신 명확한 흐름 표식 |
| F04 | 제방의 대가 | source 비워진 뒤 새 흐름, 움직일 때 두 위치 고려 |
| F05 | 두 보호 구역 | 단순 이동 한 번의 두 보호 목표, 종료 시 판정 |
| F06 | 시간차 물방울 | 두 source의 시작 tick과 확산 순서, 고정 규칙 명시 |
| F07 | 물길 교차 | 서로 다른 흐름이 만나는 지점, 합성/중복 처리 일관 |
| F08 | 보조 정원 | 필수/보조 보호 구역, 별 목표 구분 |
| F09 | 통로 선택 | 복수 호환 소켓, 선택에 따라 보호/침수 결과 변화 |
| F10 | 물방울 기적 | 3개 보호 구역, 1회 이동으로 연쇄 보호, 최종 tick 완료 |
- 각 레벨은 독창적인 좌표/경로를 작성하고 자동 fixture witness/fixture hash를 추가한다. 표만 갖고 30레벨 완성이라 보고하지 않는다.
- 수로는 실제 유체가 아닌 20Hz grid handler. 물 전파 주기 N tick마다 이전 wet cell만 참조해 포트가 연결된 이웃으로 동시에 확장, 이미 침수된 보호 목표는 되돌리지 않음, 종료 tick에서 보호 성공을 한 번 확정. 상세 종류/배수는 GDD handler/schema에서 명문화·검증하며 룰 변경은 revision 관리.

## 5. 구체적인 예시 템플릿 (좌표 초안)
다음은 좌표·시간 개념을 검증 가능한 형태로 설명하기 위한 예시이며 아직 엔진 실행 결과가 아니다. 0-based r,c, 가로 직선 road, 20Hz, travelTicks=20 가정. 빈 소켓과 물/지형은 JSON의 별도 레이어로 작성한다. ASCII는 원화가 아님.
### T01 — 인접 연결
```
      c0 c1 c2 c3 c4
r0    .  .  .  .  .
r1    .  .  M  .  .   M: 이동 가능한 E-W road (1,2)
r2    A  -  O  -  G   O: empty compatible socket (2,2); G: A 목표
r3    .  .  .  .  .
r4    .  .  .  .  .
r5    .  .  .  .  .
```
- A의 목표는 (2,4); M을 (1,2)→(2,2) 이동하면 단절된 동서 경로 연결. 옮기지 않으면 단절로 목표 실패. 프리뷰에 missing link와 진행 화살표.
- 실제 첫 레벨은 A가 target에 도달하기 전 명령 창이 3초 이상 되도록 spawn tick/속도/위치를 조정. 위 예시 travelTicks=20의 초기 도달 시각은 약 2초이므로 C01 제작안에서 최소 3초 확보를 위해 A spawn 지연(예: 40 ticks) 또는 travelTicks 조정 후 solver 확인. 폭 3초 미만이면 재설계한다.
- 목적지 반대 방향/잠금 등 거부 케이스는 타일 예산을 소비하지 않는다. 정답 witness·state hash는 구현 후 실제 solver 출력으로 기록.
### T02 — 시간창이 겹치는 한 칸
```
      c0 c1 c2 c3 c4
r0    .  .  .  .  .
r1    A  -  M  -  G   A가 M을 통과해야 함
r2    B  -  O  -  G   B가 비어 있는 O로 진입 예정
r3    .  .  .  .  .
r4    .  .  .  .  .
r5    .  .  .  .  .
```
- A spawnTick=0, B spawnTick=80 가정; 목표 예: A가 source에서 완전히 벗어난 약 3초 이후, B가 약 6초에 target을 예약하기 전까지 이동해야 함. **3~6초는 설명용 추정이며 실제 legal tick 경계는 occupancy/reservation core로 열거한다.**
- 이른 이동은 A 경로를 끊거나 점유 중이라 거부, 늦으면 B의 진입 예약/단절 발생. 성공·거부·실패가 각각 설명 가능해야 한다. A/B 진행 방향과 target 위험 표시.
- 점수: 두 개체 구조=2×100+50=250. 3별 조건은 실제 objective에 기록. 최소 목표/최고 별 모두 도달 가능한지 확인.
### T03 — 양쪽 소켓 선택 (변형)
T02와 달리 row 위/아래에 호환 target을 두고 필수 안전 경로, 보조 안전 목표와 서로 다른 진입 시간을 정의한다. 가능한 구조 결과를 계산하고 별 1/2/3이 구별되는 경우만 채택. 보조 목표 추가로 레벨을 불가능하게 만들거나 숨은 정책으로 점수 변경 금지.

## 6. 레벨 제작 파이프라인 (P1 기반, G1 이후 확대)
### 6.1 파일 구조·CLI (예정, P0 template 규약에 맞춰 확정)
- 앱 내 pure core와 JSON schema/catalog 분리. 원본 레벨 data와 생성 후보, solver report, published catalog를 별도 경로로 관리. 미검증 candidate/솔루션 witness는 앱 번들에 일반 플레이 데이터로 노출하지 않는다(튜토리얼/선택 힌트는 승인된 단서만).
- `apps/one-tile/tools/validate-levels.mjs`: schema + solver + fairness + 역호환/hash + catalog 중복 전수 검사. Node test.mjs에서 초기 fixture 반드시 실행.
- `apps/one-tile/tools/generate-levels.mjs --seed <seed> --template <id> --count <N> --out <scratch>`: P1에서 작은 seeded template/contract proof, G1 후 수백 후보 확장. 미존재 CLI를 이미 구현한 것으로 보고하지 않는다.
- `apps/one-tile/tools/rate-levels.mjs`: solver 출력과 레벨 메타데이터로 자동 difficulty score/report; validate + generation 파이프라인에서 재사용 가능한 함수. CLI exit 0은 해당 stage 검증 통과일 뿐 실제 재미 보장 아님.
- 출력: candidate JSON, templateId/templateVersion, seed/parameters, engineVersion/schemaVersion/catalogRevision, canonical hash, min/3별 witness 목록과 연속 창, rejectReason, difficulty vector/D, validator version, elapsedMs/steps, 품질 검토 상태. 경로·출력은 allowlist 및 scratch 기본, repo 외 임의 쓰기/입력 경로 traversal 금지.

### 6.2 템플릿·생성 알고리즘
1. 승인된 template ID/버전 선택: T01 단절 복구, T02 source 통과 시간차, T03 양쪽 선택, T04 순차 공유, T05 조건 분기, T06 교차 간격, T07 보호 구역 전파. 템플릿별 사용 가능한 world/handler/좌표 예약/actor 수/의도한 목표/파라미터 정의. 유체/건설/우주 handler 미구현 상태에서 대응 template 생성 금지.
2. **성공 상태 역설계**: 먼저 목표에 도달 가능한 구조/경로 상태를 만든다. 정답 타일을 target에서 인접 source로 한 칸 되돌린 시작 상태 후보를 만들고 source→target를 후보 witness로 기록. 시간차 템플릿은 source에도 사전 통과 조건 배치. source는 호환/비어 있어야 하고 terrain/ports 관계를 명시.
3. seeded PRNG(예: 명시적인 xorshift32, seed=0 처리 명세·fixture 고정)로 좌표/빈 소켓/스폰 간격/actor 속도/목표·보조를 제한 범위에서 변형. 변형마다 유효 좌표·연결·gate·포트 방향·필수 actor/goal 관계 검사. PRNG를 판정 core와 분리, seed와 generator revision을 함께 기록.
4. 동일 엔진으로 무조작 시뮬레이션, 모든 가능한 move+commitTick 열거, 별/목표/chain/해답 창 측정. 없음·무이동 성공·허위 chain·지나치게 좁은 window·불법/시간 초과·중복을 reject. 생성 역설계의 witness도 다시 검증해야 한다(후보가 자동 정답이라는 가정 금지).
5. 평가 score/tier 및 canonical signature 생성 후 후보 pool에 저장. UI/아트/단서·난이도·재도전 유도·시각적인 보상은 플레이 검수. 승인된 fixed catalog만 게임 번들 등록. 생성 seed로 자동 출시/기존 ID 교체/런타임 레벨 덮어쓰기 금지.

### 6.3 Solver exhaustive 규칙 및 성능
- core API: reset(level, seed)/step(command?)/canonicalState(status,tick,...). 실제 게임과 완전히 같은 판정·순서 및 seed. 렌더/clock/DOM/광고/파일/네트워크 액세스 금지.
- enumerator: 6 movable × 인접 방향 최대 4 = 24 source→target; 레벨 duration ≤360 ticks(18초). 최대 8,640 이동·tick 후보 + no-move. 각 후보 ≤360 step, 최대 약 3.11M core step/레벨(상한 예, 실제 pruning/caching·성능 실측 후 조정; 셀/actor 상한). 최초 30개는 완전 열거 필수.
- 최적화: no-move prefix snapshots by tick(immutable clone or canonical copy), legal move 검사 후 같은 tick branch를 복사·재생, terminal early stop, 정적 지형/port 검사 선행. prefix는 실제 pre-input state를 보존. 단 한 move 이후 추가 입력 없음. 정확성이 입증되지 않은 근사 pruning은 최종 validate 금지.
- pseudocode:
```
baseline, prefix = runNoMoveWithPreInputSnapshots(level)
if baseline.cleared: reject(NO_MOVE_CLEARS)
for tick in prefix.playableTicksBeforeTerminal:
  for move in candidateOrthogonalPairs(level):
    if not isLegal(prefix[tick], move): continue
    result = runToTerminal(clone(prefix[tick]), move)
    record(move, tick, result.safeIds, result.stars, result.chain, result.status, result.stateHash)
mergeAdjacentTicksPerMoveAndObjective()
verifyGateAndDifficulty()
```
- 같은 move, objective tier(최소/별3), 연속된 성공 tick을 별개 interval [start,end]로 유지. 시작/끝/개수·maxContiguousTicks·cue 적용 후 usable window 저장. 다른 move 또는 끊긴 tick 범위 합산 금지.
- hard caps: rows/cols≤6; duration≤360; legal pairs≤24; active actor≤8; 레벨당 total spawned actors≤12, hazard source≤8, hazard cells≤36, 단일 레벨 UTF-8 JSON≤128KiB(초기 개발 한도); 대표 검증 max simulated ticks≤3,110,760(8,641×360; prefix 추가 작업은 별도 카운터). bounded worker/시간 한도는 환경별 benchmark 후 config로 설정하고 실행 중단 시 UNKNOWN/TIMEOUT reject, 자동 성공 금지. 병렬 실행해도 동일 seed의 결정론적 결과 필드/stateHash는 동일(측정 elapsedMs/runtime 등 환경 의존 필드는 동등성 비교·semantic hash에서 제외). CI에서는 고정 catalog와 고정 seed fixture만, 대량 생성은 오프라인 개발 작업.
- 실패 코드: SCHEMA_INVALID, NO_MOVE_CLEARS, NO_LEGAL_MOVE, NO_WIN, NO_3STAR, WINDOW_MIN, WINDOW_3STAR, GOAL_UNREACHABLE, NONDETERMINISTIC, DUPLICATE, BUDGET_EXCEEDED, NEEDS_PLAY_REVIEW. 테스트 실패와 실행 한도 초과·미검증을 구분.

## 7. 난이도 자동 평가 엔진 (v0.1 initial)
자동 difficulty는 비교/정렬 도구이지 인간 체감치나 마케팅용 흥행 지표가 아니다. 최소 클리어 기준 D와 별3 도전 기준 D3를 각각 구한다. 사람이 실제 조작해 검증 후 수치 가중치를 변경할 수 있다(버전 관리).
| 요소 | 점수(최대) | 계산 |
|---|---:|---|
| 공간 판단 S | 25 | min(25, 3×max(0,G−1) + 2×max(0,G−W)), W는 해당 목표에 성공하는 서로 다른 move 수 |
| 시간 제약 T | 30 | 해당 목표 longest usable contiguous window: ≥3s=0, ≥2s=8, ≥1.5s=15, ≥1s=22, ≥0.75s=26, 그 미만=30(허용 바닥 이하 reject) |
| 동시성 A | 20 | min(20, 5×max(0,K−1)), K=성공 witness 중 최대 동시 활성 actor/독립 위험의 합(같은 개체/같은 위험군 중복 없음) |
| 연쇄/출발 영향 C | 15 | min(15, 5×max(0,요구 대상 수−1) + (source 선행 통과/보호 제약 존재 시 5, 아니면 0)) |
| 규칙 조합 R | 10 | min(10, 5×max(0,Rcount−1)), Rcount=필수 신규/기존 규칙 그룹 수 |
D=S+T+A+C+R (0~100). 최소/3별 각각 W, window, witness를 별도로 계산. K는 모든 성공 witness 중 동시 활성 actor와 독립 위험군 합계의 최소 peak를 사용, 남은 조건도 동일 objective 기준. G와 성공 move/tick cardinality를 함께 보고하며 점수 하나로 모든 실패를 설명하지 않는다.
| tier | score 구간 | 제작 지침 |
|---|---:|---|
| E 입문 | 0~19 | 명확한 1타일/목표, 넓은 창 |
| N 초급 | 20~39 | 선택 방향/출발 칸·기본 시간차 |
| I 중급 | 40~59 | 복수 목표 및 서로 다른 시점 |
| A 상급 | 60~79 | 여러 합법 후보·연쇄/위험 조합 |
| M 마스터 | 80~100 | 복합 사건과 공간·시간 동시 판단 |
- 예: G=5, W=2, 창=1.6s, K=3, 요구 3개·source 선행, Rcount=2면 S=18,T=15,A=10,C=15,R=5 → D=63(상급 후보). 숫자는 공식 예시이고 실제 레벨 수치 아님.
- 목표 chapter profile과 D band가 다르면 다른 파라미터를 조정하거나 배치 변경; score를 억지로 맞추기 위해 actor/타일 과다 배치, 창 축소, 의미 없는 후보 덧붙이기 금지. 자동 D가 낮아도 실제 난이도가 높은 레벨은 UI/원인을 개선하고 설계자 override 사유 기록.
- D3 > D가 자연스러운 경우 선택적 완벽 도전 제공. 역전되면 평가 입력/목표 정의 검토(최소/별3 조건 중첩 필수), 기계적으로 수치를 강제 정렬하지 않는다.
- 평가와 QA report는 버전 관리, published level ID 기반 save는 유지. 저장 record를 일방 재계산/보상 회수 금지.

## 8. 중복·공정성·카탈로그 승인
- canonical signature: 시각적 skin/장식/표시 ID 제외, normalized terrain+ports+movable+sockets+actor goal reference+travel/spawn 상대 tick+hazard rules+objectives+solution shape, stable ordering(충돌 우선순위에 영향을 주는 stable ID 순서·참조 관계는 정규화 후에도 보존). 회전/대칭은 포트와 방향/경로 우선순위까지 동형 변환되는 경우만 비교; 시간 순서까지 같으면 실질적 중복 제거. 단순 색상/템포 변화만 다른 후보는 유니크 콘텐츠로 세지 않는다. 확실한 signature 중복은 reject, 유사도 후보는 검토.
- 모든 approved stage: baseline 실패, ≥1 최소 성공 move 및 ≥1 3별 move, 별 thresholds attainable, 필수 안전, 연속 window, 결정론 2회 재생, 유한 실행, 성공과 실패 원인 설명 가능, 좁은 화면에서 보드 전체 가독성.
- 오답 선택이 존재하는 레벨(초반 tutorial 예외)에는 적어도 1개의 합법이지만 목표 미달인 이동 또는 시간대가 있어야 함. 무의미한 decoy/랜덤 운 판정 금지. 정답 후보가 많아도 의미 있는 해답이면 허용.
- catalog 승인 status: draft→solver_pass→human_play_review→approved→shipped. 자동 생성물은 solver_pass까지만 자동 전환. 변경 시 revision 증가 및 witness 재검증, 승인 없이 이미 출시된 레벨의 저장 키/정산 기준 변경 금지.
- 자동 QA report: levelId/revision, template, seed, legal G/W, accepted intervals min/3star, cue/window, D/D3/벡터, noMove status, required events, expected stateHash, reject reasons, duplicate group, run time. CI 요약은 counts/실패 ID/원인/hash, 전체 replay는 fixture로 보존.

## 9. 밸런싱 및 사용자 테스트
G1 첫 10레벨: GDD에서 정한 관찰 목표 유지(20명 권장, 3초 이해 ≥80%, 첫 판 ≥70%, 5판 연속 ≥50%). 30레벨 후 G2 평가 확대. 목표는 가정; 표본·기기·첫 방문/재방문 기준·데이터 미확보 구간 명시.
| 지표(동의 기반 로컬/관찰 우선) | 권장 해석/개선 |
|---|---|
| 레벨별 첫 시도 성공률 | 입문 80~95%, 초급 60~80%, 중급 40~65%, 상급/마스터 25~50% 가설. 낮아도 반복 성공/만족 확인 후 조정 |
| 평균 시도 수 / 이탈 | 연속 3레벨 이탈 증가 시 난이도 급증/오류 분석, 쉬어가기 배치 |
| 잘못된 드래그·거부율 | 잘못된 target 표시/소켓 hitbox/접근성/규칙 안내 검토 |
| 실패 사유 분포 | early/late, wrong move, collision/hazard, invalid input, timeout 구분; 타이밍 실패 과다면 cue/window 개선 |
| 3별 비율·재도전 | 3별 불가능하면 레벨 reject, 너무 쉬우면 보조 목표 재검토; 과금/광고 강요 금지 |
| 완료 시간/세션 길이 | 짧은 스테이지, 다음/재도전 명시; 광고 대기 시간과 순수 플레이 분리 |
- 첫 10×3(초안/튜닝/회귀) 소규모 관찰; 유저 분포 없이는 수치 확정 금지. 평균만 판단하지 말고 하위 기기/화면 크기/경험별 문제 구분. D1 30%, D7 10%는 GDD의 목표이지 현재 실제 수익/성공 지표 아님.
- 표준 앱 분석 SDK/추적·전송 없음. 실제 통계는 별도 승인된 경로/동의 후 집계; 개인 데이터나 리플레이 무단 업로드 금지. 콘텐츠 자동 출시·UA·실광고 등은 별도 승인.

## 10. 후속 성장: 마을 복구 (P7 후보, MVP 제외)
- 각 levelId의 최고 별 합계 S를 단순 성장 지표로 사용. 5/15/30/45/60/90별 등 예시 milestone에 장난감 건물/조경/차량 외형/테마 해금(최종 가격·목표값은 플레이 테스트 후 확정). 마을은 기능적 업그레이드가 아닌 시각적 수집 공간, 세계관/고유 원화 유지.
- 별은 소비하지 않는 누적 기록. unlock ID는 1회, 이미 얻은 건물 중복 지급 금지, 기존 기록 저장 및 이전 버전 migration. 게임 성능/타일 이동 횟수/타이머/정답을 바꾸지 않는다. 강제 광고, 과금, 뽑기, 신규 재화·서버·계정 제외.
- UI: 홈에 복구된 마을/진행률과 다음 milestone 안내. 플레이 보드와 별개, 레벨 선택·재도전보다 우선하지 않음. 접기·펼치기, 작은 화면·오프라인 검수. G2 후 사용자 승인 및 인프라 범위 검토 다음에만 실제 개발.

## 11. 실행 및 수용 기준 요약
- P1: core, schema, exhaustive solver, small seeded template generator proof, score engine과 report 골격. acceptance: 작은 fixture 전수 PASS(무이동/불법/점유/경계/모든 목표/최고별/연속 창/seed/hash/시간 한도/중복), 고정 seed 재생 재현, generated candidate reject fail-closed, real frame-independent outcome. 구현 전에는 명세만.
- P3/G1: 수작업 설계 C01~10, 각 level witness와 D/D3 보고, 좁은 화면 및 실제 입력 검수, 서둘러 자동 후보를 출시하지 않음. G1 실패 시 20개 확장 보류.
- P4: R/F handler/filter, 30개 전수 검증·검토, 고정 catalog. 생성 도구는 30레벨 제작·회귀 지원용; 미검수 대량 출시 금지.
- P7: G2+별도 승인 후 100레벨 확장, 수백~수천 오프라인 후보, 마을 cosmetic, 일일 도전. 신규 handler는 별도 작은 PR. 자동 생성 무제한 runtime/랭킹/실광고/서명/스토어 미포함.
- 정확한 head의 Factory required checks, app 등록 이후 `node scripts/validate-apps.mjs`, `node scripts/test-app.mjs one-tile`, `node scripts/build-app.mjs one-tile`; 문서 전용 변경은 앱 대상 테스트·APK/AAB N/A. 이전 단계 기록·라이선스·보안·기기 결과는 [작업 지시서](../ONE-TILE-WORK-ORDER.md)와 동일.

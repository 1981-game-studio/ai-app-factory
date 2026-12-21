# 점프업 상세 작업 이력

아래는 기존 작업 지시서의 원문 스냅샷이다. 당시 상태를 보존하며 최신 상태는 JUMP-UP-WORK-ORDER.md 및 GitHub에서 확인한다. 일상 재개 시 전체 이력을 읽지 않는다.

# 점프업 (Jump Up!) 개발 작업 지시서 / 세션 인계

최종 확인: 2026-12-12 (KST). 이 문서는 새 채팅/세션에서 개발을 재개하기 위한 기준이다. 아래 PR/CI 상태는 스냅샷이므로 재개 시 GitHub에서 다시 확인한다.

## 1. 작업 대상과 절대 원칙

- 저장소: https://github.com/1981-game-studio/ai-app-factory
- 앱 ID: `jump-up`, 경로: `apps/jump-up`, 기본 브랜치: `main`.
- 저장소 `AGENTS.md`, `docs/AI-OPERATIONS.md`, 앱 README를 먼저 읽는다. 다른 앱이나 저장소는 변경하지 않는다.
- 사용자 표현 "ㄱㄱ", "고고", "다음 작업"은 이 지시서에서 아직 완료되지 않은 다음 작업의 진행 요청으로 해석한다. 기존 PR/CI를 확인하고 중복 구현하지 않는다.
- 소스 코드는 사용자 요청이 없는 한 채팅에 나열하지 않는다. 결과, PR, 검증 결과, 미완료 사항 중심으로 한국어 보고한다.
- 기존 12종의 시각적 완성도를 먼저 높이고 나서 신규 캐릭터를 추가한다. 모든 캐릭터는 고유한 개그 연출이 필수다.
- 시각 퀄리티 기준은 야쿠르트 아줌마. 임시 도형, 단순 색상 변경, 저해상도 확대, 이미지 덧대기 같은 땜빵을 완성본이라고 하지 않는다. 필요시 독립 신규 원화/스프라이트를 제작하고 실제 이미지 검수 후 적용한다.
- 김부장의 대머리/가발 이탈 효과는 반드시 유지한다.
- 승인된 홈 디자인(위에서 내려다보며 12종 SD 캐릭터가 카메라를 올려다보는 단체 구도), 전체 화면 구도, 시작 전 1P/2P 선택, 게임 전용 스플래시, 폴드 대응을 유지한다. 스튜디오 로고 및 "동네에서 우주까지" 문구는 재도입하지 않는다.
- 기존 사용자 저장 데이터, 캐릭터 ID/팀 인덱스, 코인, 기록, 일일 미션, 난이도 및 보상 정산의 호환성을 유지한다. 계정 연동/온라인 랭킹, 새로운 과금, 실광고, 서명 및 출시 작업은 별도 승인 전 보류한다.

## 2. 현재 기준과 미완료 PR

마지막 확인 기준 배포 버전: v0.19.2. main 기준 PR #99 병합 커밋 `e58202e3308282acbc390e61cbcbadc9793dcb37`.

| PR | 내용 | 확인 상태 |
| --- | --- | --- |
| [#90](https://github.com/1981-game-studio/ai-app-factory/pull/90) | 일일 미션 및 특별 팀 | 병합 |
| [#93](https://github.com/1981-game-studio/ai-app-factory/pull/93) | 12종 개그 모션 개선 | 병합, 새 원화 교체는 미완료 |
| [#94](https://github.com/1981-game-studio/ai-app-factory/pull/94) | 스프라이트 아틀라스 검사 강화 | 병합 |
| [#95](https://github.com/1981-game-studio/ai-app-factory/pull/95) | 시작 시 캐릭터 선택 | 병합 |
| [#98](https://github.com/1981-game-studio/ai-app-factory/pull/98) | 스튜디오 인트로 제거, 게임 전용 스플래시 | 병합 |
| [#99](https://github.com/1981-game-studio/ai-app-factory/pull/99) | 폴드/태블릿 4:3 신규 아트워크 | 병합, main CI 통과 |
| [#100](https://github.com/1981-game-studio/ai-app-factory/pull/100) | 펼친 폴드의 4:5 전환 기준 보정 | 열린 상태, CI 전체 통과, 자동 병합 요청 Action failed |
| [#101](https://github.com/1981-game-studio/ai-app-factory/pull/101) | 점프업 선택적 APK/AAB 산출물을 수동 실행으로 전환 | 열린 상태, 선택적 워크플로 포함 5개 성공, 필수 검증 진행 중 |

- #100 head: `986c996c9f617d42985016a36a333ccd799b9cdf`; [필수 검증](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48984900112) 성공 확인.
- #101 head: `ae19fba364c0dece120196ee23be5828626493a5`; [필수 검증](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48985384628) 진행 중인 상태로 확인.
- #99 기반 [테스트 광고 APK](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48984204271/artifacts/16621330310)는 참고용 이전 산출물이며, #100/#101 반영본이라고 표시하지 않는다. 보관 기간 만료 가능.
- 폴드 실제 기기에서 화면 및 스플래시 검증은 아직 완료되지 않았다. CI 통과만으로 육안 검수를 대체하지 않는다.

- #102 작업 지시서 PR의 최초 head `9e3dedfbefb24df02c9e7098b199f2f47f6335be` 필수 검증 성공. 자동 병합 요청 역시 Action failed. 이 검수 기록으로 head가 바뀌므로 새 CI 결과 재확인 필요.

## 3. 작업 재개 순서

### P0 — 열린 PR 정리

1. #100/#101 최신 상태, 실제 head SHA, 필수 검증 결과, 충돌 여부, main 반영 여부 확인.
2. 필수 검증이 통과한 PR만 저장소의 병합 정책에 맞춰 처리한다. 자동 병합 실패/권한 부족이면 정확한 오류와 PR 링크를 보고한다. 검사 우회, 강제 푸시, 보호 규칙 완화는 금지한다.
3. 병합된 최신 main 기준으로 다음 독립 작업 브랜치를 생성한다. 중복 작업이나 오래된 PR 덮어쓰기를 금지한다.

### P1 — 기존 캐릭터 12종 퀄리티 검수 및 개선 (다음 개발 작업)

- 우선 검토 순서는 **김부장 → 덕후 → 여고생**. 이 세 캐릭터를 먼저 실제 스프라이트/프레임과 인게임 렌더링 기준으로 야쿠르트 아줌마와 비교한다.
- 이어서 나머지 기존 캐릭터도 전수 검수한다. #93/#94에서 저해상도 교체 우선 대상으로 지목된 헬스장 캐릭터(gym), PC방 직원(PC clerk), 예비군(reserve soldier)도 빠뜨리지 않는다. 실제 명칭/ID는 최신 소스와 맞춘다.
- 비교 기준: 실루엣과 표정의 개성, 디테일, 선/명암 및 색감, 프레임 일관성, 널뛰기 접지/착지, 대기·성공·실패·고유 개그 연출, 실제 화면 가독성.
- 단순 코드 효과만 덧붙여 부족한 원화를 완성 처리하지 않는다. 필요한 캐릭터는 신규 원화와 포즈를 만들고, 개그 연출을 각 캐릭터의 설정과 연계한다. 구체적인 신규 개그는 제안/구현 시 기존 설정과 충돌하지 않도록 검토한다.
- 기존 아틀라스 규격과 런타임 매핑은 실제 소스에서 확인한다. #94의 1536×1152 / 48개 셀 검사, 투명도/고유 프레임 및 필요시 3배 단순 확대 검사를 활용한다. 자동 검사는 미술 품질의 충분조건이 아니다.
- 기존 야쿠르트 아줌마를 비교 기준으로 보존하고 김부장 가발 이탈을 회귀 검증한다. 캐릭터 ID/팀 인덱스/보유 기록/선택 흐름을 깨지 않는다.
- 한 캐릭터 또는 작은 검수 단위별로 결과와 남은 문제를 기록하고, 실제 생성된 이미지가 없는 경우 교체 완료라고 보고하지 않는다.

### P1 검수 기록 — 2026-12-12 1차

main #99의 실제 PNG 아틀라스 6개를 GitHub에서 읽어 48셀 시트를 육안 비교하고, game.js의 캐릭터별 프레임 매핑과 effects.js의 개그 정의를 대조했다. 이는 시트 단위 1차 검수이며, 기기 렌더링·개별 셀의 원본 크기 비교·동작 테스트는 미완료다.

| ID | 캐릭터 / 실제 파일 | 1차 판단 및 다음 조치 |
| --- | --- | --- |
| 6 | 요구르트 아줌마 / anim-yogurt-v120.png | 기준 유지. 모자·가방·병, 저글링과 착지 실패의 표정/실루엣이 분명함. |
| 4 | 김부장 / anim-boss-v098.png | 기존 원화 유지 우선. 안경·정장·가방, 가발 비행→대머리 노출→회복 포즈가 분명함. BOSS_QA_CLIPS 및 결재 서류 효과 보존. 실제 재생 속도와 긴 비행에서 가발 동작이 자연스러운지는 추가 검수. |
| 0,1 | 빨간/파란 오타쿠 / anim-red-v050.png, anim-blue-v050.png | 신규 원화 개선 우선 후보. 두 시트의 실루엣·포즈 구성이 매우 유사하고 주된 차이가 색상으로 보임. 기존 열혈 덕질/게임 패드 개그를 원화 포즈와 소품에 반영하여 서로 다른 인물로 구분. ID·팀 순서 유지. |
| 3 | 아이돌 덕후 / anim-fangirl-v097.png | 기존 분홍 응원봉·하트·표정 개성 유지. 여고생과 유사한 머리/안경 실루엣은 차별화 검토. 팬심 폭발 포즈는 유지. |
| 5 | 수능 여고생 / anim-student-v180.png | 책·공중 자습·종이 날림·실패 포즈가 이미 있어 보존 우선. 교복/책/표정의 화면 가독성과 아이돌 덕후와의 구별성은 추가 검수. STUDENT_AIR_POSES 및 고유 결과 포즈 보존. |

이번 단계는 검수만 완료했으며 원화 교체나 런타임 수정은 수행하지 않았다. 새 이미지는 원본·투명도·48셀 프레임·기기 동작 확인 전 적용 완료로 기록하지 않는다.

### P1 검수 기록 — 2026-12-12 2차

main 기준 커밋 `e58202e3308282acbc390e61cbcbadc9793dcb37`의 나머지 6개 PNG 아틀라스를 GitHub에서 직접 읽어 실제 8열×6행 이미지를 육안으로 확인했다. 1차 기록과 합쳐 12종의 시트 단위 전수 검수가 끝났다. 개별 프레임 픽셀 검사, 104px 실제 렌더링, 브라우저 재생 및 기기 검증은 별도 미완료다.

| ID | 캐릭터 / 실제 파일 | 2차 판단 및 다음 조치 |
| --- | --- | --- |
| 2 | 용팔이 아저씨 / anim-guest-v071.png | 유지 우선. 장발·수염·선글라스·노란 상의와 공중 자세가 개성 있음. 실패 시 당황·머리 긁기·어깨 으쓱이 보이지만 공중 고유 개그는 다른 고품질 캐릭터보다 약하므로 기존 안경 효과의 실제 재생 검수 필요. |
| 7 | 치킨집 사장님 / anim-chicken-v120.png | 유지 우선. 앞치마와 치킨통, 공중에서 닭다리 받아먹기, 만족 표정, 떨어뜨린 닭다리와 좌절 자세가 명확함. |
| 8 | 택배 기사 / anim-courier-v120.png | 유지 우선. 파란 모자와 상자, 열린 상자에서 튀어나온 오리·컵·패드를 다시 잡는 장면, 넘어져 물건을 쏟는 실패 자세가 명확함. |
| 9 | 헬스장 형 / anim-gym-v120.png | 신규 원화 교체 1순위. 기존 64px 계열의 거친 픽셀·반복 팔 자세·단순 표정이 확인됨. 초록 운동복, 덤벨은 유지하고 체형·근육·자신감과 공중 덤벨 코미디를 독립 포즈로 설계. |
| 10 | PC방 알바 / anim-pc-v120.png | 신규 원화 교체 2순위. 보라 후드·안경·휴대 기기는 식별되지만 자세와 표정 변화가 작고 오타쿠와 실루엣 중복 위험. 기존 키보드 개그를 반영하여 업무 소품 및 피곤한 표정, 공중 키보드 조작과 실패 포즈를 차별화. |
| 11 | 예비군 아저씨 / anim-reserve-v120.png | 신규 원화 교체 3순위. 군복·모자는 식별되나 헬스장과 유사한 얼굴/몸통, 반복 자세와 공통 효과가 눈에 띔. 모자와 군복 유지, 느슨한 예비군 태도와 모자 회수/경례의 개그 포즈 검토. |

**다음 실행 순서 (사용자 23:36 KST 지시로 변경):** P0 병합 상태 재확인 → 김부장(ID 4) → 아이돌 덕후(ID 3) → 수능 여고생(ID 5) 신규 리뉴얼 및 검수 → 헬스장(ID 9) → PC방(ID 10) → 예비군(ID 11) → 빨강/파랑 오타쿠(ID 0/1) → 12종 실제 재생과 개그 검수 → 신규 캐릭터. 앞선 검수에서 확인한 저해상도 후보는 유지하되 사용자 지정 세 캐릭터의 우선순위가 앞선다.

### P0 재확인 — 2026-12-12 23시대 KST

- #100: open, mergeable=true, head `986c996c9f617d42985016a36a333ccd799b9cdf`. [Factory required checks](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48984900112) 성공. 자동 병합 재요청은 `UNKNOWN: Error code: UNKNOWN; Error: Action failed`로 실패.
- #101: open, mergeable=true, head `ae19fba364c0dece120196ee23be5828626493a5`. [Factory required checks](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48985384628) 진행 중. 나머지 다섯 워크플로 성공. 병합 요청하지 않음.
- #102: open, mergeable=true, 갱신 직전 head `d6d5ee8167f4e87c374d4fa526337f31d72e82a9`. 해당 [Factory required checks](https://github.com/1981-game-studio/ai-app-factory/actions/runs/48985959216) 성공. 자동 병합 재요청도 동일한 `Action failed`로 실패. 이 문서 갱신으로 head가 바뀌므로 새 검증 필요.
- main 기준은 여전히 #99. 세 PR 모두 조회 시 충돌 없음/미병합. 지시서는 main에 없어 #102의 `docs/jump-up-work-order` 브랜치에서 읽음. 필수 검사 우회나 직접 main 수정 없음.
- 이번 변경은 #102 문서 갱신만 수행. 소스/에셋/저장/권한/릴리즈 변경 없음. 로컬 대상 테스트와 수동 APK 빌드는 수행하지 않음. 새 캐릭터 PR은 P0 정리 후 최신 main에서 생성한다.

### P1 우선 리뉴얼 확정 — 2026-12-12 23:36 KST

사용자 요청: "김부장/아이돌덕후/수능여고생 셋부터 리뉴얼". 세 캐릭터부터 독립 신규 원화와 포즈로 개선한다. 아래 세부 연출은 제작 제안이며 완성 또는 승인된 신규 원화가 아니다.

| 순서 / ID | 원화 방향 | 고유 개그 및 보존 조건 |
| --- | --- | --- |
| 1 / 4 김부장 | 큼직한 머리, 정장과 느슨한 넥타이, 안경과 서류가방, 권위적인 표정과 당황한 표정 대비 | 점프 중 가발 분리 → 대머리 노출 → 가발을 잡으려 허우적 → 회복. 기존 가발 이탈과 BOSS_QA_CLIPS, 결재 서류 효과 유지. |
| 2 / 3 아이돌 덕후 | 팬클럽 스타일 사복, 응원봉과 포토카드, 밝은 표정과 독립 실루엣 | 공중 응원봉 흔들기 → 팬심 폭발 → 착지 때 소품을 챙기며 당황. 기존 응원봉/하트 개그 유지, 여고생과 명확히 차별화. |
| 3 / 5 수능 여고생 | 교복과 책가방, 문제집, 피곤한 눈과 집중 표정, 덕후와 다른 헤어/소품 실루엣 | 공중 자습 → 문제집/시험지가 날림 → 종이를 붙잡는 허둥지둥 → 실패 시 좌절. 기존 STUDENT_AIR_POSES 및 결과 포즈 유지. |

- 야쿠르트 아줌마 원화와 동일한 수준의 디테일·명암·표정 변화·프레임 일관성을 목표로 삼는다. 캐릭터별 원화, 48셀 포즈, 투명도/가독성/접지, 게임 내 고유 개그를 실제로 확인한다.
- 기존 파일명/ID/포즈 계약과 저장 호환성을 확인하고, 기존 원화는 후보 검수 완료 전 교체하지 않는다. 임시 도형, 색상 변경, 확대, 덧붙이기는 신규 리뉴얼 완료로 인정하지 않는다.
- 개별 캐릭터 또는 독립 검수 단위별 PR. 선택적 APK는 별도 요청이 없으면 빌드하지 않는다. 필수 gate는 유지한다.
- 이번 세션에서 신규 원화 제작/업로드 및 앱 소스 변경은 수행하지 않았다. P0 미해결 및 실제 아틀라스 생성·검증이 남았다.
- P0 최신 확인: #100 open/mergeable, head 986c996c9f617d42985016a36a333ccd799b9cdf, Factory merge gate 48984900112 success. #101 open/mergeable, head ae19fba364c0dece120196ee23be5828626493a5, Factory merge gate 48985384628 in_progress. #102 open/mergeable, 갱신 직전 head 1bb6fa60a9e5f3a7928dc673f2e08b0efd7d5cba, Factory merge gate 48986255058 success. 문서 갱신 후 새 head CI 재확인 필요. 기존 자동 병합 오류가 해결되었다는 증거 없음. main은 #99 기준.

### P1 김부장 리뉴얼 후보 전처리 — 2026-12-12 23:41 KST 세션

- 사용자가 새 김부장 8×6 원화 PNG(1448×1086, RGBA)를 제공하고 교체를 승인함. 기존 ID 4 / `anim-boss-v098.png`와 육안 비교: 신규 정장/안경/서류가방, 가발 이탈과 회수, 마지막 대머리 오열 포즈 확인.
- 로컬 후보 `anim-boss-renewal-candidate.png`: 원본 픽셀 확대 없이 192×192 셀에 배치, 공중 프레임의 경계는 알파값을 기반으로 조정, 지상 포즈 접지 기준 y=185, 미세 알파 잔여 제거. 1536×1152 RGBA, 48개 고유 비어 있지 않은 투명 셀, 3배 최근접 확대 아님을 Python/Pillow/NumPy로 검사 통과. 104px 프레임 검수 이미지 생성. 후보 SHA-256 `4571fa0903534f5772f1a0ff790e217ccebd65d511bb648f9cba9f09132cd17e`. 후보 파일은 해당 채팅의 다운로드 파일로 제공하며 저장소에 아직 업로드되지 않음.
- 기존 `BOSS_QA_CLIPS` (idle 0–3, prep 4–8, rise 9–15, air 16–20, fall 21–22, land 23–35, success 36–41, fail 42–47)와 신규 포즈 흐름 대조. 앱 소스, 캐릭터 ID 및 저장 데이터 변경 없음. 실제 저장소 atlas-qa.mjs 실행, 전체 앱 테스트, 게임 재생 및 기기 검증은 미수행.
- P0 재조회: #100/#101/#102 모두 열린 상태/충돌 없음, 필수 Factory merge gate 각각 48984900112 / 48985384628 / 48986559528 성공. 세 PR의 자동 병합 요청 모두 `UNKNOWN: Error code: UNKNOWN; Error: Action failed` 실패. main 직접 변경 또는 검사 우회 없음. 이 문서 변경 후 #102 새 head CI 재확인 필요.
- 로컬 Git 접근도 `Could not resolve host: github.com`로 실패. P0 해소 후 후보 PNG를 확보하여 최신 main 기준 독립 김부장 PR을 만들고 대상 앱 테스트 및 실제 동작 검증부터 재개. 그다음 덕후, 여고생 순서 유지.

### P0 병합 오류 조치 — 2026-12-12 23:48 KST

- 자동 병합 API의 기존 `UNKNOWN: Error code: UNKNOWN; Error: Action failed`는 CI 실패가 아님. 저장소 설정 `allow_auto_merge=true`, `allow_squash_merge=true`, 연결 권한 admin/push 확인. 자동 병합 API 자체의 상세 원인은 미확인.
- #100/#101/#102 최신 PR head 필수 검사 각각 48984900112 / 48985384628 / 48987291225 성공. #100/#101의 선택적 워크플로도 모두 성공.
- #100 및 #101은 기존 필수 검사와 정확한 head SHA, 충돌 없음 및 변경 범위 확인 후 일반 Squash Merge API로 성공적으로 병합. main 병합 커밋 각각 `8ca6c6f51992088313b80aec0f0ba15087624fab` / `99b0e0638ed0a37df29a5aa6b71c9c69bda9ab2d`. 보호 규칙 및 필수 gate 변경/우회 없음. 기존 #100 push CI 일부는 후속 병합 직후 취소되었고 #101 push CI가 진행 중이므로 최신 main의 CI 확인 필요.
- #102 이 문서 갱신 이후 새 head 필수 검사 확인 및 병합 필요. 신규 캐릭터 및 실제 기기 검증은 이번 세션에서 수행하지 않음. 김부장 후보 PNG 확보 후 최신 main에서 P1 진행. 자동 병합 API 자체의 오류가 해결된 것으로 기록하지 않는다.

### P2 — 신규 캐릭터 확대

- P1에서 기존 12종 개선과 개별 개그 연출 검수가 끝난 뒤 시작한다.
- 동네에서 볼 만한 인물 중심으로 후보를 구성하고 기존 캐릭터와 실루엣, 직업/개성, 소품, 개그 연출이 중복되지 않게 한다.
- 수량 확대보다 원화와 인게임 품질을 우선한다. 신규 캐릭터가 기존 저장 데이터를 변경하지 않도록 ID/팀 호환성을 점검한다.

### P3 — 게임성, UI 및 출시 준비

- 초반/중반/후반 난이도와 반복 플레이 동기, 돌파 미션 밸런스, 코인 소비 콘텐츠를 실제 게임 테스트를 바탕으로 검토한다. 기존 돌파 관문 PERFECT 요구치 5/7/10/12/15 및 현재 타이밍 구조를 기준으로 하며 변경 시 근거와 테스트를 남긴다.
- 홈/선택/결과 화면, 폴드 접힘·펼침, 스플래시 실제 기기 검수.
- 계정/랭킹 및 정식 과금/출시는 보류 상태를 유지한다.

## 4. 테스트와 APK 정책

- 일상 작업: 소스/원화 수정 → 대상 앱 테스트 → 리뷰 → PR → 필수 CI 확인 → 정책에 따른 병합.
- 매번 설치 파일을 생성하거나 다운로드 링크를 전달하지 않는다. 주요 기능 완료, 기기 검증이 필요한 경우 또는 사용자 요청 시에만 별도 산출물 작업.
- #101 병합 이후 선택적 Android 및 테스트 광고 APK/AAB 워크플로는 자동 PR/push에서 점프업만 제외한다. 필수 merge gate의 내부 APK/AAB 빌드·검증은 유지한다. #101이 병합되기 전에는 기존 자동 빌드가 계속 발생할 수 있다.
- 필요 시 Actions의 `Build test ads APKs`에서 `app=jump-up`을 선택해 수동 실행한다. 표준 Android 산출물/AAB는 `Build Android apps`에서 `app=jump-up` 선택. 서명은 기존 승인 절차 유지.
- 대상 앱 테스트: `node scripts/test-app.mjs jump-up`. 저장소 필수 검증을 유지하고 수행하지 않은 검사나 APK 빌드를 성공 처리하지 않는다.
- 자동 병합은 저장소 AGENTS 규칙을 따른다. 병합 전후 검증 상태 및 실제 기기 검증을 분리 보고한다.

## 5. 지속 갱신 규칙 (채팅 종료 대비)

- 작업 단위가 끝날 때마다 이 파일의 최신 기준 커밋, 열린 PR/CI 결과, 완료·미완료 항목, 다음 작업을 갱신한다. PR 본문에도 변경 내용·검증·미해결 문제를 남긴다.
- 문서 상태를 GitHub 사실과 대조한다. 오래된 상태를 추정으로 갱신하지 않는다. 문서-only 갱신은 가능하면 docs 경로에서 진행하여 불필요한 APK 작업을 피한다.
- 다음 세션에 긴 설명이 없더라도 이 파일을 읽고 최신 PR을 확인한 다음, 완료 항목을 건너뛰고 P0/P1 순서로 계속 진행한다.
- 보고 형식: 이번 작업 / PR 링크·head / 테스트·CI / 병합 상태 / 미검증 사항 / 다음 작업. 코드 전문은 기본적으로 출력하지 않는다.

## 새 채팅 시작 문구

> 점프업 작업 재개. 1981-game-studio/ai-app-factory의 docs/JUMP-UP-WORK-ORDER.md를 읽고 최신 PR과 main을 확인한 후, 미완료 작업부터 진행해. APK는 필요할 때만 별도 빌드하고 코드 전문은 보여주지 마.

## 2026-12-13 — 캐릭터 리뉴얼 #108–#112

- P1: 김부장(4) → 아이돌 덕후(3) → 수능 여고생(5) → 헬스장(9) → PC방(10) → 예비군(11) → 빨강/파랑 오타쿠(0/1) → 전체 12종 재생/개그 검수. 12종 시트 1차 육안 검수 완료, 김부장·아이돌 덕후 리뉴얼 병합 완료, 나머지 리뉴얼/기기 검수 미완료. 용팔이(2), 치킨(7), 택배(8), 요구르트(6)도 검수.
- 김부장(4): #104 squash 병합 완료. `anim-boss-renewal.png` 적용, SHA-256 `4571fa0903534f5772f1a0ff790e217ccebd65d511bb648f9cba9f09132cd17e`. PR head `83e78446e31bdd302be1485e479e50076ddd37aa` Actions 6/6 성공, 가발/서류 효과 및 포즈 계약 유지, 실기기 재생과 main push CI 미확인. 
- 아이돌 덕후(3): #106 squash 병합 완료. `anim-fangirl-renewal.png`, SHA-256 `bf3698087f52054567557908fe10bea8e881913726bdcf530114ed44b44b246e`. PR head `31e6bdad59d02dfc0a862d1894ffb51a4c7885d3` Actions 6/6 및 main push CI 5/5 성공. Python 48개 비어 있지 않은 고유 셀/경계 통과, FANGIRL_FRAMES 유지. 실기기 재생 미확인.
- 다음 독립 작업: 수능 여고생(5), `anim-student-v180.png` 교체 후보. 교복/문제집/공중 자습·종이 날림, 덕후와 실루엣 분리. CLIPS 0–5 idle, 6–9 prep, 10–15 rise, 16–23 air, 24–29 fall, 30–37 land, 38–43 success, 44–47 fail. STUDENT_AIR_POSES normal [14,15,24,25], cloud [16,17,18,17,16], stratosphere [18,19,18,19,20], study [16,17,18,19,18,20], paper [20,21,22,23] 보존. 후보 제작/검수/업로드 후 독립 PR.

- #108 수능 여고생, #109 헬스장/PC방, #110 예비군, #111 빨강 오타쿠 병합 확인. #111 main push CI 5/5 성공.
- #112 파랑 오타쿠: SHA-256 4dbfea928b63c68928de96cd799d8ead9c840644930f932deeba8239054bb109. 테스트 크기 배열에 해시가 잘못 삽입된 오류와 후속 배열 구문 오류 수정. head 2531103062fc857a61c8dfea1f04e6581d7ff106 CI 6/6 성공, squash e62b69d387f7d9c2a200bc3dfe4f4aef1b640d6c main push CI 5/5 성공. 실기기 검수 미완료.

### 2026-12-13 — 12종 결과 동작 검수
- main #146 b6f0ba0, PR 필수 검사 [성공](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49082329455). 해당 main push 실행 기록 없음.
- jump-up/browser-qa에서 게임 animationFrame을 공유하는 실패·5콤보 복귀 모드와 경과 시간 표시 추가. 대기 중 김부장 47번 셀이 반전 시 0번으로 바뀌던 오류 수정.
- node scripts/test-app.mjs jump-up 통과. Chromium 360×760에서 12종 비행·결과 재생, 개별 격자, 반전과 430/480/760/940ms 경계 확인. 독립 리뷰·보안 검사에서 차단 사항 없음. 로컬 Gradle 부재로 Android 빌드는 필수 CI에서 확인.
- 원화 및 게임 실행 코드 변경 없음. 소품 효과와 실제 청취, 48셀씩 육안 평가 및 Fold 검수는 별도.

### 2026-12-13 — #147 병합 및 기존 12종 원화 1차 검수
- [#147](https://github.com/1981-game-studio/ai-app-factory/pull/147) head 8e50d4a685e1c8c0a72f89d413d74c3e4cfcb017, PR 6/6 및 [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49083040252) 성공. squash 자동 병합 74e39e879671f01b4dfee9eb1c1259dcdf51b301, main push 5/5 성공. 설치 파일 배포 없음.
- Chromium에서 12종 동시 비행·결과 재생 및 각 48셀을 104px 격자로 확인. menu-layout-qa.py 5건 통과(좁은 폰, 배너 폰, 펼친 Fold, 분할, 가로). 실제 Fold와 청취는 미검수.
- 김부장 가발 이탈·대머리·회수, 덕후 하트, 여고생 자습·종이, 요구르트 병, 치킨 닭다리, 택배 상자와 내용물 확인. 빨강 응원봉·안경, 파랑 패드, 헬스장 덤벨, PC방 키캡, 예비군 모자 동작 구분 가능. 용팔이는 마지막 어깨 으쓱 두 셀이 동일.
- Python/Pillow로 12개 SHA-256 및 투명 RGB 정규화 후 검사. 모두 1536×1152, 48셀 비어 있지 않음, 정확한 3배 확대 없음. 첫 4셀 하단은 캐릭터별로 일정. 김부장 7·47과 택배 45·46은 셀 경계 접촉. 104px에서 뚜렷한 신체 잘림은 보이지 않으며 실기기 확인 필요.
- node tools/atlas-qa.mjs --require-detail 개별 실행 11/12 통과. 기존 anim-guest-v071.png (SHA-256 접두사 79acf5542c) 46·47 동일, 고유 셀 47개로 실패. 원화 수정·임시 대체·검사 완화 없이 승인 대기로 분리. 실제 게임의 추가 효과와 기기 접지는 별도 검수.

### 2026-12-13 — 좁은 화면 보너스 소품
- #148 main 9c9e058 기준. 중앙 좌표만 검증하던 테스트에 실제 발판 좌표를 추가해 320px 폭, 배율 0.9, 1P 빨강, 진행률 0.34에서 소품 누락 재현.
- 최대 이동 폭과 여백을 기준으로 공간이 부족할 때만 안쪽으로 표시. 4개 화면·2개 배율·양쪽·12종·8개 이벤트·3개 시점 회귀 검사 및 node scripts/test-app.mjs jump-up 통과.
- Chromium에서 게임 상태를 보너스 비행 중간으로 설정해 실제 draw 호출. 320×480, 360×760, 673×695에서 소품 픽셀 출력 72/72. 실기기와 원화는 별도. 판정·저장·보상 변경 없음.

### 2026-12-13 — 발판 접지와 모션 감소
- [#149](https://github.com/1981-game-studio/ai-app-factory/pull/149) head 45e0a79, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49083901358) 포함 6/6 성공, squash 5a3916f, main 5/5 성공.
- 기본복 0·1·5의 대기·준비 셀별 하단 좌표로 발판 표시 위치 보정. 비행·결과 자세와 코스튬 제외. 모션 감소 설정에서는 5콤보 축하 시 수직 이동 생략. 일반 설정 최대 8px 유지.
- Chromium 360×760에서 게임 draw의 대기 스프라이트를 별도 캔버스에 그려 측정. 양쪽 빨강·파랑 3px, 여고생 1px 간격이 0px로 감소. 모션 감소 시 710ms 이동 8→0px. 보너스 출력 72/72 재확인. node scripts/test-app.mjs jump-up 통과. 실제 기기 판정은 보류.

### 2026-12-13 — 반복 입력 중 배경음 감쇠 유지
- [#150](https://github.com/1981-game-studio/ai-app-factory/pull/150) head d6ffb6f, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49084133049) 포함 6/6 성공. squash 7adaf46, main 5/5 성공.
- Chromium에서 super·miss·warning·voice4 직후 포인터 및 키 입력으로 배경음 감쇠 예약 취소 재현. primeAudio에서 음악·효과음 설정이 바뀔 때만 재적용하고 매 입력 시 활성화 및 화면 동기화는 유지.
- node scripts/test-app.mjs jump-up 통과. Chromium에서 4종 모두 반복 입력 후 번들 BGM 음량 0.22 유지, 1초 뒤 0.44 복원 확인. 음소거·백그라운드 콜백 정지·복귀 후 재생 확인. 독립 리뷰·보안 차단 없음. 기기 청취와 Fold 검수 별도.

### 2026-12-13 — 백그라운드 복귀 시 오디오 재개
- [#151](https://github.com/1981-game-studio/ai-app-factory/pull/151) head 1911c8d, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49084867737) 포함 6/6, squash 9d1cf50, main 5/5 성공. Chromium에서 번들 음악 4개·효과음 30개 디코딩 및 신호 확인.
- Chromium에서 jumpUpAudioActive(false) 뒤 AudioContext.suspend()로 중단을 모사. 기존에는 복귀 500ms 뒤에도 suspended. 수정 후 동일 컨텍스트 running 및 홈 BGM 재생 확인. 전체 음소거 시 중단 유지.
- node scripts/test-app.mjs jump-up 통과. 첫 입력 전, 중복 알림, 재개 중 재진입과 다시 숨김, 동기 예외·비동기 거절 뒤 입력 재시도 검사. #151 음량 복구 4종 재확인. 독립 리뷰·보안 차단 없음. 실기기 오디오 포커스 및 청취 별도.

### 2026-12-13 — 짧은 가로 화면과 게임 중 크기 변경
- [#152](https://github.com/1981-game-studio/ai-app-factory/pull/152) head 9c12ef7, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49085430857) 포함 6/6, squash 21ceadf, main 5/5 성공.
- Chromium에서 기존 640×320 기본 HUD 캐릭터 크기 18px, 720×280에서는 0px 재현. 짧은 가로 화면에서 상단 정보를 두 열로 재배치. 변경 후 이어하기 표시 상태에서도 각각 약 59px, 28px 확보. 원화·판정·점수는 유지.
- 일시정지·결과 오버레이에서 캔버스 크기 변경 시 숨겨진 HUD 대신 현재 화면으로 발판 계산. 재개 시 HUD·점프 버튼 실측 복원. 실제 Fold 접기·펼치기 및 터치 검수 별도.
- node scripts/test-app.mjs jump-up 및 Chromium menu-layout-qa.py 5건 통과. 일시정지→이어하기 표시→가로·세로 연속 변경→결과 화면 검사 포함. 독립 리뷰·보안 차단 사항 없음.

### 2026-12-13 — 게임 화면 터치 중복 및 전환 후 오판정 방지
- [#153](https://github.com/1981-game-studio/ai-app-factory/pull/153) head 11c1de8, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49087738283) 포함 6/6, squash 388500f, main 5/5 성공.
- Chromium에서 2점 동시 터치가 두 번 판정되고, 360×760에서 673×695로 전환 후 기존 터치를 놓으면 한 번 판정되는 문제 재현. 변경 후 각각 1회·0회, 새 터치 1회 확인.
- 캔버스의 주 포인터 ID를 추적하고 화면 이동·크기 변경·포커스 이탈·취소 시 폐기. 리뷰에서 확인한 마우스 ID 재사용 문제는 창 전체에서 해제 처리하고 양방향 드래그 검사 추가. 판정 시점과 난이도·원화·저장 형식 유지.
- node scripts/test-app.mjs jump-up 및 Chromium menu-layout-qa.py 5건 통과. 일시정지 중단·터치 취소·우클릭·Space·점프 버튼 확인. 독립 재검토 및 보안 차단 사항 없음. 실제 기기 검수 별도.

### 2026-12-13 — 화면 전환 도중 끊긴 점프 버튼 입력
- [#154](https://github.com/1981-game-studio/ai-app-factory/pull/154) head e9c2ab2, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49095909102) 포함 6/6 성공. squash 65e4072, main 5/5 성공.
- Chromium 360×760 ↔ 410×760에서 버튼을 누른 상태로 너비 변경 후 해제(터치·마우스), 창 포커스 이탈 후 마우스 해제 각각 1회 오판정 재현. 수정 후 각각 0회. 캔버스와 버튼의 입력 시작 대상을 구분하고 버튼은 기존 click 시점 유지.
- Enter·Space·프로그램 클릭과 새 터치 판정 확인. 실제 Android WebView와 TalkBack 검수는 별도. 원화·저장·게임 밸런스 변경 없음.
- node scripts/test-app.mjs jump-up 및 Chromium menu-layout-qa.py 5건 통과. 포커스 이탈 후 실제 클릭 1건·판정 0건, 다음 정상 터치 판정 1건 확인. 독립 리뷰·보안 차단 없음.

### 2026-12-13 — 김부장 바캉스 48셀 검수본
- [#155](https://github.com/1981-game-studio/ai-app-factory/pull/155) head 2e25965, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49105931897) 포함 6/6, squash 4a45d14, main 5/5 성공.
- 사용자 승인 시안 기준 하와이안 셔츠·선글라스·오리 튜브 제작. [48셀 PNG](../apps/jump-up/app/src/main/assets/costume-boss-vacation.png)와 [순서 확인용 GIF](../apps/jump-up/tools/boss-vacation.gif)는 검수 전용. GIF 재생 속도는 검토용이며 실제 게임과 다름.
- 0~3 안경 조정, 4~8 준비, 9~15 도약, 16~20 누출, 21~22 하강, 23~35 착지 및 재팽창, 36~41 성공·로켓, 42~47 튜브가 납작해져 오열. 기본복과 가발 원화는 그대로 유지.
- Python/Pillow 및 node tools/atlas-qa.mjs --require-detail tools/costume-boss-vacation.png 통과. 투명 RGBA 1536×1152, 192px 8×6 고유 48셀, 하단 y=186(0부터), 경계 접촉·정확한 3배 확대 없음. SHA-256 5d2978d026aba4b025eb6b72696326766617169b14798b6c23bfd016d7b2506a.
- 104px 전체 육안 검토 및 Chromium 검수 도구에서 기본복과 11개 모드 동기 재생·반전·개별 선택 확인. node scripts/test-app.mjs jump-up 통과. 최종 승인 전 COSTUME_ASSETS 미등록. 구매·장착, 실제 슈퍼 점프와 결과 연동, Android 기기 검수 별도.

### 2026-12-13 — 김부장 휴가복 게임 연동
- [#156](https://github.com/1981-game-studio/ai-app-factory/pull/156) head ab247e4, [필수 검사](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49107272925) 포함 6/6, squash 33b9345, main 5/5 성공.
- 추가 승인 없이 계속 진행하라는 사용자 지시에 따라 기존 48셀 PNG를 변경 없이 게임 자산으로 이동. boss-vacation 800코인, 나머지 미등록 35벌 구매 차단 유지. 게임 내 코인 전용이며 스토어 배포 없음.
- 로드된 의상에 맞춰 선택 소개·슈퍼 로켓·물방울 및 오리 소품·게임오버와 여고생 조합 분기. 실패 시 기본복과 가발 복원. 리뷰에서 확인한 비동기 로딩 뒤 소개·조합 갱신 문제 수정. 재검토·보안 차단 없음.
- atlas-qa --require-detail 및 node scripts/test-app.mjs jump-up 통과. Chromium에서 800코인 구매·저장 실패 롤백·재시작 장착·로딩 뒤 선택 소개·슈퍼 39번·튜브 게임오버 대사 및 PNG 요청 차단 시 기본복과 구매 차단 확인. Android 실기기 검수 별도.

### 캐릭터 A01~03
fd82717 기준 docs/JUMP-UP-CHARACTER-{PLAN,AUDIT,WORK-ORDER}.md, JUMP-UP-COSTUME-CATALOG.md, JUMP-UP-YOGURT-MARKET-DESIGN.md, 통합 지시서 및 jump-up-concepts/ 갱신. 기본 11종과 휴가복 정밀 통과, 용팔이 중복 보류. 비교 시안 4건은 앱 미포함.

### #178 · #179 캐릭터 심사 및 R01
- #178 1301214 병합, Factory merge gate 성공. A01~03 문서와 네 시안은 검토용. 용팔이 46·47 중복 수정은 승인 뒤 진행.
- #179 apps/jump-up/app/src/main/assets/ui.js 및 apps/jump-up/test.mjs. 기본복별·휴가복별 실패 대사 교대, 동료 착지 및 점수·고도 신기록 축하, 비활성 진동 방지. 독립 검토에서 이어하기 제안 전 신기록 분기 누락 발견 후 수정·재검토. 정산·사운드 큐는 기존 시점 유지.
- node scripts/test-app.mjs jump-up 통과. 로컬 Chromium 360×760에서 132팀 × 실패자 양쪽 × 모션 일반/감소 528회, 1490ms 유지 및 1510ms 종료 또는 즉시 스킵, 별도 일반판 점수 신기록·이어하기 제안·정산 확인. 실기기 진동 및 청취 미검수. 필수 CI 성공 시에만 병합.

### #180 슈퍼 점프 소품
#179 9899249 병합, PR 6건 및 main 5건 성공. #180 apps/jump-up/app/src/main/assets/effects.js, apps/jump-up/test.mjs 변경. 슈퍼 소품 연출 구간의 12% 뒤 보조 소품을 출발시키고 최소 3px 분리. 일반 소품 경로 11종에 상승 강조, 수능 여고생 전용 시퀀스 유지. 두 소품 기본복 9종 × 좌우 × 3배율 × 5시점과 검토 중 발견한 HUD 경계(360×640, y=112, safe=100) 회귀 통과. node scripts/test-app.mjs jump-up 성공. 판정·원화·랜덤 이벤트 변경 없음.

### #181 A02 시장 상인 원화 검토본
docs/jump-up-concepts/yogurt-market-{atlas.png,preview.gif}, 전용 설계·캐릭터 지시서·목록·통합 지시서 갱신. PNG 정밀 검사 및 GIF 48장 디코딩 성공. 독립 104px 대조에서 모자·곱슬머리·얼굴 유지, 상대적으로 작은 머리와 긴 다리 검토 필요. 채소가 뜨는 장면은 성공 41~42번이며 공중 20~24번에는 없다. 슈퍼 전용 회전은 연동 단계에서 별도 구현 필요. 앱 및 판매 미반영.

### #182 시장 상인 판매 및 게임 연동
- #181 승인 PNG와 동일한 apps/jump-up/app/src/main/assets/costume-yogurt-market.png. game.js, effects.js, ui.js에 선택·슈퍼 성공 클립·채소 회전·실패·신기록·예비군 팀 연출 적용. 기존 음향 및 진동 경로 유지. 의상 목록·제품 기획·캐릭터 지시·시장 설계·통합 지시 갱신.
- test.mjs, verify-continue.mjs 갱신. node scripts/test-app.mjs jump-up 통과. 799/800, 두 의상 동시 장착, 기본복 복원, 양방향 회전 및 모션 감소, 두 번째 저축 목표 검증.
- 로컬 Chromium 360×760에서 저장 실패 원복, 구매·재실행, 선택 및 슈퍼 41·42셀, 종료 대사, 원화 누락 시 기본복 대체 및 구매 차단 확인. 독립 검토 통과. 실기기 음향·진동·Fold 별도.

### #183 콘서트 패션 원화
docs/jump-up-concepts/fan-concert-{atlas.png,preview.gif}, 캐릭터 지시서·의상 대장·통합 지시서 변경. 48셀 정밀 검사와 GIF 디코딩 통과. 독립 검토에서 104px 안경·곱슬머리·머리띠·포카·리본 확인. 성공 인덱스 재확인 결과 GIF 38~43번째(0 기준)는 원화 38→39→40→39→38→37이며 되감기 짝의 RGB 차이 0. 원화 41~43은 미호출. 앱 재생과 장착 검증은 승인 후 진행.

### #184 콘서트 패션
- apps/jump-up/app/src/main/assets/costume-fan-concert.png는 #183과 바이트 일치. game.js·effects.js·ui.js에 실제 장착 시 선택·슈퍼 회전·티켓 실패·신기록·파란 오타쿠 조합 적용. 기존 공중·성공 인덱스, 음향·진동 유지. 캐릭터 기획·지시서·의상 대장·통합 지시 갱신.
- test.mjs·verify-continue.mjs 갱신. atlas-qa 정밀 및 node scripts/test-app.mjs jump-up 통과. 799/800, 장착 양방향·시장 의상 동시 사용·모션 감소·저축 목표·기본복 복원 확인. Chromium 360×760에서 저장 실패 원복, 구매·재실행, 선택, 슈퍼 19·21셀 및 종료 대사, 원화 누락 시 구매 차단 확인. 독립 검토 통과. 실기기 검수 별도.

### #187 체육복 검토본
docs/jump-up-concepts/student-sports-{atlas.png,preview.gif}, 캐릭터 지시서·의상 대장·통합 지시서 갱신. 정밀 검사 통과, GIF 50장 디코딩 및 104px 단발·머리핀·교재·시험지 식별 확인. 원화 하단 y=183으로 기본복과 같지만 stanceOffset은 의상 제외이므로 실제 화면에서 뜰 가능성 확인 필요. #186 반영 기준, #185 별도 작업 유지. 앱 변경 없음.

### #188 체육복
apps/jump-up/app/src/main/assets/costume-student-sports.png는 #187과 바이트 일치. game.js·ui.js·effects.js에 0~9번 접지 보정, 선택·계주·결과 반응 추가. test.mjs·verify-continue.mjs, 캐릭터 기획·지시서·의상 대장·통합 지시 갱신. 정밀 검사와 node scripts/test-app.mjs jump-up 통과. 799/800, 김부장 기본·휴가 양방향, 6개 공중 분기 및 기본복 복원 검증. Chromium 360×760에서 갤러리 구매, 저장 실패 원복, 재실행, 선택, 슈퍼 39·41셀, 종료 대사, 누락 시 구매 차단 확인. 독립 검토 완료. Android 및 Fold 실기기 별도.

### #190 축제 덕후 시안
docs/jump-up-concepts/red-festival.png, red-festival-reference.png, 캐릭터 작업 지시서·의상 대장·통합 지시 갱신. 독립 검토에서 참조본과 원본 0번 셀 픽셀 일치, 안경·머리띠·체형과 부채 실패 확인. 104px 검수는 제작 후 진행. 앱 변경 없음.

### #191 축제 덕후 원화
docs/jump-up-concepts/red-festival-{atlas.png,preview.gif}, 캐릭터 작업 지시·의상 대장·통합 지시서 변경. 대기 배경 잔상 제거와 준비·도약 재배치 후 정밀 검사 통과. 독립 검토에서 GIF 48장 순서와 104px 안경·머리띠·체형, 꽃잎·부채 실패 식별 확인. 게임 실재생은 승인 후 별도 확인한다.

### #192 축제 덕후
apps/jump-up/app/src/main/assets/costume-red-festival.png는 #191과 동일. game.js·effects.js·ui.js에 꽃부채 선택, 슈퍼·실패·결과와 PC방 알바 조합 연동. test.mjs·verify-continue.mjs 및 캐릭터 기획·지시서·의상 대장·통합 지시 갱신. ID 0은 긴 비행에서도 16~23 순방향이며 기존 왕복 가정을 정정했다. 정밀 검사와 node scripts/test-app.mjs jump-up 통과. 799/800, 양방향, 접지와 스킨 복원 확인. Chromium 360×760에서 갤러리 구매, 저장 실패 원복, 재실행, 선택, 슈퍼 18·20셀 및 종료 대사, 누락 시 구매 차단 확인. 독립 검토 완료. Android·Fold 별도.

### #193 프로게이머 시안
docs/jump-up-concepts/blue-pro.png, blue-pro-reference.png, 캐릭터 작업 지시서·의상 대장·통합 지시 갱신. 독립 검토에서 참조본과 기본복 0번 셀 픽셀 일치, 눈·안경·체형 및 헤드셋 실패 식별 확인. 104px 검수는 제작 후 진행. 앱 변경 없음. #192 PR 검사 6건 성공. 후속 #185 병합본 main 5건 및 #189 포함 로컬 회귀 성공.

### #197 프로게이머 원화
docs/jump-up-concepts/blue-pro-{atlas.png,preview.gif}, 캐릭터 지시서·의상 대장·통합 지시 갱신. 도약 재배치 후 정밀 검사 통과. 독립 검토에서 GIF 48장 순서와 104px 안경·헤드셋 구분, 패드 이탈 확인. 16~22번 자세 변화가 작아 긴 비행 시 단조로울 가능성은 연동 때 확인한다. 앱 미포함.

### #198 프로게이머
apps/jump-up/app/src/main/assets/costume-blue-pro.png는 #197과 동일. game.js·effects.js·ui.js에 1번 접지, 슈퍼 추진, 실패와 신기록, 아이돌 덕후 조합 연동. test.mjs·verify-continue.mjs와 캐릭터 기획·지시·의상 대장·통합 지시 갱신. atlas-qa 정밀 검사 및 node scripts/test-app.mjs jump-up 통과. 799/800, 스킨 복원, 5.6초 비행, 양방향·모션 감소 검증. Chromium 360×760에서 구매·저장 실패 원복, #194 획득, 재실행, 선택과 #195 소개, 슈퍼 18·20셀과 결과 대사, 누락 시 구매 차단 확인. 독립 검토 통과. 실기기 별도.

### #199 수리 기사 시안
docs/jump-up-concepts/vendor-repair.png, 캐릭터 지시서·의상 대장·통합 지시 갱신. 기존 참조본은 기본복 0번 셀과 픽셀 일치. 독립 검토에서 머리·안경·체형과 공구 주머니 개그 확인. 작은 나사와 케이블은 104px 재검수 필요. 앱 변경 없음.

### #200 수리 기사 원화
docs/jump-up-concepts/vendor-repair-{atlas.png,preview.gif}, 캐릭터 지시서·의상 대장·통합 지시 갱신. 48셀 정밀 검사 및 독립 검토 통과. GIF 48장 순서 일치, 104px에서 손을 뻗는 46번과 케이블에 감긴 47번 구분 확인. 기존 기본복 중복은 유지. 게임 및 상점 변경 없음.

## A07 수리 기사 연동 · PR #244
ID 2 GUEST_CLIPS 유지. #200과 동일한 costume-vendor-repair.png 및 game.js·effects.js·ui.js에 출장 수리반과 나사·케이블 반응 적용. test.mjs·verify-continue.mjs 포함 앱 회귀, 정밀 검사, Chromium 구매·저장 실패 복원·로드 실패 차단 통과. 캐릭터 기획·작업 지시 및 카탈로그 갱신. 기본복 46/47 중복과 실기기 검수 별도.

## A08 치킨 인형탈 시안 · PR #245
선행 #244 필수 검사 6개 통과 및 병합본 앱 일치. jump-up-concepts/chicken-mascot.png와 chicken-mascot-reference.png, 캐릭터 작업 지시서와 카탈로그 갱신. 독립 육안 검토 완료. 볏 여백·콧수염 가림은 48셀 재검수 대상. 사용자 시안 승인 전 제작·상점 등록 보류.

## A08 치킨 인형탈 원화 검수 · PR #247
jump-up-concepts/chicken-mascot-atlas.png 및 chicken-mascot-preview.gif, 캐릭터 작업 지시서·카탈로그 갱신. Pillow·정밀 검사·GIF 48장 디코딩 통과. 독립 검토에서 104px 지퍼가 작아 연동 시 확인 필요. 콧수염은 끝에만 솜을 붙여 식별 유지. 최종 승인 전 앱 미등록.

## A08 치킨 인형탈 등록
#247 최종 승인본을 치킨집 사장님(ID 7)의 희귀 의상으로 등록했다. 800코인 구매·착용, 슈퍼 깃털 소용돌이, 달걀 품기, 실패 시 솜 분출 및 헬스장 형과의 팀 대사를 적용했다. 추가 의상 8/36벌. Android·Fold 실기기에서 작은 지퍼의 가독성 확인이 남았다.

## G12 고도별 게이지 커서 기믹 (2026-12-22 KST)
[기획 및 검수 계약](gdd/GAUGE-HAZARDS.md). main #278 기준, 커서 접근 교란 6종과 경고, 보스/연습 및 고도별 시드 적용. 로컬 추출 소스로 G12, verify-boss, verify-pacing 검증 통과; 전체 저장소 CI 및 실기기는 별도 확인.

- 수정 1: Factory CI의 기존 전체 게이지 흔들림 단언 실패. G12 돌풍은 흰색 바만 움직이는 요구사항에 맞춰 기존 검사에서는 전체 흔들림 없음 및 활성 돌풍 라벨을 검증하고, 유성우의 기존 장식 흔들림은 유지. 추출 소스 `verify-continue.mjs` 전부 통과. CI 재검증.

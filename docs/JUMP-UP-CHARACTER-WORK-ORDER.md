# 캐릭터 제작·연동 상세 지시서

[제품 목표](JUMP-UP-CHARACTER-PLAN.md) · [평가표](JUMP-UP-CHARACTER-AUDIT.md) · [제작 목록](JUMP-UP-COSTUME-CATALOG.md)

## 기준선과 독립 작업 단위

- main fd82717에서 AGENTS.md와 AI-OPERATIONS.md는 #156 대비 동일. #177 d070291의 출시 문서와 U07을 참조한다. 해당 브랜치의 CI·CSS 파일을 여기서 복사하거나 병합하지 않는다. #158은 보류한다.
- A01 기본 0~11 및 4번 바캉스. 기존 104px 접촉 시트와 실제 재생 기록을 같은 SHA에 한해 활용하고, 새 에셋은 매번 재검증한다. 용팔이 46·47 중복, 김부장 7·47과 택배 45·46 경계는 원본에 남아 있는 예외다. 신규 에셋 합격 기준을 낮추지 않는다.
- A02 요구르트 시장 상인. [전용 계약](JUMP-UP-YOGURT-MARKET-DESIGN.md)에 따라 기본복 대기 셀과 신규 시안을 비교한다. 장바구니를 잡는 손, 대파의 운동 방향, 수습 표정을 확인한다. 같은 인물·콘셉트에 대한 사용자 확인 전에는 48셀 제작과 등록을 중지한다. 후속 콘셉트도 각각 같은 절차를 적용한다.
- A03 이후는 카탈로그 ID별 독립 기록. 각 행의 소품과 다섯 동작을 실제 클립에 배치한다. 표정과 물체가 겹치면 실루엣부터 수정한다. 기본복과 다른 소품을 쓰되 기존 캐릭터 성격은 유지한다.

## R01 구현 순서

1. ui.js의 finish에서 마지막 실패자를 확정한다. 최종 MISS는 turn을 넘기지 않는다. 캐릭터·실제 로드 의상마다 직전 실패를 세션에서만 기억한다. 재그리기, 스킵, 탭 전환과 화면 회전은 변주를 소비하지 않는다.
2. 첫 실패는 고유 대사와 기존 동작, 다음 실패는 해당 소품의 뒷이야기와 동료 동작을 바꾼다. 신기록이면 동료가 성공 클립으로 축하한다. 점수·고도 신기록은 정산 전 수치로 판단하고 이어하기 제안·별도 기록·클리어의 기존 우선순위를 보존한다. 휴가복에서 가발 대사가 나오지 않아야 한다.
3. 정상 PERFECT와 슈퍼의 기존 효과음·진동은 중복 재생하지 않는다. 프레임 루프에서 소리·진동·지갑을 변경하지 않는다. 음소거, 백그라운드, 모션 감소를 분리 검증한다. 기본복 12종의 선택·게임·결과와 조합 양방향을 대조한다.
4. test.mjs에 분기와 불변성 회귀 검사를 넣고 node scripts/test-app.mjs jump-up 및 Chromium 실화면을 검증한다. 1500ms, 즉시 스킵, 빠른 재시작, 이어하기 정산 1회, 코인·저장·팀 인덱스 불변이 합격 조건이다.

## 제작 및 검수 인계

- app/src/main/assets의 실제 승인 원본과 비교한다. tools/character-review.html로 원본 192px와 게임 104px, 좌우, 모션 감소, 전환, 48셀 전수, 실재생을 확인한다. 새 PNG마다 Python/Pillow로 RGBA·크기·가시 해시·빈 셀·중복·경계·기준 셀 대비 접지 및 크기·3배 최근접 확대·SHA-256을 확인하고 별도로 node tools/atlas-qa.mjs --require-detail 대상파일을 실행한다.
- 구매 직전 799/800, 2499/2500, 5999/6000과 숙련도 0/100/1500의 경계를 해당 등급에서 확인한다. 미등록·손상·저장 실패 차감 0, 재장착·재실행·기본복 복원 및 양쪽 팀 확인 후 등록한다. 승인 대기 중에는 후보를 docs에만 둔다.
- 변경 파일·검증·PR은 JUMP-UP-WORK-HISTORY.md에, 진행 상태는 JUMP-UP-WORK-ORDER.md에 기록한다. 독립 검토와 현재 head 필수 검사 성공 후에만 병합한다. Android/Fold·실제 광고·체감 음향 검수는 별도다.

## 1차 콘셉트 심사

왼쪽 열은 실제 0번 셀이다. 오른쪽 시트의 세 포즈는 모두 콘셉트용 재해석이다. 시장 상인은 [48셀 연동](JUMP-UP-YOGURT-MARKET-DESIGN.md)을 완료했으며 콘서트 패션도 연동 완료. 체육복과 용팔이는 시안 승인 대기 중이다. 104px 가독성·접지·클립 재생은 승인 후 검사한다.

원본 | 시안 | 다음 수정 검토
---|---|---
![원본](jump-up-concepts/yogurt-market-reference.png) | [yogurt-market](jump-up-concepts/yogurt-market.png) | 바구니 손잡이 연속성, 대파 궤적 여백
![원본](jump-up-concepts/fan-concert-reference.png) | [fan-concert](jump-up-concepts/fan-concert.png) | 포카가 응원봉과 겹치는 순간 분리
![원본](jump-up-concepts/student-sports-reference.png) | [student-sports](jump-up-concepts/student-sports.png) | 원본의 졸린 눈과 짧은 다리 비율 복원
![원본](jump-up-concepts/vendor-default-reference.png) | [vendor-default](jump-up-concepts/vendor-default.png) | 기본복 표정 연구. 양팔 너비와 케이블을 셀 안에 수용

## A03 콘서트 패션
시안 진행 승인. 안경·하트 머리띠·곱슬머리·체형을 유지하고 보라색 점퍼와 별 가방으로 구분한다. 0·1·5 대기와 눈 깜박임, 6~9 준비, 10~15 상승, 16·17·19·20·21·23 공중 응원, 24~29 하강, 30~37 착지, 38~40 포카 받기, 44~47 티켓 엉킴을 제작한다. 미호출 2·3·4·18·22·41~43도 별도 포즈로 보존한다. GIF는 FANGIRL_FRAMES를 따라 생성한다. 원화 검수 전 앱 미포함.

[콘서트 패션 48셀](jump-up-concepts/fan-concert-atlas.png) · [클립 미리보기](jump-up-concepts/fan-concert-preview.gif)

Pillow·atlas-qa --require-detail 통과. 1536×1152 RGBA, 고유 48개, 빈 셀·경계 접촉·3배 최근접 확대 없음. 모든 셀 하단 y=186. 대기 0번 높이는 기본복 174px, 후보 176px. SHA-256 `10eb5921ab2cfdafc6a1ed55630171daf4d723f90d1444ee245ffdedebf1294a`. GIF는 실제 인덱스를 사용하되 검토용 속도로 성공과 실패를 이어 보여준다. 승인 후 3번 캐릭터의 기존 클립 인덱스와 가격 800·숙련도 0을 유지하고 실제 로드 시에만 전용 연출을 연결한다.

A03 연동 완료. #183 승인본 그대로 사용. 기존 공중 포카 원화와 슈퍼 회전, 티켓 실패와 포카 낙하, 파란 오타쿠와의 조합 대사를 실제 로드 성공 때만 연결한다.

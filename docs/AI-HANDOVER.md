# AI App Factory 계정 이전 및 작업 인수인계
기준 2026-12-19 KST. 저장소 1981-game-studio/ai-app-factory. main 및 최신 PR/CI를 실제 조회하여 상태 갱신. 이 문서는 대화 기억 대신 사용하는 진입점이며 기밀 은행 정보는 포함하지 않는다.
## 공통 정책
AI-ROLE-POLICY.md 참조. ChatGPT 기획/디자인/원화/검수/작업지시, Codex 구현/테스트/빌드/PR. 사용자 ㄱ/ㄱㄱ는 다음 작업 진행. 한 칸의 기적 C017 이후 개별 디자인 승인 생략, 실제 출시/광고/단말 검수 조건 유지. 신규 IP는 점프업과 독립. 관련 파일만 최소 조회, 전체 소스 반복 조회 금지, 이미지 검증은 Python 활용, 작업지시와 상세 이력 분리. 보호 main은 브랜치 PR 및 CI 확인 후 squash merge. 미검증 작업 완료 표시 금지.
## 한 칸의 기적
PR252~260 main 병합 확인, 최신 병합 e10f29b8194d69ec2972292a3f000c414554884d. [앱 문서 인덱스](../apps/one-tile/docs/README.md), [작업지시](../apps/one-tile/docs/WORK-ORDER.md), [상세 설계 자료](../apps/one-tile/docs/extra/reference/legacy-design/) 참조. 목표 10월드×100판. 도시100 기본 기획, 나머지 각10 대표 기획, 총190/1000 유효 기본 기획. C01~16 사용자 콘셉트 승인(개별 기록 존재 여부 확인), C017 이후 초안. 기존 철도 90판 재설계 필요. WORLD-MECHANICS-REDESIGN.md 우선 참조. ENGINE-ARCHITECTURE.md, REPRESENTATIVE-FIXTURES.md 신규 설계 초안. R101 시간창 및 W201 고유성 검증 필요. GDD/작업지시서 본문 정합화 미완료. 기존 소스 확인 후 Codex 단계별 구현. G1 이전 대량 구현 금지. 실제 solver/원화/단말 검증 미완료. ART-01 이미지 생성 제한으로 보류, 재시도 필요.
## 점프업
[앱 문서 인덱스](../apps/jump-up/docs/README.md), [작업지시](../apps/jump-up/docs/WORK-ORDER.md) 및 최신 PR/CI 확인 후 재개. 과거 사용자 피드백: Fold 화면 잘림/스크롤 제거, 상세 기록 패널, 결과 화면 자동 전환 방지, 김부장/아이돌덕후/수능여고생 리뉴얼. 현재 해결 여부 미확인. 과거 이슈를 신규 이슈로 단정 금지.
## 봉쇄왕
[앱 문서 인덱스](../apps/lockdown-king/docs/README.md) 및 최신 PR/CI 확인. 과거 4번째 미션 크래시 해결 보고 이후 게임 목적/재미 명확화 요청. 현재 구현 및 빌드 상태 미확인.
## 스택업
[앱 문서 인덱스](../apps/stack-up/docs/README.md) 및 최신 PR/CI 확인.
## AI App Factory
저장소 대시보드 및 실제 프로젝트 목록 확인. PR #263 병합으로 등록 앱 24개. 대시보드 재배포 및 출시 수익 미확인. 추정치를 실적처럼 표현 금지.
## 재개 순서
1 main과 관련 열린 PR/CI 확인. 2 해당 게임 작업지시서 및 정책 읽기. 3 미완료 작업 우선순위 결정. 4 실제 작업 및 검증, 결과 GitHub 기록. 5 사용자에게 완료/미완료 구분 보고. 계정 이전은 GitHub 접근 권한 필요. ChatGPT 메모리/구독/사용량 자동 이전 아님.

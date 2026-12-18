# 공통 엔진 아키텍처 및 기획 정합화 계약
상태 DESIGN_DRAFT. 기존 GDD/작업지시서와 충돌 시 이 문서의 콘텐츠 범위 및 WORLD-MECHANICS-REDESIGN.md 우선 적용 제안. 기존 G1 및 출시 승인 조건 유지. 목표 10월드×100판, 현재 유효 기본 기획 190판, 철도 구 90판 구현 금지. 대표 10판 검증 후 월드별 확장. 상세 fixture 및 재미 검증 미완료.
## 모듈
기존 Java17 Android WebView Canvas JS 모듈 유지. 기존 소스 확인 후 경로 확정. core: board/input/clock/session/result/replay; rules: city/rail/water/mountain/factory/ice/sand/energy/disaster/miracle; solver: exhaustive candidate moves and ticks, canonical signature; renderer: read-only state. 월드 규칙이 UI/저장소에 직접 접근하지 않음.
## 인터페이스 초안
WorldRules.init(level), validateMove(state,move), applyMove(state,move), step(state,tick), evaluate(state), score(state), visualHints(state). 모든 상태 직렬화 가능, 순수 결정론적 상태 전이, 정수/고정소수점 우선. schemaVersion, rulesVersion, worldId, levelId, board, initialState, events, goals, limits. 월드별 스키마 검증. 공통 코어가 이동권과 시간 관리. 20Hz tick: 입력 검증/이동→예약 이벤트→월드 물리→충돌/피해→목표 평가→스냅샷. 동시 충돌 및 승패 우선순위는 규칙별 명시. 일시정지/백그라운드에서 tick 정지. 재현 가능한 replay: level hash, rules version, move and tick. 렌더링 프레임과 시뮬레이션 분리.
## 검증
무이동 및 모든 합법 인접 이동×tick 전수검사. 불법 이동은 이동권 미소비. 유효 시간창 연속 구간 계산. 결과 결정론 반복 검사. 좌표 회전/반사 등 정규화 후 중복 탐지, 월드별 고유 상태 제거 비교 테스트. 공통 1회 이동, 무료 재시도, 결과 명시적 전환. 복합 월드는 검증된 규칙만 조합하며 의존성 순환 금지 또는 종료 증명. 성능 예산은 실제 단말 측정 후 확정. 기존 구현과 호환성, 상세 수치, 테스트 실행, 원화, GDD 본문 수정 미완료.
## Codex 단계
1 기존 구현/테스트 확인 및 변경 영향 보고. 2 도시 기존 동작 보존 테스트. 3 규칙 인터페이스 및 replay/solver 분리. 4 철도 대표 fixture와 점유 검증. 5 물/산악 등 순차 prototype. 각 단계 독립 PR, 테스트 증거 필수. G1 이전 대량 레벨 구현 금지. 본 문서는 구현 승인이나 테스트 성공을 의미하지 않는다.

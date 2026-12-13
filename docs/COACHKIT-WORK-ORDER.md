# CoachKit 마스터 작업 지시서 v1.0
기준: [제품 기획서](COACHKIT-PLAN.md) / 2026-12-14 KST / 브랜치 feature/coachkit-source
상태: SOURCE DEVELOPMENT. APK/AAB 승인 전 빌드하지 않음. PR 자동 빌드도 금지 대상이며, 필수 CI를 우회하지 않는다.
이 문서부터 읽고 실제 Git 상태와 대조한 후 작업한다. 완료 기준 충족 전 DONE 금지. 요청마다 작업 ID, 범위, 의존성, 변경 파일, 검증, 증거, 미해결 사항을 갱신한다.

| ID | 선행 | 상세 지시 | 완료 기준/검증 | 현재 |
|---|---|---|---|---|
| CK-00 | 없음 | 전용 앱/브랜치, 기획서·작업 지시서, registry 등록 | 기존 앱 데이터 보존, 문서와 소스 존재 | SOURCE_DONE (기존 구현 후 문서 보완) |
| CK-01 | CK-00 | Board.java 종목·선수·공 모델, Pitch 렌더링 | 23/11/11 마커, 화면 비율·경기장 확인 | SOURCE_DONE; 실기기 미검증 |
| CK-02 | CK-01 | 드래그/방향키, 화살표 입력 모드, 입력 취소 및 경계 처리 | 좌표 clamp, 100개 한도, 터치 QA | SOURCE_DONE; 터치 QA 대기 |
| CK-03 | CK-02 | undo 30단계, 경로 지우기, 초기화 확인 | 모델 테스트 및 UI 조작 검증 | SOURCE_DONE |
| CK-04 | CK-03 | 종목별 상태 JSON v1 및 영속화 | 재시작, 종목 전환, 손상 데이터·저장 실패 검증 | SOURCE_DONE; runtime 대기 |
| CK-05 | CK-04 | 시스템 문서 선택기 PNG 저장 | 실제 PNG, 취소·오류·화면 회전 검증 | SOURCE_DONE; runtime 대기 |
| CK-06 | CK-02 | 한영일·인셋·접근성 | 26키 동일, 320/360/600dp, 폰트 확대, TalkBack | STATIC_PASS; 실기기 대기 |
| CK-07 | CK-01~06 | 소스 QA, Android 컴파일/린트 및 모델/UI 회귀 | exact-head Factory 검증 및 기기 증거 | BLOCKED_BUILD (APK 허가 전) |
| CK-08 | CK-03 | 종목별 포메이션 프리셋, 현재 전술 교체 확인 및 undo | 포메이션 인원·정규화 좌표·undo 자동 테스트 | TODO |
| CK-09 | CK-04 | 다중 전술 관리: 이름/선택/복제/삭제 확인, v1 마이그레이션, 제한 설정 | 기존 데이터 손실 없음, 독립 전술 저장 및 삭제 테스트 | TODO |
| CK-10 | CK-09 | 선수 번호·이름·팀 색상 편집 및 표시 | 유효성 검사, 저장/내보내기 일치, 기존 기본값 유지 | TODO |
| CK-11 | CK-09/10 | 장면 스냅샷, 순서/시간, 선수 좌표 보간, 재생/일시정지 | 애니메이션 중 데이터 변경 방지, 종료 및 회전 검증 | TODO |
| CK-12 | CK-09 | 사용자 선택 JSON 백업/복원, 버전·길이·스키마 검증, 교체 확인 | 손상/타 앱 파일 거부, 실패 시 기존 저장 보호 | TODO |
| CK-13 | CK-07~12 | 상용 UI, 스토어 자료, 출시 준비 | 실기기 검증, 정책 검토, 필수 CI, 별도 출시 승인 | TODO |

## 검증 방법
- 소스 검증: apps/coachkit에서 node test.mjs; BoardTest는 인원, 이동, 좌표, undo, 화살표 상한, 잘못된 입력을 확인한다.
- 실제 UI: 종목 변경, 드래그와 다중 터치/취소, 모드 전환, 방향 버튼, 경계에서 마커 잘림, 큰 글자·가로/폴더블, TalkBack, 저장 실패, 재시작/회전, PNG 선택기 취소/성공/실패를 확인한다.
- 정적 보안: manifest 권한 없음, 백업 비활성, 네트워크/광고 SDK 없음, registry 출시 비활성, 사용자 선택 문서만 기록.
- 승인 후 Android 검증: node scripts/test-app.mjs coachkit, node scripts/build-app.mjs coachkit, exact-head CI 및 artifact 확인. 승인 전 자동 빌드 PR 생성하지 않는다.

## 작업 이력
2026-12-14: MVP 소스 및 등록 정보 커밋 f049fa3e74ece69203ad3d464385a438d510eb49. 기존 README에 Java 테스트 통과 기록, Board/BoardTest blob 식별자 기재. 이전 정적 확인 26키×3, manifest 무권한, main 기존 29개 registry 항목 보존. Android 컴파일/실기기/PNG runtime 미확인. 이번 문서화 작업은 기존 테스트 재실행 또는 빌드를 수행하지 않는다. 새 프로젝트 MotionKit은 별도 기획서·작업 지시서 선행 필수.

## 실행 순서
다음은 CK-08 → CK-09 → CK-10 → CK-11 → CK-12 → CK-13. CK-07은 빌드 허가 시 독립 검증 게이트로 수행. 각 기능별 수용 기준 및 테스트 확정 → 구현 → 리뷰/보안/테스트 → 기록 갱신. 중간 승인 없이 기존 범위 진행 가능하되 배포·결제 등 보호 작업은 별도 승인. 보류 프로젝트에는 적용하여 개발을 재개하지 않는다.

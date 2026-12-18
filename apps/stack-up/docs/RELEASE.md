# Stack Up! Sky World — S12 출시 준비 게이트

2026-12-17 KST / 표준 Android v0.8.0 (8) / com.perfectstack.game. 목적은 검토용 메타데이터 정비이며 출시 승인이 아니다. 게임 엔진·경제·광고·권한·버전·서명 변경 없음.

## S12a: 메타데이터
- [스토어 설명](../apps/stack-up/store/listing.json) 3개 로캘과 Fastlane 텍스트/8.txt, registry ko/en/ja 동기화. 기존 6.txt와 title/short description 유지. 실제 기능만 언급; 보류된 미션 코인/4 신규 스킨 판매 및 유료 상품 제외. 30/80/4000자 제한 및 기존 생성기 릴리스 노트 500자 기준 확인.
- [데이터 안전 검토](../apps/stack-up/store/data-safety-review.md) 버전 8로 갱신. [정책 초안](../apps/stack-up/store/privacy-policy-draft.md)은 registry 생성물로 유지.
- 로컬 검증: 전체 registry 29개 스키마 통과(checkFiles:false), stack-up만 포함한 scratch registry로 원본 생성기 14개 출력 일치 및 대상 테스트 36 PASS. 전체 repo CI 별도.
- 브라우저/실기기 캡처 부족으로 실제 스크린샷·피처 그래픽은 S12b. 과거/시안 이미지로 대체하지 않는다.

## 표준 빌드와 샘플 광고 분리
| 항목 | 표준 앱 (제출 후보) | .adtest (비제출) |
|---|---|---|
| 패키지 | com.perfectstack.game | com.perfectstack.game.adtest |
| 네트워크/SDK | MainActivity WebView blockNetworkLoads, 표준 manifest INTERNET 없음, adfree RewardAds 브릿지/SDK 없음 | 샘플 광고 및 UMP SDK, 테스트 manifest |
| 데이터 | localStorage perfect-stack-v1 기록·코인·설정·스킨·월드·미션 진행, 외부 전송 코드 없음 | SDK 네트워크 동작 및 동의 검수 별도 |
| 삭제 | 기기 앱 데이터 삭제/앱 제거로 로컬 저장 삭제 예상; 실제 동작은 기기 확인 | SDK 데이터 처리 및 동의 상태 별도 검토 |
| 정책 | 앱에 계정/분석/실광고/과금 없음; no collection 신고 후보, 정확한 릴리스 AAB 및 네트워크 검증 후 확정 | 표준 정책/신고 적용 금지, 제출 금지 |
| CI | [unsigned AAB](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49537500507), artifact 16878196622 | [debug APK](https://github.com/1981-game-studio/ai-app-factory/actions/runs/49537500617), artifact 16878286369 |

표준 manifest allowBackup=false, VIBRATE만 명시, WebView 파일/콘텐츠 접근·네트워크·혼합 콘텐츠 제한. 외부 이미지/음원 없이 앱 자산과 합성 음향. 실제 컴파일 결과/의존성/네트워크 시험까지 완료한 뒤 Data safety 및 공개 정책 확정. 개인정보 법률/스토어 수용 여부를 인증하는 문서가 아니다.

## S12b 게이트
| ID | 준비 사항 | 상태 |
|---|---|---|
| R01 | v0.8.0 3개 언어 텍스트/8.txt/등록 언어와 데이터 안전 버전 일치 | S12a PR CI 대기 |
| R02 | [S11 실제 장치](STACK-UP-QA.md) D01~D10, 특히 Fold·키보드·TalkBack·SDK | OPEN / 장치 미확보 |
| R03 | 512×512 출시 아이콘, 1024×500 feature graphic, 실제 최종 앱 캡처 및 provenance. 인게임 3모드·월드·PERFECT·결과 증거 | OPEN |
| R04 | 이름 Stack Up! Sky World 상표/유사 명칭·아트 권리 검토. 현재 명칭은 잠정 | OPEN / 확인 필요 |
| R05 | 공개 정책 HTTPS URL, 운영자 연락처, 데이터 삭제·보유 정책, 아동 대상 여부·연령 등급·콘텐츠·광고 설문 및 Data safety 확정 | OPEN / 운영자 정보·실기기 검증 필요 |
| R06 | Play Console 계정별 테스트 자격, 앱 ID/버전 업로드 가능 여부, 업로드 키·서명 저장·복구, 내부 테스트 인원/트랙 | HOLD / 계정 접근 및 승인 필요 |
| R07 | 실광고, 광고 제거·외형 유료 팩 검토. 미션 코인 및 신규 스킨 판매 제외 | HOLD / 별도 경제·정책·소유자 승인 |
| R08 | 출시 승인 및 서명·실제 등록 | HOLD / 명시 승인 전 금지 |

출시 판단 순서: R01 → R02~R05 → R06 검토/승인 → 지정된 트랙의 실제 테스트 결과 → R08. R07은 별도의 선택 사항으로 출시 필수 아님. releaseConfiguration.enabled=false, monetization.ads=false, analytics=false, privacyPolicyUrl=null 유지.

## 참고 (2026-12-17 조회)
- Google Play [앱 설정과 스토어 설명](https://support.google.com/googleplay/android-developer/answer/9859152): 텍스트 길이 제한.
- [미리보기 자산](https://support.google.com/googleplay/android-developer/answer/9866151): 아이콘/피처 그래픽/스크린샷에 적용되는 최신 규격은 제출 시 콘솔에서 재확인.
- [Data safety 안내](https://support.google.com/googleplay/android-developer/answer/10787469) 및 [User Data 정책](https://support.google.com/googleplay/android-developer/answer/10144311): 데이터 수집·공유 및 SDK 실제 동작과 정책 일치, 내부 전용 테스트 예외 확인. 외부 테스트/출시 전에 신고 및 정책 URL 확정.

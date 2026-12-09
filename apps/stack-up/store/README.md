# Stack Up! 출시 준비
HTML5 Canvas + Android WebView 유지. v0.6.0 출시 후보의 게임 기능 동결. 신규 엔진, 광고, 랭킹은 출시 이후 검토.

- 소개 문구 3개 로캘 및 Fastlane 텍스트 준비. 번역 검토 필요; 게임 UI는 한국어 중심.
- 개인정보처리방침 초안 및 데이터 보안 검토 작성. 공개 HTTPS 정책 URL, 운영자 연락처 확정 필요.
- 실제 v0.6.0 기기 캡처 2장 이상, 512x512 아이콘, 1024x500 feature graphic 필요. 시안이나 이전 버전 화면을 실제 출시 스크린샷으로 표시하지 않음.
- 기기 테스트: 설치, 시작/종료, 3개 모드, 월드 해금, 저장 후 재실행, 일시정지/복귀, 오프라인, 진동/소리, 화면 잘림.
- Play Console 최초 앱 등록, 이름/상표 검토, 앱 콘텐츠/연령 등급/데이터 보안 신고, 계정별 테스트 자격, 업로드 키 및 공개 개인정보 URL 확인 후 내부 테스트부터 진행.
- 현재 releaseConfiguration.enabled=false. 실제 배포/서명 설정 및 production 승인은 별도 절차. 기존 테스트 APK 서명과 다를 수 있음.

문구 생성 검증: `node scripts/generate-store-assets.mjs stack-up`.

## 0.7.0 test-only ads
Existing v0.6 listing describes the ad-free release candidate; v0.7 adds a separate debug-only test-ad variant. Standard build remains ad-free. Do not submit the .adtest package or use these data-safety drafts for a live-ad release. Review Google SDK disclosures, target audience, consent and actual collection before enabling production ads. Regenerate/version release notes for v0.7 if promoting it.

## 0.8.0 test banner
Home/result adaptive sample banner and rewarded sample ad are available only in .adtest APK. Standard release remains ad-free. No gameplay banner or forced interstitial. Before live release, review real-device layouts for accidental clicks and all applicable Google Play/AdMob disclosures; no store gate or live ad configuration was changed.

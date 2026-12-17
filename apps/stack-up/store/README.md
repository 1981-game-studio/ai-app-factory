# Stack Up! 출시 준비 — 0.8.0 (8)

대상: 표준 무광고 Android 앱 com.perfectstack.game. 별도 .adtest는 샘플 광고 검수 전용이며 제출 대상이 아니다. 등록/서명/실광고/유료 상품은 승인 전 보류.

- ko-KR/en-US/ja-JP 소개 문구와 버전 8 Fastlane changelog 갱신. 이전 6.txt 보존. UI의 실제 3개 언어·3모드·4월드·6무료 스킨·일일 목표/업적 진행·BGM을 반영. 미션 코인 지급, 신규 스킨 판매 등 보류 기능은 홍보하지 않음.
- [Data safety 검토](data-safety-review.md) 및 [개인정보처리방침 초안](privacy-policy-draft.md)은 표준 빌드만 대상으로 함. 정책 URL과 운영자 연락처 미확정. [출시 게이트](../../../docs/STACK-UP-RELEASE-READINESS.md)에서 별도 .adtest 개인정보·동의 범위와 확인사항 관리.
- 실제 최종 버전 기기 캡처(홈·인게임·PERFECT·결과 등), 512×512 아이콘, 1024×500 feature graphic 및 자산 출처/권리 검수 미완료. 시안/이전 버전 화면을 실제 출시 스크린샷으로 표시하지 않음.
- [기기 QA](../../../docs/STACK-UP-QA.md): D01~D10 실제 설치·렌더·음향·광고 검증 OPEN. 브라우저/VM과 Android WebView 결과 구분.
- 이름/상표, 콘텐츠/연령·대상층, Play Console 계정별 테스트 자격 및 정책 설문, 업로드 키 확인 후 별도 승인으로 내부 테스트부터 검토.
- registry releaseConfiguration.enabled=false, monetization.ads=false, analytics=false, privacyPolicyUrl=null 유지. 출시/서명/스토어 업로드는 수행하지 않음.

문구와 생성물 일치 검증: `node scripts/generate-store-assets.mjs stack-up`. 기존 텍스트 내용을 검토 후 소스와 함께 갱신하며 과거 changelog는 보존한다. 새 캡처 등록은 provenance와 함께 동일 스크립트의 명시적 이미지 옵션 사용.

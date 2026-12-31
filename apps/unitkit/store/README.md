# UnitKit Play 등록 자료

`listing.json`에는 한국어, 영어, 일본어 스토어 설명과 출시 노트가 있습니다. 일본어 설명은 앱 화면에서 한국어와 영어를 사용할 수 있다고 명시합니다. 아이콘과 배너는 앱의 벡터 아이콘을 사용해 만들었습니다. 개인정보처리방침과 데이터 보안 문서는 등록 전 검토용입니다.

[공개 개인정보처리방침](https://1981-game-studio.github.io/unitkit-privacy.html)은 한국어와 영어로 제공됩니다.

**참고:** 기존 스토어 스크린샷은 개편 전 화면입니다. 1.3.1 출시 전에 새 화면을 실제 단말 또는 에뮬레이터에서 검수하고 필요한 스크린샷을 갱신하세요.

한국어와 영어 [실제 화면 캡처 기록](screenshot-provenance.md)을 확인하세요. 언어별 두 장은 각 로캘의 `images/phoneScreenshots/`에 있습니다. 재촬영할 때는 개인 데이터가 없는 Android 15 전용 에뮬레이터를 사용하세요. 저장소 루트에서 `bash apps/unitkit/store/capture.sh /tmp/captures`를 실행하면 화면 크기와 밀도가 변경되고 디버그 앱이 설치됩니다. 촬영 후 결과와 언어를 검수하고 8비트 RGB로 변환하세요.

지원되는 Play 로캘별 하위 디렉터리(예를 들어 `en-US`)에 두 장에서 여덟 장의 8비트 RGB PNG를 넣습니다. 이미지는 최소 변 320px, 최대 변 3840px, 비율 2:1 이내여야 합니다.

```bash
node scripts/generate-store-assets.mjs unitkit \
  --screenshots /path/to/screenshots --screenshot-provenance /path/to/capture.md
```

리소스가 달라지면 기존 산출물을 검토하고 백업한 뒤 교체하세요. 생성기는 동일한 파일로 반복 실행할 수 있습니다. 리뷰와 Play Console에서의 최종 등록은 담당자가 수행합니다.

## UnitKit 1.3.1 (7) 광고 빌드

- 기본 debug: 오프라인 변환, 광고 SDK 미포함.
- `gradle -PfactoryTestAds=true :app:assembleDebug :app:lintDebug`: `com.unitkit.converter.adtest`, Google 테스트 광고, release 생성 불가.
- 기본 release에만 Android 광고 ID 권한(`com.google.android.gms.permission.AD_ID`) 포함. Play Console 광고 ID 사용 신고는 **예**.
- 기본 release: 승인된 UnitKit AdMob ID, 하단 적응형 배너, UMP 및 개인정보 옵션, 별도 분석 SDK 없음. UMP 오류/광고 요청 불가/광고 로드 실패 시 배너 미표시. 변환 WebView의 네트워크 차단 유지.
- 다른 앱의 공통 BannerActivity를 수정하지 않고 UnitKit 전용 광고 호스트에서 기존 동의/광고 수명주기를 유지합니다. 오프라인 및 광고 호스트의 최외곽 뷰는 WindowCompat으로 시스템 바, 컷아웃, IME 여백을 처리합니다.
- 표준 빌드: 저장소 루트에서 `node scripts/test-app.mjs unitkit`, `node scripts/build-app.mjs unitkit`. 일반 릴리스는 광고를 포함하며 개발용 AAB는 서명되지 않습니다. 일반 debug 검증에는 release lint 및 R8 최적화 release 번들 빌드도 포함합니다. R8 매핑은 `app/build/outputs/mapping/release/mapping.txt`에서 확인합니다.
- 서명 전용 워크플로에서는 앱 unitkit을 선택하고 passport-ads는 선택하지 않습니다. Play 업로드 자동화는 여전히 비활성화되어 있습니다.
- [데이터 보안 검토](data-safety-review.md), [개인정보처리방침 검토본](privacy-policy-draft.md)을 확인하고 앱 내 한·영 정책과 공개 홈페이지 정책이 일치하는지 확인한 뒤 AdMob/Play 설정을 완료하세요. 실기기에서는 테스트 광고만 사용하고 동의 확인, 거부/오류, 개인정보 옵션, 키보드, 회전, 오프라인 변환을 검증하세요.

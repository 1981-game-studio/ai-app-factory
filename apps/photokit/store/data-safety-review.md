# PhotoKit Google Play 데이터 보안 검토 — 1.2.1 (4)

검토용 문서입니다. Play Console에 자동 등록하지 않습니다.

- 일반 release: Google Mobile Ads 25.4.0, UMP 4.0.0, 하단 배너 광고. 별도 분석 SDK 없음.
- 선택한 사진, 원본 EXIF/GPS, 변환 결과는 광고 SDK에 전달하지 않으며, PhotoKit 자체 서버로 전송하지 않음.
- 파일 선택은 Android 시스템 문서 선택기 사용. 원본 파일 수정 없음. 임시 결과는 앱 전용 캐시에 저장하고 저장 완료/취소/실패 후 삭제 시도. 비정상 종료 시 남은 캐시는 사용자가 정리 가능.
- UMP 동의 확인 또는 허용 여부 실패 시 광고 요청하지 않음. 동의 선택 변경이 필요한 경우 개인정보 옵션 버튼 표시.
- 출시용 AD_ID 권한 선언. INTERNET 및 ACCESS_NETWORK_STATE는 광고 SDK 통신용.
- 앱 내부 및 공개 개인정보처리방침은 한/영/일 지원. 공개 URL: https://1981-game-studio.github.io/photokit-privacy.html

## SDK 공개 문서 기준 신고 후보

| 데이터 유형 | 수집/공유 후보 | 목적 |
| --- | --- | --- |
| 대략적인 위치(IP 기반 추정) | 예 | 광고, 분석, 부정행위 방지 |
| 앱 상호작용 | 예 | 광고, 분석, 부정행위 방지 |
| 비정상 종료 로그·진단·기타 성능 정보 | 예 | 광고, 분석, 부정행위 방지 |
| 기기 또는 기타 식별자 | 예 | 광고, 분석, 부정행위 방지 |

Google SDK 최신 공개 문서는 SDK 버전별 차이를 명시하므로 실제 적용 버전과 선택적 기능·권한·동의 설정에 따른 데이터 처리, 공유, 필수/선택 여부, 삭제 권리 및 Play의 데이터 정의를 제출 전에 대조해야 합니다. 위 표는 보수적인 신고 후보이며 최종 신고의 확정은 아닙니다.

참고: https://developers.google.com/admob/android/privacy/play-data-disclosure 및 https://developers.google.com/admob/android/privacy

## 출시 전 체크

- [ ] AdMob 앱 연결과 승인 상태, app-ads.txt, 지역별 UMP 메시지 설정
- [ ] 공개 정책 URL 정상 접속 및 인앱 정책 정합성
- [ ] release AAB의 앱 ID/버전/권한, R8, 기존 업로드 키 서명
- [ ] test ads APK에서 동의, 거부/오류, 키보드/변환/저장 시 배너 숨김 및 회전 재배치, 오프라인 동작
- [ ] Play 광고 포함 여부, 데이터 보안, 타겟 연령, 콘텐츠 등 최종 설문 검토

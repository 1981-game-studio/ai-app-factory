# Project Dusk — 잔불의 길 (P0)
오리지널 한 손 세로형 액션 로그라이트 전투 프로토타입. 앱은 한 방에서 이동, 자동 공격, 회피, 몬스터 예고 공격, 재시작 및 스트레스 벤치의 기술 검증용이다. 최종 아트, 6개 던전 방, 보스, 성장 및 런 저장은 후속 작업. 계정/네트워크/광고/분석 없음.

Root:
```sh
node scripts/test-app.mjs project-dusk
node scripts/build-app.mjs project-dusk --verify-only
```
로컬 개발용 웹 프리뷰는 app/src/main/assets/를 정적 HTTP 서버로 제공한다. 기기 테스트용 APK는 별도 명시적 요청 시 Factory 빌드 워크플로 사용. 기기 성능 실측 전 P0 최종 통과로 보지 않는다.

[기획 문서](docs/README.md) · [P0 실행 범위](docs/work-order/P0-PROTOTYPE.md)

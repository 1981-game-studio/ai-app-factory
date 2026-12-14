# 봉쇄왕 (Lockdown King) — v0.12-ui baseline

독립 IP / 앱 ID `lockdown-king`. 세로형 한 손 실시간 전략 퍼즐 디펜스. 캐릭터 직접 전투 대신 방화문 개폐, 좀비 유인·격리, 생존자 자동 대피가 핵심이다. Android/iOS 목표, 오프라인 우선.

## 기술
Godot 4.4 호환 프로젝트 설정, GDScript 2.0, GL Compatibility, 공유 그리드 BFS/flow field, JSON 스테이지, 로컬 저장. 별도 HTML 체험판과 Python 웹 회귀 테스트. 실제 Godot 버전 및 빌드 환경은 검증 후 고정한다.

## 기준 기능
캠페인 10개, 일일 챌린지, 무한 봉쇄, 별 평가와 특수 임무, 코인 및 방화문/유인/발전기 강화, 정전·환풍구 침입, SD 캐릭터 6종, 연구소·로비 원화 및 앱 아이콘, 설정 및 합성 음원, 공통 UI 리뉴얼. 강제 전면 광고 없음; 수익화와 다국어는 미구현.

이 문서는 저장소 등록용 요약이다. 원본 상세 기획서와 자산은 전체 소스 import 시 `apps/lockdown-king/docs/` 및 `assets/`에 반영한다. 현재 원격 소스 import와 엔진 검증은 미완료.

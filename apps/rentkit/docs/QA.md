---
document_id: RENTKIT-QA
app_id: rentkit
document_type: QA
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 검증 계획
|ID|검증|성공 조건|
|---|---|---|
|QA-001|비행기 모드 새 설치→주택 생성→양호/하자→퇴거→PDF|네트워크/가입 없이 가능|
|QA-002|2개 주택, 같은 이름 방, 빈/장문 메모, 0/20장, 잘못된 날짜 및 항목|기록 분리, 명확한 입력 오류|
|QA-003|중단/회전/프로세스 종료/앱 업그레이드, 원본 파일 삭제, 파일 선택 취소|기존 기록 유지, 내부 사진 표시|
|QA-004|손상/초대형 파일, 저장 공간 부족, 복사/DB 실패|오류 안내, DB/file 불일치 복구, OOM 없음|
|QA-005|입퇴거 상태 변경, 한쪽 미기록, 항목명 변경, 삭제/취소|시점별 기록 덮어쓰지 않음; 확인 삭제 및 orphan 청소|
|QA-006|PDF 한글/영어, 긴 메모/다중 페이지, 주소/사진 제외, 사용자 취소|잘림 없고 선택 데이터만 포함, 공유 취소 안전|
|QA-007|manifest, backup rules, provider, logs, URI 권한|INTERNET/광역 저장권한/추적 없음; 외부 불필요 접근 없음|
|QA-008|좁은 화면/회전/200% 글꼴/TalkBack, 한국어 및 영어|접근 가능, 텍스트 잘림 없음|
|QA-009|도구 및 CI|registry 검증 및 해당 앱 test/build, 정확한 PR head required checks|

모든 구현 검증 미실행. 이번 문서 PR은 문서 메타데이터·링크·범위 확인 및 기존 CI로 검증; 아직 등록되지 않은 앱의 실행/빌드는 수행 대상이 아니다.

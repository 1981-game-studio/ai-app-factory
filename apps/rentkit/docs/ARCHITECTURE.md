---
document_id: RENTKIT-ARCHITECTURE
app_id: rentkit
document_type: ARCHITECTURE
version: 1.0.0
status: DRAFT
owner: ChatGPT
reviewer: Codex
updated_at: 2026-12-22
---
# 아키텍처
ADR-001: 기존 Kit와 동일한 네이티브 Android Java 17, Gradle 8.13, Android SDK compile/target 36, minSdk 30을 제안. 앱 ID rentkit, applicationId com.factory.rentkit (등록 및 충돌 확인 후 확정). 공통 UI/core는 필요한 범위에서 재사용하고 변경하지 않는다. 앱별 독립 구현, 서버/웹뷰 불필요.

ARCH-001 계층: Activity/화면 → use case → repository → SQLiteOpenHelper/앱 전용 파일; 파일 I/O 및 PDF 작업은 백그라운드 executor, UI 스레드에는 진행/취소 상태만 전달. SQLite 스키마 버전과 비파괴 마이그레이션. 모델:
- Property(id, alias, optionalAddress, optionalMoveInDate, optionalMoveOutDate)
- Room(id, propertyId, name, sortOrder), Item(id, roomId, name, sortOrder)
- Inspection(id, itemId, phase IN/OUT, status, note, recordedAt, optionalObservedDate), unique(itemId, phase).
- Photo(id, inspectionId, internalRelativePath, mime, size, addedAt); Attachment은 앱 생성 ID로 관리. FK·연쇄 삭제는 사용자 확인 및 파일 정리와 결합. 항목명 변경 이력 보존(기존 기록 내 당시 라벨 스냅샷); 날짜는 UTC 저장/locale 표시, 날짜만이면 ISO local date.
ARCH-002 Photo Picker/SAF로 선택, 원본 접근 권한 지속에 의존하지 않고 앱 내부 임시파일로 복사 및 검증한 뒤 원자적 이름 변경, DB transaction으로 참조 확정. 실패 시 정리, 재시작 reconciliation으로 orphan 제거 및 누락 표시. MIME/크기/디코딩 오류 제한(잠정 장당 25MiB, 항목당 20장; UX 명시, 메모리 측정 후 확정). sampled decoding/썸네일, EXIF orientation 처리, PDF에는 GPS/EXIF 미포함. 카메라 직접 촬영은 후속 검토(시스템 인텐트 + 좁은 FileProvider grant). 원본의 메타데이터는 내부 원본에 남을 수 있음을 안내.
ARCH-003 Android PdfDocument 기반 로컬 렌더링 제안: 글꼴/한글 줄바꿈, 페이지 분할, 이미지 샘플링, 보고서 생성시각 및 사용자 기록 시각 구분. 출력 임시파일 완료 후 SAF 또는 비공개 FileProvider 공유; 취소/실패 정리, 자동 전송 없음. PDF는 완전 백업이 아님.
ARCH-004 민감 데이터 내부 private storage, 인터넷/광역 저장공간/위치/연락처 권한 및 광고/분석 없음. 백업 규칙에서 클라우드 및 기기전송 제외를 테스트; 삭제·기기 분실 시 복구 불가 안내. 로그에 주소/메모/사진 URI 금지. 외부 전송은 사용자 요청 시만. 암호화 휴대 백업/복원은 별도 보안 설계 후 P1. 타임스탬프·의견을 공인 증명처럼 표현하지 않음.

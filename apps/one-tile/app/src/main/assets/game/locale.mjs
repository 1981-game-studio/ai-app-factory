const ko = {
  lang: 'ko', title: '한 칸의 기적', names: ['구멍 난 길', '다리의 대가', '두 대의 약속'],
  goal: '구조', time: '남은 시간', moves: '남은 이동', pause: '일시정지', retry: '재도전',
  home: '홈', resume: '계속하기', next: '다음', play: '시작', paused: '잠시 멈춤',
  ready: '잠시 후 출발합니다', status: '노란 길을 위로 한 칸 옮기세요',
  selected: '점선 칸에 놓거나 그 칸을 누르세요', watch: '자동차가 지나가요!',
  invalid: '빈 점선 칸으로만 옮길 수 있어요', success: '구조 성공!', failure: '구조 실패',
  partial: '일부 구조', gap: '길이 끊어졌어요', timeout: '시간이 다 됐어요',
  source: '노란 도로 선택', target: '바로 위 빈칸으로 이동', score: '점수',
  rule: '차를 모두 구하면 별 3개', prototype: '도시 체험판', end: '체험판 완료!'
};
const en = {
  lang: 'en', title: 'One Tile', names: ['Mind the Gap', 'A Bridge at a Cost', 'Two Cars'],
  goal: 'Rescued', time: 'Time left', moves: 'Moves left', pause: 'Pause', retry: 'Retry',
  home: 'Home', resume: 'Resume', next: 'Next', play: 'Play', paused: 'Paused',
  ready: 'Get ready…', status: 'Move the yellow road up one tile',
  selected: 'Drop or tap on the dashed space', watch: 'Watch them cross!',
  invalid: 'Use the empty dashed space', success: 'Rescued!', failure: 'Rescue failed',
  partial: 'Partial rescue', gap: 'The road was broken', timeout: 'Time ran out',
  source: 'Select yellow road', target: 'Move to empty space above', score: 'Score',
  rule: 'Rescue every car for 3 stars', prototype: 'City preview', end: 'Preview complete!'
};
export function localeFor(tag) {
  return /^ko(?:-|$)/i.test(tag) ? ko : en;
}

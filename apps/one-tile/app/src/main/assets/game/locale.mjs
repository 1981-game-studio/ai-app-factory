const ko = {
  lang: 'ko', title: '한 칸의 기적',
  names: ['구멍 난 길', '다리의 대가', '두 대의 약속', '잠깐 기다려', '우회로',
    '갈림길', '움직이는 도시', '보조 차량', '순서의 역전', '마지막 한 칸'],
  goal: '구조', required: '필수 구조', time: '남은 시간', moves: '남은 이동', pause: '일시정지', retry: '재도전',
  home: '홈', resume: '계속하기', next: '다음', play: '이어하기', paused: '잠시 멈춤',
  ready: '잠시 후 출발합니다', status: '노란 길을 점선 칸으로 옮기세요',
  vacate: '옮기면 원래 칸이 비어요', pair: '다리 하나로 두 대를 구하세요',
  wait: '첫 차가 노란 길을 지날 때까지 기다리세요', clear: '지금 길을 옮기세요!',
  occupied: '차량 통과 중 · 이동은 남아 있어요', bonus: '＋ 표시는 보조 차량',
  selected: '점선 칸에 놓거나 그 칸을 누르세요', watch: '자동차가 지나가요!',
  invalid: '빈 점선 칸으로만 옮길 수 있어요', success: '구조 성공!', failure: '구조 실패',
  partial: '일부 구조 · 목표 미달', timeout: '시간이 다 됐어요',
  reasons: { DISCONNECTED: '길이 끊어졌어요', DEAD_END: '막다른 길이에요', COLLISION: '차량이 충돌했어요', HAZARD: '위험 구간이에요' },
  source: '노란 도로 선택', target: '점선 칸으로 이동', score: '점수',
  rule: '차를 모두 구하면 별 3개', city: '작은 교통 도시', end: '도시 구출 완료!',
  locked: '앞 단계를 먼저 완료하세요', choose: '다시 도전할 단계를 고르세요',
  perfect: '완벽한 구조!', chain: '연쇄 구조', extra: '구조 보너스', record: '최고 점수',
  audioOn: '효과음 켜짐', audioOff: '효과음 꺼짐'
};
const en = {
  lang: 'en', title: 'One Tile',
  names: ['Mind the Gap', 'A Bridge at a Cost', 'Two Cars', 'Wait a Moment', 'Detour',
    'Fork in the Road', 'City in Motion', 'Bonus Cars', 'Reverse Order', 'The Last Tile'],
  goal: 'Rescued', required: 'Required', time: 'Time left', moves: 'Moves left', pause: 'Pause', retry: 'Retry',
  home: 'Home', resume: 'Resume', next: 'Next', play: 'Continue', paused: 'Paused',
  ready: 'Get ready…', status: 'Move the yellow road to the dashed space',
  vacate: 'Moving the road leaves a gap', pair: 'One bridge for both cars',
  wait: 'Wait for the first car to cross', clear: 'Move the road now!',
  occupied: 'Car crossing · move kept', bonus: '＋ marks a bonus car',
  selected: 'Drop or tap on a dashed space', watch: 'Watch them cross!',
  invalid: 'Use an empty dashed space', success: 'Rescued!', failure: 'Rescue failed',
  partial: 'Partial rescue · goal missed', timeout: 'Time ran out',
  reasons: { DISCONNECTED: 'The road was broken', DEAD_END: 'Dead end', COLLISION: 'Cars collided', HAZARD: 'Danger zone' },
  source: 'Select yellow road', target: 'Move to dashed space', score: 'Score',
  rule: 'Rescue every car for 3 stars', city: 'Little Traffic City', end: 'City complete!',
  locked: 'Clear the previous stage first', choose: 'Choose a stage to replay',
  perfect: 'Perfect rescue!', chain: 'Bridge chain', extra: 'Bonus', record: 'Best score',
  audioOn: 'Sound on', audioOff: 'Sound off'
};
export function localeFor(tag) {
  return /^ko(?:-|$)/i.test(tag) ? ko : en;
}

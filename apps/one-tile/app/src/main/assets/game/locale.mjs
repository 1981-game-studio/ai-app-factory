const ko = {
  lang: 'ko',
  title: '한 칸의 기적',
  tagline: '한 칸을 옮겨 끊어진 길을 이어요.',
  status: '레벨 준비 중'
};
const en = {
  lang: 'en',
  title: 'One Tile',
  tagline: 'One move to bridge the gap.',
  status: 'Levels in development'
};

export function localeFor(tag) {
  return /^ko(?:-|$)/i.test(tag) ? ko : en;
}

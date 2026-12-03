import { isHorizontalSwipe, packTab, segmentLabel, swipedTab } from './pack';

describe('packTab (#233)', () => {
  it('reads the segment from the URL, the teams by default', () => {
    expect(packTab('amis')).toBe('amis');
    expect(packTab(['amis'])).toBe('amis');
    expect(packTab(undefined)).toBe('equipes');
    expect(packTab('n’importe quoi')).toBe('equipes');
  });
});

describe('swipes', () => {
  it('tells a sideways swipe from a vertical scroll', () => {
    expect(isHorizontalSwipe(40, 5)).toBe(true);
    expect(isHorizontalSwipe(20, 15)).toBe(false);
    expect(isHorizontalSwipe(5, 0)).toBe(false);
  });

  it('left shows the friends, right the teams, and stops at the ends', () => {
    expect(swipedTab('equipes', -80)).toBe('amis');
    expect(swipedTab('amis', 80)).toBe('equipes');
    expect(swipedTab('amis', -80)).toBe('amis');
    expect(swipedTab('equipes', -30)).toBe('equipes');
  });
});

describe('segmentLabel', () => {
  it('adds what waits there', () => {
    expect(segmentLabel('Amis', 2)).toBe('Amis · 2');
    expect(segmentLabel('Équipes', 0)).toBe('Équipes');
  });
});

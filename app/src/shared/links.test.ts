import { anchors, targets, targetUrl } from './links';

// The same strings as NewsTargetsTest on the server: a push and a row open the same place.
const MATCH = '11111111-1111-1111-1111-111111111111';
const PLAYER = '22222222-2222-2222-2222-222222222222';

describe('targetUrl', () => {
  it('writes the match page at each place', () => {
    expect(targetUrl(targets.match(MATCH))).toBe(`/match?id=${MATCH}`);
    expect(targetUrl(targets.match(MATCH, anchors.score))).toBe(`/match?id=${MATCH}&focus=score`);
    expect(targetUrl(targets.match(MATCH, anchors.stats('B')))).toBe(
      `/match?id=${MATCH}&focus=stats-B`,
    );
    expect(targetUrl(targets.match(MATCH, anchors.declaration(PLAYER)))).toBe(
      `/match?id=${MATCH}&focus=declaration-${PLAYER}`,
    );
    expect(targetUrl(targets.match(MATCH, anchors.myStats))).toBe(
      `/match?id=${MATCH}&focus=my-stats`,
    );
  });

  it('writes the rating of a match, or the list', () => {
    expect(targetUrl(targets.rate(MATCH))).toBe(`/rate?match=${MATCH}`);
    expect(targetUrl(targets.rate())).toBe('/rate');
  });

  it('writes the card, its badges and its editor', () => {
    expect(targetUrl(targets.card())).toBe('/card');
    expect(targetUrl(targets.badges())).toBe('/card?section=badges');
    expect(targetUrl(targets.rewards())).toBe('/card-look');
  });

  it('writes the row to answer, highlighted', () => {
    expect(targetUrl(targets.matches(anchors.matchInvitation(MATCH)))).toBe(
      `/matches?focus=match-invitation-${MATCH}`,
    );
    expect(targetUrl(targets.matches(anchors.opponentRequest(MATCH)))).toBe(
      `/matches?focus=opponent-request-${MATCH}`,
    );
    expect(targetUrl(targets.matches(anchors.challenge(MATCH)))).toBe(
      `/matches?focus=challenge-${MATCH}`,
    );
    expect(targetUrl(targets.teams(anchors.teamInvitation(MATCH)))).toBe(
      `/teams?focus=team-invitation-${MATCH}`,
    );
    expect(targetUrl(targets.friends(anchors.friendRequest(PLAYER)))).toBe(
      `/friends?focus=friend-request-${PLAYER}`,
    );
    expect(targetUrl(targets.friends())).toBe('/friends');
  });
});

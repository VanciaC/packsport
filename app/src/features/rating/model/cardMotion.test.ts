import { act, renderHook } from '@testing-library/react-native';

import { pauseCards, useCardsPaused } from './cardMotion';

it('stops and starts every card on screen at once', async () => {
  const one = await renderHook(() => useCardsPaused());
  const other = await renderHook(() => useCardsPaused());
  expect(one.result.current[0]).toBe(false);
  await act(async () => one.result.current[1](true));
  expect(other.result.current[0]).toBe(true);
  await act(async () => pauseCards(false));
  expect(one.result.current[0]).toBe(false);
});

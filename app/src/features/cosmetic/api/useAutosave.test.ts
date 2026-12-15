import { act, renderHook } from '@testing-library/react-native';

import { useAutosave } from './useAutosave';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function start(save: jest.Mock, onFail = jest.fn()) {
  const hook = await renderHook(
    ({ value }: { value: string }) => useAutosave(value, save, onFail),
    {
      initialProps: { value: 'a' },
    },
  );
  return { ...hook, onFail };
}
const wait = () => act(async () => jest.advanceTimersByTime(1000));

it('saves once the value has stopped changing, and nothing when it did not change', async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const { rerender } = await start(save);
  await wait();
  expect(save).not.toHaveBeenCalled();

  await rerender({ value: 'b' });
  await rerender({ value: 'c' });
  await wait();
  expect(save.mock.calls).toEqual([['c']]);
});

it('saves at once when the page closes', async () => {
  const save = jest.fn().mockResolvedValue(undefined);
  const { rerender, unmount } = await start(save);
  await rerender({ value: 'b' });
  await unmount();
  expect(save).toHaveBeenCalledWith('b');
});

it('gives back the last value saved when one is refused', async () => {
  const save = jest.fn((value: string) =>
    value === 'c' ? Promise.reject(new Error('400')) : Promise.resolve(),
  );
  const { rerender, onFail } = await start(save);
  await rerender({ value: 'b' });
  await wait();
  await rerender({ value: 'c' });
  await wait();
  expect(onFail.mock.calls).toEqual([['b']]);
});

it('keeps what was changed while a save was being refused', async () => {
  let refuse: (reason: Error) => void = () => undefined;
  const save = jest
    .fn()
    .mockReturnValueOnce(new Promise((_resolve, reject) => (refuse = reject)))
    .mockResolvedValue(undefined);
  const { rerender, onFail } = await start(save);
  await rerender({ value: 'b' });
  await wait();
  await rerender({ value: 'c' });
  await act(async () => refuse(new Error('400')));
  await wait();
  expect(onFail).not.toHaveBeenCalled();
  expect(save).toHaveBeenLastCalledWith('c');
});

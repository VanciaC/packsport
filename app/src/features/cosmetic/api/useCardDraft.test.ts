import { act, renderHook } from '@testing-library/react-native';

import type { Draft } from '../model/editor';
import { useCardDraft } from './useCardDraft';

const card = (frame: string, title: string | null = null) =>
  ({
    look: { frame },
    title: title && { value: title, title, tier: null, family: null },
  }) as unknown as Draft;

async function open(
  look = jest.fn().mockResolvedValue(undefined),
  title = jest.fn().mockResolvedValue(undefined),
) {
  const hook = await renderHook(
    ({ start }: { start: Draft }) => useCardDraft(start, { look, title }),
    { initialProps: { start: card('CLASSIC') } },
  );
  const put = (draft: Draft) => act(async () => hook.result.current.change({ type: 'set', draft }));
  return { ...hook, look, title, put };
}

it('sends nothing until I save, then only what changed', async () => {
  const { result, look, title, put } = await open();
  expect(result.current.dirty).toBe(false);
  await put(card('GOLD'));
  expect(result.current.dirty).toBe(true);
  expect(look).not.toHaveBeenCalled();

  await act(async () => {
    expect(await result.current.save()).toBe(true);
  });
  expect(look).toHaveBeenCalledWith({ frame: 'GOLD' });
  expect(title).not.toHaveBeenCalled();
  expect(result.current.dirty).toBe(false);
});

it('keeps what I composed when it is refused', async () => {
  const { result, put } = await open(jest.fn().mockRejectedValue(new Error('400')));
  await put(card('GOLD', 'WALL'));
  await act(async () => {
    expect(await result.current.save()).toBe(false);
  });
  expect(result.current.draft).toEqual(card('GOLD', 'WALL'));
  expect(result.current.dirty).toBe(true);
  // The title did get through: going back keeps it.
  await act(async () => result.current.discard());
  expect(result.current.draft).toEqual(card('CLASSIC', 'WALL'));
});

it('is no longer to save once put back as it was', async () => {
  const { result, put } = await open();
  await put(card('GOLD'));
  await act(async () => result.current.change({ type: 'undo' }));
  expect(result.current.dirty).toBe(false);
});

it('follows a change made elsewhere, unless I have something to save', async () => {
  const { result, rerender, put } = await open();
  await rerender({ start: card('SILVER') });
  expect(result.current.draft).toEqual(card('SILVER'));
  await put(card('GOLD'));
  await rerender({ start: card('BRONZE') });
  expect(result.current.draft).toEqual(card('GOLD'));
});

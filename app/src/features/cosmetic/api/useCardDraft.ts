import { useReducer, useState } from 'react';

import { history, same, startHistory, type Draft } from '../model/editor';

/**
 * The card being composed (#326): nothing is sent until I save. `start` is the card as the API has
 * it; when it changes elsewhere, the draft follows unless I have something to save.
 */
export function useCardDraft(
  start: Draft,
  send: {
    look: (look: Draft['look']) => Promise<unknown>;
    title: (title: Draft['title']) => Promise<unknown>;
  },
) {
  const [state, change] = useReducer(history, start, startHistory);
  const [saved, setSaved] = useState(start);
  const [seen, setSeen] = useState(start);
  const [saving, setSaving] = useState(false);
  const draft = state.now;
  const dirty = !same(draft, saved);
  if (!same(seen, start)) {
    setSeen(start);
    // While saving, the two parts arrive one after the other: the save itself says when it's done.
    if (!dirty && !saving) {
      setSaved(start);
      change({ type: 'reset', draft: start });
    }
  }

  /** True when all of it is saved. What was saved stays so when the other part is refused. */
  const save = async (): Promise<boolean> => {
    setSaving(true);
    const [look, title] = await Promise.allSettled([
      same(draft.look, saved.look) ? null : send.look(draft.look),
      same(draft.title, saved.title) ? null : send.title(draft.title),
    ]);
    setSaved((before) => ({
      look: look.status === 'fulfilled' ? draft.look : before.look,
      title: title.status === 'fulfilled' ? draft.title : before.title,
    }));
    setSaving(false);
    return look.status === 'fulfilled' && title.status === 'fulfilled';
  };

  return {
    draft,
    change,
    canUndo: state.past.length > 0,
    dirty,
    saving,
    save,
    /** Back to the card as it is saved. */
    discard: () => change({ type: 'reset', draft: saved }),
  };
}

import { router, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

import { Button } from './Button';
import { Dialog } from './Dialog';

/** What just happened, and where to go to see it (#357). */
export type Announcement = {
  title: string;
  message: string;
  /** A photo or a crest above the title. */
  picture?: ReactNode;
  /** The button that opens the page, e.g. "Voir son profil". */
  actionLabel: string;
  href: Href;
};

type Announce = (announcement: Announcement) => void;

const AnnounceContext = createContext<Announce>(() => {});

/**
 * #357: tells the player when something changed for them, which a list alone does not show:
 * "Vous êtes maintenant amis avec Léa", "Tu es maintenant dans l'équipe Les Bleus". A window over
 * the page, like the app's other dialogs, with a button to the page; a tap beside it closes it.
 * Above every page, so it stays when the action moves to another one.
 */
export function AnnounceProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Announcement | null>(null);
  const announce = useCallback<Announce>((announcement) => setShown(announcement), []);
  const close = () => setShown(null);
  return (
    <AnnounceContext.Provider value={announce}>
      {children}
      <Dialog
        visible={shown !== null}
        title={shown?.title ?? ''}
        message={shown?.message ?? ''}
        picture={shown?.picture}
        closeLabel="Fermer"
        onClose={close}
      >
        <Button label="Fermer" variant="secondary" size="sm" onPress={close} />
        <Button
          label={shown?.actionLabel ?? ''}
          size="sm"
          onPress={() => {
            const href = shown?.href;
            close();
            if (href) router.push(href);
          }}
        />
      </Dialog>
    </AnnounceContext.Provider>
  );
}

/** Opens the announcement window; does nothing outside the provider (tests). */
export function useAnnounce(): Announce {
  return useContext(AnnounceContext);
}

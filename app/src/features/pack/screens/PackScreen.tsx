import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { BadgesSection } from '@/features/badge';
import { CardHistorySection, MyCardSection, type HistoryPeriod } from '@/features/rating';
import {
  Button,
  NewsPanel,
  PageHeader,
  Screen,
  SectionSlide,
  SectionStage,
  Title,
  useSectionSwipe,
  useWideLayout,
} from '@/shared/ui';

import { PackTabs } from '../components/PackTabs';
import { asPackSection, PACK_SECTIONS, slideFrom, type PackSection } from '../model/packSection';

/**
 * "Mon Pack" (#223, #56): one page, three sections under its tabs, "Ma carte", "Historique" and
 * "Badges", taking turns like the sections of "Noter": the title and the tabs stay, the section
 * slides in from the side of its tab, the scroll stays steady. Two fingers turn them (a swipe on a
 * phone, the trackpad on a computer). The section is in the address (`?section=history`), so a
 * link opens it and "back" comes back to it; "Historique" opens on the card's period.
 */
export function PackScreen() {
  const wide = useWideLayout();
  const params = useLocalSearchParams<{ section?: string; period?: string }>();
  const section = asPackSection(params.section);
  // Which way the section came: from the one shown before it.
  const [shown, setShown] = useState(section);
  const [direction, setDirection] = useState<1 | -1>(1);
  if (shown !== section) {
    setDirection(slideFrom(shown, section));
    setShown(section);
  }
  // The card's period, for the history.
  const [cardPeriod, setCardPeriod] = useState<HistoryPeriod | undefined>(undefined);
  const go = (next: PackSection) => router.setParams({ section: next });
  const swipe = useSectionSwipe({ sections: PACK_SECTIONS, current: section, onChange: go });

  return (
    <Screen insideTabs>
      <View className={`grow ${wide ? 'gap-6' : 'gap-5'}`} {...swipe}>
        <PageHeader
          action={
            // #300: on a phone the button stays right under the card.
            wide && section === 'card' ? (
              <Button
                label="Personnaliser ma carte"
                variant="secondary"
                size="sm"
                onPress={() => router.push('/card-look')}
              />
            ) : (
              <MyAvatarLink />
            )
          }
        >
          <Title>Mon Pack</Title>
        </PageHeader>
        {/* #392: a new card, new ratings, badges and rewards. */}
        <NewsPanel pages={['pack']} />
        <SectionStage
          section={section}
          header={<PackTabs value={section} onChange={go} />}
          gap={wide ? 24 : 20}
        >
          <SectionSlide key={section} direction={direction}>
            {section === 'card' ? (
              <MyCardSection onHistoryPeriod={setCardPeriod} />
            ) : section === 'history' ? (
              <CardHistorySection period={params.period ?? cardPeriod} />
            ) : (
              <BadgesSection />
            )}
          </SectionSlide>
        </SectionStage>
      </View>
    </Screen>
  );
}

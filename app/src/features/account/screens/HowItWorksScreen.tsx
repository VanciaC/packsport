import { useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/shared/theme';
import { BackButton, Button, Icon, PageHeader, Screen, SectionTitle, Title } from '@/shared/ui';

import { MyAvatarLink } from '../components/MyAvatarLink';
import { WelcomeTour } from '../components/WelcomeTour';
import { HOW_IT_WORKS } from '../model/tips';

/**
 * "Comment ça marche ?" (#371), opened from "Réglages": the welcome tour again, then the rules
 * that make a card change, in plain words.
 */
export function HowItWorksScreen() {
  const { colors } = useTheme();
  const [touring, setTouring] = useState(false);
  return (
    <Screen insideTabs>
      <PageHeader leading={<BackButton fallback="/profile" />} action={<MyAvatarLink />}>
        <Title>Comment ça marche ?</Title>
      </PageHeader>
      <View className="w-full max-w-2xl gap-6 self-center">
        <Button
          label="Revoir la visite guidée"
          variant="secondary"
          onPress={() => setTouring(true)}
        />
        {HOW_IT_WORKS.map((section) => (
          <View key={section.title} className="gap-3">
            <SectionTitle>{section.title}</SectionTitle>
            <View className="gap-2.5 rounded-2xl border border-line bg-surface p-4">
              {section.points.map((point) => (
                <View key={point} className="flex-row items-start gap-2.5">
                  <View className="pt-0.5">
                    <Icon name="check" color={colors.brand} size={16} />
                  </View>
                  <Text className="min-w-0 flex-1 font-body text-sm leading-5 text-ink">
                    {point}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
      <WelcomeTour visible={touring} onClose={() => setTouring(false)} />
    </Screen>
  );
}

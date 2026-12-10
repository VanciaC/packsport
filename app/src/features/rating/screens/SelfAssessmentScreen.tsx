import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { MyAvatarLink } from '@/features/account';
import { useSport } from '@/features/sport';
import { DEFAULT_SPORT } from '@/shared/config';
import { useTheme } from '@/shared/theme';
import {
  BackButton,
  Button,
  Columns,
  Notice,
  PageHeader,
  Panel,
  Screen,
  TextField,
  Title,
} from '@/shared/ui';

import { useSaveSelfAssessment, useSelfAssessments } from '../api/useSelfAssessment';
import { RatingSlider } from '../components/RatingSlider';
import { startingScores, type RatingCategory, type Scores } from '../model/rateMatch';

/** The API's limit on the comment (SelfAssessment). */
const COMMENT_MAX = 200;

type Category = RatingCategory & { name?: string };

/**
 * "Comment tu te vois ?" (US-04): the player rates themselves on every category, with the same
 * sliders as when rating a teammate. Opened right after sign-up (US-01, #18); it never counts
 * in the rating given by others, the card only lays it over the radar (US-30). The player may
 * do it later: "Plus tard" goes home.
 */
export function SelfAssessmentScreen() {
  const { colors } = useTheme();
  const sport = useSport(DEFAULT_SPORT);
  const history = useSelfAssessments(DEFAULT_SPORT);

  if (sport.isPending || history.isPending) {
    return (
      <Screen insideTabs>
        <Header />
        <ActivityIndicator color={colors.brand} accessibilityLabel="Chargement" />
      </Screen>
    );
  }
  const categories: Category[] = (sport.data?.ratingCategories ?? []).flatMap((category) =>
    category.code
      ? [{ code: category.code, name: category.name, inRadar: category.inRadar ?? true }]
      : [],
  );
  if (sport.isError || categories.length === 0) {
    return (
      <Screen insideTabs>
        <Header />
        <Notice tone="error" message="L’auto-évaluation n’a pas pu être chargée. Réessaie." />
      </Screen>
    );
  }
  // Keyed by the latest assessment, so the sliders start from it once it is loaded.
  const latest = history.data?.[0];
  return <Form key={latest?.id ?? 'first'} categories={categories} latest={latest?.scores} />;
}

function Form({
  categories,
  latest,
}: {
  categories: readonly Category[];
  latest?: Record<string, number>;
}) {
  const save = useSaveSelfAssessment(DEFAULT_SPORT);
  const [scores, setScores] = useState<Scores>(() => startingScores(categories, latest));
  const [comment, setComment] = useState('');

  async function submit() {
    let error: string | null;
    try {
      error = await save.mutateAsync({ scores, comment });
    } catch {
      error = 'Pas de connexion au serveur. Réessaie.';
    }
    if (error === null) router.replace('/card');
  }

  return (
    <Screen insideTabs>
      <Header />
      <Columns>
        <Panel title="Tes catégories" hint="De 1 à 10, par demi-points.">
          <View className="gap-3">
            {categories.map((category) => (
              <RatingSlider
                key={category.code}
                code={category.code}
                apiName={category.name}
                inRadar={category.inRadar}
                value={scores[category.code]!}
                onChange={(value) => setScores({ ...scores, [category.code]: value })}
              />
            ))}
          </View>
        </Panel>
        <Panel
          title="Ton ressenti"
          hint="Note-toi honnêtement : ça ne compte pas dans ta note. Ta carte montrera ton ressenti à côté de ce que pensent les autres joueurs."
        >
          <TextField
            label="Un mot sur ton jeu (facultatif)"
            value={comment}
            maxLength={COMMENT_MAX}
            multiline
            onChangeText={setComment}
          />
          {save.data ? <Notice tone="error" message={save.data} /> : null}
          <View className="gap-3">
            <Button label="Enregistrer mon ressenti" onPress={submit} loading={save.isPending} />
            <Button
              label="Plus tard"
              variant="secondary"
              onPress={() => router.replace('/')}
              disabled={save.isPending}
            />
          </View>
        </Panel>
      </Columns>
    </Screen>
  );
}

function Header() {
  return (
    <PageHeader leading={<BackButton fallback="/profile" />} action={<MyAvatarLink />}>
      <Title subtitle="Ton auto-évaluation">Comment tu te vois ?</Title>
    </PageHeader>
  );
}

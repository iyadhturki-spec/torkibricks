import { IconButton } from '@/design';
import { useT } from '@/i18n';

import { speak } from '../speak';

/** Reads a line on the screen aloud, for a child who does not read yet. */
export function HearButton({ text }: { text: string }) {
  const { t, language } = useT();
  return <IconButton icon="speaker" label={t('game.hear')} tone="quiet" onPress={() => speak(text, language)} testID="hear-goal" />;
}

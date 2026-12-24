import { i18n } from '@/i18n';

import { cheer, isMuted } from './sound';
import { speak } from './speak';
import { PRAISE } from './spoken';

let turn = Math.floor(Math.random() * PRAISE);

/** Something is won: a fanfare, then a kind word, another one each time. Both stay silent when sounds are off. */
export function hurray(): void {
  cheer();
  if (isMuted()) return;
  turn = (turn + 1) % PRAISE;
  const text = i18n.t(`game.praise.${turn}`) as string;
  setTimeout(() => speak(text, i18n.language), 900);
}

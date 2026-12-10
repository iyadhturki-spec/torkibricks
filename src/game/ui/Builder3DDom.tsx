'use dom';

import {
  BalooBhaijaan2_400Regular,
  BalooBhaijaan2_500Medium,
  BalooBhaijaan2_600SemiBold,
  BalooBhaijaan2_700Bold,
  BalooBhaijaan2_800ExtraBold,
} from '@expo-google-fonts/baloo-bhaijaan-2';
import type { DOMProps } from 'expo/dom';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';

import { color } from '@/design/tokens';
import { i18n, initI18n } from '@/i18n';

import { setMuted } from '../sound';
// Inside the web view this file is bundled for the web, so this is the tested browser table (Builder3D.web.tsx).
import { Builder3D } from './Builder3D';
import type { Builder3DProps } from './Builder3D.types';

/**
 * The 3D building table for phones and tablets. It is the same table as in the browser, shown
 * in a small web view inside the app, so the drawing, the touch handling and the rules are
 * exactly the ones that are tested. The app passes in the language and the sound setting,
 * because the web view is its own little world.
 */
export default function Builder3DDom({ language, quiet, ...props }: Builder3DProps & { language: 'en' | 'ar'; quiet: boolean; dom?: DOMProps }) {
  useFonts({ BalooBhaijaan2_400Regular, BalooBhaijaan2_500Medium, BalooBhaijaan2_600SemiBold, BalooBhaijaan2_700Bold, BalooBhaijaan2_800ExtraBold });
  if (!i18n.isInitialized || i18n.language !== language) initI18n(language);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.body.style.backgroundColor = color.paper;
    document.body.style.margin = '0';
    // No text selection or page zoom while dragging bricks.
    document.body.style.userSelect = 'none';
    document.body.style.touchAction = 'manipulation';
  }, [language]);
  useEffect(() => setMuted(quiet), [quiet]);
  return <Builder3D {...props} />;
}

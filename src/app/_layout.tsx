import {
  BalooBhaijaan2_400Regular,
  BalooBhaijaan2_500Medium,
  BalooBhaijaan2_600SemiBold,
  BalooBhaijaan2_700Bold,
  BalooBhaijaan2_800ExtraBold,
} from '@expo-google-fonts/baloo-bhaijaan-2';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { color } from '@/design';
import { deviceLanguage, i18n, initI18n } from '@/i18n';
import { setUpInstall } from '@/game/install';
import { useGame } from '@/game/progress';
import { hush } from '@/game/speak';
import { pauseMusic, resumeMusic, setTune } from '@/game/sound';
import { tuneFor } from '@/game/tunes';
import { useApp } from '@/state';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BalooBhaijaan2_400Regular,
    BalooBhaijaan2_500Medium,
    BalooBhaijaan2_600SemiBold,
    BalooBhaijaan2_700Bold,
    BalooBhaijaan2_800ExtraBold,
  });
  const hydrated = useApp((s) => s.hydrated);
  const saved = useApp((s) => s.settings.language);
  const language = saved ?? deviceLanguage();

  useEffect(() => {
    void useApp.getState().hydrate();
    void useGame.getState().load();
  }, []);

  if (hydrated && (!i18n.isInitialized || i18n.language !== language)) initI18n(language);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = language;
      document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    }
  }, [language]);

  // Browsers only allow sound after a touch: the music starts with the first one, and rests when the app is hidden.
  useEffect(() => {
    if (Platform.OS !== 'web') {
      // Installed app: the music rests while the app is in the background.
      const watch = AppState.addEventListener('change', (state) => (state === 'active' ? resumeMusic() : pauseMusic()));
      return () => watch.remove();
    }
    if (typeof document === 'undefined') return;
    setUpInstall();
    const start = () => resumeMusic();
    const hide = () => (document.hidden ? pauseMusic() : undefined);
    document.addEventListener('pointerdown', start);
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('pointerdown', start);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  // Every part of the game has its own tune.
  const path = usePathname();
  useEffect(() => {
    setTune(tuneFor(path));
    return hush;
  }, [path]);

  const gameReady = useGame((s) => s.ready);
  const ready = fontsLoaded && hydrated && gameReady;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper }, animation: 'fade' }} />
    </>
  );
}

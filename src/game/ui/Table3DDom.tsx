'use dom';

import type { DOMProps } from 'expo/dom';
import { useEffect, useRef } from 'react';

import { i18n, initI18n } from '@/i18n';

import { keepSame } from '../keepSame';
// Inside the web view this file is bundled for the web, so this is the tested browser table (Table3D.web.tsx).
import { Table3D } from './Table3D';
import type { Table3DProps } from './Table3D.types';

/**
 * The 3D table for phones and tablets, shown in a small web view inside the app. Every time the
 * app changes anything, all props arrive here as fresh copies; `keepSame` holds on to the old ones
 * where nothing changed, so the scene is not rebuilt for nothing.
 */
export default function Table3DDom({ language, dom: _dom, ...sent }: Table3DProps & { language: 'en' | 'ar'; dom?: DOMProps }) {
  if (!i18n.isInitialized || i18n.language !== language) initI18n(language);
  const last = useRef<Partial<Table3DProps>>({});
  const props = keepSame(last.current, sent);
  last.current = props;
  useEffect(() => {
    document.documentElement.lang = language;
    const { style } = document.body;
    style.margin = '0';
    style.overflow = 'hidden';
    style.backgroundColor = 'transparent';
    // No text selection or page zoom while dragging bricks.
    style.userSelect = 'none';
    style.touchAction = 'manipulation';
  }, [language]);
  // Pinned to the web view: left to itself, the drawing would set its own width and grow past the screen.
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Table3D {...props} />
    </div>
  );
}

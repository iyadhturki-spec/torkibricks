import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { useT } from '@/i18n';

import { color } from '../tokens';

export type IconName =
  | 'back'
  | 'next'
  | 'plus'
  | 'check'
  | 'close'
  | 'lock'
  | 'gear'
  | 'chart'
  | 'chat'
  | 'eye'
  | 'eyeOff'
  | 'swap'
  | 'timer'
  | 'trash'
  | 'group'
  | 'person'
  | 'play'
  | 'pin'
  | 'undo'
  | 'globe'
  | 'star'
  | 'home'
  | 'minus'
  | 'camera'
  | 'music'
  | 'musicOff'
  | 'redo'
  | 'orbit'
  | 'hand'
  | 'brush'
  | 'box'
  | 'bulb'
  | 'speaker'
  | 'book'
  | 'sun'
  | 'moon';

const FLIP_IN_RTL: IconName[] = ['back', 'next', 'play', 'undo', 'redo'];

/** Hand-drawn icon set: thick round strokes on a 24 grid, to match the chunky type. */
export function Icon({ name, size = 24, tint = color.ink }: { name: IconName; size?: number; tint?: string }) {
  const { rtl } = useT();
  const flip = rtl && FLIP_IN_RTL.includes(name);
  const s = { stroke: tint, strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {name === 'back' && <Path d="M14.5 5 8 12l6.5 7" {...s} />}
      {name === 'next' && <Path d="M9.5 5 16 12l-6.5 7" {...s} />}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...s} />}
      {name === 'camera' && (
        <>
          <Path d="M4.5 8.5h3l1.5-2.5h6l1.5 2.5h3A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18v-8a1.5 1.5 0 0 1 1.5-1.5Z" {...s} />
          <Circle cx="12" cy="13.5" r="3.3" {...s} />
        </>
      )}
      {(name === 'music' || name === 'musicOff') && (
        <>
          <Path d="M9.5 17.5V6.5l9-2v11" {...s} />
          <Circle cx="7" cy="17.5" r="2.5" {...s} />
          <Circle cx="16" cy="15.5" r="2.5" {...s} />
          {name === 'musicOff' ? <Path d="M4 4l16 16" {...s} /> : null}
        </>
      )}
      {name === 'minus' && <Path d="M5 12h14" {...s} />}
      {name === 'home' && <Path d="M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10M10.5 19.5v-5h3v5" {...s} />}
      {name === 'check' && <Path d="M5 12.5 10 17.5 19 7" {...s} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6 6 18" {...s} />}
      {name === 'lock' && (
        <>
          <Rect x="5" y="10.5" width="14" height="10" rx="3" {...s} />
          <Path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...s} />
        </>
      )}
      {name === 'gear' && (
        <>
          <Circle cx="12" cy="12" r="3.2" {...s} />
          <Path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" {...s} />
        </>
      )}
      {name === 'chart' && <Path d="M5 19V12M12 19V5M19 19v-9" {...s} strokeWidth={3.4} />}
      {name === 'chat' && <Path d="M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-7L8 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V8A1.5 1.5 0 0 1 5 6.5Z" {...s} />}
      {name === 'eye' && (
        <>
          <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...s} />
          <Circle cx="12" cy="12" r="2.8" {...s} />
        </>
      )}
      {name === 'eyeOff' && (
        <>
          <Path d="M4 9.5C5.8 12.3 8.6 14 12 14s6.2-1.7 8-4.5" {...s} />
          <Path d="M12 14v3M7 13l-1.5 2.5M17 13l1.5 2.5" {...s} />
        </>
      )}
      {name === 'swap' && <Path d="M4 8.5h13l-3-3M20 15.5H7l3 3" {...s} />}
      {name === 'timer' && (
        <>
          <Circle cx="12" cy="13" r="7.5" {...s} />
          <Path d="M12 9v4.2l2.6 1.6M9.5 3h5" {...s} />
        </>
      )}
      {name === 'trash' && <Path d="M5 7h14M9.5 7V4.8h5V7M7 7l.8 12h8.4L17 7M10.3 10.5v5M13.7 10.5v5" {...s} />}
      {name === 'group' && (
        <>
          <Circle cx="8.5" cy="9" r="3" {...s} />
          <Circle cx="16.5" cy="10" r="2.4" {...s} />
          <Path d="M3 19c.6-3 2.7-4.6 5.5-4.6S13.4 16 14 19M15.5 15c2.3-.2 4.4 1 5 4" {...s} />
        </>
      )}
      {name === 'person' && (
        <>
          <Circle cx="12" cy="8.5" r="3.5" {...s} />
          <Path d="M5 20c.8-3.8 3.4-5.6 7-5.6s6.2 1.8 7 5.6" {...s} />
        </>
      )}
      {name === 'play' && <Path d="M8 5.5v13L19 12 8 5.5Z" {...s} fill={tint} />}
      {name === 'pin' && (
        <>
          <Rect x="6" y="10.5" width="12" height="9.5" rx="2.5" {...s} />
          <Path d="M9 10.5V8a3 3 0 0 1 6 0" {...s} />
        </>
      )}
      {name === 'undo' && <Path d="M8 6 4 10l4 4M4 10h10a5 5 0 0 1 0 10h-3" {...s} />}
      {name === 'redo' && <Path d="m16 6 4 4-4 4M20 10H10a5 5 0 0 0 0 10h3" {...s} />}
      {name === 'orbit' && (
        <>
          <Path d="M12 4.5 17 7.3v5.4L12 15.5l-5-2.8V7.3L12 4.5ZM7 7.3l5 2.8 5-2.8M12 10.1v5.4" {...s} strokeWidth={2.1} />
          <Path d="M4 14.5c-1 1.9 2.5 4.5 8 4.5 3 0 5.6-.7 7-1.700M16.3 15.700l3 1.4-1.2 3" {...s} />
        </>
      )}
      {name === 'hand' && <Path d="M8 12.500V6.300a1.5 1.5 0 0 1 3 0V11M11 10.500V4.800a1.5 1.5 0 0 1 3 0v5.700M14 10.500V6.300a1.5 1.5 0 0 1 3 0v8.200c0 3.6-2 6-5.3 6-2.7 0-4-1.2-5.2-3.300l-2-3.500a1.5 1.5 0 0 1 2.5-1.500L8 13.5" {...s} strokeWidth={2.3} />}
      {name === 'brush' && <Path d="M19.5 4.5 11 13M8 13.500a3 3 0 0 1 3 3c0 2.5-2 3.5-6.5 3.5 1.2-1 .8-2 1-3.500a2.7 2.7 0 0 1 2.5-3Z" {...s} />}
      {name === 'box' && <Path d="M4 9h16v10H4V9ZM6 9V5.500h4V9M14 9V5.500h4V9M10 13.500h4" {...s} />}
      {name === 'bulb' && <Path d="M9 16.500c-1.8-1.1-3-3-3-5.200a6 6 0 0 1 12 0c0 2.2-1.2 4.1-3 5.200v1.200H9v-1.200ZM10 20.500h4" {...s} />}
      {name === 'speaker' && <Path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4v-5ZM15.500 9.300a4 4 0 0 1 0 5.400M18 6.800a7.500 7.500 0 0 1 0 10.400" {...s} />}
      {name === 'book' && <Path d="M12 7c-2-1.6-4.5-2-8-2v13c3.5 0 6 .4 8 2 2-1.6 4.5-2 8-2V5c-3.5 0-6 .4-8 2Zm0 0v13" {...s} />}
      {name === 'sun' && (
        <>
          <Circle cx="12" cy="12" r="4" {...s} />
          <Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.400M18.4 5.6 17 7M7 17l-1.4 1.4" {...s} />
        </>
      )}
      {name === 'moon' && <Path d="M19.5 14.500A8 8 0 0 1 9.5 4.500a8 8 0 1 0 10 10Z" {...s} />}
      {name === 'globe' && (
        <>
          <Circle cx="12" cy="12" r="8.5" {...s} />
          <Path d="M3.5 12h17M12 3.5c2.8 2.4 4 5.2 4 8.5s-1.2 6.1-4 8.5c-2.8-2.4-4-5.2-4-8.5s1.2-6.1 4-8.5Z" {...s} />
        </>
      )}
      {name === 'star' && (
        <Path d="m12 3.8 2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L12 16.4l-5.1 2.8 1.1-5.6-4.2-3.9 5.7-.7L12 3.8Z" {...s} />
      )}
    </Svg>
  );
}

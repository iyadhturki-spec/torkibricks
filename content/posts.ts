/** What goes beside each video when it is posted: title, description, tags, audience, date, and the voice lines for the explainers. */
import { CHALLENGE, TRAINS, type Both } from './words';

export interface Post {
  id: string;
  series: 'challenge' | 'trains' | 'blueprint';
  /** Planned day, in Riyadh. */
  day: string;
  title: Both;
  about: Both;
  tags: Both;
  /** The suggested answer to YouTube's question "Is this video made for kids?". The owner decides. */
  forKids: boolean;
  /** Lines to read aloud: [from second, line]. */
  voice?: Record<'en' | 'ar', [number, string][]>;
}

const NOTE: Both = {
  en: 'Works with any building bricks. TorkiBricks is an independent project and is not connected to any brick maker.',
  ar: 'يصلح لأي مكعبات بناء. تُركي بريكس مشروع مستقل ولا صلة له بأي شركة مكعبات.',
};
const CARE: Both = {
  en: 'Ideas for play and learning at home. This is not an assessment or a treatment.',
  ar: 'أفكار للّعب والتعلّم في البيت. هذا ليس تقييمًا ولا علاجًا.',
};
const join = (...p: string[]) => p.join('\n\n');

const challenge = (id: keyof typeof CHALLENGE, day: string): Post => {
  const { name, hook } = CHALLENGE[id];
  return {
    id,
    series: 'challenge',
    day,
    forKids: true,
    title: { en: `${name.en} with only 20 bricks`, ar: `${name.ar} بـ٢٠ قطعة فقط` },
    about: {
      en: join(hook.en, 'Watch it go together piece by piece, then pick 20 bricks and build your own.', NOTE.en),
      ar: join(hook.ar, 'شاهد البناء قطعة بعد قطعة، ثم اختر ٢٠ قطعة وابنِ بناءك أنت.', NOTE.ar),
    },
    tags: { en: '#bricks #20brickchallenge #kidsactivities', ar: '#مكعبات #تحدي_٢٠_قطعة #أنشطة_أطفال' },
  };
};

const trains = (id: keyof typeof TRAINS, day: string, voice: Post['voice']): Post => {
  const w = TRAINS[id];
  return {
    id,
    series: 'trains',
    day,
    forKids: false,
    title: { en: `What a ${w.name.en.toLowerCase()} trains: ${w.skill.en.toLowerCase()}`, ar: `بناء ال${w.name.ar} يدرّب ${w.skill.ar}` },
    about: {
      en: join(w.why.en, `At school: ${w.school.en}`, `Try it at home: ${w.home.en}`, CARE.en, NOTE.en),
      ar: join(w.why.ar, `في المدرسة: ${w.school.ar}`, `جرّب في البيت: ${w.home.ar}`, CARE.ar, NOTE.ar),
    },
    tags: { en: '#occupationaltherapy #learningthroughplay #bricks', ar: '#علاج_وظيفي #التعلم_باللعب #مكعبات' },
    voice,
  };
};

const LEVEL: Both[] = [
  { en: 'easy', ar: 'سهل' },
  { en: 'medium', ar: 'متوسط' },
  { en: 'hard', ar: 'صعب' },
  { en: 'expert', ar: 'خبير' },
];
const blueprint = (n: 1 | 2 | 3 | 4, day: string): Post => ({
  id: `bp${n}`,
  series: 'blueprint',
  day,
  forKids: true,
  title: { en: `Can you picture this build? Blueprint puzzle ${n} (${LEVEL[n - 1].en})`, ar: `هل تتخيّل هذا البناء؟ لغز المخطّط ${'١٢٣٤'[n - 1]} (${LEVEL[n - 1].ar})` },
  about: {
    en: join('Three flat pictures of one build: from the front, from the right, from above. Pause, picture it, then see if you were right.', NOTE.en),
    ar: join('ثلاث صور مسطّحة لبناء واحد: من الأمام، ومن اليمين، ومن الأعلى. أوقف الفيديو وتخيّله، ثم انظر هل أصبت.', NOTE.ar),
  },
  tags: { en: '#puzzle #bricks #spatialthinking', ar: '#لغز #مكعبات #تفكير_مكاني' },
});

/** Three a week for four weeks: challenge on Sunday, explainer on Tuesday, puzzle on Thursday. */
export const POSTS: Post[] = [
  challenge('firetruck', '2027-01-03'),
  trains('pyramid', '2027-01-05', {
    en: [
      [0.3, 'What does building a pyramid train?'],
      [4.3, 'Planning. The widest layer has to go first. If a child starts with a small one, there is no room for the rest. So they learn to think ahead, before the hand moves.'],
      [14.8, 'At school, that is following steps, and solving a word problem in the right order.'],
      [20.4, 'So try this. Before the first brick, ask: what goes first? Then wait.'],
      [26.7, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'ماذا يدرّب بناء الهرم؟'],
      [4.3, 'التخطيط. الطبقة الأوسع توضع أولًا. إذا بدأ الطفل بالصغيرة فلن يبقى مكان للباقي. فيتعلّم أن يفكّر قبل أن تتحرّك يده.'],
      [14.8, 'وفي المدرسة، هذا هو اتّباع الخطوات وحلّ المسألة بالترتيب.'],
      [20.4, 'جرّب هذا: قبل أول قطعة، اسأل: ماذا نضع أولًا؟ ثم انتظر.'],
      [26.7, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(1, '2027-01-07'),
  challenge('penguin', '2027-01-10'),
  trains('bridge', '2027-01-12', {
    en: [
      [0.3, 'What does building a bridge train?'],
      [4.3, 'Building in space. The arch only sits when both towers match. So the child keeps comparing: is this side as tall as that side? They see how parts make a whole.'],
      [14.8, 'At school, that helps with geometry, drawing, and reading a map or a diagram.'],
      [20.4, 'Try this. You build one tower. Your child builds its twin.'],
      [26.7, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'ماذا يدرّب بناء الجسر؟'],
      [4.3, 'البناء في الفراغ. لا يستقرّ القوس إلا إذا تساوى البرجان. فيظلّ الطفل يقارن: هل هذا الجانب بطول ذاك؟ ويرى كيف تكوّن الأجزاء شكلًا كاملًا.'],
      [14.8, 'وفي المدرسة، يفيد هذا في الهندسة والرسم وقراءة الخرائط.'],
      [20.4, 'جرّب هذا: أنت تبني برجًا، وطفلك يبني توأمه.'],
      [26.7, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(2, '2027-01-14'),
  challenge('castle', '2027-01-17'),
  trains('butterfly', '2027-01-19', {
    en: [
      [0.3, 'What does building a butterfly train?'],
      [4.3, 'Sharp eyes. Every piece on this wing needs a twin on the other wing. Same colour, same size, same place. The child looks, compares, and checks again.'],
      [14.8, 'At school, that is telling letters and numbers apart, and copying from the board.'],
      [20.4, 'Try this. Build one wing yourself. Let your child build the other.'],
      [26.7, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'ماذا يدرّب بناء الفراشة؟'],
      [4.3, 'دقّة الملاحظة. لكل قطعة في هذا الجناح توأم في الجناح الآخر. اللون نفسه، والحجم نفسه، والمكان نفسه. ينظر الطفل ويقارن ثم يتأكّد.'],
      [14.8, 'وفي المدرسة، هذا هو التمييز بين الحروف والأرقام، والنقل من السبورة.'],
      [20.4, 'جرّب هذا: ابنِ جناحًا، ودع طفلك يبني الآخر.'],
      [26.7, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(3, '2027-01-21'),
  challenge('dhow', '2027-01-24'),
  trains('robot', '2027-01-26', {
    en: [
      [0.3, 'What does building a robot together train?'],
      [4.3, 'Listening. One person says it, the other one builds it. The blue brick goes on top of the black one. Every word has to be clear, and every word has to be heard.'],
      [14.8, 'At school, that is following instructions in class.'],
      [20.4, 'Try this. Sit back to back, and describe one brick at a time.'],
      [26.7, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'ماذا يدرّب بناء روبوت معًا؟'],
      [4.3, 'الاستماع. واحد يصف والآخر يبني. القطعة الزرقاء فوق السوداء. كل كلمة يجب أن تكون واضحة، وكل كلمة يجب أن تُسمع.'],
      [14.8, 'وفي المدرسة، هذا هو اتّباع التعليمات في الصف.'],
      [20.4, 'جرّب هذا: اجلسا ظهرًا لظهر، وصِفا قطعة واحدة كل مرة.'],
      [26.7, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(4, '2027-01-28'),
];

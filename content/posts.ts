/** What goes beside each video when it is posted: title, description, tags, audience, date, and the voice lines for the explainers. */
import { BLUEPRINT, CHALLENGE, CHANGED, TRAINS, type Both } from './words';

export interface Post {
  id: string;
  series: 'challenge' | 'trains' | 'blueprint' | 'changed';
  set: 1 | 2;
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

/** Set two starts on 31 January. */
const setOf = (day: string): 1 | 2 => (day < '2027-01-31' ? 1 : 2);

const challenge = (id: keyof typeof CHALLENGE, day: string, guess = 0): Post => {
  const { name, hook } = CHALLENGE[id];
  return {
    id,
    series: 'challenge',
    set: setOf(day),
    day,
    forKids: true,
    // The title of a guessing game must not give the answer away.
    title: guess ? { en: `Guess the build before brick 20 (${guess})`, ar: `خمّن البناء قبل القطعة ٢٠ (${'١٢٣٤'[guess - 1]})` } : { en: `${name.en} with only 20 bricks`, ar: `${name.ar} بـ٢٠ قطعة فقط` },
    about: guess
      ? {
          en: join('20 bricks, one at a time. Say your guess out loud before the last one lands, then pick 20 bricks and build your own.', NOTE.en),
          ar: join('٢٠ قطعة، واحدة بعد أخرى. قل تخمينك بصوت عالٍ قبل القطعة الأخيرة، ثم اختر ٢٠ قطعة وابنِ بناءك أنت.', NOTE.ar),
        }
      : {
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
    set: setOf(day),
    day,
    forKids: false,
    title: { en: `What a ${w.name.en.toLowerCase()} trains: ${w.skill.en.toLowerCase()}`, ar: `بناء ال${w.name.ar} يدرّب ${w.skill.ar}` },
    about: {
      en: join(...(setOf(day) === 2 ? [w.hook.en] : []), w.why.en, `At school: ${w.school.en}`, `Try it at home: ${w.home.en}`, CARE.en, NOTE.en),
      ar: join(...(setOf(day) === 2 ? [w.hook.ar] : []), w.why.ar, `في المدرسة: ${w.school.ar}`, `جرّب في البيت: ${w.home.ar}`, CARE.ar, NOTE.ar),
    },
    tags: { en: '#occupationaltherapy #learningthroughplay #bricks', ar: '#علاج_وظيفي #التعلم_باللعب #مكعبات' },
    voice,
  };
};

const blueprint = (n: 1 | 2 | 3 | 4 | 5 | 6, day: string): Post => ({
  id: `bp${n}`,
  series: 'blueprint',
  set: setOf(day),
  day,
  forKids: true,
  title: { en: `Can you picture this build? Blueprint puzzle ${n} (${BLUEPRINT[`bp${n}`].level.en.toLowerCase()})`, ar: `هل تتخيّل هذا البناء؟ لغز المخطّط ${'١٢٣٤٥٦'[n - 1]} (${BLUEPRINT[`bp${n}`].level.ar})` },
  about: {
    en: join('Three flat pictures of one build: from the front, from the right, from above. Pause, picture it, then see if you were right.', NOTE.en),
    ar: join('ثلاث صور مسطّحة لبناء واحد: من الأمام، ومن اليمين، ومن الأعلى. أوقف الفيديو وتخيّله، ثم انظر هل أصبت.', NOTE.ar),
  },
  tags: { en: '#puzzle #bricks #spatialthinking', ar: '#لغز #مكعبات #تفكير_مكاني' },
});

const spot = (id: keyof typeof CHANGED, n: 1 | 2, day: string): Post => ({
  id,
  series: 'changed',
  set: setOf(day),
  day,
  forKids: true,
  title: { en: `What changed? A memory game with bricks (${n})`, ar: `ماذا تغيّر؟ لعبة ذاكرة بالمكعبات (${'١٢'[n - 1]})` },
  about: {
    en: join('Look carefully. The build hides for a moment, and when it comes back something is different. Two rounds, and the second is harder.', 'Play it at home: build something small, ask your child to turn round, change one brick, then ask what changed.', NOTE.en),
    ar: join('انظر جيدًا. يختفي البناء لحظة، وحين يعود يكون فيه شيء مختلف. جولتان، والثانية أصعب.', 'العبها في البيت: ابنِ شيئًا صغيرًا، واطلب من طفلك أن يستدير، وغيّر قطعة واحدة، ثم اسأله ماذا تغيّر.', NOTE.ar),
  },
  tags: { en: '#memorygame #bricks #spotthedifference', ar: '#لعبة_ذاكرة #مكعبات #قوة_الملاحظة' },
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

  // --- Set two. Ramadan is expected to begin on 8 February, and Founding Day is 22 February ---
  challenge('rocket', '2027-01-31', 1),
  trains('caterpillar', '2027-02-02', {
    en: [
      [0.3, 'Can your child tell what comes next?'],
      [3.6, 'This is a pattern. Red, yellow, red, yellow. So what comes now? Wait for the answer. The child finds the rule, and then uses it.'],
      [14.8, 'At school, that is counting in twos, and times tables.'],
      [20.2, 'Try this. Start a pattern, then stop, and ask: what comes next?'],
      [26, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'هل يعرف طفلك ما الذي يأتي بعد ذلك؟'],
      [3.6, 'هذا نمط. أحمر، أصفر، أحمر، أصفر. فماذا يأتي الآن؟ انتظر الجواب. يكتشف الطفل القاعدة ثم يستعملها.'],
      [14.8, 'وفي المدرسة، هذا هو العدّ اثنين اثنين وجدول الضرب.'],
      [20.2, 'جرّب هذا: ابدأ نمطًا ثم توقّف، واسأل: ماذا يأتي بعد ذلك؟'],
      [26, 'ابنوه معًا الليلة.'],
    ],
  }),
  spot('house', 1, '2027-02-04'),
  challenge('lantern', '2027-02-07', 2),
  trains('tower', '2027-02-09', {
    en: [
      [0.3, 'Is waiting for a turn hard for your child?'],
      [3.6, 'Take one colour each. My turn, your turn. One brick at a time. You do not have to explain whose turn it is. The tower shows it.'],
      [14.8, 'At school, that is waiting, sharing, and working in a group.'],
      [20.2, 'Try this. Pick a colour each, and build one tower together.'],
      [26, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'هل يصعب على طفلك انتظار دوره؟'],
      [3.6, 'لكل واحد لون. دوري، ثم دورك. قطعة واحدة كل مرة. لا تحتاج أن تشرح دور من الآن، فالبرج يبيّنه.'],
      [14.8, 'وفي المدرسة، هذا هو الانتظار والمشاركة والعمل ضمن مجموعة.'],
      [20.2, 'جرّب هذا: ليختر كل واحد لونًا، وابنوا برجًا واحدًا معًا.'],
      [26, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(5, '2027-02-11'),
  challenge('camel', '2027-02-14', 3),
  trains('cake', '2027-02-16', {
    en: [
      [0.3, 'Are buttons and zips hard for your child?'],
      [3.6, 'Watch the small pieces. Each one needs a careful pinch and a firm push. And the other hand has a job too: it holds the cake still.'],
      [14.8, 'At school, that is holding a pencil, cutting, and doing up buttons.'],
      [20.2, 'Try this. Let your child add all the small pieces. Not for children under three.'],
      [26, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'هل يصعب على طفلك إغلاق الأزرار والسحّاب؟'],
      [3.6, 'انظر إلى القطع الصغيرة. كل واحدة تحتاج إلى مسكة دقيقة وضغطة ثابتة. ولليد الأخرى عمل أيضًا: تثبّت الكعكة.'],
      [14.8, 'وفي المدرسة، هذا هو مسك القلم والقصّ وإغلاق الأزرار.'],
      [20.2, 'جرّب هذا: دع طفلك يضع كل القطع الصغيرة. لا تناسب من هم دون الثالثة.'],
      [26, 'ابنوه معًا الليلة.'],
    ],
  }),
  spot('train', 2, '2027-02-18'),
  challenge('palm', '2027-02-21', 4),
  trains('stairs', '2027-02-23', {
    en: [
      [0.3, 'Your child can count. But do they know what one more means?'],
      [3.6, 'Look at the stairs. One. Two. Three. Every step is one brick taller. So four is not just a word. It is three, and one more.'],
      [14.8, 'At school, that is adding, and comparing more and less.'],
      [20.2, 'Try this. Build three steps, then ask: how many for the next one?'],
      [26, 'Build it together tonight.'],
    ],
    ar: [
      [0.3, 'طفلك يعدّ، فهل يفهم معنى واحد زيادة؟'],
      [3.6, 'انظر إلى الدرج. واحد. اثنان. ثلاثة. كل درجة أعلى بقطعة. فالأربعة ليست كلمة فقط، بل ثلاثة وواحد.'],
      [14.8, 'وفي المدرسة، هذا هو الجمع والمقارنة بين الأكثر والأقل.'],
      [20.2, 'جرّب هذا: ابنِ ثلاث درجات، ثم اسأل: كم قطعة للدرجة التالية؟'],
      [26, 'ابنوه معًا الليلة.'],
    ],
  }),
  blueprint(6, '2027-02-25'),
];

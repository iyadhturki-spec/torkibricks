/** Every word on screen in the videos and on the cards, in both languages. Voice lines and post texts are in posts.ts. */
export type Lang = 'en' | 'ar';
export type Both = Record<Lang, string>;
const b = (en: string, ar: string): Both => ({ en, ar });

export const BRAND = { name: b('TorkiBricks', 'تُركي بريكس'), tagline: b('Build, think, play.', 'ابنِ، فكّر، العب.') };

export const SERIES = {
  challenge: b('20-brick challenge', 'تحدّي الـ٢٠ قطعة'),
  trains: b('What this build trains', 'ماذا يدرّب هذا البناء؟'),
  blueprint: b('Blueprint puzzle', 'لغز المخطّط'),
};

export const CHALLENGE = {
  firetruck: { name: b('Fire truck', 'سيارة إطفاء'), hook: b('Can you build a fire truck with only 20 bricks?', 'هل تبني سيارة إطفاء بـ٢٠ قطعة فقط؟') },
  penguin: { name: b('Penguin', 'بطريق'), hook: b('Can you build a penguin with only 20 bricks?', 'هل تبني بطريقًا بـ٢٠ قطعة فقط؟') },
  castle: { name: b('Castle gate', 'بوابة القلعة'), hook: b('Can you build a castle gate with only 20 bricks?', 'هل تبني بوابة قلعة بـ٢٠ قطعة فقط؟') },
  dhow: { name: b('Sailing dhow', 'مركب شراعي'), hook: b('Can you build a sailing dhow with only 20 bricks?', 'هل تبني مركبًا شراعيًا بـ٢٠ قطعة فقط؟') },
};
export const CHALLENGE_END = { big: b('Your turn!', 'دورك الآن!'), small: b('Pick 20 bricks. What will you build?', 'اختر ٢٠ قطعة. ماذا ستبني؟') };

export const TRAINS = {
  pyramid: {
    name: b('Pyramid', 'هرم'),
    hook: b('What does building a pyramid train?', 'ماذا يدرّب بناء الهرم؟'),
    skill: b('Planning', 'التخطيط'),
    why: b('The widest layer has to go first. Your child thinks ahead before placing a brick.', 'الطبقة الأوسع توضع أولًا. يفكّر طفلك مسبقًا قبل أن يضع القطعة.'),
    school: b('Following steps and solving word problems.', 'اتّباع الخطوات وحلّ المسائل الكلامية.'),
    home: b('Before the first brick, ask: “What goes first?”', 'قبل أول قطعة، اسأل: «ماذا نضع أولًا؟»'),
  },
  bridge: {
    name: b('Bridge', 'جسر'),
    hook: b('What does building a bridge train?', 'ماذا يدرّب بناء الجسر؟'),
    skill: b('Building in space', 'البناء في الفراغ'),
    why: b('Both towers must match before the arch can sit on them. Your child sees how parts make a whole.', 'لا يستقرّ القوس حتى يتساوى البرجان. يرى طفلك كيف تكوّن الأجزاء شكلًا كاملًا.'),
    school: b('Geometry, drawing, and reading maps and diagrams.', 'الهندسة والرسم وقراءة الخرائط والمخطّطات.'),
    home: b('Build one tower. Ask your child to build its twin.', 'ابنِ برجًا واحدًا، واطلب من طفلك أن يبني توأمه.'),
  },
  butterfly: {
    name: b('Butterfly', 'فراشة'),
    hook: b('What does building a butterfly train?', 'ماذا يدرّب بناء الفراشة؟'),
    skill: b('Sharp eyes', 'دقّة الملاحظة'),
    why: b('Every piece on one wing needs a twin on the other: same colour, same size, same place.', 'لكل قطعة في جناح توأم في الجناح الآخر: اللون نفسه والحجم نفسه والمكان نفسه.'),
    school: b('Telling letters and numbers apart, and copying from the board.', 'التمييز بين الحروف والأرقام، والنقل من السبورة.'),
    home: b('Build one wing. Let your child build the other.', 'ابنِ جناحًا واحدًا، ودع طفلك يبني الآخر.'),
  },
  robot: {
    name: b('Robot', 'روبوت'),
    hook: b('What does building a robot together train?', 'ماذا يدرّب بناء روبوت معًا؟'),
    skill: b('Listening', 'الاستماع'),
    why: b('One says it, the other builds it: on top, under, next to. Every word has to be clear.', 'واحد يصف والآخر يبني: فوق، تحت، بجانب. كل كلمة يجب أن تكون واضحة.'),
    school: b('Following instructions in class.', 'اتّباع التعليمات في الصف.'),
    home: b('Sit back to back. Describe one brick at a time.', 'اجلسا ظهرًا لظهر، وصِفا قطعة واحدة كل مرة.'),
  },
};
export const TRAINS_LABEL = { school: b('At school', 'في المدرسة'), home: b('Try it at home', 'جرّب في البيت') };
export const TRAINS_END = { big: b('Build it together tonight', 'ابنوه معًا الليلة'), small: b('Any bricks will do.', 'أي مكعبات تكفي.') };

export const BLUEPRINT = {
  bp1: { name: b('Puzzle 1', 'اللغز ١'), level: b('Easy', 'سهل') },
  bp2: { name: b('Puzzle 2', 'اللغز ٢'), level: b('Medium', 'متوسط') },
  bp3: { name: b('Puzzle 3', 'اللغز ٣'), level: b('Hard', 'صعب') },
  bp4: { name: b('Puzzle 4', 'اللغز ٤'), level: b('Expert', 'خبير') },
};
export const BLUEPRINT_SAY = {
  ask: b('Three flat views. One build. Can you picture it?', 'ثلاث صور مسطّحة لبناء واحد. هل تتخيّله؟'),
  think: b('Pause if you need longer', 'أوقف الفيديو إن احتجت وقتًا أطول'),
  reveal: b('Here it is', 'ها هو'),
  front: b('From the front', 'من الأمام'),
  side: b('From the right', 'من اليمين'),
  top: b('From above', 'من الأعلى'),
};
export const BLUEPRINT_END = { big: b('Did you see it?', 'هل تخيّلته؟'), small: b('Now build it from memory.', 'والآن ابنِه من الذاكرة.') };

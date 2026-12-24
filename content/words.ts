/** Every word on screen in the videos and on the cards, in both languages. Voice lines and post texts are in posts.ts. */
export type Lang = 'en' | 'ar';
export type Both = Record<Lang, string>;
const b = (en: string, ar: string): Both => ({ en, ar });

export const BRAND = { name: b('TorkiBricks', 'تُركي بريكس'), tagline: b('Build, think, play.', 'ابنِ، فكّر، العب.') };

export const SERIES = {
  challenge: b('20-brick challenge', 'تحدّي الـ٢٠ قطعة'),
  trains: b('What this build trains', 'ماذا يدرّب هذا البناء؟'),
  blueprint: b('Blueprint puzzle', 'لغز المخطّط'),
  changed: b('What changed?', 'ماذا تغيّر؟'),
};

/** What belongs to each set, in the order the videos are posted. */
export const SETS = [
  { challenge: ['firetruck', 'penguin', 'castle', 'dhow'], trains: ['pyramid', 'bridge', 'butterfly', 'robot'], blueprint: ['bp1', 'bp2', 'bp3', 'bp4'], changed: [] },
  { challenge: ['rocket', 'lantern', 'camel', 'palm'], trains: ['caterpillar', 'tower', 'cake', 'stairs'], blueprint: ['bp5', 'bp6'], changed: ['house', 'train'] },
];

export const CHALLENGE = {
  firetruck: { name: b('Fire truck', 'سيارة إطفاء'), hook: b('Can you build a fire truck with only 20 bricks?', 'هل تبني سيارة إطفاء بـ٢٠ قطعة فقط؟') },
  penguin: { name: b('Penguin', 'بطريق'), hook: b('Can you build a penguin with only 20 bricks?', 'هل تبني بطريقًا بـ٢٠ قطعة فقط؟') },
  castle: { name: b('Castle gate', 'بوابة القلعة'), hook: b('Can you build a castle gate with only 20 bricks?', 'هل تبني بوابة قلعة بـ٢٠ قطعة فقط؟') },
  dhow: { name: b('Sailing dhow', 'مركب شراعي'), hook: b('Can you build a sailing dhow with only 20 bricks?', 'هل تبني مركبًا شراعيًا بـ٢٠ قطعة فقط؟') },
  rocket: { name: b('Rocket', 'صاروخ'), hook: b('Can you build a rocket with only 20 bricks?', 'هل تبني صاروخًا بـ٢٠ قطعة فقط؟') },
  lantern: { name: b('Lantern', 'فانوس'), hook: b('Can you build a lantern with only 20 bricks?', 'هل تبني فانوسًا بـ٢٠ قطعة فقط؟') },
  camel: { name: b('Camel', 'جمل'), hook: b('Can you build a camel with only 20 bricks?', 'هل تبني جملًا بـ٢٠ قطعة فقط؟') },
  palm: { name: b('Date palm', 'نخلة'), hook: b('Can you build a date palm with only 20 bricks?', 'هل تبني نخلة بـ٢٠ قطعة فقط؟') },
};
/** From set two on the challenge is a guessing game: the name comes last. */
export const GUESS = { ask: b('What am I building?', 'ماذا أبني؟'), last: b('Last guess!', 'آخر تخمين!') };
export const GUESS_END = { big: b('When did you know?', 'متى عرفت؟'), small: b('Now pick 20 bricks and build yours.', 'والآن اختر ٢٠ قطعة وابنِ بناءك أنت.') };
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
  caterpillar: {
    name: b('Caterpillar', 'يرقة'),
    hook: b('Can your child tell what comes next?', 'هل يعرف طفلك ما الذي يأتي بعد ذلك؟'),
    skill: b('Patterns', 'الأنماط'),
    why: b('Red, yellow, red, yellow. Your child finds the rule, then uses it.', 'أحمر، أصفر، أحمر، أصفر. يكتشف طفلك القاعدة ثم يستعملها.'),
    school: b('Counting in twos, times tables, and finding the rule.', 'العدّ اثنين اثنين وجدول الضرب واكتشاف القاعدة.'),
    home: b('Start a pattern, then stop. Ask: “What comes next?”', 'ابدأ نمطًا ثم توقّف، واسأل: «ماذا يأتي بعد ذلك؟»'),
  },
  tower: {
    name: b('Tower', 'برج'),
    hook: b('Is waiting for a turn hard for your child?', 'هل يصعب على طفلك انتظار دوره؟'),
    skill: b('Taking turns', 'تبادل الأدوار'),
    why: b('One colour each, one brick at a time. The tower itself shows whose turn it is.', 'لكل واحد لون، وقطعة واحدة كل مرة. البرج نفسه يبيّن دور من الآن.'),
    school: b('Waiting, sharing, and working in a group.', 'الانتظار والمشاركة والعمل ضمن مجموعة.'),
    home: b('Pick a colour each and build one tower together.', 'ليختر كل واحد لونًا، وابنوا برجًا واحدًا معًا.'),
  },
  cake: {
    name: b('Cake', 'كعكة'),
    hook: b('Are buttons and zips hard for your child?', 'هل يصعب على طفلك إغلاق الأزرار والسحّاب؟'),
    skill: b('Skilful fingers', 'مهارة الأصابع'),
    why: b('Small pieces need a careful pinch and a firm push, while the other hand holds the cake still.', 'القطع الصغيرة تحتاج إلى مسكة دقيقة وضغطة ثابتة، واليد الأخرى تثبّت الكعكة.'),
    school: b('Holding a pencil, cutting, and doing up buttons.', 'مسك القلم والقصّ وإغلاق الأزرار.'),
    home: b('Let your child add the small pieces. Not for under-threes.', 'دع طفلك يضع القطع الصغيرة. لا تناسب من هم دون الثالثة.'),
  },
  stairs: {
    name: b('Staircase', 'درج'),
    hook: b('Your child can count. Do they know what “one more” means?', 'طفلك يعدّ، فهل يفهم معنى «واحد زيادة»؟'),
    skill: b('One more', 'واحد زيادة'),
    why: b('Every step is one brick taller than the last. Your child can see that four is three and one more.', 'كل درجة أعلى من التي قبلها بقطعة. يرى طفلك أن الأربعة هي ثلاثة وواحد.'),
    school: b('Adding, and comparing more and less.', 'الجمع والمقارنة بين الأكثر والأقل.'),
    home: b('Build three steps. Ask: “How many for the next one?”', 'ابنِ ثلاث درجات، واسأل: «كم قطعة للدرجة التالية؟»'),
  },
};
/** The word over the build while a piece goes on. The one marked `wait` stops for the viewer to answer first. */
const n = (i: number) => b(String(i), String(i).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]));
const red = b('Red', 'أحمر');
const yellow = b('Yellow', 'أصفر');
const [mine, yours] = [b('My turn', 'دوري'), b('Your turn', 'دورك')];
export const CHIPS: Partial<Record<keyof typeof TRAINS, { from: number; say: Both[]; wait?: number }>> = {
  caterpillar: { from: 7, say: [red, yellow, red, yellow, red], wait: 11 },
  tower: { from: 0, say: [mine, yours, mine, yours, mine, yours, b('Together!', 'معًا!')] },
  cake: { from: 4, say: Array.from({ length: 11 }, (_, i) => n(i + 1)) },
  stairs: { from: 2, say: [1, 2, 3, 4, 5].flatMap((high) => Array.from({ length: high }, (_, i) => n(i + 1))) },
};
export const TRAINS_LABEL = { school: b('At school', 'في المدرسة'), home: b('Try it at home', 'جرّب في البيت') };
export const TRAINS_END = { big: b('Build it together tonight', 'ابنوه معًا الليلة'), small: b('Any bricks will do.', 'أي مكعبات تكفي.') };

export const BLUEPRINT = {
  bp1: { name: b('Puzzle 1', 'اللغز ١'), level: b('Easy', 'سهل') },
  bp2: { name: b('Puzzle 2', 'اللغز ٢'), level: b('Medium', 'متوسط') },
  bp3: { name: b('Puzzle 3', 'اللغز ٣'), level: b('Hard', 'صعب') },
  bp4: { name: b('Puzzle 4', 'اللغز ٤'), level: b('Expert', 'خبير') },
  bp5: { name: b('Puzzle 5', 'اللغز ٥'), level: b('Medium', 'متوسط') },
  bp6: { name: b('Puzzle 6', 'اللغز ٦'), level: b('Expert', 'خبير') },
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

export const CHANGED = {
  house: { name: b('The little house', 'البيت الصغير'), answers: [b('The door is blue now.', 'صار الباب أزرق.'), b('The pink flower moved.', 'انتقلت الزهرة الوردية.')] },
  train: { name: b('The train', 'القطار'), answers: [b('The green box is gone.', 'اختفى الصندوق الأخضر.'), b('Yellow and green swapped places.', 'تبادل الأصفر والأخضر مكانيهما.')] },
};
export const CHANGED_SAY = {
  look: b('Look carefully.', 'انظر جيدًا.'),
  hide: b('No peeking!', 'لا تختلس النظر!'),
  ask: b('What changed?', 'ماذا تغيّر؟'),
  again: b('Harder now. Look again.', 'أصعب الآن. انظر مرة أخرى.'),
  before: b('Before', 'قبل'),
  after: b('After', 'بعد'),
};
export const CHANGED_END = { big: b('Did you get both?', 'هل عرفت الاثنين؟'), small: b('Play it at home: change one brick, then ask.', 'العبها في البيت: غيّر قطعة واحدة ثم اسأل.') };

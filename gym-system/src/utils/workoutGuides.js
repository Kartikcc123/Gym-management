// Strictly 5-point guides for workout day focus and individual exercises

const DAY_GUIDES = [
  {
    keywords: ['chest', 'push', 'pec'],
    title: 'Chest Day Utilization Guide',
    steps: [
      'Warm up shoulders, rotator cuffs, and chest for 5–7 minutes with band pull-aparts and light push-ups.',
      'Start with heavy compound presses (flat or incline bench) while energy and strength are highest.',
      'Keep shoulder blades retracted and chest lifted throughout every rep to maximize pec engagement.',
      'Follow compounds with isolation movements (cable or dumbbell flys) using a full stretch and controlled squeeze.',
      'Rest 90–120 seconds on heavy sets and finish with a 3-minute doorway chest stretch.',
    ],
  },
  {
    keywords: ['back', 'pull', 'lat'],
    title: 'Back Day Utilization Guide',
    steps: [
      'Activate lats and upper back with 5 minutes of light rowing, scapular pull-ups, and arm circles.',
      'Lead with primary compound pulls (deadlifts, pull-ups, or barbell rows) using a braced core.',
      'Pull with your elbows rather than your hands to engage lats and rhomboids instead of overusing biceps.',
      'Pause for 1 second at peak contraction on rows and pulldowns, then lower slowly for 2–3 seconds.',
      'Finish with rear-delt or face-pull work and gentle hanging stretches to decompress the spine.',
    ],
  },
  {
    keywords: ['leg', 'lower', 'quad', 'hamstring', 'glute'],
    title: 'Leg Day Utilization Guide',
    steps: [
      'Spend 7–10 minutes mobilizing hips, ankles, and knees with leg swings and bodyweight squats.',
      'Begin with your biggest compound lift (squat or leg press) focusing on full depth and neutral spine.',
      'Balance quad-dominant moves with posterior-chain exercises like Romanian deadlifts or leg curls.',
      'Control the lowering phase (2–3 seconds) and drive firmly through mid-foot and heels on the way up.',
      'Hydrate well between sets and end with 5 minutes of quad, hamstring, and calf static stretches.',
    ],
  },
  {
    keywords: ['shoulder', 'delt', 'trap'],
    title: 'Shoulder Day Utilization Guide',
    steps: [
      'Warm up rotator cuffs thoroughly with light internal/external rotations and band dislocates.',
      'Start with overhead pressing (barbell or dumbbell) while keeping ribs tucked and core tight.',
      'Target all three heads: front presses, side lateral raises, and rear-delt flys or face pulls.',
      'Use moderate weight on raises to avoid swinging momentum and keep tension directly on the delts.',
      'Keep rest to 60–90 seconds on isolation sets and finish with gentle cross-body shoulder stretches.',
    ],
  },
  {
    keywords: ['arm', 'bicep', 'tricep', 'core', 'ab'],
    title: 'Arms & Core Utilization Guide',
    steps: [
      'Warm up elbows and wrists with light resistance-band curls and pushdowns for 5 minutes.',
      'Alternate bicep and tricep exercises (or superset them) to keep blood flow high and save time.',
      'Keep elbows locked close to your torso and avoid swinging your lower back during curls and extensions.',
      'Train core with controlled breathing—exhale sharply on contraction and hold peak tension for 1 second.',
      'Use crisp form over heavy ego weights and stretch forearms, triceps, and hip flexors at the end.',
    ],
  },
  {
    keywords: ['cardio', 'hiit', 'conditioning', 'fat'],
    title: 'Cardio & Conditioning Guide',
    steps: [
      'Begin with a 5-minute easy-pace warm-up to gradually elevate heart rate and loosen joints.',
      'Maintain steady breathing rhythm—in through the nose, out through the mouth during intervals.',
      'Push hard during work intervals (75–85% effort) and recover actively instead of stopping completely.',
      'Keep upright posture and soft knees to minimize joint impact on treadmills, bikes, or circuits.',
      'Cool down for 5 minutes at a slow pace until heart rate drops, then rehydrate with electrolytes.',
    ],
  },
  {
    keywords: ['rest', 'recovery', 'off', 'mobility'],
    title: 'Rest & Recovery Day Guide',
    steps: [
      'Prioritize 7–9 hours of quality sleep so muscle fibers repair and grow stronger.',
      'Do 15–20 minutes of light walking or mobility stretching to boost circulation without fatigue.',
      'Hit your daily protein and hydration goals—muscles rebuild on rest days, not just training days.',
      'Foam roll tight areas (hips, upper back, calves) for 5–10 minutes to reduce soreness.',
      'Review tomorrow’s split early so you arrive at your next session prepared and focused.',
    ],
  },
];

const DEFAULT_DAY_GUIDE = {
  title: 'Training Day Utilization Guide',
  steps: [
    'Warm up for 5–8 minutes with light cardio and dynamic mobility targeting today’s working muscles.',
    'Tackle your heaviest multi-joint compound exercises first while your nervous system is fresh.',
    'Use full range of motion and controlled tempo—2 seconds lowering, strong controlled drive up.',
    'Rest 60–120 seconds between sets based on intensity and stay hydrated throughout the session.',
    'Finish with 5 minutes of light stretching and log your completed exercises right after training.',
  ],
};

const EXERCISE_GUIDES = [
  {
    keywords: ['bench', 'chest press'],
    steps: [
      'Lie flat with eyes under the bar, feet planted firmly, and shoulder blades pinched back.',
      'Grip slightly wider than shoulder-width with wrists stacked straight over elbows.',
      'Lower the weight with control to mid-chest while keeping elbows tucked ~45 degrees.',
      'Pause briefly without bouncing off the chest, keeping your glutes planted on the bench.',
      'Press forcefully back to lockout while exhaling and maintaining a tight upper back.',
    ],
  },
  {
    keywords: ['incline'],
    steps: [
      'Set the bench to a 30–45 degree incline and plant both feet solidly on the floor.',
      'Retract shoulder blades into the pad and hold weights directly over your upper chest.',
      'Lower smoothly until elbows reach just below shoulder level for a deep upper-pec stretch.',
      'Keep elbows angled ~45 degrees rather than flaring straight out to protect shoulders.',
      'Drive up along a slight arc toward the top, squeezing the upper chest before the next rep.',
    ],
  },
  {
    keywords: ['fly', 'pec deck', 'crossover'],
    steps: [
      'Set seat or cables at chest height and stand or sit tall with chest lifted.',
      'Keep a slight, fixed bend in your elbows throughout the entire movement.',
      'Open arms slowly until you feel a controlled stretch across the chest—do not overstretch.',
      'Bring hands together in a hugging motion, focusing on squeezing your pecs at center.',
      'Hold the peak squeeze for 1 second, then return slowly under full control.',
    ],
  },
  {
    keywords: ['push-up', 'pushup', 'push up'],
    steps: [
      'Place hands slightly wider than shoulders and form a straight line from head to heels.',
      'Brace your core and squeeze glutes so your hips do not sag or pike upward.',
      'Lower your chest toward the floor while keeping elbows angled ~45 degrees back.',
      'Stop just above the floor with full tension across chest, shoulders, and triceps.',
      'Push explosively back to full arm extension while breathing out steadily.',
    ],
  },
  {
    keywords: ['squat'],
    steps: [
      'Set feet shoulder-width apart with toes turned slightly out and chest proud.',
      'Take a deep breath into your belly and brace your core tightly before descending.',
      'Sit hips back and bend knees together, tracking knees directly over your toes.',
      'Lower until thighs are at least parallel to the floor while keeping heels flat.',
      'Drive evenly through mid-foot to stand tall, squeezing glutes at the top.',
    ],
  },
  {
    keywords: ['deadlift', 'rdl'],
    steps: [
      'Stand with mid-foot under the bar, hips hinged back, and shins close to the bar.',
      'Grip just outside your legs, pull shoulder blades down, and keep spine completely neutral.',
      'Brace your core hard and take the slack out of the bar before lifting.',
      'Push the floor away with your legs, keeping the bar gliding close to your body.',
      'Lock out tall with glutes engaged (no leaning back), then hinge smoothly to lower.',
    ],
  },
  {
    keywords: ['pull-up', 'pullup', 'pulldown', 'lat'],
    steps: [
      'Grip slightly wider than shoulder-width and start from a full dead hang or stretch.',
      'Depress shoulder blades downward first to engage your lats before bending elbows.',
      'Pull elbows down toward your hips while keeping your chest lifted toward the bar.',
      'Pause briefly when your chin clears the bar (or bar reaches upper chest on pulldown).',
      'Lower slowly for 2–3 seconds back to full extension without swinging.',
    ],
  },
  {
    keywords: ['row'],
    steps: [
      'Set a stable stance or chest support with a flat, neutral back and braced core.',
      'Let arms extend fully forward/downward to stretch the lats and mid-back.',
      'Pull handles or bar toward your lower ribs by driving elbows straight back.',
      'Squeeze your shoulder blades firmly together for 1 second at the top of the rep.',
      'Lower under control without rounding your lower back or jerking with momentum.',
    ],
  },
  {
    keywords: ['shoulder press', 'overhead', 'ohp', 'military'],
    steps: [
      'Hold weights at shoulder height with forearms vertical and core tightly braced.',
      'Keep glutes squeezed and ribs tucked down so your lower back does not arch.',
      'Press weights smoothly straight overhead until arms are locked out near ears.',
      'Avoid shrugging your shoulders up—keep traps relaxed and neck neutral.',
      'Lower slowly back to chin/collarbone height with elbows slightly in front of torso.',
    ],
  },
  {
    keywords: ['lateral raise', 'side raise'],
    steps: [
      'Stand tall holding light-to-moderate dumbbells at your sides with soft elbows.',
      'Lean very slightly forward and brace your core to eliminate body swing.',
      'Raise arms out to the sides leading with your elbows until parallel to the floor.',
      'Keep wrists neutral or pinkies level—avoid raising above shoulder height.',
      'Lower slowly over 2–3 seconds to maintain constant tension on side delts.',
    ],
  },
  {
    keywords: ['curl', 'bicep'],
    steps: [
      'Stand tall with elbows pinned lightly against your ribs and shoulders down.',
      'Start with arms nearly fully extended to work through the complete range.',
      'Curl the weight upward smoothly without swinging your hips or torso.',
      'Squeeze the biceps hard at the top for 1 full second while keeping wrists straight.',
      'Lower slowly for 2–3 seconds to maximize muscle tension on the negative phase.',
    ],
  },
  {
    keywords: ['tricep', 'pushdown', 'dip', 'skullcrusher'],
    steps: [
      'Lock elbows close to your sides (or fixed overhead) so only the forearm moves.',
      'Keep chest up and core braced to prevent leaning over the weight.',
      'Extend arms cleanly until triceps reach full contraction at lockout.',
      'Hold the lockout squeeze briefly without letting elbows flare outward.',
      'Return slowly under control until forearms pass 90 degrees for a full stretch.',
    ],
  },
  {
    keywords: ['leg press', 'lunge', 'extension', 'leg curl', 'calf'],
    steps: [
      'Adjust the machine or stance so joints align comfortably with full stability.',
      'Plant feet evenly and engage your core before initiating the first rep.',
      'Move smoothly through a full, pain-free range of motion without locking joints hard.',
      'Focus mentally on the target leg muscle and pause briefly at peak contraction.',
      'Control the return phase slowly to avoid slamming plates or bouncing.',
    ],
  },
];

const DEFAULT_EXERCISE_STEPS = [
  'Set a stable posture with neutral spine, braced core, and proper weight selection.',
  'Initiate the rep smoothly from the target muscle without using jerky momentum.',
  'Exhale during the exertion phase and reach full, controlled range of motion.',
  'Pause briefly at peak contraction to maximize mind-muscle connection.',
  'Return slowly over 2–3 seconds to the starting position and maintain form on every rep.',
];

export const getDayUtilizationGuide = (focus = '') => {
  const normalized = String(focus).toLowerCase();
  const match = DAY_GUIDES.find((g) => g.keywords.some((kw) => normalized.includes(kw)));
  if (match) {
    return { title: match.title, steps: match.steps.slice(0, 5) };
  }
  return {
    title: focus ? `${focus} — 5-Step Guide` : DEFAULT_DAY_GUIDE.title,
    steps: DEFAULT_DAY_GUIDE.steps.slice(0, 5),
  };
};

export const getExerciseGuideSteps = (exerciseName = '') => {
  const normalized = String(exerciseName).toLowerCase();
  const match = EXERCISE_GUIDES.find((g) => g.keywords.some((kw) => normalized.includes(kw)));
  return (match ? match.steps : DEFAULT_EXERCISE_STEPS).slice(0, 5);
};

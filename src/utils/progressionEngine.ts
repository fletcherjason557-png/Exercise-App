import { Exercise, WorkoutSession, WorkoutPlan, ExerciseSuggestion, ProgressionType, WeightUnit, PlanEnvironment } from '../types';
import { extractYouTubeId } from './youtube';

export interface ProgressionTemplate {
  name: string;
  category: Exercise['category'];
  type: ProgressionType;
  environment?: PlanEnvironment;
  equipmentSetup?: string;
  title: string;
  rationale: string;
  targetSets: number;
  targetReps: string;
  suggestedWeightOffset: number; // kg offset or relative calculation
  weightUnit: WeightUnit;
  youtubeUrl: string;
  youtubeVideoId: string;
  notes: string;
  restSeconds: number;
  matchesCategories: Exercise['category'][];
  triggersOnKeywords?: string[];
}

export const PROGRESSION_CATALOG: ProgressionTemplate[] = [
  // --- STRENGTH PROGRESSIONS ---
  {
    name: 'Paused Barbell Bench Press',
    category: 'Chest',
    type: 'strength',
    title: 'Strength Overload: Paused Barbell Bench Press',
    rationale: 'Builds explosive starting strength out of the bottom chest hole, eliminates bouncing, and triggers motor unit recruitment for bigger pressing power.',
    targetSets: 4,
    targetReps: '5 - 6',
    suggestedWeightOffset: -2.5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=rT7DgCr-3pg',
    youtubeVideoId: 'rT7DgCr-3pg',
    notes: '2-second dead pause at chest height on each rep without resting bar on ribs. Drive feet into floor and press through lockout with maximum acceleration.',
    restSeconds: 90,
    matchesCategories: ['Chest'],
    triggersOnKeywords: ['bench', 'chest', 'fly', 'press'],
  },
  {
    name: 'Incline Dumbbell Hex Press',
    category: 'Chest',
    type: 'strength',
    title: 'Strength & Hypertrophy: Incline DB Hex Press',
    rationale: 'Continuous isometric chest adduction during pressing delivers intense pectoral recruitment and protects the shoulder joint while building upper chest density.',
    targetSets: 3,
    targetReps: '8 - 10',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=8iPEnn-ltC8',
    youtubeVideoId: '8iPEnn-ltC8',
    notes: 'Press the inner dumbbells together as hard as possible through the entire rep path. Maintain 30-degree incline and squeeze upper chest at top.',
    restSeconds: 75,
    matchesCategories: ['Chest'],
    triggersOnKeywords: ['incline', 'bench', 'fly', 'cable'],
  },
  {
    name: 'Pendlay Barbell Row (Dead-Stop)',
    category: 'Back',
    type: 'strength',
    title: 'Strength Overload: Dead-Stop Pendlay Row',
    rationale: 'Forces strict posterior chain bracing and explosive lat/upper back power from a dead stop on the floor, avoiding momentum and cheating.',
    targetSets: 4,
    targetReps: '6 - 8',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=h4nKGf52-wE',
    youtubeVideoId: 'h4nKGf52-wE',
    notes: 'Torso strictly parallel to ground. Reset bar completely on floor between each rep. Explosively drive elbows back to lower rib cage with zero hip heave.',
    restSeconds: 90,
    matchesCategories: ['Back'],
    triggersOnKeywords: ['row', 'cable row', 'lat', 'pulldown'],
  },
  {
    name: 'Weighted Pull-Ups (Strict Form)',
    category: 'Back',
    type: 'strength',
    title: 'Vertical Strength: Weighted Pull-Ups',
    rationale: 'The definitive gold standard for vertical pulling strength, scapular depression power, and v-taper lat width progression.',
    targetSets: 3,
    targetReps: '6 - 8',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=eGo4IYlbE5g',
    youtubeVideoId: 'eGo4IYlbE5g',
    notes: 'Hang from full dead hang with scapular stretch. Pull elbows down towards pockets until chin is completely cleared over bar. Controlled 2s lowering.',
    restSeconds: 90,
    matchesCategories: ['Back'],
    triggersOnKeywords: ['lat', 'pulldown', 'row', 'pull'],
  },
  {
    name: 'Barbell Romanian Deadlift (RDL)',
    category: 'Legs',
    type: 'strength',
    title: 'Strength Overload: Barbell Romanian Deadlift',
    rationale: 'Replaces isolated leg curl machines with an unmatched compound hip-hinge builder for hamstring strength, glute power, and spinal erector density.',
    targetSets: 4,
    targetReps: '8 - 10',
    suggestedWeightOffset: 15,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=JCXUYuzwNrM',
    youtubeVideoId: 'JCXUYuzwNrM',
    notes: 'Keep lats engaged and bar gliding against thighs. Hinge back at hips until hamstrings are at maximum stretch just below knee, then squeeze glutes to stand.',
    restSeconds: 90,
    matchesCategories: ['Legs'],
    triggersOnKeywords: ['hamstring', 'curl', 'leg press', 'leg'],
  },
  {
    name: 'Bulgarian Split Squats (Dumbbell)',
    category: 'Legs',
    type: 'strength',
    title: 'Unilateral Strength: Bulgarian Split Squats',
    rationale: 'Fixes left-right bilateral strength imbalances, develops massive quad and glute drive, and tests core stabilization under single-leg load.',
    targetSets: 3,
    targetReps: '8 - 10 per leg',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=2C-uNgKwPLE',
    youtubeVideoId: '2C-uNgKwPLE',
    notes: 'Rear laces resting on bench. Descend straight down until rear knee almost touches floor and front knee tracks over toes. Drive up through front midfoot.',
    restSeconds: 75,
    matchesCategories: ['Legs'],
    triggersOnKeywords: ['press', 'squat', 'extension', 'lunge', 'leg'],
  },
  {
    name: 'Weighted Parallel Bar Dips',
    category: 'Chest',
    type: 'strength',
    title: 'Compound Strength: Weighted Dips',
    rationale: 'Upper body squat movement delivering heavy loading to chest, anterior delts, and triceps with huge compound hypertrophy benefits.',
    targetSets: 3,
    targetReps: '8 - 10',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=2z8JmcrW-As',
    youtubeVideoId: '2z8JmcrW-As',
    notes: 'Lean torso forward 20-30 degrees to bias chest fibers. Lower until elbows hit 90 degrees, pause briefly, then press upward without flaring elbows out.',
    restSeconds: 90,
    matchesCategories: ['Chest', 'Arms'],
    triggersOnKeywords: ['bench', 'press', 'fly', 'tricep'],
  },
  {
    name: 'Standing Barbell Overhead Press (OHP)',
    category: 'Shoulders',
    type: 'strength',
    title: 'Vertical Press Strength: Barbell OHP',
    rationale: 'Builds raw overhead pushing power, shoulder girdle armor, and full-body kinetic chain bracing that translates to all pressing lifts.',
    targetSets: 4,
    targetReps: '6 - 8',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=2yjwXTZQDDI',
    youtubeVideoId: '2yjwXTZQDDI',
    notes: 'Brace glutes and abs. Press bar straight vertically, pulling head back slightly to clear the chin, and lock bar directly over crown of head.',
    restSeconds: 90,
    matchesCategories: ['Shoulders'],
    triggersOnKeywords: ['shoulder', 'press', 'lateral', 'overhead'],
  },
  {
    name: 'Close-Grip Barbell Bench Press',
    category: 'Arms',
    type: 'strength',
    title: 'Lockout Strength: Close-Grip Bench Press',
    rationale: 'Eliminates tricep pressing weaknesses and builds immense lockout strength while sparing shoulder rotation joints.',
    targetSets: 3,
    targetReps: '8 - 10',
    suggestedWeightOffset: -5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=nEF0bv2FW94',
    youtubeVideoId: 'nEF0bv2FW94',
    notes: 'Hands shoulder-width apart (not touching). Keep elbows tucked at 30-45 degrees to ribs. Focus on triceps lockout drive at top.',
    restSeconds: 75,
    matchesCategories: ['Arms', 'Chest'],
    triggersOnKeywords: ['bench', 'tricep', 'arm', 'pushdown'],
  },
  {
    name: 'Hanging Leg Raises (Strict Core)',
    category: 'Core',
    type: 'strength',
    title: 'Anterior Core Strength: Hanging Leg Raises',
    rationale: 'Upgrades knee raises to full straight-leg raises, forcing profound rectus abdominis activation and pelvic control without relying on momentum.',
    targetSets: 3,
    targetReps: '10 - 12',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=hdng3Nm1x_E',
    youtubeVideoId: 'hdng3Nm1x_E',
    notes: 'Hang from pull-up bar. Without swinging, curl pelvis upward and raise straight legs to parallel or bar height. 2-second controlled descent.',
    restSeconds: 60,
    matchesCategories: ['Core'],
    triggersOnKeywords: ['knee raise', 'core', 'wood chops', 'abs'],
  },

  // --- STAMINA & CONDITIONING PROGRESSIONS ---
  {
    name: 'Concept2 Row 4x250m HIIT Sprint Intervals',
    category: 'Cardio',
    type: 'stamina',
    title: 'Stamina & Anaerobic Threshold: Row HIIT Intervals',
    rationale: 'High-intensity interval rowing develops explosive anaerobic stamina, accelerates VO2 max recovery, and builds mental grit under extreme lactic burn.',
    targetSets: 4,
    targetReps: '250m sprint (45s rest)',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=H0r_Zp_5B6U',
    youtubeVideoId: 'H0r_Zp_5B6U',
    notes: 'Drive legs hard off the footplates (60%), swing torso back (20%), pull handle to sternum (20%). Full effort sprint for 250m, rest exactly 45 seconds between sets.',
    restSeconds: 45,
    matchesCategories: ['Cardio', 'Full Body', 'Back'],
    triggersOnKeywords: ['row', 'cardio', 'ski', 'erg', '500m'],
  },
  {
    name: 'Concept2 Row 1,000m Aerobic Capacity Pace',
    category: 'Cardio',
    type: 'stamina',
    title: 'Aerobic Stamina: 1,000m Endurance Row',
    rationale: 'Expands your aerobic threshold and muscular endurance across the posterior chain by doubling row distance at consistent target split pacing.',
    targetSets: 2,
    targetReps: '1,000m target split',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=H0r_Zp_5B6U',
    youtubeVideoId: 'H0r_Zp_5B6U',
    notes: 'Maintain steady stroke rate of 24-26 s/m and aim for sub-2:00/500m split pace. Focus on rhythmic nasal/oral breathing cadence to build aerobic base.',
    restSeconds: 120,
    matchesCategories: ['Cardio', 'Back'],
    triggersOnKeywords: ['row', 'cardio', '500m', 'ski'],
  },
  {
    name: 'Ski Erg 500m Stamina Cadence Challenge',
    category: 'Cardio',
    type: 'stamina',
    title: 'Stamina & Conditioning: 500m Ski Erg Pacing',
    rationale: 'Doubles the ski erg interval to build sustained cardiovascular lung capacity, lat endurance, and explosive hip-hinge conditioning under fatigue.',
    targetSets: 3,
    targetReps: '500m steady pace',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=pIsIeP49wzM',
    youtubeVideoId: 'pIsIeP49wzM',
    notes: 'Reach high on toes, hinge forward with core crunch, and accelerate handles down past hips. Sustain smooth rhythmic cycles for full 500m.',
    restSeconds: 90,
    matchesCategories: ['Cardio', 'Core'],
    triggersOnKeywords: ['ski', 'erg', 'row', 'cardio', '250m'],
  },
  {
    name: 'Hardstyle Kettlebell Swings (High Density)',
    category: 'Full Body',
    type: 'stamina',
    title: 'Work Capacity Stamina: Hardstyle Kettlebell Swings',
    rationale: 'Builds unstoppable posterior chain endurance, cardiovascular resilience, and explosive hip snap stamina without joint impact.',
    targetSets: 4,
    targetReps: '20 - 25 reps',
    suggestedWeightOffset: 16,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=YSxHifyI608',
    youtubeVideoId: 'YSxHifyI608',
    notes: 'Hike bell deep between legs. Snap hips forward violently to float the bell to chest level. Inhale on descent, sharp hiss exhale at top plank.',
    restSeconds: 60,
    matchesCategories: ['Legs', 'Full Body', 'Cardio', 'Core'],
    triggersOnKeywords: ['cardio', 'row', 'hamstring', 'lunge', 'ski'],
  },
  {
    name: 'Heavy Farmer\'s Carry (Grip & Core Stamina)',
    category: 'Full Body',
    type: 'stamina',
    title: 'Full Body Stamina: Heavy Farmer\'s Carry',
    rationale: 'Tests grip strength endurance, trap stability, and postural core stamina under load, translating to bulletproof work capacity.',
    targetSets: 4,
    targetReps: '45 seconds continuous walk',
    suggestedWeightOffset: 20,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=p5MNNosenJc',
    youtubeVideoId: 'p5MNNosenJc',
    notes: 'Pick up heavy dumbbells or kettlebells. Pull shoulders back and down, brace core tight, and walk smooth controlled heel-to-toe paces for 45s.',
    restSeconds: 60,
    matchesCategories: ['Full Body', 'Core', 'Arms', 'Back'],
    triggersOnKeywords: ['core', 'wood chops', 'row', 'curl', 'walk'],
  },
  {
    name: 'Dumbbell Walking Lunge Stamina Burnout',
    category: 'Legs',
    type: 'stamina',
    title: 'Muscular Stamina: DB Walking Lunges (High Rep)',
    rationale: 'Pumps immense quad and glute stamina with continuous under-tension movement while spiking cardiovascular heart rate.',
    targetSets: 3,
    targetReps: '24 continuous steps',
    suggestedWeightOffset: 10,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=D7KaRcUTQeE',
    youtubeVideoId: 'D7KaRcUTQeE',
    notes: 'Continuous walking strides without pausing at the center. Keep torso upright and maintain steady pace for high muscular stamina.',
    restSeconds: 60,
    matchesCategories: ['Legs', 'Cardio'],
    triggersOnKeywords: ['lunge', 'leg press', 'extension', 'curl'],
  },
  {
    name: 'Medicine Ball Overhead Slams',
    category: 'Full Body',
    type: 'stamina',
    title: 'Metabolic Stamina: Medicine Ball Slams',
    rationale: 'High-velocity triple extension into violent abdominal contraction spikes your heart rate and develops athletic stamina without eccentric soreness.',
    targetSets: 4,
    targetReps: '15 - 20 reps',
    suggestedWeightOffset: 8,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=Cl8wI58Bq-A',
    youtubeVideoId: 'Cl8wI58Bq-A',
    notes: 'Rise high onto toes with ball overhead, hinge hips and slam ball with full core force into floor. Catch on bounce and repeat instantly.',
    restSeconds: 45,
    matchesCategories: ['Core', 'Cardio', 'Full Body'],
    triggersOnKeywords: ['cardio', 'core', 'wood chops', 'ski', 'row'],
  },
  {
    name: 'Echo / Assault Bike Interval Sprints',
    category: 'Cardio',
    type: 'stamina',
    title: 'VO2 Max Stamina: Echo Bike Sprints (15s On / 45s Off)',
    rationale: 'Pushes your aerobic ceiling to the absolute limit. Demands full upper and lower body synchronization for maximum stamina development.',
    targetSets: 5,
    targetReps: '15s Max / 45s Recovery',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=yY6m5K3554I',
    youtubeVideoId: 'yY6m5K3554I',
    notes: 'Pound through pedals and push-pull the handlebars with maximal wattage for 15s. Cruise slowly for 45s. Complete 5 rounds.',
    restSeconds: 45,
    matchesCategories: ['Cardio'],
    triggersOnKeywords: ['row', 'ski', 'cardio', 'erg'],
  },

  // --- GYMPROLUXE ALL-IN-ONE (HOME) STRENGTH PROGRESSIONS ---
  {
    name: 'Weighted Banded Push-Ups (Gymproluxe Belt)',
    category: 'Chest',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Belt + Belt Tubes',
    title: 'Strength Overload: Weighted Banded Push-Ups',
    rationale: 'Combines bodyweight push-up biomechanics with accommodating Gymproluxe band tension so lockout becomes maximally challenging for chest and triceps.',
    targetSets: 4,
    targetReps: '8 - 12',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=tj7kaMBYpF8',
    youtubeVideoId: 'tj7kaMBYpF8',
    notes: 'Loop padded belt across upper back and anchor belt handles under palms. Lower chest to floor in 2 seconds and drive explosively to full lockout. Log added band mass in kg.',
    restSeconds: 75,
    matchesCategories: ['Chest'],
    triggersOnKeywords: ['bench', 'chest', 'press', 'fly'],
  },
  {
    name: 'Paused Band & Bar Floor Press',
    category: 'Chest',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Bar + Belt Tubes',
    title: 'Strength & Control: Paused Band & Bar Floor Press',
    rationale: 'Eliminates stretch reflex at the bottom of the rep, demanding strict pectoral drive and heavier tube combinations (up to 90kg) with full shoulder stability.',
    targetSets: 4,
    targetReps: '8 - 10',
    suggestedWeightOffset: 10,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=LIxVNFFu40g',
    youtubeVideoId: 'LIxVNFFu40g',
    notes: 'Lie flat with padded belt under upper back. Pause 2 full seconds when triceps lightly touch the floor, then press smoothly to lockout.',
    restSeconds: 75,
    matchesCategories: ['Chest'],
    triggersOnKeywords: ['bench', 'press', 'chest'],
  },
  {
    name: 'Single-Arm Door-Anchor Row',
    category: 'Back',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Band + Handle',
    title: 'Unilateral Strength: Single-Arm Door-Anchor Row',
    rationale: 'Corrects left-right lat strength imbalances while engaging anti-rotation core stabilizers and allowing deeper scapular retraction than bilateral rows.',
    targetSets: 3,
    targetReps: '10 - 12 e/arm',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=HENexYSLCMs',
    youtubeVideoId: 'HENexYSLCMs',
    notes: 'Anchor HIIT band at mid-torso height with one Ultra Grip Handle. Step back to remove slack, pull elbow cleanly past hip, and pause 1 second at peak squeeze.',
    restSeconds: 60,
    matchesCategories: ['Back'],
    triggersOnKeywords: ['row', 'lat', 'pulldown', 'back'],
  },
  {
    name: 'Door-Anchor Face Pulls (Upper Back & Rear Delts)',
    category: 'Back',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Band + Handles',
    title: 'Postural Strength: Door-Anchor Face Pulls',
    rationale: 'Builds rear deltoid and rhomboid thickness while reinforcing healthy shoulder external rotation to balance heavy chest pressing.',
    targetSets: 3,
    targetReps: '12 - 15',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=HENexYSLCMs',
    youtubeVideoId: 'HENexYSLCMs',
    notes: 'Anchor band at forehead height. Pull handles toward ears while rotating knuckles backward and flaring elbows high. Hold contraction for 1 second.',
    restSeconds: 60,
    matchesCategories: ['Back', 'Shoulders'],
    triggersOnKeywords: ['row', 'pulldown', 'upright', 'shoulder'],
  },
  {
    name: 'Staggered-Stance Banded RDL',
    category: 'Legs',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Belt + Handles',
    title: 'Posterior Chain Overload: Staggered-Stance RDL',
    rationale: 'Shifts 80% of the band load onto the front hamstring and glute for intense unilateral hypertrophy without needing extra bands.',
    targetSets: 3,
    targetReps: '10 - 12 e/leg',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=WXmIrQCJlvY',
    youtubeVideoId: 'WXmIrQCJlvY',
    notes: 'Stand on the belt with your working foot while placing the rear toes back as a kickstand. Hinge straight back with a neutral spine and drive hips forward.',
    restSeconds: 75,
    matchesCategories: ['Legs'],
    triggersOnKeywords: ['rdl', 'deadlift', 'hamstring', 'kickback', 'glute'],
  },
  {
    name: 'Bulgarian Split Squat (HIIT Bands + Handles)',
    category: 'Legs',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'HIIT Bands + Handles',
    title: 'Unilateral Quad Strength: Banded Bulgarian Split Squat',
    rationale: 'Elevating the rear foot maximizes knee flexion and quad stretch while band tension peaks right at the strongest top third of the squat.',
    targetSets: 3,
    targetReps: '10 - 12 e/leg',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=k6bVh4qgVMM',
    youtubeVideoId: 'k6bVh4qgVMM',
    notes: 'Rest rear foot on a sofa or bench with HIIT band anchored under front midfoot. Drop straight down with control and drive smoothly upward.',
    restSeconds: 75,
    matchesCategories: ['Legs'],
    triggersOnKeywords: ['squat', 'lunge', 'split', 'hip thrust'],
  },
  {
    name: 'Overhead Door-Anchor Tricep Extension',
    category: 'Arms',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Band + Handles',
    title: 'Long-Head Strength: Overhead Band Tricep Extension',
    rationale: 'Places the long head of the triceps under deep overhead stretch, stimulating superior arm growth compared to standard pushdowns alone.',
    targetSets: 3,
    targetReps: '10 - 12',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=Oz7C1GwEES8',
    youtubeVideoId: 'Oz7C1GwEES8',
    notes: 'Face away from the door anchor in a split stance. Keep elbows pointed forward beside ears and extend arms cleanly overhead with a 1-second squeeze.',
    restSeconds: 60,
    matchesCategories: ['Arms'],
    triggersOnKeywords: ['tricep', 'pushdown', 'curl', 'arm'],
  },
  {
    name: 'Door-Anchor Anti-Rotation Pallof Press',
    category: 'Core',
    type: 'strength',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Band + Handle',
    title: 'Deep Core Strength: Banded Pallof Press',
    rationale: 'Trains true spinal stability and oblique bracing against lateral band pull, directly carrying over to heavier squats, presses, and rows.',
    targetSets: 3,
    targetReps: '12 e/side (2s hold)',
    suggestedWeightOffset: 5,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=9FGds90_SsU',
    youtubeVideoId: '9FGds90_SsU',
    notes: 'Stand sideways to chest-height door anchor holding handle at sternum. Press hands straight forward, resist rotation for 2 full seconds, and return smoothly.',
    restSeconds: 60,
    matchesCategories: ['Core'],
    triggersOnKeywords: ['twist', 'wood chop', 'core', 'abs'],
  },

  // --- GYMPROLUXE ALL-IN-ONE (HOME) STAMINA & CONDITIONING PROGRESSIONS ---
  {
    name: 'High-Tempo Banded Chest Fly Burnout',
    category: 'Chest',
    type: 'stamina',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Bands + Handles',
    title: 'Muscular Stamina: High-Tempo Banded Chest Flys',
    rationale: 'Constant elastic tension without lockout rest drives huge metabolic stress and upper-body muscular endurance in minimal rest windows.',
    targetSets: 3,
    targetReps: '20 - 25 continuous',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=McXHCKisDQU',
    youtubeVideoId: 'McXHCKisDQU',
    notes: 'Keep continuous tension — never let bands go slack at the back of the rep. Maintain smooth, rhythmic reps with strict 45-second rest.',
    restSeconds: 45,
    matchesCategories: ['Chest', 'Back'],
    triggersOnKeywords: ['fly', 'press', 'chest', 'row'],
  },
  {
    name: 'HIIT Band Squat-to-Row Conditioning Circuit',
    category: 'Full Body',
    type: 'stamina',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Bands + Handles',
    title: 'Cardio Stamina: Squat-to-Row Band Circuit',
    rationale: 'Pairs lower-body squat volume directly with explosive horizontal rowing to elevate heart rate and build full-body aerobic work capacity.',
    targetSets: 4,
    targetReps: '20 continuous reps',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=abliRQ7GoR4',
    youtubeVideoId: 'abliRQ7GoR4',
    notes: 'Anchor HIIT band at mid-height. Drop into a squat with arms extended, then stand powerfully while pulling handles to your ribs in one fluid cadence. Rest 45s.',
    restSeconds: 45,
    matchesCategories: ['Legs', 'Back', 'Full Body', 'Cardio'],
    triggersOnKeywords: ['squat', 'row', 'lunge', 'thruster', 'hip'],
  },
  {
    name: 'Banded Reverse Lunge + Curl Conditioning Flow',
    category: 'Full Body',
    type: 'stamina',
    environment: 'home',
    equipmentSetup: 'Belt + Handles',
    title: 'Work Capacity: Lunge-to-Curl Superset Flow',
    rationale: 'Sustains elevated heart rate while testing leg stamina, postural core stability, and bicep endurance under continuous band load.',
    targetSets: 3,
    targetReps: '16 alternating reps',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=D4uPinU4YbI',
    youtubeVideoId: 'D4uPinU4YbI',
    notes: 'Anchor front foot on padded belt, perform a smooth split squat, and immediately execute a strict bicep curl at the top of each rep. Rest 45s.',
    restSeconds: 45,
    matchesCategories: ['Legs', 'Arms', 'Full Body'],
    triggersOnKeywords: ['lunge', 'curl', 'squat', 'upright'],
  },
  {
    name: 'High-Density Rotational Band Wood Chop Intervals',
    category: 'Core',
    type: 'stamina',
    environment: 'home',
    equipmentSetup: 'Door Anchor + HIIT Band + Handle',
    title: 'Core Stamina: Explosive Wood Chop Intervals',
    rationale: 'Crisp athletic rotational reps develop oblique stamina, hip-to-shoulder power transfer, and metabolic conditioning without joint impact.',
    targetSets: 4,
    targetReps: '20 e/side (40s rest)',
    suggestedWeightOffset: 0,
    weightUnit: 'kg',
    youtubeUrl: 'https://www.youtube.com/watch?v=9FGds90_SsU',
    youtubeVideoId: '9FGds90_SsU',
    notes: 'Pivot back foot smoothly as you drive the handle diagonally across your body. Keep tempo brisk yet controlled on the return.',
    restSeconds: 40,
    matchesCategories: ['Core', 'Full Body', 'Shoulders'],
    triggersOnKeywords: ['wood chop', 'twist', 'core', 'thruster', 'press'],
  },
];

/**
 * Generate progressive strength and stamina exercise recommendations based on a completed session.
 */
export function generateProgressionSuggestions(
  session: WorkoutSession,
  plan: WorkoutPlan
): ExerciseSuggestion[] {
  const targetDay = plan.days.find((d) => d.id === session.dayId) || plan.days[0];
  if (!targetDay) return [];

  const existingExercises = targetDay.exercises || [];
  if (existingExercises.length === 0) return [];

  const planEnv: PlanEnvironment = plan.environment || session.environment || 'gym';
  const suggestions: ExerciseSuggestion[] = [];

  // Determine user's average logged performance
  const completedLogs = (session.exerciseLogs || []).filter((l) => l.status === 'completed');

  // Helper to pick candidates matching the active plan environment (gym vs home/Gymproluxe)
  const getCandidateTemplates = (type: ProgressionType): ProgressionTemplate[] => {
    return PROGRESSION_CATALOG.filter((t) => {
      const templateEnv: PlanEnvironment = t.environment || 'gym';
      if (templateEnv !== planEnv) return false;
      // Must match progression type
      if (t.type !== type) return false;
      // Do not suggest an exercise that is already in the current day's routine
      const alreadyInRoutine = existingExercises.some(
        (e) => e.name.toLowerCase().trim() === t.name.toLowerCase().trim()
      );
      if (alreadyInRoutine) return false;
      return true;
    });
  };

  const strengthCandidates = getCandidateTemplates('strength');
  const staminaCandidates = getCandidateTemplates('stamina');

  // Score candidate templates based on alignment with the day's exercises and categories
  const scoreCandidate = (cand: ProgressionTemplate): { score: number; bestReplaceTarget: Exercise } => {
    let bestScore = -1;
    let bestTarget = existingExercises[0];

    for (const ex of existingExercises) {
      let score = 0;
      // Category match
      if (cand.matchesCategories.includes(ex.category)) {
        score += 15;
      }
      // Keyword match
      if (cand.triggersOnKeywords) {
        const lowerName = ex.name.toLowerCase();
        for (const kw of cand.triggersOnKeywords) {
          if (lowerName.includes(kw)) {
            score += 25;
          }
        }
      }
      // Logged performance boost: if user completed all sets, prioritize progressive overload
      const matchingLog = completedLogs.find((l) => l.exerciseId === ex.id);
      if (matchingLog) {
        score += 10;
      }

      if (score > bestScore) {
        bestScore = score;
        bestTarget = ex;
      }
    }

    return { score: bestScore, bestReplaceTarget: bestTarget };
  };

  // Rank and select top 2 Strength Progressions
  const rankedStrength = strengthCandidates
    .map((c) => ({ cand: c, ...scoreCandidate(c) }))
    .sort((a, b) => b.score - a.score);

  // Rank and select top 2 Stamina Progressions
  const rankedStamina = staminaCandidates
    .map((c) => ({ cand: c, ...scoreCandidate(c) }))
    .sort((a, b) => b.score - a.score);

  // Take top 2 from each to provide a balanced strength & stamina progression lineup
  const selectedStrength = rankedStrength.slice(0, 2);
  const selectedStamina = rankedStamina.slice(0, 2);

  const selectedPairs = [...selectedStrength, ...selectedStamina];

  selectedPairs.forEach((item, idx) => {
    const { cand, bestReplaceTarget } = item;

    // Calculate smart suggested load based on user's target weight or actual weight
    let targetWeight = cand.suggestedWeightOffset;
    if (bestReplaceTarget.targetWeight && bestReplaceTarget.targetWeight > 0) {
      if (cand.suggestedWeightOffset !== 0) {
        targetWeight = Math.max(0, bestReplaceTarget.targetWeight + cand.suggestedWeightOffset);
      } else {
        targetWeight = bestReplaceTarget.targetWeight;
      }
    }

    const newEx: Exercise = {
      id: `prog-ex-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
      name: cand.name,
      category: cand.category,
      targetSets: cand.targetSets,
      targetReps: cand.targetReps,
      targetWeight,
      weightUnit: bestReplaceTarget.weightUnit || 'kg',
      youtubeUrl: cand.youtubeUrl,
      youtubeVideoId: cand.youtubeVideoId || extractYouTubeId(cand.youtubeUrl),
      notes: cand.notes,
      restSeconds: cand.restSeconds,
      equipmentSetup: cand.equipmentSetup,
    };

    suggestions.push({
      id: `sug-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
      type: cand.type,
      planEnvironment: planEnv,
      title: cand.title,
      rationale: cand.rationale,
      targetDayId: targetDay.id,
      targetDayName: targetDay.name,
      replacesExerciseId: bestReplaceTarget.id,
      replacesExerciseName: bestReplaceTarget.name,
      newExercise: newEx,
      status: 'pending',
      createdAt: new Date().toISOString(),
      sessionId: session.id,
      replacedExerciseBackup: bestReplaceTarget,
    });
  });

  return suggestions;
}

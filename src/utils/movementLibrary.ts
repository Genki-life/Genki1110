import movementEasyWalkUrl from '../assets/images/movement_easy_walk_1796038320122.jpg';
import movementNeckTiltUrl from '../assets/images/movement_neck_tilt_1796038320993.jpg';
import movementChairStandUrl from '../assets/images/movement_chair_stand_1796038321667.jpg';
import movementLowLungeUrl from '../assets/images/movement_low_lunge_1796038322245.jpg';
import movementCatCowUrl from '../assets/images/movement_cat_cow_1796038324021.jpg';
import movementSeatedTwistUrl from '../assets/images/movement_seated_twist_1796038325498.jpg';
import {
  type PlanActivityStep,
  inferActivityStepIconKind,
  resolveStepMovementId,
} from './todayComboPlans';

export type MovementDiagramKind =
  | 'shoulder_drops'
  | 'wrist_circles'
  | 'chest_opener'
  | 'calf_raises'
  | 'hip_circles'
  | 'eye_breath'
  | 'thread_needle'
  | 'half_split'
  | 'butterfly_fold'
  | 'side_stretch'
  | 'figure_four'
  | 'childs_pose'
  | 'forward_fold'
  | 'ankle_warmup'
  | 'calf_hamstring'
  | 'quad_stretch'
  | 'cycling_spin'
  | 'march_warmup'
  | 'squat_pushup'
  | 'glute_bridge';

export interface MovementDetailEntry {
  movementId: string;
  name: string;
  /** Playable silent looping demonstration video (loaded only when detail sheet opens) */
  videoUrl?: string;
  /** Full-body 1:1 studio demonstration image (used when video is not yet attached) */
  imageUrl?: string;
  /** Bespoke studio SVG movement diagram used when neither video nor photo is attached */
  diagramKind?: MovementDiagramKind;
  /** 1. How to do it — ordered execution steps */
  steps: readonly string[];
  /** 2. Tips — cues on range, tempo, or overlooked details */
  tips?: readonly string[];
  /** 3. Make it easier — simpler variations */
  makeItEasier?: readonly string[];
  /** 4. What it works — primary muscle/joint areas engaged */
  whatItWorks?: readonly string[];
  /** 5. Cautions — safety reminders */
  cautions?: readonly string[];
}

const MOVEMENT_LIBRARY: Record<string, MovementDetailEntry> = {
  // ─── Card 1: Lunch break reset ─────────────────────────────────────────────
  'lbr-guided-breathing': {
    movementId: 'lbr-guided-breathing',
    name: 'Guided breathing',
    videoUrl: '/assets/movements/guided-breathing.mp4',
    steps: [
      'Stand or sit upright with both feet grounded and your jaw relaxed.',
      'Rest your hands lightly over your lower ribs or comfortably on your lap.',
      'Inhale quietly through your nose for about 4 seconds, letting your lower ribs widen.',
      'Exhale smoothly and unhurriedly for about 6 seconds until your shoulders soften down.',
    ],
    tips: [
      'Keep your upper chest soft rather than lifting your shoulders toward your ears.',
      'Let the end of each exhale settle naturally without forcing air out.',
    ],
    makeItEasier: [
      'Use a shorter 3-second inhale and 4-second exhale if a longer count feels strained.',
      'Sit against a chair backrest so your torso stays supported.',
    ],
    whatItWorks: ['Diaphragm', 'Ribcage mobility', 'Upper-chest relaxation'],
    cautions: [
      'Return to your normal breathing pace if you feel lightheaded or dizzy.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'lbr-shoulder-rolls': {
    movementId: 'lbr-shoulder-rolls',
    name: 'Shoulder rolls',
    videoUrl: '/assets/movements/shoulder-rolls.mp4',
    steps: [
      'Stand or sit tall with your arms hanging loosely at your sides.',
      'Lift both shoulders gently forward and up toward your ears.',
      'Roll your shoulder blades smoothly back and down in a full, unhurried circle.',
      'Reverse direction halfway through so both forward and backward circles feel balanced.',
    ],
    tips: [
      'Keep the circles smooth and unhurried rather than rushing the motion.',
      'Let your neck stay tall and still instead of jutting your chin forward.',
    ],
    makeItEasier: [
      'Use smaller, gentler circles if your upper back or shoulders feel stiff.',
      'Perform the rolls seated in a chair with your hands resting lightly on your thighs.',
    ],
    whatItWorks: ['Upper trapezius', 'Shoulder joints', 'Upper back'],
    cautions: [
      'Avoid shrugging forcefully into any pinching sensation around the neck or shoulder joint.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'lbr-easy-walk': {
    movementId: 'lbr-easy-walk',
    name: 'Easy walk',
    imageUrl: movementEasyWalkUrl,
    steps: [
      'Start walking at an unhurried, conversational pace around your room, hallway, or outdoors.',
      'Keep your gaze level ahead and let your arms swing naturally from your shoulders.',
      'Land softly from heel to toe with relaxed knees and steady breathing.',
    ],
    tips: [
      'There is no target speed—stay relaxed enough to hold an easy conversation.',
      'Unclench your hands and let your shoulders drop away from your ears as you walk.',
    ],
    makeItEasier: [
      'Slow your stride or march gently in place if you only have a small indoor space.',
      'Keep a wall or counter nearby if you prefer light balance support.',
    ],
    whatItWorks: ['Calves', 'Hips and glutes', 'Ankles', 'Core stability'],
    cautions: [
      'Clear rugs, cords, or clutter from your path before walking indoors.',
      'Stop if you feel pain, dizziness, or discomfort.',
    ],
  },

  // ─── Card 2: Desk break reset ──────────────────────────────────────────────
  'desk-neck-tilts': {
    movementId: 'desk-neck-tilts',
    name: 'Neck side tilts',
    imageUrl: movementNeckTiltUrl,
    steps: [
      'Stand or sit upright with your chin level and both shoulders relaxed down.',
      'Gently tilt your right ear toward your right shoulder until you feel a light stretch along the left side of your neck.',
      'Hold steadily while breathing calmly, then return your head slowly to center.',
      'Repeat on the opposite side for the second half of the timer.',
    ],
    tips: [
      'Keep your opposite shoulder heavy rather than letting it hike up toward your ear.',
      'Avoid turning your chin upward—keep your nose facing straight ahead.',
    ],
    makeItEasier: [
      'Reduce the tilt angle to a smaller, gentle lean if your neck feels tight.',
      'Sit with your back supported and rest your hands on your lap.',
    ],
    whatItWorks: ['Side neck muscles', 'Upper trapezius'],
    cautions: [
      'Do not pull your head down with your hand or move into sharp pinching.',
      'Stop if you feel pain, tingling, or discomfort.',
    ],
  },

  'desk-shoulder-drops': {
    movementId: 'desk-shoulder-drops',
    name: 'Slow shoulder drops',
    diagramKind: 'shoulder_drops',
    steps: [
      'Sit or stand tall with your arms resting comfortably down by your sides.',
      'Inhale slowly as you lift both shoulders softly upward.',
      'Pause for a brief moment at the top without tensing your jaw.',
      'Exhale fully and let both shoulders melt all the way down.',
    ],
    tips: [
      'Focus on the slow release downward rather than lifting as high as possible.',
      'Notice the extra space between your ears and shoulders at the bottom of each drop.',
    ],
    makeItEasier: [
      'Lift only an inch or two if your upper traps feel sensitive.',
      'Rest your forearms on chair armrests between drops.',
    ],
    whatItWorks: ['Upper trapezius', 'Neck base', 'Shoulder girdle'],
    cautions: [
      'Avoid snapping your shoulders upward or holding your breath.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'desk-wrist-circles': {
    movementId: 'desk-wrist-circles',
    name: 'Wrist & finger circles',
    diagramKind: 'wrist_circles',
    steps: [
      'Hold both forearms comfortably in front of you with elbows soft.',
      'Draw slow, wide circles with both wrists in one direction.',
      'Open your fingers wide on each pass, then relax your palms softly.',
      'Switch circle direction halfway through the timer.',
    ],
    tips: [
      'Move primarily from the wrist joint rather than swinging your whole forearm.',
      'Keep your shoulders dropped while your hands move.',
    ],
    makeItEasier: [
      'Rest your forearms lightly on your desk edge while rotating only your wrists.',
      'Keep circles small if your wrists feel stiff from typing.',
    ],
    whatItWorks: ['Wrist joints', 'Forearms', 'Hands and fingers'],
    cautions: [
      'Stay within a smooth, pain-free circle if your wrists click or feel tender.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'desk-chest-opener': {
    movementId: 'desk-chest-opener',
    name: 'Seated chest opener',
    diagramKind: 'chest_opener',
    steps: [
      'Sit near the front half of your chair with both feet flat on the floor.',
      'Reach your hands behind your back and clasp them lightly, or hold the sides of the backrest.',
      'Draw your shoulder blades gently together and lift your breastbone slightly.',
      'Hold with slow, steady breaths into the front of your chest.',
    ],
    tips: [
      'Keep your lower ribs stacked over your hips instead of overarching your lower back.',
      'Soften your gaze ahead so your neck stays long.',
    ],
    makeItEasier: [
      'Rest your hands on your hips with elbows pointing back instead of clasping behind you.',
      'Use a smaller lift if the front of your shoulders feels tight.',
    ],
    whatItWorks: ['Chest', 'Front shoulders', 'Upper back posture'],
    cautions: [
      'Do not force your hands together behind your back if your shoulders feel pinched.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'desk-seated-twist': {
    movementId: 'desk-seated-twist',
    name: 'Upper-back seated twist',
    imageUrl: movementSeatedTwistUrl,
    steps: [
      'Sit tall on a chair with both feet planted flat and hips facing forward.',
      'Rest your right hand lightly across the outside of your left thigh or knee.',
      'Place your left hand on the seat edge or chair back for gentle guidance.',
      'Inhale to lengthen your spine, then exhale as you rotate your upper back smoothly to the left. Switch sides halfway.',
    ],
    tips: [
      'Lead the rotation from your mid and upper back rather than cranking with your arm.',
      'Keep both knees aligned evenly so your hips stay quiet.',
    ],
    makeItEasier: [
      'Turn only halfway to the side and keep your gaze facing comfortably forward.',
      'Place a folded cushion under your hips if your lower back rounds.',
    ],
    whatItWorks: ['Thoracic spine', 'Obliques', 'Upper back'],
    cautions: [
      'Avoid pulling hard against the chair to deepen the twist.',
      'Stop if you feel sharp back pain or discomfort.',
    ],
  },

  'desk-sit-to-stand': {
    movementId: 'desk-sit-to-stand',
    name: 'Chair sit-to-stand',
    imageUrl: movementChairStandUrl,
    steps: [
      'Sit toward the front edge of a sturdy chair with feet hip-width apart and flat on the floor.',
      'Lean your torso slightly forward over your feet and reach your arms lightly ahead for balance.',
      'Press evenly through both feet to stand all the way up smoothly.',
      'Hinge your hips back and lower onto the seat with steady control.',
    ],
    tips: [
      'Keep your knees tracking in line with your toes as you rise and lower.',
      'Lower back down softly rather than dropping abruptly onto the chair.',
    ],
    makeItEasier: [
      'Place your hands lightly on your thighs or chair armrests to assist standing.',
      'Use a slightly higher seat or add a firm cushion to shorten the range.',
    ],
    whatItWorks: ['Quadriceps', 'Glutes', 'Hips', 'Core'],
    cautions: [
      'Use a stable, non-rolling chair on a flat surface before beginning.',
      'Stop if you feel knee pain, dizziness, or discomfort.',
    ],
  },

  'desk-calf-raises': {
    movementId: 'desk-calf-raises',
    name: 'Desk calf raises',
    diagramKind: 'calf_raises',
    steps: [
      'Stand facing your desk or a wall with feet hip-width apart and fingertips resting lightly for balance.',
      'Press steadily through the balls of your feet to lift both heels off the floor.',
      'Pause briefly at a comfortable height with tall posture.',
      'Lower your heels back down slowly until they touch the ground.',
    ],
    tips: [
      'Keep your weight centered across the balls of your feet rather than rolling onto the outer edges.',
      'Control the lowering phase just as smoothly as the lift.',
    ],
    makeItEasier: [
      'Lift your heels only halfway up if your calves feel tight.',
      'Perform seated heel raises with both feet planted under your desk.',
    ],
    whatItWorks: ['Calves', 'Ankles', 'Foot stability'],
    cautions: [
      'Keep light hand support on a sturdy surface if balance feels unsteady.',
      'Stop if you feel calf cramping, ankle pain, or discomfort.',
    ],
  },

  'desk-hip-circles': {
    movementId: 'desk-hip-circles',
    name: 'Standing hip circles',
    diagramKind: 'hip_circles',
    steps: [
      'Stand with your feet slightly wider than hip-width and knees soft.',
      'Place your hands lightly on your hips.',
      'Glide your hips smoothly forward, out to one side, back, and around in an easy circle.',
      'Switch circle direction halfway through the timer.',
    ],
    tips: [
      'Keep your head and upper chest relatively steady while your pelvis traces the circle.',
      'Stay slow and fluid rather than forcing the outer edges of the circle.',
    ],
    makeItEasier: [
      'Trace smaller, gentle circles with one hand resting on a desk or chair back.',
      'Keep your knees slightly more bent for added comfort.',
    ],
    whatItWorks: ['Hip joints', 'Lower back mobility', 'Pelvic stabilizers'],
    cautions: [
      'Avoid pushing your hips forcefully forward if your lower back feels sensitive.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'desk-eye-breath': {
    movementId: 'desk-eye-breath',
    name: 'Eyes-off-screen breathing',
    diagramKind: 'eye_breath',
    steps: [
      'Look away from your screen toward a window or a distant point across the room.',
      'Let your eyelids soften and unclench your jaw and forehead.',
      'Take slow, unhurried inhales through your nose and longer, steady exhales.',
      'Stay here for several calm breath cycles before returning to work.',
    ],
    tips: [
      'Allow your eyes to blink naturally instead of staring fixedly at one spot.',
      'Drop your hands onto your lap so your arms can rest completely.',
    ],
    makeItEasier: [
      'Gently close your eyes for a few breaths if looking across the room feels bright.',
      'Shorten the exhale to whatever pace feels natural.',
    ],
    whatItWorks: ['Eye relaxation', 'Diaphragm', 'Upper-body ease'],
    cautions: [
      'Return to natural breathing if lengthening your exhale feels uncomfortable.',
      'Stop if you feel lightheaded or uncomfortable.',
    ],
  },

  // ─── Card 3: Gentle home stretch ───────────────────────────────────────────
  'home-ribcage-breath': {
    movementId: 'home-ribcage-breath',
    name: 'Standing ribcage breath',
    videoUrl: '/assets/movements/guided-breathing.mp4',
    steps: [
      'Stand comfortably with feet hip-width apart and knees unlocked.',
      'Rest both palms lightly on the sides of your lower ribs.',
      'Inhale gently through your nose, feeling your ribs expand outward into your hands.',
      'Exhale slowly and feel your ribs settle inward as your shoulders soften.',
    ],
    tips: [
      'Keep your breath quiet and effortless rather than pulling air in forcefully.',
      'Let each exhale run slightly longer than your inhale.',
    ],
    makeItEasier: [
      'Practice seated on a chair or edge of a couch if standing feels tiring.',
      'Use a shorter, natural breath count without holding at the top.',
    ],
    whatItWorks: ['Diaphragm', 'Lower ribcage mobility', 'Core awareness'],
    cautions: [
      'Return to normal breathing if you feel dizzy or lightheaded.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  'home-cat-cow': {
    movementId: 'home-cat-cow',
    name: 'Cat-cow spine wave',
    imageUrl: movementCatCowUrl,
    steps: [
      'Come onto hands and knees with wrists under shoulders and knees under hips.',
      'On an inhale, softly lower your belly and lift your chest and gaze slightly forward.',
      'On an exhale, round your back gently upward while letting your head hang heavy.',
      'Flow smoothly between both shapes in sync with your breath.',
    ],
    tips: [
      'Move one section of your spine at a time rather than rushing the transition.',
      'Keep a tiny softness in your elbows so you do not lock your arms.',
    ],
    makeItEasier: [
      'Do seated cat-cow with hands on your thighs if kneeling is uncomfortable.',
      'Place a folded towel under your knees or fists on the mat to ease wrist pressure.',
    ],
    whatItWorks: ['Spine mobility', 'Upper and lower back', 'Core'],
    cautions: [
      'Keep the arch gentle—do not force your lower back or neck to hyperextend.',
      'Stop if you feel wrist, knee, or back pain.',
    ],
  },

  'home-thread-needle': {
    movementId: 'home-thread-needle',
    name: 'Thread the needle',
    diagramKind: 'thread_needle',
    steps: [
      'Start comfortably on hands and knees with a neutral back.',
      'Slide your right arm palm-up along the floor underneath your chest toward the left.',
      'Lower your right shoulder and side of your head gently toward the mat or a pillow.',
      'Breathe slowly into your upper back, then switch sides halfway through.',
    ],
    tips: [
      'Keep your hips stacked over your knees so the twist stays centered in your upper back.',
      'Use your supporting hand lightly on the floor to control how far you rotate.',
    ],
    makeItEasier: [
      'Place a folded blanket or pillow under your shoulder and head so you do not have to reach the floor.',
      'Keep your arm partway through for a lighter stretch.',
    ],
    whatItWorks: ['Upper back', 'Rear shoulders', 'Thoracic spine'],
    cautions: [
      'Do not press heavy weight into your neck—keep support through your shoulder and opposite hand.',
      'Stop if you feel pinching or discomfort.',
    ],
  },

  'home-low-lunge': {
    movementId: 'home-low-lunge',
    name: 'Low lunge hip opener',
    imageUrl: movementLowLungeUrl,
    steps: [
      'Start kneeling on a mat or folded towel and step one foot forward so your front knee stacks over your ankle.',
      'Rest both hands lightly on your front thigh and keep your chest upright.',
      'Gently shift your hips forward until you feel a comfortable stretch along the front of your back hip.',
      'Hold steadily with calm breaths, then switch legs halfway through.',
    ],
    tips: [
      'Keep your front foot flat and your back hip facing forward rather than twisting open.',
      'Tuck your tailbone very slightly to keep the stretch in your hip flexor instead of your lower back.',
    ],
    makeItEasier: [
      'Pad your back knee with a folded blanket or cushion for comfort.',
      'Stand in a shorter split stance holding a wall or chair if kneeling is uncomfortable.',
    ],
    whatItWorks: ['Hip flexors', 'Front thigh', 'Glutes and balance'],
    cautions: [
      'Avoid letting your lower back sag deeply as your hips move forward.',
      'Stop if you feel knee pain or discomfort.',
    ],
  },

  'home-half-split': {
    movementId: 'home-half-split',
    name: 'Half-split hamstring stretch',
    diagramKind: 'half_split',
    steps: [
      'From a low kneeling lunge, shift your hips gently back over your rear knee.',
      'Extend your front leg forward with a soft bend in the knee and flex your front toes slightly upward.',
      'Keep your spine long as you hinge slightly forward, resting fingertips on the mat, blocks, or your thigh.',
      'Hold steadily and switch legs halfway through.',
    ],
    tips: [
      'A slight bend in the front knee keeps the stretch smooth and avoids pulling behind the knee.',
      'Think of lengthening your chest forward rather than rounding your shoulders down.',
    ],
    makeItEasier: [
      'Rest your hands on a chair seat or pillows on either side of your leg.',
      'Try a seated hamstring stretch on a chair with one heel resting on the floor.',
    ],
    whatItWorks: ['Hamstrings', 'Calves', 'Lower back ease'],
    cautions: [
      'Do not lock your front knee or bounce into the stretch.',
      'Stop if you feel sharp pulling behind the knee or discomfort.',
    ],
  },

  'home-butterfly-fold': {
    movementId: 'home-butterfly-fold',
    name: 'Seated butterfly fold',
    diagramKind: 'butterfly_fold',
    steps: [
      'Sit comfortably on the floor or a cushion and bring the soles of your feet together.',
      'Let your knees fall outward naturally and rest your hands lightly on your ankles or shins.',
      'Sit tall first, then lean slightly forward with relaxed shoulders.',
      'Hold gently and breathe slowly into your hips.',
    ],
    tips: [
      'Move your feet a little farther from your hips if your inner thighs or knees feel tight.',
      'Let gravity do the work—there is no need to press your knees down with your elbows.',
    ],
    makeItEasier: [
      'Sit on a folded blanket or pillow so your pelvis tilts forward comfortably.',
      'Place cushions under each outer knee for gentle support.',
    ],
    whatItWorks: ['Inner thighs', 'Hips', 'Lower back'],
    cautions: [
      'Keep your knees supported and never force them toward the floor.',
      'Stop if you feel knee, groin, or lower-back pain.',
    ],
  },

  'home-side-stretch': {
    movementId: 'home-side-stretch',
    name: 'Seated side stretch',
    diagramKind: 'side_stretch',
    steps: [
      'Sit comfortably cross-legged on the floor or upright in a chair with a tall spine.',
      'Rest your left hand lightly on the mat or seat beside you for support.',
      'Reach your right arm gently overhead and lean softly to the left.',
      'Breathe into your open side ribs, then switch sides halfway through.',
    ],
    tips: [
      'Keep both sitting bones grounded instead of lifting your hip off the floor.',
      'Keep your top shoulder relaxed away from your ear.',
    ],
    makeItEasier: [
      'Place your top hand behind your head or on your waist if reaching overhead feels tight.',
      'Perform the lean seated on a chair with both feet flat.',
    ],
    whatItWorks: ['Side torso', 'Ribcage', 'Shoulders and lats'],
    cautions: [
      'Avoid collapsing forward—stay comfortably open toward the front.',
      'Stop if you feel shoulder pinching or discomfort.',
    ],
  },

  'home-figure-four': {
    movementId: 'home-figure-four',
    name: 'Supine figure-four stretch',
    diagramKind: 'figure_four',
    steps: [
      'Lie comfortably on your back with both knees bent and feet flat on the floor.',
      'Cross your right ankle gently over your left thigh just above the knee.',
      'Stay here, or softly lift your left foot off the floor and hold behind your left thigh.',
      'Relax your head and shoulders onto the mat, then switch sides halfway through.',
    ],
    tips: [
      'Keep your crossed foot lightly flexed to help keep the knee comfortable.',
      'Keep your head and upper back resting flat rather than curling up to reach.',
    ],
    makeItEasier: [
      'Keep your bottom foot planted on the floor or resting against a wall instead of lifting it.',
      'Perform a seated figure-four stretch upright in a chair.',
    ],
    whatItWorks: ['Outer hips', 'Glutes', 'Lower back ease'],
    cautions: [
      'Keep pressure off the knee joint itself—feel the stretch in your outer hip.',
      'Stop if you feel knee pain or discomfort.',
    ],
  },

  'home-childs-pose': {
    movementId: 'home-childs-pose',
    name: 'Child’s pose unwind',
    diagramKind: 'childs_pose',
    steps: [
      'Start on hands and knees, bring your big toes softly together, and widen your knees comfortably.',
      'Sink your hips back toward your heels as far as feels easy.',
      'Reach your arms lightly forward or rest your forearms stacked under your forehead.',
      'Let your belly and shoulders soften with slow, steady exhales.',
    ],
    tips: [
      'Widen your knees slightly more to create easy space for your torso and breath.',
      'Let your elbows rest heavy on the floor so your shoulders can fully release.',
    ],
    makeItEasier: [
      'Place a pillow or folded blanket between your thighs and calves, or under your forehead.',
      'Try a seated forward lean with forearms resting on your thighs if kneeling feels strained.',
    ],
    whatItWorks: ['Lower back', 'Hips', 'Shoulders and upper back'],
    cautions: [
      'Avoid compressing deeply into your knees if they feel sensitive—use cushions for support.',
      'Stop if you feel pain or discomfort.',
    ],
  },

  // ─── Additional Pool Plans ─────────────────────────────────────────────────
  'walk-ankle-circles': {
    movementId: 'walk-ankle-circles',
    name: 'Ankle & hip warm-up',
    diagramKind: 'ankle_warmup',
    steps: [
      'Stand lightly holding a wall or chair back for balance.',
      'Lift one foot just off the ground and draw slow circles with your ankle in both directions.',
      'Switch feet, then place both feet down and take a few easy standing hip circles.',
    ],
    tips: ['Keep circles smooth and unhurried to wake up stiff joints before walking.'],
    makeItEasier: ['Perform the ankle circles seated on a chair before standing up.'],
    whatItWorks: ['Ankles', 'Calves', 'Hip joints'],
    cautions: ['Use steady hand support while balancing on one foot. Stop if you feel pain or discomfort.'],
  },

  'walk-stroll': {
    movementId: 'walk-stroll',
    name: 'Unhurried outdoor walk',
    imageUrl: movementEasyWalkUrl,
    steps: [
      'Head outside at an easy, conversational pace with relaxed shoulders.',
      'Let your arms swing comfortably and look ahead toward the horizon.',
      'Keep a smooth, natural heel-to-toe stride without rushing.',
    ],
    tips: ['Match your pace to comfortable nasal or easy conversational breathing.'],
    makeItEasier: ['Choose a short flat loop close to home and pause whenever you like.'],
    whatItWorks: ['Legs and calves', 'Hips', 'Core stability'],
    cautions: ['Watch uneven pavement and stay aware of your surroundings. Stop if you feel pain or dizziness.'],
  },

  'walk-hamstring-release': {
    movementId: 'walk-hamstring-release',
    name: 'Standing calf & hamstring stretch',
    diagramKind: 'calf_hamstring',
    steps: [
      'Step one foot lightly forward with your heel on the ground and toes lifted.',
      'Keep a small bend in your back knee and rest your hands on your bent thigh.',
      'Hinge slightly forward with a long back until you feel a mild stretch along the back of the front leg, then switch sides.',
    ],
    tips: ['Keep your hands on your bent thigh rather than pressing on your straightened knee.'],
    makeItEasier: ['Hold a wall or bench for balance and keep the forward lean very small.'],
    whatItWorks: ['Hamstrings', 'Calves'],
    cautions: ['Do not lock the front knee or bounce. Stop if you feel pain or discomfort.'],
  },

  'str-neck-tilt': {
    movementId: 'str-neck-tilt',
    name: 'Gentle neck side tilts',
    imageUrl: movementNeckTiltUrl,
    steps: [
      'Stand or sit tall with relaxed shoulders.',
      'Drop one ear softly toward your shoulder and breathe calmly for 30 seconds.',
      'Return slowly through center and repeat on the other side.',
    ],
    tips: ['Keep your chin level and avoid hiking the opposite shoulder.'],
    makeItEasier: ['Use a smaller angle or stay seated with back support.'],
    whatItWorks: ['Side neck muscles', 'Upper trapezius'],
    cautions: ['Never pull your head with your hand. Stop if you feel pain or tingling.'],
  },

  'str-chest-opener': {
    movementId: 'str-chest-opener',
    name: 'Standing chest opener',
    diagramKind: 'chest_opener',
    steps: [
      'Stand tall with feet hip-width apart and soft knees.',
      'Clasp your hands softly behind your back or place them on your hips.',
      'Draw your shoulder blades gently together and breathe steadily into your chest.',
    ],
    tips: ['Keep your lower ribs relaxed rather than arching your lower back.'],
    makeItEasier: ['Place hands on your hips with elbows pointing back instead of clasping.'],
    whatItWorks: ['Chest', 'Front shoulders', 'Upper back'],
    cautions: ['Avoid forcing your hands together. Stop if you feel pain or discomfort.'],
  },

  'str-forward-fold': {
    movementId: 'str-forward-fold',
    name: 'Soft knee forward fold',
    diagramKind: 'forward_fold',
    steps: [
      'Stand with feet hip-width apart and bend your knees generously.',
      'Hinge gently forward from your hips and let your head and arms hang loose.',
      'Breathe slowly into your back, then roll up gradually with bent knees.',
    ],
    tips: ['Rest your belly softly toward your bent thighs to keep your lower back comfortable.'],
    makeItEasier: ['Rest your forearms on your thighs or hands on a sturdy chair seat.'],
    whatItWorks: ['Hamstrings', 'Lower back', 'Upper back release'],
    cautions: ['Rise slowly to avoid feeling lightheaded. Stop if you feel pain or discomfort.'],
  },

  'cyc-warmup': {
    movementId: 'cyc-warmup',
    name: 'Ankle & knee warm-up',
    diagramKind: 'ankle_warmup',
    steps: [
      'Stand beside your bike with one hand on the handlebars for balance.',
      'Circle each ankle smoothly in both directions, then take a few small, easy knee bends.',
    ],
    tips: ['Keep movements light and smooth before clipping in or pedaling.'],
    makeItEasier: ['Sit on a bench to roll your ankles first.'],
    whatItWorks: ['Ankles', 'Knees', 'Hips'],
    cautions: ['Keep movements shallow and comfortable. Stop if you feel pain or discomfort.'],
  },

  'cyc-spin': {
    movementId: 'cyc-spin',
    name: 'Relaxed flat spin',
    diagramKind: 'cycling_spin',
    steps: [
      'Select a light, comfortable gear on a flat route.',
      'Pedal with a smooth, steady cadence and relaxed grip on the bars.',
      'Keep your shoulders dropped and breathing easy throughout.',
    ],
    tips: ['Avoid gripping the handlebars tightly or mashing heavy gears.'],
    makeItEasier: ['Drop down one gear and shorten the loop if legs feel heavy.'],
    whatItWorks: ['Quadriceps', 'Calves', 'Hips', 'Cardiovascular endurance'],
    cautions: ['Stay alert to traffic and road surfaces. Stop if you feel pain or dizziness.'],
  },

  'cyc-quad-stretch': {
    movementId: 'cyc-quad-stretch',
    name: 'Standing quad stretch',
    diagramKind: 'quad_stretch',
    steps: [
      'Stand tall with one hand resting steadily on your saddle, wall, or chair.',
      'Bend one knee to bring your heel softly toward your glute and hold your foot or pant cuff.',
      'Keep both knees close together, hold gently, and switch legs.',
    ],
    tips: ['Keep your torso upright rather than leaning forward or arching your lower back.'],
    makeItEasier: ['Rest the top of your back foot on a low step or chair behind you instead of holding it.'],
    whatItWorks: ['Quadriceps', 'Front hips'],
    cautions: ['Do not yank your heel sharply into your glute. Stop if you feel knee pain or discomfort.'],
  },

  'strh-march': {
    movementId: 'strh-march',
    name: 'Light warm-up march',
    diagramKind: 'march_warmup',
    steps: [
      'Stand tall with feet hip-width apart.',
      'Lift one knee comfortably in place while swinging the opposite arm softly.',
      'Continue alternating at a relaxed rhythm to warm up your body.',
    ],
    tips: ['Land lightly on the front and midfoot to keep impact minimal.'],
    makeItEasier: ['Keep knees low or hold the back of a sturdy chair for balance.'],
    whatItWorks: ['Hip flexors', 'Calves', 'Core'],
    cautions: ['Clear floor space around you. Stop if you feel pain or discomfort.'],
  },

  'strh-circuit': {
    movementId: 'strh-circuit',
    name: 'Squats & wall push-ups',
    imageUrl: movementChairStandUrl,
    steps: [
      'Perform a set of slow bodyweight squats, hinging hips back and standing smoothly.',
      'Stand facing a wall with hands at chest height and perform controlled wall push-ups.',
      'Alternate comfortably with unhurried rests between sets.',
    ],
    tips: ['Move steadily with smooth exhales on the effort phase of each rep.'],
    makeItEasier: ['Use a chair for sit-to-stands and step closer to the wall for lighter push-ups.'],
    whatItWorks: ['Quadriceps', 'Glutes', 'Chest', 'Shoulders and triceps'],
    cautions: ['Keep wrists and knees aligned comfortably. Stop if you feel pain or discomfort.'],
  },

  'strh-cooldown': {
    movementId: 'strh-cooldown',
    name: 'Glute bridge & stretch',
    diagramKind: 'glute_bridge',
    steps: [
      'Lie on your back with knees bent and feet flat hip-width apart.',
      'Press evenly through your feet to lift your hips smoothly into a gentle bridge, then lower slowly.',
      'Finish by hugging one or both knees lightly toward your chest for a calm stretch.',
    ],
    tips: ['Keep your neck relaxed on the floor and avoid pushing your hips overly high.'],
    makeItEasier: ['Keep the hip lift low and rest briefly between each repetition.'],
    whatItWorks: ['Glutes', 'Hamstrings', 'Lower back'],
    cautions: ['Avoid arching sharply into your lower back. Stop if you feel pain or discomfort.'],
  },

  'gym-warmup': {
    movementId: 'gym-warmup',
    name: 'Treadmill or bike warm-up',
    imageUrl: movementEasyWalkUrl,
    steps: [
      'Start on a treadmill or stationary bike at a light, conversational pace.',
      'Keep your shoulders relaxed and gradually let your legs warm up for 5 easy minutes.',
    ],
    tips: ['Stay relaxed—this warm-up is simply to loosen joints before light lifting.'],
    makeItEasier: ['Keep speed and resistance at the lowest comfortable setting.'],
    whatItWorks: ['Legs', 'Hips', 'Cardiovascular warm-up'],
    cautions: ['Adjust seat height or safety clip before starting. Stop if you feel dizziness or discomfort.'],
  },

  'gym-machines': {
    movementId: 'gym-machines',
    name: 'Light push-pull-legs circuit',
    diagramKind: 'squat_pushup',
    steps: [
      'Set light, comfortable weights on seated row, chest press, and leg press machines.',
      'Complete two unhurried sets per movement with controlled tempo and full rests.',
    ],
    tips: ['Finish each set feeling like you have a couple of comfortable reps in reserve.'],
    makeItEasier: ['Start with a single light set per station and lighter pin settings.'],
    whatItWorks: ['Upper back', 'Chest and arms', 'Quadriceps and glutes'],
    cautions: ['Check seat height and pin placement before each set. Stop if you feel pain or discomfort.'],
  },

  'gym-cooldown': {
    movementId: 'gym-cooldown',
    name: 'Full-body cool-down stretch',
    imageUrl: movementLowLungeUrl,
    steps: [
      'Take a gentle chest opener to release your shoulders and upper back.',
      'Follow with an easy hip and leg stretch on each side while slowing your breath.',
    ],
    tips: ['Let your breath settle naturally rather than pushing deep into any stretch.'],
    makeItEasier: ['Use a bench or wall for balance throughout each stretch.'],
    whatItWorks: ['Shoulders', 'Back', 'Hips and legs'],
    cautions: ['Keep all stretches mild and steady. Stop if you feel pain or discomfort.'],
  },

  'br-posture': {
    movementId: 'br-posture',
    name: 'Shoulder drop & posture check',
    diagramKind: 'shoulder_drops',
    steps: [
      'Sit comfortably with both feet planted flat on the floor.',
      'Unclench your jaw, let your shoulders drop away from your ears, and rest your hands on your lap.',
      'Take a few quiet breaths noticing your weight supported by the chair.',
    ],
    tips: ['Soften your posture gently rather than holding yourself rigidly upright.'],
    makeItEasier: ['Lean softly into the chair backrest for full support.'],
    whatItWorks: ['Upper-body relaxation', 'Neck and shoulders'],
    cautions: ['Stop if you feel pain or discomfort.'],
  },

  'br-exhale': {
    movementId: 'br-exhale',
    name: 'Slow 4-6 exhale breathing',
    videoUrl: '/assets/movements/guided-breathing.mp4',
    steps: [
      'Sit comfortably with hands resting on your ribs or lap.',
      'Inhale gently through your nose for 4 calm counts.',
      'Exhale smoothly for 6 unhurried counts, letting your shoulders soften.',
    ],
    tips: ['Keep the breath soft and quiet with no strain at the end of the exhale.'],
    makeItEasier: ['Try a gentler 3-in, 4-out rhythm if 4-6 feels too long.'],
    whatItWorks: ['Diaphragm', 'Ribcage mobility'],
    cautions: ['Return to natural breathing if you feel lightheaded. Stop if you feel discomfort.'],
  },

  'tmw-warmup': {
    movementId: 'tmw-warmup',
    name: 'Gentle ankle warm-up',
    diagramKind: 'ankle_warmup',
    steps: [
      'Stand lightly holding a wall or rail for balance.',
      'Roll each ankle gently in both directions and lift onto your toes a few times.',
    ],
    tips: ['Keep movements unhurried to ease morning stiffness.'],
    makeItEasier: ['Perform ankle circles seated on the edge of a chair.'],
    whatItWorks: ['Ankles', 'Calves'],
    cautions: ['Hold a steady surface for balance. Stop if you feel pain or discomfort.'],
  },

  'tmw-walk': {
    movementId: 'tmw-walk',
    name: 'Easy morning stroll',
    imageUrl: movementEasyWalkUrl,
    steps: [
      'Step outside at an easy, relaxed morning pace.',
      'Let your shoulders drop and swing your arms naturally as you walk.',
    ],
    tips: ['Enjoy natural light and keep your pace relaxed enough to chat easily.'],
    makeItEasier: ['Keep your route flat and close to home.'],
    whatItWorks: ['Legs', 'Hips', 'Ankles'],
    cautions: ['Wear supportive shoes and watch uneven sidewalks. Stop if you feel pain or discomfort.'],
  },

  'tmw-stretch': {
    movementId: 'tmw-stretch',
    name: 'Post-walk calf stretch',
    diagramKind: 'calf_hamstring',
    steps: [
      'Stand facing a wall with hands resting lightly at chest height.',
      'Step one foot back with the heel pressing gently toward the floor and front knee softly bent.',
      'Hold comfortably for one relaxed minute, then switch sides.',
    ],
    tips: ['Keep your back foot pointing straight ahead rather than turned out.'],
    makeItEasier: ['Shorten your stance for a lighter stretch along the calf.'],
    whatItWorks: ['Calves', 'Achilles and ankles'],
    cautions: ['Keep the stretch mild and steady. Stop if you feel pain or discomfort.'],
  },

  'box-breathing-4444': {
    movementId: 'box-breathing-4444',
    name: 'Box breathing',
    videoUrl: '/assets/movements/guided-breathing.mp4',
    steps: [
      'Sit comfortably with your back supported and both feet resting flat on the floor.',
      'Inhale gently through your nose for 4 counts, letting your belly soften.',
      'Pause comfortably for a brief beat, then exhale steadily for 4 to 6 counts.',
    ],
    tips: ['Keep the breath smooth and quiet without gripping your chest or jaw.'],
    makeItEasier: ['Skip any breath hold and breathe at an easy 3-in, 4-out rhythm.'],
    whatItWorks: ['Diaphragm', 'Calm nervous system reset'],
    cautions: ['Return to natural breathing if you feel lightheaded. Stop if you feel discomfort.'],
  },

  'soft-jaw-eye-rest': {
    movementId: 'soft-jaw-eye-rest',
    name: 'Soft jaw & eye rest',
    diagramKind: 'eye_breath',
    steps: [
      'Rest your hands comfortably on your lap and let your eyelids soften or look away from screens.',
      'Unclench your back teeth slightly so your tongue rests lightly on the floor of your mouth.',
      'Take slow, effortless breaths while letting your forehead and brow relax.',
    ],
    tips: ['There is nothing to stretch—just allow facial tension to melt away.'],
    makeItEasier: ['Keep your eyes softly open with an unfocused downward gaze if preferred.'],
    whatItWorks: ['Jaw release', 'Visual rest', 'Relaxed breathing'],
    cautions: ['Return to natural posture anytime you feel uncomfortable.'],
  },

  'gentle-belly-breathing': {
    movementId: 'gentle-belly-breathing',
    name: 'Gentle belly breathing',
    videoUrl: '/assets/movements/guided-breathing.mp4',
    steps: [
      'Rest one hand lightly over your abdomen while seated or lying down.',
      'Inhale slowly so your hand rises gently outward without lifting your upper chest.',
      'Exhale smoothly until your hand settles back down effortlessly.',
    ],
    tips: ['Let the exhale be unhurried and quiet rather than pushing all air out.'],
    makeItEasier: ['Lean back against a chair or pillow for complete torso support.'],
    whatItWorks: ['Diaphragm', 'Lower-rib expansion'],
    cautions: ['Return to your normal breathing pace if you feel lightheaded.'],
  },

  'seated-taichi-cloud': {
    movementId: 'seated-taichi-cloud',
    name: 'Seated cloud hands',
    imageUrl: movementSeatedTwistUrl,
    steps: [
      'Sit tall near the middle of your chair with feet flat and shoulders relaxed.',
      'Float both hands slowly in front of your chest as if tracing wide, soft clouds.',
      'Let your torso turn gently from side to side as your hands glide in unhurried arcs.',
    ],
    tips: ['Move as slowly as feels soothing, keeping elbows heavy and soft.'],
    makeItEasier: ['Keep the arm arcs smaller and stay closer to lap height if shoulders feel tired.'],
    whatItWorks: ['Upper torso flow', 'Breathing coordination', 'Gentle shoulder mobility'],
    cautions: ['Stay within an easy, pain-free range. Stop if you feel discomfort.'],
  },
};

function inferFallbackDiagram(step: PlanActivityStep): MovementDiagramKind {
  const kind = inferActivityStepIconKind(step);
  switch (kind) {
    case 'shoulders':
      return 'shoulder_drops';
    case 'breath':
      return 'eye_breath';
    case 'cycle':
      return 'cycling_spin';
    case 'strength':
      return 'squat_pushup';
    case 'yoga':
      return 'side_stretch';
    default:
      return 'chest_opener';
  }
}

export function getMovementDetailForStep(step: PlanActivityStep): MovementDetailEntry {
  const movementId = resolveStepMovementId(step);
  const direct = MOVEMENT_LIBRARY[movementId] ?? MOVEMENT_LIBRARY[step.id];
  if (direct) {
    return {
      ...direct,
      movementId,
      name: step.name || direct.name,
    };
  }

  // Fallback for any dynamically generated step: keep copy strictly aligned to the step
  return {
    movementId,
    name: step.name,
    diagramKind: inferFallbackDiagram(step),
    steps: [
      step.instruction,
      'Move at a steady, comfortable pace while keeping your breathing smooth.',
      'Pause whenever you need and stay within a relaxed range of motion.',
    ],
    tips: ['Focus on smooth, controlled movement rather than speed or depth.'],
    makeItEasier: ['Reduce your range of motion or use a wall or chair for light support.'],
    cautions: ['Stop if you feel pain or discomfort.'],
  };
}

// Guards and positions: plain draft notes for the site's node pages and position map.
// No coach has reviewed these yet; technique links are computed from the technique sheets.
export const NODE_KINDS = ["position", "guard"] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export interface NodeGoal {
  role: string;
  text: string;
}

export interface NodeRecord {
  slug: string;
  kind: NodeKind;
  name: string;
  summary: string;
  gi: "gi" | "nogi" | "both";
  goals: [NodeGoal, NodeGoal];
  keyPoints: string[];
  related: string[];
  /** Extra technique sheets to read alongside this node (starting-position links are computed). */
  relatedTechniques: string[];
}

export const NODES: NodeRecord[] = [
  // ---------------------------------------------------------------- positions
  {
    slug: "standing",
    kind: "position",
    name: "Standing",
    summary: "Both partners on their feet, deciding whether to wrestle for a takedown or pull guard safely.",
    gi: "both",
    goals: [
      { role: "You", text: "Win grips and posture, off-balance your partner and land on top — or pull guard without getting lifted or dropped." },
      { role: "Partner", text: "Do the same to you: break your posture, defend the shot and come out on top." },
    ],
    keyPoints: [
      "Staggered stance, knees soft, head above hips and hands ready to fight grips.",
      "Close distance with your feet, not by reaching with your arms.",
      "Change level with your hips, keeping your back straight and head up.",
      "If you pull guard, sit down close to your partner; never jump into their arms.",
    ],
    related: ["closed-guard", "seated-guard", "butterfly-guard", "half-guard"],
    relatedTechniques: ["sprawl", "safe-guard-pull", "double-leg-takedown"],
  },
  {
    slug: "side-control",
    kind: "position",
    name: "Side control",
    summary: "Top player chest-to-chest across the bottom player at an angle, pinning the shoulders and hips.",
    gi: "both",
    goals: [
      { role: "Top", text: "Pin the shoulders and hips, win the underhook or crossface, and isolate an arm or neck while advancing to mount, knee on belly or the back." },
      { role: "Bottom", text: "Frame to create space, hip-escape toward a safe angle, and recover half guard or closed guard — or wrestle up." },
    ],
    keyPoints: [
      "Top: keep your chest heavy, hips low and head over your base; control the near hip.",
      "Bottom: keep your elbows bent and tight to your ribs; never push straight out.",
      "Bottom: get onto your side before you hip-escape — staying flat lets the top player settle.",
      "Both: the underhook is the main battle; whoever wins it usually controls the position.",
    ],
    related: ["mount", "knee-on-belly", "north-south", "half-guard", "turtle", "crucifix"],
    relatedTechniques: ["armbar-from-side-control", "arm-triangle-choke", "side-control-escape"],
  },
  {
    slug: "mount",
    kind: "position",
    name: "Mount",
    summary: "Top player sits astride the bottom player's torso, the strongest pin in the positional hierarchy.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep a wide balanced base, stay high on the chest, isolate an arm or neck and finish — or take the back when they turn away." },
      { role: "Bottom", text: "Protect your neck and arms, bridge and hip-escape to recover half guard, or roll your partner over when they base too far forward." },
    ],
    keyPoints: [
      "Top: knees wide and feet planted; keep your head over your hips and your weight on their chest, not on the mat.",
      "Top: trap a limb before attacking so they cannot roll or swap their base.",
      "Bottom: elbows and chin tight; bridge to one side and slide your knee in, not straight up.",
      "Bottom: attack the foot or arm when the top player posts a hand or grapevines too far.",
    ],
    related: ["side-control", "back-control", "knee-on-belly", "half-guard", "closed-guard"],
    relatedTechniques: ["armbar-from-mount", "cross-collar-choke", "bridge-and-roll-escape", "elbow-knee-escape"],
  },
  {
    slug: "back-control",
    kind: "position",
    name: "Back control",
    summary: "You sit behind your partner with both hooks inside their thighs and a seatbelt grip around their chest.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep your chest glued to their back, keep both hooks in, protect the seatbelt and work the rear naked choke or other chokes." },
      { role: "Bottom", text: "Defend the neck first, clear the hooks one at a time, slide your shoulders to the mat on the choking-arm side and turn in to recover guard." },
    ],
    keyPoints: [
      "Top: follow their hip movement with your chest; do not let space open between you.",
      "Top: the choking arm comes after the seatbelt and hooks are secure.",
      "Bottom: chin down, both hands on the choking wrist, protect the neck before fighting the legs.",
      "Bottom: escape to the side of the choking arm; turning the other way gives them more leverage.",
    ],
    related: ["mount", "side-control", "turtle", "closed-guard", "half-guard"],
    relatedTechniques: ["rear-naked-choke", "bow-and-arrow-choke", "back-escape"],
  },
  {
    slug: "knee-on-belly",
    kind: "position",
    name: "Knee on belly",
    summary: "Top player drives one knee across the bottom player's abdomen while the other foot posts for balance.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep balance on one knee, crossface and pin the near hip, attack the arms and neck, or switch to mount or side control." },
      { role: "Bottom", text: "Turn onto your side, frame the knee and hip, hip-escape to create space and slide your knee inside to recover guard." },
    ],
    keyPoints: [
      "Top: keep your hips low over the knee and your posted foot wide; never lean past your base.",
      "Top: use the crossface and ask the question — when they push the knee, take the armbar.",
      "Bottom: frame the hip as well as the knee and hip-escape away from the knee before pushing.",
      "Bottom: keep your elbows bent; straight arms invite armbars.",
    ],
    related: ["side-control", "mount", "north-south", "half-guard"],
    relatedTechniques: ["knee-on-belly-escape", "armbar-from-side-control", "arm-triangle-choke"],
  },
  {
    slug: "north-south",
    kind: "position",
    name: "North-south",
    summary: "Top player lies chest-to-chest over the bottom player's head and shoulders, facing opposite directions.",
    gi: "both",
    goals: [
      { role: "Top", text: "Pin the shoulders, control the head and hips, attack chokes and arm locks, or circle back to side control or mount." },
      { role: "Bottom", text: "Frame the shoulders and hips, hip-escape to create an angle and recover side control, half guard or closed guard." },
    ],
    keyPoints: [
      "Top: keep your chest heavy over their shoulders and your head low; switch your hips to follow their escape.",
      "Top: control the far hip so they cannot turn into you.",
      "Bottom: turn onto your side and bring your knees inside — do not stay flat underneath.",
      "Bottom: protect your neck when your partner wraps an arm under your head.",
    ],
    related: ["side-control", "knee-on-belly", "mount", "back-control"],
    relatedTechniques: ["north-south-choke", "side-control-escape", "armbar-from-side-control"],
  },
  {
    slug: "turtle",
    kind: "position",
    name: "Turtle",
    summary: "A defensive curled position on hands and knees, facing away from your partner with your neck exposed.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep your chest on their back, break their base or circle behind them, and attack the back, front headlock or chokes." },
      { role: "Bottom", text: "Protect your neck, build a base with your hands, then sit back to open guard or stand up before they can take the back." },
    ],
    keyPoints: [
      "Bottom: chin tucked, elbows tight, hands under your shoulders — not covering your head.",
      "Bottom: choose early whether to sit back or stand, and commit rather than freezing halfway.",
      "Top: do not chase the neck from the side; get chest-to-back or head-to-head before you attack.",
      "Top: sprawl heavy when they try to stand so their hips stay low.",
    ],
    related: ["back-control", "side-control", "standing", "seated-guard"],
    relatedTechniques: ["turtle-escape", "anaconda-choke", "clock-choke", "peruvian-necktie"],
  },
  {
    slug: "crucifix",
    kind: "position",
    name: "Crucifix",
    summary: "Top player controls one arm and one leg on the same side, leaving the bottom player's neck and far arm exposed.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep the trapped arm and leg pinned, keep your weight balanced and attack the neck or the free arm." },
      { role: "Bottom", text: "Protect the trapped arm, turn your hips to free the leg and never let your partner settle their weight over your chest." },
    ],
    keyPoints: [
      "Top: keep the trapped arm tight to your body and your leg over theirs so they cannot turn in.",
      "Top: attack slowly and keep your own base wide; the position is a control, not a race.",
      "Bottom: free the leg first; once your leg is free you can turn toward your partner and recover guard.",
      "Bottom: tap early if the trapped arm is extended or the neck is locked.",
    ],
    related: ["back-control", "mount", "side-control", "turtle"],
    relatedTechniques: ["bow-and-arrow-choke", "rear-naked-choke", "back-escape"],
  },
  {
    slug: "headquarters",
    kind: "position",
    name: "Headquarters",
    summary: "A passing hub: top player is on their feet or a low base with one leg between the bottom player's legs, controlling the hips.",
    gi: "both",
    goals: [
      { role: "Top", text: "Keep your partner's hips pinned, control the knees, and choose a pass — knee cut, over-under, leg drag or long step." },
      { role: "Bottom", text: "Keep the inside space, disrupt their grips and recover an open guard such as De La Riva, butterfly or seated guard." },
    ],
    keyPoints: [
      "Top: keep your hips low and your head over your base while you split their legs.",
      "Top: control both knees before you commit to one side so they cannot recover guard.",
      "Bottom: keep your knees between you and your partner and pummel your feet back inside.",
      "Bottom: do not stay flat — angle your hips and keep moving.",
    ],
    related: ["side-control", "half-guard", "seated-guard", "de-la-riva-guard", "knee-shield-guard"],
    relatedTechniques: ["knee-cut-pass", "over-under-pass", "leg-drag-pass", "long-step-pass"],
  },

  // ---------------------------------------------------------------- guards
  {
    slug: "closed-guard",
    kind: "guard",
    name: "Closed guard",
    summary: "Bottom player wraps both legs around the top player's waist, ankles crossed, chest to chest.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Break your partner's posture, keep them close, and attack submissions, sweeps and back takes off the same grips." },
      { role: "Top", text: "Posture up, keep your elbows inside, open the guard and pass with your hips low." },
    ],
    keyPoints: [
      "Bottom: keep your chest and hips active, not flat; pull your partner's head toward your chest.",
      "Bottom: attack sweeps and submissions together so defending one opens the other.",
      "Top: protect your posture and keep your hands on their hips or chest, not on the mat.",
      "Top: open the guard by standing with good base or by pinning a leg, not by leaning back.",
    ],
    related: ["mount", "side-control", "half-guard", "butterfly-guard", "seated-guard", "standing"],
    relatedTechniques: ["armbar-from-closed-guard", "triangle-choke", "hip-bump-sweep", "double-under-pass"],
  },
  {
    slug: "half-guard",
    kind: "guard",
    name: "Half guard",
    summary: "Bottom player traps one of the top player's legs with their own legs while lying on their side.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Stay on your side, win the underhook, keep your head under your partner's chin and sweep, take the back or recover closed guard." },
      { role: "Top", text: "Crossface, flatten the bottom player, free your trapped leg and pass to side control or mount." },
    ],
    keyPoints: [
      "Bottom: never lie flat; stay on your side with your hip tight to your partner's knee.",
      "Bottom: win the underhook first, then decide whether to sweep, take the back or come up.",
      "Top: crossface and whizzer to flatten before you try to pull your leg free.",
      "Top: keep a wide base so you do not get rolled while freeing the leg.",
    ],
    related: ["closed-guard", "deep-half-guard", "knee-shield-guard", "lockdown", "side-control", "butterfly-guard"],
    relatedTechniques: ["old-school-sweep", "smash-pass", "kneebar"],
  },
  {
    slug: "deep-half-guard",
    kind: "guard",
    name: "Deep half guard",
    summary: "Bottom player slides underneath the top player's half guard with their head toward the far hip, using their body as a lever.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your body tight to their leg, load their weight onto your shoulders and sweep, take the back or come up on top." },
      { role: "Top", text: "Keep your base wide, free your trapped leg and do not let them pull your hip over your own centre." },
    ],
    keyPoints: [
      "Bottom: head to the far hip and hips tight to their leg; space lets them sprawl and flatten you.",
      "Bottom: grip around their leg and hip, keep your knees bent and use your whole body to tip them.",
      "Top: widen your base and drive your weight toward the trapped leg to stop the roll.",
      "Top: base down, not forward — leaning over the bottom player's head makes the sweep easy.",
    ],
    related: ["half-guard", "lockdown", "knee-shield-guard", "side-control", "back-control"],
    relatedTechniques: ["old-school-sweep", "waiter-sweep", "smash-pass"],
  },
  {
    slug: "knee-shield-guard",
    kind: "guard",
    name: "Knee shield guard",
    summary: "Bottom half guard variant with the shin across the top player's hip or biceps, keeping distance and framing.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep the shin frame in place, stay on your side, keep your hips at distance and sweep or recover closed guard." },
      { role: "Top", text: "Smash the knee across your body, win the crossface and free your leg to pass." },
    ],
    keyPoints: [
      "Bottom: keep your knee bent and the shin high across the hip, not down on the thigh.",
      "Bottom: stay on your side and use your underhook to stop the crossface.",
      "Top: drive your weight diagonally across their knee to flatten the shield.",
      "Top: keep your head tight to their chest so they cannot push your posture away.",
    ],
    related: ["half-guard", "deep-half-guard", "lockdown", "butterfly-guard", "seated-guard"],
    relatedTechniques: ["old-school-sweep", "smash-pass", "knee-cut-pass"],
  },
  {
    slug: "lockdown",
    kind: "guard",
    name: "Lockdown",
    summary: "Half-guard position where the bottom player figure-fours their legs around the top player's trapped leg, stretching their base.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Stretch your partner's trapped leg to break their base, keep your head close and sweep with old-school or whip-up attacks." },
      { role: "Top", text: "Keep a wide base, free your trapped leg by turning your knee, and pass before the lockdown wears you down." },
    ],
    keyPoints: [
      "Bottom: keep your head tight to their knee and stretch your legs to control their posture.",
      "Bottom: do not just hold on — the lockdown is a setup for sweeps and back takes.",
      "Top: keep your base wide and turn your knee toward the trapped side to free your leg.",
      "Top: do not twist or jerk the leg free if your partner's knee is in danger; ask them to release and reset.",
    ],
    related: ["half-guard", "deep-half-guard", "knee-shield-guard", "side-control", "fifty-fifty-guard"],
    relatedTechniques: ["calf-slicer", "old-school-sweep", "smash-pass"],
  },
  {
    slug: "butterfly-guard",
    kind: "guard",
    name: "Butterfly guard",
    summary: "Seated guard with one shin hooked inside each of the top player's thighs, used to elevate and sweep.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your shoulders off the mat, win underhooks or double unders, elevate your partner on the hooks and sweep or take the back." },
      { role: "Top", text: "Posture up, flatten the hooks, keep your legs wide and pass around the outside." },
    ],
    keyPoints: [
      "Bottom: stay seated on your hips, not flat on your back; the hooks lift from your hips and shins.",
      "Bottom: keep your partner's chest close — space lets them strip the hooks and step around.",
      "Top: keep your elbows in and your weight back over your hips to stop the elevation.",
      "Top: pin a hook to the mat with your knee before you pass.",
    ],
    related: ["seated-guard", "closed-guard", "half-guard", "x-guard", "standing"],
    relatedTechniques: ["butterfly-sweep", "tripod-sweep", "sickle-sweep"],
  },
  {
    slug: "seated-guard",
    kind: "guard",
    name: "Seated guard",
    summary: "Bottom player sits facing a standing or kneeling partner, using feet, hooks and grips to keep distance and off-balance them.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep a frame and grips, off-balance your partner with foot hooks or pushes, and sweep, stand up or transition to butterfly or De La Riva." },
      { role: "Top", text: "Control the knees, keep your base wide and pass to the side before the bottom player can set their hooks." },
    ],
    keyPoints: [
      "Bottom: sit on your hip with your chest up and back rounded, not flat on your back.",
      "Bottom: feet on the hips or knees beat hands on the ankles; keep your elbows tight.",
      "Top: keep your head up and hands inside, and step wide rather than reaching forward.",
      "Top: pin one or both knees before stepping around the legs.",
    ],
    related: ["butterfly-guard", "de-la-riva-guard", "half-guard", "standing", "closed-guard"],
    relatedTechniques: ["tripod-sweep", "sickle-sweep", "x-pass", "over-under-pass"],
  },
  {
    slug: "sit-up-guard",
    kind: "guard",
    name: "Sit-up guard",
    summary: "Open guard where the bottom player stays upright on their sitting bones facing the top player, ready to hand-fight or pull guard.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep an upright spine, control the distance and use foot hooks or arm drags to off-balance your partner or set up a sweep." },
      { role: "Top", text: "Close the distance without falling into a sweep, win the inside grips and flatten the bottom player with a wide base." },
    ],
    keyPoints: [
      "Bottom: chest up, spine tall, hips underneath you — do not slouch back onto your hands.",
      "Bottom: fight for the inside position with your feet on their hips or knees.",
      "Top: keep your elbows tight and base wide; reaching straight in lets the bottom player drag or trip you.",
      "Top: cut the angle to one side and drive the knee across before they can stand up.",
    ],
    related: ["seated-guard", "butterfly-guard", "closed-guard", "standing"],
    relatedTechniques: ["safe-guard-pull", "tripod-sweep", "hip-bump-sweep"],
  },
  {
    slug: "de-la-riva-guard",
    kind: "guard",
    name: "De La Riva guard",
    summary: "Open guard with the outer leg hooking around the top player's near thigh, the other foot on the hip and grips on the sleeve and ankle.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your partner off-balance over the hook, load their weight onto your leg and sweep, take the back or transition to X or butterfly." },
      { role: "Top", text: "Clear the hook by stepping long, keep your weight off the hook and pass to side control or the back." },
    ],
    keyPoints: [
      "Bottom: keep the hook behind their thigh, not on the knee, and control the ankle or trouser cuff.",
      "Bottom: pull your partner's weight onto your hook leg while keeping your own shoulder off the mat.",
      "Top: keep your base wide and step long to clear the hook instead of pulling your leg back short.",
      "Top: pin the ankle first so they cannot re-hook you as you circle.",
    ],
    related: ["reverse-de-la-riva-guard", "x-guard", "butterfly-guard", "seated-guard", "half-guard"],
    relatedTechniques: ["berimbolo", "long-step-pass", "knee-cut-pass"],
  },
  {
    slug: "reverse-de-la-riva-guard",
    kind: "guard",
    name: "Reverse De La Riva guard",
    summary: "Inverted De La Riva variation where the bottom player controls the top player's near leg from the inside as they step or cut their knee through.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your hips angled, control the inside leg and off-balance your partner; recover De La Riva or attack sweeps and leg entries." },
      { role: "Top", text: "Keep your base and posture, clear the inside hook and pass without exposing your heel or back." },
    ],
    keyPoints: [
      "Bottom: stay on your side with your hips angled away from your partner's free leg.",
      "Bottom: keep the near leg controlled and do not let your partner drive their knee through to the mat.",
      "Top: keep your hips back and your knee pointed out to clear the hook before you step through.",
      "Top: watch for inverted back takes when your weight gets ahead of your hips.",
    ],
    related: ["de-la-riva-guard", "half-guard", "knee-shield-guard", "x-guard"],
    relatedTechniques: ["long-step-pass", "knee-cut-pass", "berimbolo"],
  },
  {
    slug: "spider-guard",
    kind: "guard",
    name: "Spider guard",
    summary: "Open guard with the bottom player's feet on the top player's biceps and hands controlling the sleeves.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your partner's posture broken and off-balance, then attack triangle, omoplata or a sweep." },
      { role: "Top", text: "Posture up, keep your elbows tight, strip the foot and sleeve grips and pass around the legs." },
    ],
    keyPoints: [
      "Bottom: keep your hips off the mat and your legs long to push your partner away.",
      "Bottom: grip both sleeves or sleeve and collar to stop them stepping around.",
      "Top: keep your elbows in and turn your thumbs out to break the sleeve grips.",
      "Top: pin one foot to your biceps/hip and step around to kill the angles.",
    ],
    related: ["lasso-guard", "collar-sleeve-guard", "closed-guard", "de-la-riva-guard", "seated-guard"],
    relatedTechniques: ["triangle-choke", "omoplata", "pendulum-sweep"],
  },
  {
    slug: "lasso-guard",
    kind: "guard",
    name: "Lasso guard",
    summary: "Open guard where one leg loops around the top player's arm and grips the sleeve, tying the arm to the guard.",
    gi: "gi",
    goals: [
      { role: "Bottom", text: "Keep the lasso tight, push the arm away and attack triangle, omoplata, sweeps or back takes." },
      { role: "Top", text: "Break the lasso grip by turning your thumb down, step around the free leg and pass." },
    ],
    keyPoints: [
      "Bottom: keep the knee bent and the lasso foot deep behind their arm; push with the other leg on the hip or biceps.",
      "Bottom: use the lasso to open their elbow before you climb your legs for the triangle.",
      "Top: break the grip by turning your thumb toward the mat, not by pulling straight back.",
      "Top: keep your head up and your base wide while the arm is tied up.",
    ],
    related: ["spider-guard", "collar-sleeve-guard", "closed-guard", "de-la-riva-guard"],
    relatedTechniques: ["triangle-choke", "omoplata", "sickle-sweep"],
  },
  {
    slug: "collar-sleeve-guard",
    kind: "guard",
    name: "Collar-sleeve guard",
    summary: "Open guard with one hand on the top player's collar and the other on their sleeve, feet on the hips or biceps.",
    gi: "gi",
    goals: [
      { role: "Bottom", text: "Keep distance with the feet, steer your partner off-balance with the grips and attack triangle, omoplata or sweeps." },
      { role: "Top", text: "Break the collar or sleeve grip, keep your base and pass around the feet before the bottom player climbs their legs." },
    ],
    keyPoints: [
      "Bottom: keep the collar grip deep and the sleeve grip tight to your ribs.",
      "Bottom: feet on the hips or biceps to stop your partner closing distance.",
      "Top: strip the sleeve grip first, then pressure the collar grip with your shoulder.",
      "Top: keep your elbows inside and avoid leaning straight into the feet.",
    ],
    related: ["spider-guard", "lasso-guard", "seated-guard", "de-la-riva-guard", "closed-guard"],
    relatedTechniques: ["triangle-choke", "omoplata", "pendulum-sweep"],
  },
  {
    slug: "lapel-and-worm-guard",
    kind: "guard",
    name: "Lapel and worm guard",
    summary: "Gi open guard built around controlling the top player's leg with the hem of their lapel, wrapping it around a thigh or calf.",
    gi: "gi",
    goals: [
      { role: "Bottom", text: "Keep the lapel wrap tight to control the leg, off-balance your partner and sweep or take the back." },
      { role: "Top", text: "Free the wrapped leg by peeling the lapel or turning your knee, keep the lapel from being fed around the leg and pass." },
    ],
    keyPoints: [
      "Bottom: keep the lapel snug around the leg; slack lets your partner pull the foot free.",
      "Bottom: pair the lapel control with an off-balance grip so the sweep follows immediately.",
      "Top: keep your knee turned out and your base low, and strip the wrapping grip before stepping through.",
      "Top: do not jump or twist out of a tight lapel wrap — untie it deliberately.",
    ],
    related: ["lasso-guard", "de-la-riva-guard", "spider-guard", "seated-guard", "x-guard"],
    relatedTechniques: ["berimbolo", "long-step-pass", "waiter-sweep"],
  },
  {
    slug: "x-guard",
    kind: "guard",
    name: "X-guard",
    summary: "Open guard with the bottom player's hooks inside both legs, head under the top player's centre, using the legs to elevate and sweep.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep your hooks inside, your head under their centre and your hips active to lift and off-balance them into a sweep or technical stand-up." },
      { role: "Top", text: "Widen your base, kick your trapped leg free and pass around to the side; do not let them lift your centre." },
    ],
    keyPoints: [
      "Bottom: keep your head underneath your partner's hip line and your knees tight to your chest.",
      "Bottom: look to elevate and extend their leg — the sweep comes from your legs and hips, not your arms.",
      "Top: step your trapped leg wide and straight back to break the hooks.",
      "Top: keep your weight back over your base once the hooks are broken.",
    ],
    related: ["single-leg-x-guard", "butterfly-guard", "de-la-riva-guard", "seated-guard", "half-guard"],
    relatedTechniques: ["tripod-sweep", "over-under-pass", "x-pass"],
  },
  {
    slug: "single-leg-x-guard",
    kind: "guard",
    name: "Single leg X guard",
    summary: "Asymmetrical open guard with one leg hooked around the top player's leg and the other foot on their hip, controlling one leg.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Control the leg, off-balance your partner and sweep, come up on a single leg or transition to X-guard or leg entries." },
      { role: "Top", text: "Keep your trapped foot planted wide, posture up and free your leg without giving up your balance or heel." },
    ],
    keyPoints: [
      "Bottom: keep your hips close to your partner's heel and use your legs to steer their base.",
      "Bottom: keep your head away from their grippy hands and stay ready to come underneath to X-guard.",
      "Top: keep your trapped foot pointed outward and your knee forward to stop the lift.",
      "Top: watch for heel hooks and sweeps when your weight shifts onto the trapped leg.",
    ],
    related: ["x-guard", "de-la-riva-guard", "butterfly-guard", "seated-guard", "fifty-fifty-guard"],
    relatedTechniques: ["berimbolo", "over-under-pass", "tripod-sweep"],
  },
  {
    slug: "k-guard",
    kind: "guard",
    name: "K-guard",
    summary: "High open guard where the bottom player hooks one shin over the top player's shoulder or arm while controlling the sleeve, keeping their partner bent.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Keep the shin over the shoulder, control the sleeve and posture, and attack omoplata, triangle or back takes." },
      { role: "Top", text: "Keep your posture and posture through the hook, clear the shin and pass to the side." },
    ],
    keyPoints: [
      "Bottom: keep your partner's shoulder trapped between your shin and thigh and your other hand on their sleeve.",
      "Bottom: keep your hips underneath you so you can switch between the omoplata and triangle.",
      "Top: keep your head up and peel the shin off your shoulder before trying to pass.",
      "Top: do not pull your arm straight out of the sleeve grip; it feeds the omoplata.",
    ],
    related: ["closed-guard", "lasso-guard", "spider-guard", "rubber-guard", "collar-sleeve-guard"],
    relatedTechniques: ["omoplata", "triangle-choke", "gogoplata"],
  },
  {
    slug: "fifty-fifty-guard",
    kind: "guard",
    name: "Fifty-fifty guard",
    summary: "Leg-entanglement guard where both partners face opposite directions and entangle the same pair of legs, so either can attack the heel.",
    gi: "both",
    goals: [
      { role: "You", text: "Keep your knee safe, fight for the outside position and attack heel hooks, toe holds or the back while staying aware of your own exposure." },
      { role: "Partner", text: "Do the same to you — the position is symmetrical, so who wins the knee line usually wins the exchange." },
    ],
    keyPoints: [
      "Both: the inside/outside knee line decides safety; turning your knee away from your partner makes your heel harder to expose.",
      "Both: keep your hips heavy and do not roll blindly — rolls can tear a locked knee or ankle.",
      "Both: learn the escapes and tap early before drilling heel hooks; these locks can injure ligaments before pain arrives.",
      "Both: a tapped or locked leg ends the round — release immediately and do not spin out.",
    ],
    related: ["half-guard", "deep-half-guard", "x-guard", "single-leg-x-guard", "seated-guard"],
    relatedTechniques: ["inside-heel-hook", "outside-heel-hook", "toe-hold", "estima-lock"],
  },
  {
    slug: "rubber-guard",
    kind: "guard",
    name: "Rubber guard",
    summary: "High closed-guard control where the bottom player overhooks their own shin or knee with their opposite arm to keep the top player's posture broken.",
    gi: "both",
    goals: [
      { role: "Bottom", text: "Break your partner's posture down, keep their head trapped and attack the gogoplata, omoplata or triangle — or take the back." },
      { role: "Top", text: "Posture up early, keep your arm from being overhooked and free your head before the bottom player locks the position." },
    ],
    keyPoints: [
      "Bottom: pull your partner's head down first; rubber guard only works when their posture is already broken.",
      "Bottom: keep your own hips and lower back comfortable — do not force flexibility.",
      "Top: keep your head up and your elbows tight; once your head is past their knee, work to open the guard.",
      "Top: free the trapped arm toward the mat rather than pulling straight up.",
    ],
    related: ["closed-guard", "k-guard", "lasso-guard", "butterfly-guard", "spider-guard"],
    relatedTechniques: ["gogoplata", "omoplata", "triangle-choke", "armbar-from-closed-guard"],
  },
];

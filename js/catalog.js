/* ==========================================================================
   McFit Coach – Große Übungsdatenbank, Filter-Taxonomie & 5 Trainingspläne
   ========================================================================== */

export const MUSCLE_GROUPS = {
  quads: 'Beine (Quadrizeps)',
  posterior: 'Hintere Kette & Gesäß',
  chest: 'Brust',
  back: 'Rücken & Lat',
  shoulders: 'Schultern & Rotatoren',
  biceps: 'Bizeps',
  triceps: 'Trizeps',
  core_calves: 'Bauch & Waden'
};

export const SUITABILITY_TAGS = {
  powerlifting: { label: 'Powerlifting & Kraft', badge: 'badge-red' },
  hypertrophy: { label: 'Bodybuilding / Hypertrophie', badge: 'badge-blue' },
  fitness: { label: 'Fitness & Einsteiger', badge: 'badge-green' },
  joint_friendly: { label: 'Gelenk- & Rückenschonend 35+', badge: 'badge-amber' }
};

export const JOINT_PRIMERS = {
  squat: {
    id: 'squat',
    title: '3-Minuten Unterkörper-Primer (Sprunggelenk & Hüfte)',
    subtitle: 'Löst Sprunggelenk & Hüftkapsel gegen Butt Wink und abhebende Fersen',
    steps: [
      {
        id: 'ankle_wall',
        short: '1. Sprunggelenk Knee-to-Wall (45s)',
        detail: 'Fuß 8–10 cm vor Wand/Rack-Säule, Knie kontrolliert über die Zehen nach vorn schieben, Ferse bleibt am Boden.',
        seconds: 45
      },
      {
        id: 'hip_ppt',
        short: '2. Hüftbeuger-Stretch mit Gesäßspannung (30s)',
        detail: 'Halbkniestand: hintere Pobacke fest anspannen (Becken aufrichten / PPT), ohne ins Hohlkreuz zu fallen.',
        seconds: 30
      },
      {
        id: 'goblet_hold',
        short: '3. Tiefer Squat-Hold am Rack (45s)',
        detail: 'An Rack-Säule festhalten, tief in die Hocke setzen, Brustbein aufrichten und Knie sanft nach außen öffnen.',
        seconds: 45
      }
    ]
  },
  hinge: {
    id: 'hinge',
    title: '3-Minuten Hinge-Primer (Hüftkapsel & Gluteus)',
    subtitle: 'Aktiviert Gesäß und Hüftrotation für rückenschonendes Heben',
    steps: [
      {
        id: 'hip_9090',
        short: '1. 90/90 Hip Switches (45s)',
        detail: 'Aufrecht am Boden sitzen, Beine im 90°-Winkel kontrolliert von Seite zu Seite kippen.',
        seconds: 45
      },
      {
        id: 'hip_ppt_b',
        short: '2. Kniender Hüftbeuger-Stretch + PPT (30s)',
        detail: 'Hintere Pobacke aktiv anspannen, damit der M. iliopsoas loslässt.',
        seconds: 30
      },
      {
        id: 'glute_bridge',
        short: '3. Glute Bridges mit 2s Halten (10 Wdh.)',
        detail: 'Fersen in den Boden drücken, Hüfte voll strecken und oben 2 Sek. das Gesäß festmachen.',
        seconds: 40
      }
    ]
  },
  upper: {
    id: 'upper',
    title: '2-Minuten Schulter- & BWS-Primer (Oberkörper)',
    subtitle: 'Öffnet Brustwirbelsäule und wärmt die Rotatorenmanschette vor dem Drücken auf',
    steps: [
      {
        id: 'band_pullapart',
        short: '1. Schulterkreisen & Skapula-Slides (40s)',
        detail: 'Schulterblätter bewusst vor- und zurückgleiten lassen, ohne den Nacken hochzuziehen.',
        seconds: 40
      },
      {
        id: 'ext_rot',
        short: '2. Leichte Kabel-/Band-Außenrotation (40s)',
        detail: 'Ellbogen am Rippenbogen fixieren, Unterarm ruhig nach außen führen (15 leichte Wdh.).',
        seconds: 40
      }
    ]
  }
};

export const EXERCISES = {
  /* ===================== BEINE (QUADRIZEPS) ===================== */
  squat_bb: {
    id: 'squat_bb',
    name: 'Langhantel-Kniebeuge (High-Bar)',
    shortName: 'Kniebeuge (LH)',
    muscleGroup: 'quads',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'squat',
    busyFallbacks: ['hack_squat', 'leg_press_45', 'goblet_squat_db'],
    equipment: 'barbell',
    defaultWeight: 60,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Stange auf dem oberen Trapez, Füße schulterbreit (15–25° auswärts), stabiler Dreipunkt-Stand.',
      'Bracing: Tief in den Bauch einatmen (360°-Spannung), Rippen nach unten verankern.',
      'Abwärts: 2–3 Sek. kontrolliert beugen, Knie aktiv in Richtung Zehenspitzen schieben.',
      'Antrieb: Unten ohne Federn umkehren, gleichmäßig aus dem ganzen Fuß hochdrücken.'
    ],
    why: 'Königsübung für Quadrizeps, Gluteus und Rumpfstabilität über volle Knie- und Hüftbeugung.',
    mobility: 'Hebt die Ferse ab? Vorher Knee-to-Wall machen oder kleine 1,25-kg-Scheiben unter die Fersen legen.'
  },
  paused_squat_bb: {
    id: 'paused_squat_bb',
    name: 'Pausierte Kniebeuge (2 Sek. unten halten)',
    shortName: 'Paused Squat (LH)',
    muscleGroup: 'quads',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'squat',
    busyFallbacks: ['hack_squat', 'squat_bb'],
    equipment: 'barbell',
    defaultWeight: 52.5,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Identisch zur High-Bar Kniebeuge, 10–15 % weniger Gewicht wählen.',
      'Abwärts: Kontrolliert bis knapp unter Parallel absenken.',
      'Pause: Unten volle Rumpfspannung halten und ruhig „21 – 22“ zählen (nicht entspannen!).',
      'Antrieb: Explosiv aus der Ruheposition nach oben beschleunigen.'
    ],
    why: 'Eliminiert den Dehnungsreflex im Umkehrpunkt, baut enorme Startkraft fürs Powerlifting auf und schont Gelenke durch geringere Last.',
    mobility: 'Perfekt, um Stabilität und Tiefe im untersten Punkt sicher zu beherrschen.'
  },
  hack_squat: {
    id: 'hack_squat',
    name: 'Hackenschmidt-Kniebeuge (Maschine)',
    shortName: 'Hackenschmidt',
    muscleGroup: 'quads',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'hack_squat',
    busyFallbacks: ['leg_press_45', 'squat_bb', 'bulgarian_split_squat'],
    equipment: 'barbell',
    plateBaseWeight: 40,
    defaultWeight: 70,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Rücken und Becken flach ans Polster pressen, Füße mittig bis tief auf die Platte.',
      'Bracing: Fest an den Griffen in die Schulterpolster ziehen.',
      'Abwärts: Tief beugen, solange die Lendenwirbelsäule sauber am Polster klebt.',
      'Antrieb: Kraftvoll hochdrücken, Knie oben minimal entriegelt lassen.'
    ],
    why: 'Beste Hypertrophie-Alternative bei besetztem Squat Rack – null Balance-Limitation, 100 % Quadrizeps-Fokus.',
    mobility: 'Rücken bleibt geführt und komplett vor Einrunden geschützt.'
  },
  leg_press_45: {
    id: 'leg_press_45',
    name: '45°-Beinpresse (McFit Schlitten)',
    shortName: '45°-Beinpresse',
    muscleGroup: 'quads',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'leg_press',
    busyFallbacks: ['hack_squat', 'leg_ext', 'bulgarian_split_squat'],
    equipment: 'machine',
    defaultWeight: 120,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Gesäß fest in den Sitzkeil ziehen, Hände fest an die seitlichen Griffe.',
      'Abwärts: Langsam so tief absenken, wie das Steißbein sicher flach auf dem Polster bleibt.',
      'Umkehr: Unten ruhig wenden ohne Abprallen.',
      'Antrieb: Über den ganzen Fuß wegdrücken – Knie oben niemals durchschnappen!'
    ],
    why: 'Hohe Beinbelastung ohne jede axiale Wirbelsäulenkompression – ideal für Rücken-Schonung ab 35+.',
    mobility: 'Füße tiefer auf der Platte = mehr Quadrizeps; Füße höher = mehr Gesäß & weniger Knievorschub.'
  },
  bulgarian_split_squat: {
    id: 'bulgarian_split_squat',
    name: 'Bulgarian Split Squats (Kurzhanteln)',
    shortName: 'Split Squats (KH)',
    muscleGroup: 'quads',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'split_squat',
    busyFallbacks: ['goblet_squat_db', 'leg_press_45', 'leg_ext'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 12,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Hinteren Fußrücken auf Flachbank ablegen, ca. 2,5 Fußlängen Abstand.',
      'Abwärts: Leicht vorgelehnt tief absenken (hinterer Hüftbeuger wird gleichzeitig gedehnt!).',
      'Antrieb: Aus der vorderen Ferse und dem Mittelfuß kraftvoll hochdrücken.',
      'Seitenwechsel: Erst alle Wdh. mit dem schwächeren Bein, dann das stärkere.'
    ],
    why: 'Braucht nur ein Paar Kurzhanteln und eine Bank – gleicht Bein-Dysbalancen aus und mobilisiert aktiv den Hüftbeuger.',
    mobility: 'Halte dich bei Bedarf mit einer freien Hand am Rack fest (1 schwerere KH in der anderen Hand) für perfekte Stabilität!'
  },
  goblet_squat_db: {
    id: 'goblet_squat_db',
    name: 'Goblet Squat (Kurzhantel vor der Brust)',
    shortName: 'Goblet Squat (KH)',
    muscleGroup: 'quads',
    suitability: ['fitness', 'joint_friendly'],
    pose: 'squat',
    busyFallbacks: ['leg_press_45', 'bulgarian_split_squat'],
    equipment: 'dumbbell',
    bilateralDumbbell: false,
    defaultWeight: 24,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Eine schwere Kurzhantel senkrecht wie einen Kelch dicht vor dem Brustbein halten.',
      'Bracing: Ellbogen zeigen leicht nach unten-vorn (hält den Oberkörper automatisch aufrecht!).',
      'Abwärts: Tief zwischen die Hüften setzen.',
      'Antrieb: Sauber aus den Beinen wieder aufstehen.'
    ],
    why: 'Durch das Gegengewicht vor der Brust gelingt fast jedem sofort eine tiefe, aufrechte Kniebeuge ohne Butt Wink.',
    mobility: 'Ideale Technik- und Ausweichübung, wenn alle Racks und Beinpressen voll sind.'
  },
  leg_ext: {
    id: 'leg_ext',
    name: 'Beinstrecker (Maschine)',
    shortName: 'Beinstrecker',
    muscleGroup: 'quads',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'leg_extension',
    busyFallbacks: ['bulgarian_split_squat', 'goblet_squat_db'],
    equipment: 'machine',
    defaultWeight: 45,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Kniegelenk exakt auf Drehpunkt der Maschine, Lehne gerne 1–2 Rasten zurückstellen.',
      'Fixierung: Fest an den Griffen nach unten in den Sitz ziehen.',
      'Konzentrik: Unterschenkel bis ganz nach oben durchstrecken und 1 Sek. anspannen.',
      'Exzentrik: 2–3 Sek. weit zurückbeugen für vollen Rectus-femoris-Stretch.'
    ],
    why: 'Einzige Übung, die den zweigelenkigen mittleren Quadrizeps-Strang (Rectus femoris) voll ausreizt.',
    mobility: 'Ohne Schwung aus der untersten Position anziehen.'
  },

  /* ===================== HINTERE KETTE & GESÄSS ===================== */
  rdl_bb: {
    id: 'rdl_bb',
    name: 'Rumänisches Kreuzheben (RDL, Langhantel)',
    shortName: 'Rumän. Kreuzheben',
    muscleGroup: 'posterior',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'hinge_rdl',
    busyFallbacks: ['rdl_db', 'hip_thrust_machine', 'leg_curl_seated'],
    equipment: 'barbell',
    defaultWeight: 70,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Hüftbreiter Stand, Stange eng an den Oberschenkeln, Knie leicht entriegelt (~15°).',
      'Bracing: Lat festmachen („Stange ans Bein drücken“), 360°-Rumpfspannung.',
      'Hinge: Hüfte waagerecht weit nach hinten schieben, bis die Hüftbewegung natürlich stoppt.',
      'Antrieb: Hüfte kraftvoll nach vorn strecken – oben kein Hohlkreuz!'
    ],
    why: 'Maximaler Reiz auf Hamstrings und Gluteus in gedehnter Position bei deutlich geringerer ZNS-Ermüdung als Heben vom Boden.',
    mobility: 'Zughilfen nutzen, damit nicht die Finger vor deiner Beinrückseite aufgeben.'
  },
  deadlift_conv: {
    id: 'deadlift_conv',
    name: 'Klassisches Kreuzheben (Langhantel)',
    shortName: 'Kreuzheben (LH)',
    muscleGroup: 'posterior',
    suitability: ['powerlifting'],
    pose: 'hinge_rdl',
    busyFallbacks: ['rdl_bb', 'rdl_db', 'hip_thrust_machine'],
    equipment: 'barbell',
    defaultWeight: 85,
    core: true,
    isolation: false,
    warmup: true,
    cues: [
      'Setup: Stange über dem Mittelfuß (2–3 cm vorm Schienbein), Schulterblätter direkt über der Stange.',
      'Slack Pull: Brustbein stolz anheben und Vorspannung aufbauen, bevor die Scheiben abheben.',
      'Antrieb: Boden mit den Beinen wegdrücken, Stange dicht am Bein führen.',
      'Abwärts: Hüfte zuerst nach hinten, ab Kniehöhe Knie beugen und kontrolliert absetzen.'
    ],
    why: 'Wettkampf- und Maximalkraft-Disziplin für die gesamte Körperrückseite.',
    mobility: 'Zwischen den Wiederholungen unten jeweils 1 Sek. sauber neu spannen (kein unkontrolliertes Touch-and-Go).'
  },
  rdl_db: {
    id: 'rdl_db',
    name: 'Rumänisches Kreuzheben (Kurzhanteln)',
    shortName: 'RDL (Kurzhanteln)',
    muscleGroup: 'posterior',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'hinge_rdl',
    busyFallbacks: ['hip_thrust_machine', 'back_extension', 'leg_curl_seated'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 28,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Kurzhanteln seitlich-vorn an den Oberschenkeln halten, Schultern nach hinten-unten.',
      'Hinge: Gesäß weit nach hinten schieben, Hanteln gleiten nah an Knie und Schienbein.',
      'Stretch: Unten kurz die Dehnung in den Hamstrings halten.',
      'Antrieb: Kraftvoll aufrichten und Gesäß anspannen.'
    ],
    why: 'Sofort ohne Langhantel-Plattform machbar; Schwerpunkt liegt sehr rückenschonend genau in der Körpermitte.',
    mobility: 'Hervorragende Ausweichübung im vollen Studio.'
  },
  hip_thrust_machine: {
    id: 'hip_thrust_machine',
    name: 'Hip Thrust / Gesäßmaschine',
    shortName: 'Hip Thrust Maschine',
    muscleGroup: 'posterior',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'hip_thrust',
    busyFallbacks: ['rdl_db', 'back_extension', 'leg_curl_seated'],
    equipment: 'machine',
    defaultWeight: 70,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Schulterblätter aufs Rückenpolster, Gurt fest über die Hüfte, Schienbeine oben senkrecht.',
      'Blick: Kinn leicht zur Brust, Blick nach vorn richten (verhindert Hohlkreuz!).',
      'Antrieb: Über die Fersen in die volle Hüftstreckung drücken und oben 1 Sek. halten.',
      'Abwärts: 2 Sek. kontrolliert absenken.'
    ],
    why: 'Stärkste direkte Aktivierung des Gluteus maximus bei null Druckbelastung auf die Bandscheiben.',
    mobility: 'Perfekt für Rücken-Geplagte und Schreibtischtäter.'
  },
  back_extension: {
    id: 'back_extension',
    name: '45°-Rückenstrecker / Hyperextensions (mit Gewicht)',
    shortName: '45°-Hyperextensions',
    muscleGroup: 'posterior',
    suitability: ['fitness', 'joint_friendly', 'hypertrophy'],
    pose: 'hinge_rdl',
    busyFallbacks: ['hip_thrust_machine', 'rdl_db'],
    equipment: 'dumbbell',
    bilateralDumbbell: false,
    defaultWeight: 10,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Hüftpolster knapp UNTERHALB des Beckenknochens einstellen, damit die Hüfte frei klappen kann!',
      'Haltung: Scheibe oder Kurzhantel vor der Brust halten, Kinn leicht einziehen.',
      'Abwärts: Aus dem Hüftgelenk tief abklappen bis starker Hamstring-Stretch entsteht.',
      'Antrieb: Über Gesäß und Beinrückseite bis in die neutrale Linie hochziehen (nicht überstrecken!).'
    ],
    why: 'Bei McFit fast immer frei! Stärkt Gesäß, Beinbeuger und Rückenstrecker extrem gelenkfreundlich.',
    mobility: 'Oben nur bis zur geraden Linie Körper–Beine gehen, nicht ins Hohlkreuz ziehen.'
  },
  leg_curl_seated: {
    id: 'leg_curl_seated',
    name: 'Beinbeuger sitzend (Maschine)',
    shortName: 'Beinbeuger sitzend',
    muscleGroup: 'posterior',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'leg_curl_seated',
    busyFallbacks: ['leg_curl_lying', 'rdl_db'],
    equipment: 'machine',
    defaultWeight: 45,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Knieachse am Drehpunkt, Oberschenkelpolster fest verriegeln.',
      'Konzentrik: Fersen kraftvoll unter den Sitz ziehen, Zehen leicht anziehen.',
      'Spannung: Unten kurz halten.',
      'Exzentrik: 2–3 Sek. bis in die volle Streckung nachgeben.'
    ],
    why: 'Wissenschaftlicher Favorit für die Beinrückseite dank maximaler Vordehnung über die gebeugte Hüfte.',
    mobility: 'Schützt Kniegelenk und hinteren Oberschenkel.'
  },
  leg_curl_lying: {
    id: 'leg_curl_lying',
    name: 'Beinbeuger liegend (Maschine)',
    shortName: 'Beinbeuger liegend',
    muscleGroup: 'posterior',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'leg_curl_lying',
    busyFallbacks: ['leg_curl_seated', 'back_extension'],
    equipment: 'machine',
    defaultWeight: 40,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Knie frei am Polsterende, Rolle knapp über der Ferse.',
      'Fixierung: Becken fest ins Polster drücken (Gesäß anspannen!).',
      'Konzentrik: Sauber zum Gesäß beugen.',
      'Exzentrik: 2–3 Sek. kontrolliert strecken.'
    ],
    why: 'Direkte Ausweichmaschine, falls der sitzende Beinbeuger belegt ist.',
    mobility: 'Hüfte unten lassen – kein Mithelfen aus der LWS.'
  },

  /* ===================== BRUST ===================== */
  bench_bb: {
    id: 'bench_bb',
    name: 'Flachbankdrücken (Langhantel)',
    shortName: 'Bankdrücken (LH)',
    muscleGroup: 'chest',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'bench_flat',
    busyFallbacks: ['bench_db', 'chest_press', 'cable_fly'],
    equipment: 'barbell',
    defaultWeight: 55,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Schulterblätter tief nach hinten-unten in die Bank ziehen, Füße fest am Boden.',
      'Abwärts: 2 Sek. kontrolliert zum unteren Brustbein senken, Ellbogen ~45–60°.',
      'Kontakt: Ruhig berühren ohne Abprallen.',
      'Antrieb: Kraftvoll leicht schräg zurück über die Schultern drücken.'
    ],
    why: 'Haupt-Druckübung für Brust, vordere Schulter & Trizeps mit feinster Micro-Plate-Steigerbarkeit.',
    mobility: 'Schulterblätter während des gesamten Satzes hinten verankert lassen.'
  },
  paused_bench_bb: {
    id: 'paused_bench_bb',
    name: 'Pausiertes Bankdrücken (1–2 Sek. auf Brust)',
    shortName: 'Paused Bench (LH)',
    muscleGroup: 'chest',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'bench_flat',
    busyFallbacks: ['bench_db', 'bench_bb'],
    equipment: 'barbell',
    defaultWeight: 50,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Straffe Brücke und Schulterblatt-Spannung aufbauen.',
      'Abwärts: Kontrolliert zum Brustbein führen.',
      'Pause: Stange 1–2 Sek. regungslos auf der Brust halten (Spannung nicht ablegen!).',
      'Antrieb: Explosiv nach oben beschleunigen.'
    ],
    why: 'Wettkampfstandard im Powerlifting – eliminiert Schwung und schützt die Brustmuskelsehne im Umkehrpunkt.',
    mobility: 'Höchste Kontrolle im empfindlichsten Teil der Bewegung.'
  },
  bench_db: {
    id: 'bench_db',
    name: 'Flachbankdrücken (Kurzhanteln)',
    shortName: 'Bankdrücken (KH)',
    muscleGroup: 'chest',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'bench_flat',
    busyFallbacks: ['chest_press', 'bench_bb', 'incline_db'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 22,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Hanteln auf den Oberschenkeln abstellen und beim Zurücklegen sauber umsetzen.',
      'Abwärts: Tief neben die Brust senken, Handgelenke leicht (20°) einwärts.',
      'Stretch: Unten kurz die Brustdehnung kontrollieren.',
      'Antrieb: Über der Brust zusammenführen, ohne aneinanderzuschlagen.'
    ],
    why: 'Größerer Bewegungsumfang und freie Gelenkstellung für Schultern & Handgelenke.',
    mobility: 'Sehr schulterschonend bei leichten Impingement-Tendenzen.'
  },
  chest_press: {
    id: 'chest_press',
    name: 'Brustpresse sitzend (Maschine)',
    shortName: 'Brustpresse',
    muscleGroup: 'chest',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'chest_press',
    busyFallbacks: ['bench_db', 'incline_db', 'pec_deck'],
    equipment: 'machine',
    defaultWeight: 55,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Sitzhöhe so wählen, dass die Griffe auf mittlerer/unterer Brusthöhe starten.',
      'Bracing: Schulterblätter fest ans Rückenpolster pressen.',
      'Antrieb: Kraftvoll nach vorn drücken, Schultern bleiben hinten.',
      'Exzentrik: 2–3 Sek. sauber zurückführen.'
    ],
    why: 'Null Umrüsten, extrem sicher bis 0–1 RIR – ideal bei besetzten Hantelbänken.',
    mobility: 'Sitz niemals zu tief stellen, damit die Ellbogen unter Schulterhöhe bleiben.'
  },
  incline_db: {
    id: 'incline_db',
    name: 'Schrägbankdrücken (Kurzhantel, 30°)',
    shortName: 'Schrägbank (KH 30°)',
    muscleGroup: 'chest',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'bench_incline',
    busyFallbacks: ['incline_bb', 'chest_press', 'shoulder_press_db'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 20,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Bank auf 30° (2. Raste bei McFit) einstellen, Schulterblätter zurückziehen.',
      'Abwärts: 2–3 Sek. tief neben die obere Brust führen.',
      'Umkehr: Ruhige Kontrolle im Stretch.',
      'Antrieb: Sauber senkrecht nach oben drücken.'
    ],
    why: 'Trifft gezielt die obere Brust (Clavicular-Fasern) bei minimalem Schulterstress.',
    mobility: '30° schont die Schulter deutlich mehr als steile 45°-Bänke.'
  },
  incline_bb: {
    id: 'incline_bb',
    name: 'Schrägbankdrücken (Langhantel)',
    shortName: 'Schrägbank (LH)',
    muscleGroup: 'chest',
    suitability: ['powerlifting', 'hypertrophy'],
    pose: 'bench_incline',
    busyFallbacks: ['incline_db', 'chest_press'],
    equipment: 'barbell',
    defaultWeight: 50,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Griff knapp über Schulterbreite, Brustbein hoch.',
      'Abwärts: Kontrolliert Richtung Schlüsselbein/oberes Brustbein senken.',
      'Umkehr: Ellbogen bleiben sauber unter der Stange.',
      'Antrieb: Geradlinig nach oben drücken.'
    ],
    why: 'Erlaubt feinste Micro-Plate-Steigerungen für die obere Brust.',
    mobility: 'Nicht zu breit greifen.'
  },
  pec_deck: {
    id: 'pec_deck',
    name: 'Butterfly / Pec-Deck (Maschine)',
    shortName: 'Butterfly (Maschine)',
    muscleGroup: 'chest',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'chest_press',
    busyFallbacks: ['cable_fly', 'chest_press'],
    equipment: 'machine',
    defaultWeight: 45,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Griffe knapp unter Schulterhöhe, Brustbein stolz anheben.',
      'Konzentrik: Arme im weiten Bogen vor der Brust zusammenführen (1 Sek. halten).',
      'Exzentrik: 2–3 Sek. kontrolliert öffnen bis angenehmer Brust-Stretch entsteht.',
      'Schutz: Schultern bleiben hinten am Polster.'
    ],
    why: 'Isoliert den Brustmuskel komplett ohne Trizeps-Limitation.',
    mobility: 'Rückanschlag der Maschine passend zur eigenen Schulterbeweglichkeit einstellen.'
  },
  cable_fly: {
    id: 'cable_fly',
    name: 'Kabel-Flys / Cable Crossover (2:1)',
    shortName: 'Kabel-Flys',
    muscleGroup: 'chest',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'chest_press',
    busyFallbacks: ['pec_deck', 'bench_db'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 20,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Rollen auf Brusthöhe, stabiler Ausfallschritt nach vorn.',
      'Konzentrik: Hände im weiten Bogen vor dem Brustbein zusammenführen.',
      'Spannung: Ellbogen leicht gebeugt einfrieren.',
      'Exzentrik: Langsam zurück in den Brust-Stretch.'
    ],
    why: 'Durchgehende Kabelspannung vom tiefsten Stretch bis in die volle Verkürzung.',
    mobility: 'Nicht hinter die Schulterebene überreißen.'
  },

  /* ===================== RÜCKEN & LAT ===================== */
  lat_pulldown: {
    id: 'lat_pulldown',
    name: 'Latzug breit zur Brust (Kabelzug)',
    shortName: 'Latzug breit',
    muscleGroup: 'back',
    suitability: ['hypertrophy', 'fitness', 'powerlifting'],
    pose: 'lat_pulldown',
    busyFallbacks: ['lat_pulldown_neutral', 'pullup_machine', 'db_row'],
    equipment: 'cable',
    defaultRatio: '1:1',
    defaultWeight: 50,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Oberschenkelpolster festklemmen, Griff etwas über Schulterbreite.',
      'Start: Oben vollen Lat-Stretch zulassen, Brustbein leicht anheben.',
      'Zug: Ellbogen senkrecht Richtung Hüfte ziehen, Stange zum oberen Brustbein.',
      'Exzentrik: 2–3 Sek. ruhig nach oben strecken.'
    ],
    why: 'Klassiker für Rückenbreite (Latissimus & Teres major).',
    mobility: 'Nie in den Nacken ziehen – immer sauber vor den Kopf zur Brust!'
  },
  lat_pulldown_neutral: {
    id: 'lat_pulldown_neutral',
    name: 'Latzug eng (Parallelgriff)',
    shortName: 'Latzug Parallelgriff',
    muscleGroup: 'back',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'lat_pulldown',
    busyFallbacks: ['lat_pulldown', 'pullup_machine', 'cable_row'],
    equipment: 'cable',
    defaultRatio: '1:1',
    defaultWeight: 55,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Engen Parallelgriff wählen, Beine fest fixieren.',
      'Zug: Ellbogen dicht vor dem Körper tief nach unten ziehen.',
      'Kontakt: Griff bis ans Brustbein führen.',
      'Exzentrik: 2–3 Sek. in den Überkopf-Stretch.'
    ],
    why: 'Stärkste Hebelwirkung für die unteren Lat-Fasern und extrem schulterfreundlich.',
    mobility: 'Ideal, falls der breite Obergriff in der Schulter zwickt.'
  },
  pullup_machine: {
    id: 'pullup_machine',
    name: 'Latzug-Maschine / Assistierter Klimmzug',
    shortName: 'Latzug-Maschine',
    muscleGroup: 'back',
    suitability: ['fitness', 'hypertrophy', 'joint_friendly'],
    pose: 'lat_pulldown',
    busyFallbacks: ['lat_pulldown_neutral', 'lat_pulldown'],
    equipment: 'machine',
    defaultWeight: 55,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Sitz passend einstellen, Schultern vor Zugbeginn senken.',
      'Zug: Gleichmäßig aus den Ellbogen nach unten ziehen.',
      'Halten: Unten 0,5 Sek. Spannung spüren.',
      'Exzentrik: Volle Streckung nach oben.'
    ],
    why: 'Perfekte Sofort-Alternative, wenn am Kabelzug-Latzug gewartet wird.',
    mobility: 'Entlastet gleichzeitig sanft die Wirbelsäule.'
  },
  cable_row: {
    id: 'cable_row',
    name: 'Sitzendes Rudern am Kabelzug (Parallelgriff)',
    shortName: 'Kabelrudern',
    muscleGroup: 'back',
    suitability: ['hypertrophy', 'fitness', 'powerlifting'],
    pose: 'row_seated',
    busyFallbacks: ['chest_supported_row', 'db_row'],
    equipment: 'cable',
    defaultRatio: '1:1',
    defaultWeight: 50,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Knie leicht gebeugt, aufrechter Rumpf.',
      'Stretch: Schulterblätter vorne bewusst auseinandergleiten lassen.',
      'Zug: Griff zum Bauchnabel führen, Schulterblätter hinten-unten zusammenziehen.',
      'Exzentrik: 2–3 Sek. ohne Oberkörper-Schaukeln nachlassen.'
    ],
    why: 'Baut Rückendichte (Rhomboiden, Trapez, Lat) auf und stabilisiert deine Haltung.',
    mobility: 'Schultern tief halten, Nacken entspannen.'
  },
  chest_supported_row: {
    id: 'chest_supported_row',
    name: 'Brustgestütztes Rudern (Maschine)',
    shortName: 'Ruder-Maschine',
    muscleGroup: 'back',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly', 'powerlifting'],
    pose: 'row_seated',
    busyFallbacks: ['cable_row', 'db_row'],
    equipment: 'machine',
    defaultWeight: 55,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Brustpolster so einstellen, dass die Arme vorne voll gestreckt sind.',
      'Fixierung: Brustbein bleibt fest am Polster kleben.',
      'Zug: Kraftvoll nach hinten rudern, 0,5 Sek. halten.',
      'Exzentrik: 2–3 Sek. vorlassen.'
    ],
    why: 'Null Ermüdung für den unteren Rücken – unschlagbar nach Kniebeugen oder Kreuzheben!',
    mobility: '100 % rückenschonend.'
  },
  db_row: {
    id: 'db_row',
    name: 'Einarmiges Kurzhantelrudern (auf Bank)',
    shortName: 'KH-Rudern einarmig',
    muscleGroup: 'back',
    suitability: ['hypertrophy', 'powerlifting', 'joint_friendly'],
    pose: 'row_bent',
    busyFallbacks: ['chest_supported_row', 'cable_row'],
    equipment: 'dumbbell',
    bilateralDumbbell: false,
    defaultWeight: 24,
    core: false,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Knie und Hand stabil auf Flachbank stützen, Rücken flach.',
      'Stretch: Hantel unten aushängen lassen.',
      'Zug: Im Bogen Richtung Hüfttasche ziehen.',
      'Exzentrik: 2 Sek. kontrolliert ablassen.'
    ],
    why: 'Immer ohne Wartezeit machbar – gleicht muskuläre Seitenunterschiede aus.',
    mobility: 'Durch die 3-Punkt-Stütze auf der Bank sehr angenehm für die LWS.'
  },

  /* ===================== SCHULTERN & ROTATOREN ===================== */
  shoulder_press_db: {
    id: 'shoulder_press_db',
    name: 'Schulterdrücken sitzend (Kurzhanteln, 75°)',
    shortName: 'KH-Schulterdrücken',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'powerlifting', 'fitness'],
    pose: 'shoulder_press',
    busyFallbacks: ['shoulder_press_machine', 'incline_db'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 16,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Banklehne leicht zurückneigen (~75° statt starr 90°).',
      'Winkel: Ellbogen ca. 30° vor den Körper nehmen (Skapula-Ebene).',
      'Abwärts: Kontrolliert bis auf Kinnhöhe senken.',
      'Antrieb: Kraftvoll über Kopf drücken.'
    ],
    why: 'Baut Überkopfkraft und volle Deltoid-Entwicklung auf.',
    mobility: 'Skapula-Ebene + 75°-Bankwinkel schützen die Schulter vor Impingement.'
  },
  shoulder_press_machine: {
    id: 'shoulder_press_machine',
    name: 'Schulterpresse (Maschine)',
    shortName: 'Schulterpresse',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'shoulder_press',
    busyFallbacks: ['shoulder_press_db', 'lateral_machine'],
    equipment: 'machine',
    defaultWeight: 40,
    core: true,
    isolation: false,
    warmup: false,
    cues: [
      'Setup: Griffe auf Kinnhöhe einstellen, bevorzugt neutralen Parallelgriff wählen.',
      'Bracing: Rücken fest ans Polster drücken.',
      'Antrieb: Gleichmäßig über Kopf strecken.',
      'Exzentrik: 2–3 Sek. kontrolliert ablassen.'
    ],
    why: 'Sichere geführte Alternative, wenn im Kurzhantelbereich alle Bänke besetzt sind.',
    mobility: 'Neutralgriff entlastet die Rotatorenmanschette.'
  },
  lateral_db: {
    id: 'lateral_db',
    name: 'Seitheben (Kurzhanteln)',
    shortName: 'Seitheben (KH)',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'lateral_raise',
    busyFallbacks: ['lateral_cable', 'lateral_machine'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 8,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: 10° Oberkörper-Vorlage, Arme ~25° leicht vor dem Körper.',
      'Antrieb: Hanteln weit im Bogen zur Seite bis Schulterhöhe führen.',
      'Haltung: Schultern tief lassen (kein Nackenziehen).',
      'Exzentrik: 2 Sek. kontrolliert bremsen.'
    ],
    why: 'Unverzichtbar für die seitliche Schulterkappe – überall im Studio sofort ausführbar.',
    mobility: 'Daumen neutral oder minimal höher als kleiner Finger halten.'
  },
  lateral_cable: {
    id: 'lateral_cable',
    name: 'Seitheben einarmig (Kabelzug 2:1)',
    shortName: 'Seitheben (Kabel)',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'lateral_raise',
    busyFallbacks: ['lateral_db', 'lateral_machine'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 10,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Rolle auf Handgelenkshöhe einstellen (Spannung direkt ab Start!).',
      'Antrieb: Arm lang im Bogen bis Schulterhöhe heben.',
      'Exzentrik: Langsam bis vor die gegenüberliegende Hüfte in den Stretch.',
      'Rumpf: Am Turm festhalten für maximale Stabilität.'
    ],
    why: 'Belastet den seitlichen Deltoid genau in der gedehnten Startposition optimal.',
    mobility: 'Feine 2,5-kg-Schritte dank 2:1-Flaschenzug.'
  },
  lateral_machine: {
    id: 'lateral_machine',
    name: 'Seitheben-Maschine',
    shortName: 'Seitheben-Maschine',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'lateral_raise',
    busyFallbacks: ['lateral_db', 'lateral_cable'],
    equipment: 'machine',
    defaultWeight: 25,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Schultergelenk exakt auf Drehpunkthöhe.',
      'Antrieb: Über die Ellbogenpolster nach außen-oben drücken.',
      'Umkehr: Auf Schulterhöhe kurz halten.',
      'Exzentrik: 2 Sek. ablassen.'
    ],
    why: 'Isoliert die seitliche Schulter komplett ohne Griffkraft.',
    mobility: 'Nacken locker lassen.'
  },
  face_pulls: {
    id: 'face_pulls',
    name: 'Face Pulls am Seil (Außenrotation)',
    shortName: 'Face Pulls (Seil)',
    muscleGroup: 'shoulders',
    suitability: ['fitness', 'joint_friendly', 'powerlifting', 'hypertrophy'],
    pose: 'face_pull',
    busyFallbacks: ['reverse_fly_machine', 'rear_delt_db'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 20,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Rolle auf Stirnhöhe, Seil von unten greifen (Daumen zeigen zu dir).',
      'Zug: Seilenden weit auseinander neben die Ohren ziehen („Doppel-Bizeps“).',
      'Halten: Hinten 1 Sek. die Außenrotation spüren.',
      'Exzentrik: 2 Sek. kontrolliert vorlassen.'
    ],
    why: 'Wichtigste Präventionsübung für gesunde Schultern, aufrechte Haltung und hinteren Deltoid.',
    mobility: 'Moderat wählen (12–15 saubere Wdh.), niemals aus dem Rücken reißen.'
  },
  reverse_fly_machine: {
    id: 'reverse_fly_machine',
    name: 'Reverse Butterfly (Maschine)',
    shortName: 'Reverse Butterfly',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'face_pull',
    busyFallbacks: ['face_pulls', 'rear_delt_db'],
    equipment: 'machine',
    defaultWeight: 30,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Brust ans Polster, Arme starten knapp unter Schulterhöhe.',
      'Antrieb: Arme im weiten Bogen nach hinten schieben.',
      'Fokus: Hintere Schulter arbeitet, Schulterblätter nicht verkrampfen.',
      'Exzentrik: 2–3 Sek. nach vorne in den Stretch.'
    ],
    why: 'Schnelle, extrem stabile Alternative zu Face Pulls, falls alle Kabelzüge belegt sind.',
    mobility: 'Schultern weg von den Ohren halten.'
  },
  rear_delt_db: {
    id: 'rear_delt_db',
    name: 'Vorgebeugtes Seitheben auf Schrägbank (KH)',
    shortName: 'Reverse Flys (KH)',
    muscleGroup: 'shoulders',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'face_pull',
    busyFallbacks: ['reverse_fly_machine', 'face_pulls'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 6,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Brust auf 30°-Bank ablegen.',
      'Winkel: Arme 45–60° vom Rumpf abspreizen.',
      'Antrieb: Ellbogen zur Decke führen.',
      'Exzentrik: 2 Sek. ablassen.'
    ],
    why: 'Braucht nur zwei leichte Kurzhanteln – null Wartezeit am Turm.',
    mobility: 'Brustauflage entlastet den unteren Rücken zu 100 %.'
  },

  /* ===================== BIZEPS & TRIZEPS ===================== */
  curl_cable: {
    id: 'curl_cable',
    name: 'Kabel-Bizepscurls (untere Rolle, 2:1)',
    shortName: 'Kabel-Curls',
    muscleGroup: 'biceps',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'curl_standing',
    busyFallbacks: ['incline_db_curl', 'ez_bar_curl'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 20,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Untere Rolle, Seil oder Griff fassen, halben Schritt zurück.',
      'Fixierung: Oberarme bleiben ruhig neben den Rippen.',
      'Konzentrik: Vollständig nach oben curlen.',
      'Exzentrik: 2 Sek. bis in die volle Streckung ablassen.'
    ],
    why: 'Konstante Spannung + gleiche untere Rollenhöhe wie Überkopf-Trizepsstrecken (kein Turm-Umbau!).',
    mobility: 'Volle Streckung unten pflegt die Bizepssehne.'
  },
  incline_db_curl: {
    id: 'incline_db_curl',
    name: 'Schrägbank-Kurzhantelcurls (45–60°)',
    shortName: 'Schrägbank-Curls (KH)',
    muscleGroup: 'biceps',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'curl_incline',
    busyFallbacks: ['curl_cable', 'ez_bar_curl'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 10,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Auf 45–60°-Bank zurücklehnen, Arme hängen senkrecht hinter dem Rumpf.',
      'Fixierung: Ellbogen bleiben hinten!',
      'Konzentrik: Sauber curlen mit Eindrehen (Supination).',
      'Exzentrik: 2–3 Sek. in den tiefen Stretch ablassen.'
    ],
    why: 'Maximaler Stretch des langen Bizepskopfes – und sofort frei, wenn der Kabelturm besetzt ist.',
    mobility: 'Moderat starten, da die gedehnte Position ungewohnt intensiv ist.'
  },
  ez_bar_curl: {
    id: 'ez_bar_curl',
    name: 'SZ-Curls im Stehen',
    shortName: 'SZ-Curls',
    muscleGroup: 'biceps',
    suitability: ['hypertrophy', 'fitness'],
    pose: 'curl_standing',
    busyFallbacks: ['incline_db_curl', 'curl_cable'],
    equipment: 'barbell',
    plateBaseWeight: 10,
    defaultWeight: 27.5,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Gewinkelte SZ-Stange im Halbsupinations-Griff fassen.',
      'Haltung: Bauch und Gesäß fest – kein Rückenschwung.',
      'Konzentrik: Vor die Schultern beugen.',
      'Exzentrik: 2 Sek. ganz strecken.'
    ],
    why: 'Schwere Grundisolation für Bizeps & Brachialis.',
    mobility: 'SZ-Winkel entlastet die Handgelenke deutlich gegenüber geraden Stangen.'
  },
  oh_triceps_cable: {
    id: 'oh_triceps_cable',
    name: 'Überkopf-Trizepsstrecken am Seil (untere/mittlere Rolle)',
    shortName: 'Überkopf-Trizeps (Seil)',
    muscleGroup: 'triceps',
    suitability: ['hypertrophy', 'joint_friendly'],
    pose: 'triceps_overhead',
    busyFallbacks: ['db_overhead_triceps', 'triceps_pushdown'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 20,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Mit dem Rücken zum Turm im Ausfallschritt, Seil hinter dem Kopf.',
      'Antrieb: Unterarme schräg nach vorne-oben voll durchstrecken.',
      'Exzentrik: 2–3 Sek. tief hinter den Kopf sinken lassen.',
      'Ellbogen: Angenehm ~30° geöffnet ruhig halten.'
    ],
    why: 'Überlegener Muskelaufbau durch maximale Dehnung des langen Trizepskopfes – ohne Rollen-Umbau nach Kabel-Curls!',
    mobility: 'Sehr ellbogenfreundlich durch die Seilführung.'
  },
  triceps_pushdown: {
    id: 'triceps_pushdown',
    name: 'Kabel-Trizepsdrücken nach unten (Seil)',
    shortName: 'Trizepsdrücken (Seil)',
    muscleGroup: 'triceps',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly', 'powerlifting'],
    pose: 'triceps_pushdown',
    busyFallbacks: ['oh_triceps_cable', 'db_overhead_triceps'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 25,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Obere Rolle, leichte Vorlage, Ellbogen neben den Rippen.',
      'Antrieb: Nach unten durchdrücken, Seilenden unten leicht spreizen.',
      'Schultern: Tief verankert lassen.',
      'Exzentrik: Kontrolliert hochbeugen.'
    ],
    why: 'Klassische, schulterneutrale Trizeps-Isolation.',
    mobility: 'Perfekt, falls Überkopfbewegungen unangenehm sind.'
  },
  db_overhead_triceps: {
    id: 'db_overhead_triceps',
    name: 'Kurzhantel-Trizepsstrecken / French Press (auf Bank)',
    shortName: 'KH-Trizepsstrecken',
    muscleGroup: 'triceps',
    suitability: ['hypertrophy', 'fitness'],
    pose: 'triceps_overhead',
    busyFallbacks: ['oh_triceps_cable', 'triceps_pushdown'],
    equipment: 'dumbbell',
    bilateralDumbbell: true,
    defaultWeight: 10,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Auf Bank zurücklegen, Kurzhanteln im Hammergriff.',
      'Abwärts: Oberarme 15° nach hinten neigen, neben den Kopf beugen.',
      'Antrieb: Aus dem Ellbogen wieder strecken.',
      'Kontrolle: Ruhige Exzentrik.'
    ],
    why: 'Direkt im Supersatz mit Schrägbank-Curls auf derselben Bank ausführbar!',
    mobility: 'Neutraler Hammergriff schützt vor Ellbogenreizungen.'
  },

  /* ===================== BAUCH & WADEN ===================== */
  calf_raise_standing: {
    id: 'calf_raise_standing',
    name: 'Wadenheben stehend / an der Beinpresse',
    shortName: 'Wadenheben (gestreckt)',
    muscleGroup: 'core_calves',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'calf_raise',
    busyFallbacks: ['calf_raise_seated'],
    equipment: 'machine',
    defaultWeight: 60,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Fußballen sicher auf der Kante platzieren, Knie fast gestreckt lassen.',
      'Stretch (Wichtig!): Unten 2 volle Sekunden tief in die Wadendehnung einsinken (kein Wippen!).',
      'Antrieb: Kraftvoll ganz hoch auf den Großzehballen drücken (1 Sek. halten).',
      'Kontrolle: Langsam wieder absenken.'
    ],
    why: 'Trainiert Gastrocnemius & Soleus UND verbessert durch die 2-Sekunden-Dehnung unten aktiv deine Sprunggelenks-Mobilität für Kniebeugen!',
    mobility: 'Die Pause im untersten Punkt verhindert Achillessehnen-Federn und mobilisiert dein Sprunggelenk.'
  },
  calf_raise_seated: {
    id: 'calf_raise_seated',
    name: 'Wadenheben sitzend (Maschine)',
    shortName: 'Wadenheben sitzend',
    muscleGroup: 'core_calves',
    suitability: ['hypertrophy', 'fitness', 'joint_friendly'],
    pose: 'calf_raise',
    busyFallbacks: ['calf_raise_standing'],
    equipment: 'machine',
    defaultWeight: 35,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Kniepolster knapp über den Knien feststellen.',
      'Stretch: Unten 2 Sek. tief dehnen.',
      'Konzentrik: Vollständig hochdrücken.',
      'Exzentrik: Kontrolliert ablassen.'
    ],
    why: 'Isoliert den tieferliegenden M. soleus.',
    mobility: 'Fördert direkt deine Knee-to-Wall-Beweglichkeit.'
  },
  cable_crunch: {
    id: 'cable_crunch',
    name: 'Kniende Kabel-Crunches / Bauchmaschine',
    shortName: 'Kabel-Crunch / Bauch',
    muscleGroup: 'core_calves',
    suitability: ['hypertrophy', 'fitness', 'powerlifting', 'joint_friendly'],
    pose: 'core_crunch',
    busyFallbacks: ['ab_machine'],
    equipment: 'cable',
    defaultRatio: '2:1',
    defaultWeight: 35,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Vor dem hohen Kabelturm knien, Seil neben den Schläfen fixieren.',
      'Hüfte: Oberschenkel bleiben ruhig – nicht einfach mit dem Po auf die Fersen setzen!',
      'Konzentrik: Brustbein aktiv Richtung Bauchnabel einrollen (Wirbelsäulen-Flexion).',
      'Exzentrik: 2–3 Sek. Wirbel für Wirbel in den Bauch-Stretch aufrollen.'
    ],
    why: 'Progressiv beladbares Bauchtraining ohne Hüftbeuger-Dominanz (im Gegensatz zu Sit-ups mit eingeklemmten Füßen!).',
    mobility: 'Schont deine verkürzten Hüftbeuger, weil ausschließlich der gerade Bauchmuskel arbeitet.'
  },
  ab_machine: {
    id: 'ab_machine',
    name: 'Bauchmaschine sitzend (Crunch-Maschine)',
    shortName: 'Bauchmaschine',
    muscleGroup: 'core_calves',
    suitability: ['fitness', 'hypertrophy', 'joint_friendly'],
    pose: 'core_crunch',
    busyFallbacks: ['cable_crunch'],
    equipment: 'machine',
    defaultWeight: 35,
    core: false,
    isolation: true,
    warmup: false,
    cues: [
      'Setup: Drehachse der Maschine auf Höhe des Bauchnabels/unteren Rippenbogens.',
      'Konzentrik: Rippen aktiv Richtung Becken einrollen und ausatmen.',
      'Halten: Unten 1 Sek. hart kontrahieren.',
      'Exzentrik: Kontrolliert öffnen.'
    ],
    why: 'Schnelle, geführte Rumpfkräftigung direkt am Steckgewicht.',
    mobility: 'Beine locker lassen, damit nicht der Hüftbeuger zieht.'
  }
};

/* ==========================================================================
   5 TRAININGSPLÄNE FÜR UNTERSCHIEDLICHE PROFILE & ZIELE
   ========================================================================== */
export const TRAINING_PLANS = {
  gk_hybrid: {
    id: 'gk_hybrid',
    name: 'McFit Ganzkörper A/B – Hybrid (Empfehlung)',
    badge: 'Allrounder · Kraft & Aufbau',
    recommendedMode: 'hybrid',
    frequency: '2–4× pro Woche (rollierend)',
    duration: 'ca. 45–55 Min. (Minimal: 20 Min.)',
    audience: 'Ideal ab 35+ und Berufstätige: Verbindet schwere Grundübungs-Kraft mit gelenkfreundlichem Muskelaufbau und Schulterprävention.',
    dayOrder: ['A', 'B'],
    days: {
      A: {
        title: 'Knie-Dominanz, Horizontaldruck & Schulterbalance',
        primerType: 'squat',
        slots: [
          { slotId: 'A1', label: '1 · Beine (Knie-dominant)', core: true, defaultExId: 'squat_bb', alternatives: ['squat_bb', 'hack_squat', 'leg_press_45', 'goblet_squat_db'] },
          { slotId: 'A2', label: '2 · Brust (Horizontaldruck)', core: true, defaultExId: 'bench_bb', alternatives: ['bench_bb', 'bench_db', 'chest_press'] },
          { slotId: 'A3', label: '3 · Rückenbreite (Vertikalzug)', core: false, defaultExId: 'lat_pulldown', alternatives: ['lat_pulldown', 'lat_pulldown_neutral', 'pullup_machine'] },
          { slotId: 'A4', label: '4 · Beinrückseite (Stretch)', core: false, defaultExId: 'leg_curl_seated', alternatives: ['leg_curl_seated', 'leg_curl_lying', 'back_extension'] },
          { slotId: 'A5', label: '5a · Seitliche Schulter (Supersatz)', core: false, supersetTag: 'Schulter-Supersatz', defaultExId: 'lateral_db', alternatives: ['lateral_db', 'lateral_cable', 'lateral_machine'] },
          { slotId: 'A6', label: '5b · Hintere Schulter & Rotatoren', core: false, supersetTag: 'Schulter-Supersatz', defaultExId: 'face_pulls', alternatives: ['face_pulls', 'reverse_fly_machine', 'rear_delt_db'] }
        ]
      },
      B: {
        title: 'Hüft-Dominanz, Schrägbank/Rudern & Arme',
        primerType: 'hinge',
        slots: [
          { slotId: 'B1', label: '1 · Hintere Kette (Hinge)', core: true, defaultExId: 'rdl_bb', alternatives: ['rdl_bb', 'deadlift_conv', 'rdl_db', 'hip_thrust_machine'] },
          { slotId: 'B2', label: '2 · Obere Brust / Schulterdruck', core: true, defaultExId: 'incline_db', alternatives: ['incline_db', 'incline_bb', 'shoulder_press_db', 'shoulder_press_machine'] },
          { slotId: 'B3', label: '3 · Rückendichte (Horizontalzug)', core: false, defaultExId: 'cable_row', alternatives: ['cable_row', 'chest_supported_row', 'db_row'] },
          { slotId: 'B4', label: '4 · Quadrizeps-Isolation', core: false, defaultExId: 'leg_ext', alternatives: ['leg_ext', 'bulgarian_split_squat'] },
          { slotId: 'B5', label: '5a · Bizeps (Supersatz ohne Umbau)', core: false, supersetTag: 'Arm-Supersatz', defaultExId: 'curl_cable', alternatives: ['curl_cable', 'incline_db_curl', 'ez_bar_curl'] },
          { slotId: 'B6', label: '5b · Trizeps (Supersatz ohne Umbau)', core: false, supersetTag: 'Arm-Supersatz', defaultExId: 'oh_triceps_cable', alternatives: ['oh_triceps_cable', 'triceps_pushdown', 'db_overhead_triceps'] }
        ]
      }
    }
  },

  powerlifting_abc: {
    id: 'powerlifting_abc',
    name: 'Powerlifting & Maximalkraft A/B/C',
    badge: 'Powerlifting · SBD Fokus',
    recommendedMode: 'powerlifting',
    frequency: '3× pro Woche',
    duration: 'ca. 60 Min.',
    audience: 'Für Kraftsportler mit Fokus auf maximale E1RM-Steigerung in Kniebeuge, Bankdrücken und Kreuzheben inklusive pausierter Technik-Varianten.',
    dayOrder: ['PL1', 'PL2', 'PL3'],
    days: {
      PL1: {
        title: 'Tag 1: Schwere Kniebeuge & Wettkampf-Bankdrücken',
        primerType: 'squat',
        slots: [
          { slotId: 'PL1_1', label: '1 · Haupt-Kniebeuge (Schwer)', core: true, defaultExId: 'squat_bb', alternatives: ['squat_bb', 'hack_squat'] },
          { slotId: 'PL1_2', label: '2 · Pausiertes Bankdrücken', core: true, defaultExId: 'paused_bench_bb', alternatives: ['paused_bench_bb', 'bench_bb', 'bench_db'] },
          { slotId: 'PL1_3', label: '3 · Brustgestütztes Rudern', core: false, defaultExId: 'chest_supported_row', alternatives: ['chest_supported_row', 'cable_row', 'db_row'] },
          { slotId: 'PL1_4', label: '4 · Beinbeuger sitzend', core: false, defaultExId: 'leg_curl_seated', alternatives: ['leg_curl_seated', 'leg_curl_lying'] },
          { slotId: 'PL1_5', label: '5 · Face Pulls (Schulter-Schutz)', core: false, defaultExId: 'face_pulls', alternatives: ['face_pulls', 'reverse_fly_machine'] }
        ]
      },
      PL2: {
        title: 'Tag 2: Schweres Kreuzheben & Schräg-/Überkopfdruck',
        primerType: 'hinge',
        slots: [
          { slotId: 'PL2_1', label: '1 · Klassisches Kreuzheben', core: true, defaultExId: 'deadlift_conv', alternatives: ['deadlift_conv', 'rdl_bb'] },
          { slotId: 'PL2_2', label: '2 · Schrägbankdrücken (LH/KH)', core: true, defaultExId: 'incline_bb', alternatives: ['incline_bb', 'incline_db', 'shoulder_press_db'] },
          { slotId: 'PL2_3', label: '3 · Latzug Parallelgriff', core: false, defaultExId: 'lat_pulldown_neutral', alternatives: ['lat_pulldown_neutral', 'lat_pulldown', 'pullup_machine'] },
          { slotId: 'PL2_4', label: '4 · 45°-Beinpresse (Beinvolumen)', core: false, defaultExId: 'leg_press_45', alternatives: ['leg_press_45', 'bulgarian_split_squat'] },
          { slotId: 'PL2_5', label: '5 · Rumpf / Kabel-Crunch', core: false, defaultExId: 'cable_crunch', alternatives: ['cable_crunch', 'ab_machine'] }
        ]
      },
      PL3: {
        title: 'Tag 3: Technik-Squat (Paused), Schweres Bankdrücken & Arme',
        primerType: 'squat',
        slots: [
          { slotId: 'PL3_1', label: '1 · Pausierte Kniebeuge (Technik)', core: true, defaultExId: 'paused_squat_bb', alternatives: ['paused_squat_bb', 'hack_squat', 'leg_press_45'] },
          { slotId: 'PL3_2', label: '2 · Flachbankdrücken (Top-Kraft)', core: true, defaultExId: 'bench_bb', alternatives: ['bench_bb', 'paused_bench_bb', 'chest_press'] },
          { slotId: 'PL3_3', label: '3 · Rumänisches Kreuzheben (KH/LH)', core: false, defaultExId: 'rdl_db', alternatives: ['rdl_db', 'rdl_bb', 'back_extension'] },
          { slotId: 'PL3_4', label: '4a · Trizeps-Kraft (Supersatz)', core: false, supersetTag: 'Lockout-Supersatz', defaultExId: 'triceps_pushdown', alternatives: ['triceps_pushdown', 'oh_triceps_cable', 'db_overhead_triceps'] },
          { slotId: 'PL3_5', label: '4b · Bizeps / Ellbogen-Schutz', core: false, supersetTag: 'Lockout-Supersatz', defaultExId: 'ez_bar_curl', alternatives: ['ez_bar_curl', 'curl_cable', 'incline_db_curl'] }
        ]
      }
    }
  },

  bodybuilding_ok_uk: {
    id: 'bodybuilding_ok_uk',
    name: 'Bodybuilding Oberkörper / Unterkörper (4er-Split)',
    badge: 'Hypertrophie & Ästhetik',
    recommendedMode: 'bodybuilding',
    frequency: '3–4× pro Woche (OK1 → UK1 → OK2 → UK2)',
    duration: 'ca. 50–60 Min.',
    audience: 'Für maximalen Muskelaufbau über alle Partien inkl. Stretch-Hypertrophie, seitlicher/hinterer Schulter, Waden und Bauch.',
    dayOrder: ['OK1', 'UK1', 'OK2', 'UK2'],
    days: {
      OK1: {
        title: 'Oberkörper 1: Brust-Fokus, Rückenbreite & Arme',
        primerType: 'upper',
        slots: [
          { slotId: 'OK1_1', label: '1 · Schrägbankdrücken (30°)', core: true, defaultExId: 'incline_db', alternatives: ['incline_db', 'incline_bb', 'chest_press'] },
          { slotId: 'OK1_2', label: '2 · Latzug breit / Parallelgriff', core: true, defaultExId: 'lat_pulldown', alternatives: ['lat_pulldown', 'lat_pulldown_neutral', 'pullup_machine'] },
          { slotId: 'OK1_3', label: '3 · Butterfly / Kabel-Flys (Stretch)', core: false, defaultExId: 'pec_deck', alternatives: ['pec_deck', 'cable_fly', 'chest_press'] },
          { slotId: 'OK1_4', label: '4 · Brustgestütztes Rudern', core: false, defaultExId: 'chest_supported_row', alternatives: ['chest_supported_row', 'cable_row', 'db_row'] },
          { slotId: 'OK1_5', label: '5a · Seitheben (Supersatz)', core: false, supersetTag: 'Delts & Arme', defaultExId: 'lateral_cable', alternatives: ['lateral_cable', 'lateral_db', 'lateral_machine'] },
          { slotId: 'OK1_6', label: '5b · Überkopf-Trizepsstrecken', core: false, supersetTag: 'Delts & Arme', defaultExId: 'oh_triceps_cable', alternatives: ['oh_triceps_cable', 'db_overhead_triceps', 'triceps_pushdown'] }
        ]
      },
      UK1: {
        title: 'Unterkörper 1: Quadrizeps-Fokus, Beinbeuger & Waden',
        primerType: 'squat',
        slots: [
          { slotId: 'UK1_1', label: '1 · Hackenschmidt / Kniebeuge', core: true, defaultExId: 'hack_squat', alternatives: ['hack_squat', 'squat_bb', 'leg_press_45'] },
          { slotId: 'UK1_2', label: '2 · Beinbeuger sitzend (Stretch)', core: true, defaultExId: 'leg_curl_seated', alternatives: ['leg_curl_seated', 'leg_curl_lying'] },
          { slotId: 'UK1_3', label: '3 · Beinstrecker (Rectus femoris)', core: false, defaultExId: 'leg_ext', alternatives: ['leg_ext', 'bulgarian_split_squat'] },
          { slotId: 'UK1_4', label: '4 · Rumän. Kreuzheben (KH)', core: false, defaultExId: 'rdl_db', alternatives: ['rdl_db', 'back_extension', 'hip_thrust_machine'] },
          { slotId: 'UK1_5', label: '5 · Wadenheben (2s Stretch unten)', core: false, defaultExId: 'calf_raise_standing', alternatives: ['calf_raise_standing', 'calf_raise_seated'] }
        ]
      },
      OK2: {
        title: 'Oberkörper 2: Schulter-Fokus, Rückendichte & Bizeps',
        primerType: 'upper',
        slots: [
          { slotId: 'OK2_1', label: '1 · Schulterdrücken (75° KH / Maschine)', core: true, defaultExId: 'shoulder_press_db', alternatives: ['shoulder_press_db', 'shoulder_press_machine', 'incline_db'] },
          { slotId: 'OK2_2', label: '2 · Kabelrudern sitzend', core: true, defaultExId: 'cable_row', alternatives: ['cable_row', 'chest_supported_row', 'db_row'] },
          { slotId: 'OK2_3', label: '3 · Flachbankdrücken (KH / Maschine)', core: false, defaultExId: 'bench_db', alternatives: ['bench_db', 'chest_press', 'bench_bb'] },
          { slotId: 'OK2_4', label: '4a · Reverse Butterfly / Face Pulls', core: false, supersetTag: 'Schulter & Bizeps', defaultExId: 'reverse_fly_machine', alternatives: ['reverse_fly_machine', 'face_pulls', 'rear_delt_db'] },
          { slotId: 'OK2_5', label: '4b · Schrägbank-Curls (Stretch)', core: false, supersetTag: 'Schulter & Bizeps', defaultExId: 'incline_db_curl', alternatives: ['incline_db_curl', 'curl_cable', 'ez_bar_curl'] }
        ]
      },
      UK2: {
        title: 'Unterkörper 2: Hinge, Gluteus, Split Squats & Bauch',
        primerType: 'hinge',
        slots: [
          { slotId: 'UK2_1', label: '1 · Rumänisches Kreuzheben (LH)', core: true, defaultExId: 'rdl_bb', alternatives: ['rdl_bb', 'hip_thrust_machine', 'rdl_db'] },
          { slotId: 'UK2_2', label: '2 · 45°-Beinpresse', core: true, defaultExId: 'leg_press_45', alternatives: ['leg_press_45', 'hack_squat', 'goblet_squat_db'] },
          { slotId: 'UK2_3', label: '3 · Bulgarian Split Squats / Ausfallschritte', core: false, defaultExId: 'bulgarian_split_squat', alternatives: ['bulgarian_split_squat', 'leg_ext', 'hip_thrust_machine'] },
          { slotId: 'UK2_4', label: '4a · Wadenheben sitzend (Supersatz)', core: false, supersetTag: 'Waden & Core', defaultExId: 'calf_raise_seated', alternatives: ['calf_raise_seated', 'calf_raise_standing'] },
          { slotId: 'UK2_5', label: '4b · Kabel-Crunch / Bauchmaschine', core: false, supersetTag: 'Waden & Core', defaultExId: 'cable_crunch', alternatives: ['cable_crunch', 'ab_machine'] }
        ]
      }
    }
  },

  joint_fitness_35: {
    id: 'joint_fitness_35',
    name: 'Fitness, Rücken- & Gelenkgesundheit 35+ (A/B)',
    badge: '100 % Gelenk- & Rückenschonend',
    recommendedMode: 'hybrid',
    frequency: '2–3× pro Woche',
    duration: 'ca. 40 Min.',
    audience: 'Geführte Maschinen & Kabel ohne axiale Wirbelsäulenkompression – null Wartezeit am Squat Rack, ideal für Schreibtischtäter und empfindliche Gelenke.',
    dayOrder: ['FA', 'FB'],
    days: {
      FA: {
        title: 'Gelenk-Fit A: Beinpresse, Brustpresse, Lat & Haltung',
        primerType: 'squat',
        slots: [
          { slotId: 'FA1', label: '1 · 45°-Beinpresse (Wirbelsäulenfrei)', core: true, defaultExId: 'leg_press_45', alternatives: ['leg_press_45', 'goblet_squat_db', 'hack_squat'] },
          { slotId: 'FA2', label: '2 · Brustpresse (Maschine)', core: true, defaultExId: 'chest_press', alternatives: ['chest_press', 'bench_db', 'pec_deck'] },
          { slotId: 'FA3', label: '3 · Latzug Parallelgriff (Schulterfreundlich)', core: false, defaultExId: 'lat_pulldown_neutral', alternatives: ['lat_pulldown_neutral', 'pullup_machine', 'lat_pulldown'] },
          { slotId: 'FA4', label: '4 · Beinbeuger sitzend', core: false, defaultExId: 'leg_curl_seated', alternatives: ['leg_curl_seated', 'leg_curl_lying'] },
          { slotId: 'FA5', label: '5a · Face Pulls (Außenrotation)', core: false, supersetTag: 'Haltung & Core', defaultExId: 'face_pulls', alternatives: ['face_pulls', 'reverse_fly_machine'] },
          { slotId: 'FA6', label: '5b · Bauchmaschine / Kabel-Crunch', core: false, supersetTag: 'Haltung & Core', defaultExId: 'ab_machine', alternatives: ['ab_machine', 'cable_crunch'] }
        ]
      },
      FB: {
        title: 'Gelenk-Fit B: Gesäß/Rückenstrecker, Schrägbank & Ruder-Maschine',
        primerType: 'hinge',
        slots: [
          { slotId: 'FB1', label: '1 · Hip Thrust Maschine / 45°-Rückenstrecker', core: true, defaultExId: 'hip_thrust_machine', alternatives: ['hip_thrust_machine', 'back_extension', 'rdl_db'] },
          { slotId: 'FB2', label: '2 · Schulterpresse / 30°-KH-Bank', core: true, defaultExId: 'shoulder_press_machine', alternatives: ['shoulder_press_machine', 'incline_db', 'chest_press'] },
          { slotId: 'FB3', label: '3 · Brustgestütztes Rudern (LWS-frei)', core: false, defaultExId: 'chest_supported_row', alternatives: ['chest_supported_row', 'cable_row', 'db_row'] },
          { slotId: 'FB4', label: '4 · Beinstrecker (Maschine)', core: false, defaultExId: 'leg_ext', alternatives: ['leg_ext', 'bulgarian_split_squat'] },
          { slotId: 'FB5', label: '5a · Seitheben-Maschine / KH', core: false, supersetTag: 'Schulter & Arme', defaultExId: 'lateral_machine', alternatives: ['lateral_machine', 'lateral_db', 'lateral_cable'] },
          { slotId: 'FB6', label: '5b · Kabel-Curls / Trizepsdrücken', core: false, supersetTag: 'Schulter & Arme', defaultExId: 'curl_cable', alternatives: ['curl_cable', 'triceps_pushdown'] }
        ]
      }
    }
  },

  express_busy: {
    id: 'express_busy',
    name: 'Express Busy-Pro (25-Minuten-Plan A/B)',
    badge: 'Maximaler Effekt in 25 Min.',
    recommendedMode: 'hybrid',
    frequency: '2–3× pro Woche',
    duration: 'ca. 25–30 Min.',
    audience: 'Für stressige Lebensphasen: 2 schwere Hauptübungen + 1 cleverer Antagonisten-Supersatz decken in unter 30 Minuten den kompletten Körper ab.',
    dayOrder: ['EA', 'EB'],
    days: {
      EA: {
        title: 'Express A: Kniebeuge/Beinpresse + Druck/Zug-Supersatz',
        primerType: 'squat',
        slots: [
          { slotId: 'EA1', label: '1 · Bein-Hauptübung', core: true, defaultExId: 'leg_press_45', alternatives: ['leg_press_45', 'squat_bb', 'hack_squat'] },
          { slotId: 'EA2', label: '2a · Brustdruck (Supersatz)', core: true, supersetTag: 'Oberkörper-Supersatz', defaultExId: 'bench_db', alternatives: ['bench_db', 'chest_press', 'bench_bb'] },
          { slotId: 'EA3', label: '2b · Vertikalzug (Supersatz)', core: false, supersetTag: 'Oberkörper-Supersatz', defaultExId: 'lat_pulldown_neutral', alternatives: ['lat_pulldown_neutral', 'pullup_machine', 'chest_supported_row'] },
          { slotId: 'EA4', label: '3 · Face Pulls / Seitheben', core: false, defaultExId: 'face_pulls', alternatives: ['face_pulls', 'lateral_db', 'reverse_fly_machine'] }
        ]
      },
      EB: {
        title: 'Express B: Hinge + Schrägbank/Rudern-Supersatz',
        primerType: 'hinge',
        slots: [
          { slotId: 'EB1', label: '1 · Hintere Kette (RDL / Hip Thrust)', core: true, defaultExId: 'rdl_db', alternatives: ['rdl_db', 'rdl_bb', 'hip_thrust_machine'] },
          { slotId: 'EB2', label: '2a · Schrägbank / Schulterdruck (Supersatz)', core: true, supersetTag: 'Oberkörper-Supersatz', defaultExId: 'incline_db', alternatives: ['incline_db', 'shoulder_press_machine', 'chest_press'] },
          { slotId: 'EB3', label: '2b · Ruder-Maschine / Kabelrudern', core: false, supersetTag: 'Oberkörper-Supersatz', defaultExId: 'chest_supported_row', alternatives: ['chest_supported_row', 'cable_row', 'db_row'] },
          { slotId: 'EB4', label: '3 · Beinbeuger / Beinstrecker', core: false, defaultExId: 'leg_curl_seated', alternatives: ['leg_curl_seated', 'leg_ext'] }
        ]
      }
    }
  }
};

// Rückwärtskompatibler Alias für den Standardplan
export const WORKOUT_SLOTS = TRAINING_PLANS.gk_hybrid.days;

export const LEGACY_ID_MAP = {
  squat: 'squat_bb',
  bench: 'bench_bb',
  latpulldown: 'lat_pulldown',
  legcurl: 'leg_curl_lying',
  lateralraise: 'lateral_db',
  deadlift: 'rdl_bb',
  incline_db: 'incline_db',
  cablerow: 'cable_row',
  legext: 'leg_ext',
  cable_curl: 'curl_cable',
  cable_triceps: 'triceps_pushdown'
};

/* Symptom Analysis Engine v2
 * Intelligent condition-specific analysis:
 * 1. Classifies symptoms into heart / diabetes / both / unrelated
 * 2. Generates ONLY condition-relevant follow-up questions
 * 3. Context-aware adaptive questioning based on previous answers
 * 4. Stops when enough data is collected for prediction
 */

// ── Symptom Database ──────────────────────────────────────────────
const SYMPTOM_DB = {
  // Diabetes-only symptoms
  frequent_urination: {
    keywords: ['frequent urination', 'urinate often', 'urinating a lot', 'peeing a lot', 'bathroom often', 'polyuria'],
    category: 'diabetes', weight: 3
  },
  excessive_thirst: {
    keywords: ['thirsty', 'thirst', 'drinking a lot', 'dry mouth', 'polydipsia', 'excessive thirst'],
    category: 'diabetes', weight: 3
  },
  unexplained_weight_loss: {
    keywords: ['weight loss', 'losing weight', 'lost weight', 'getting thin', 'unintentional weight loss'],
    category: 'diabetes', weight: 2
  },
  increased_hunger: {
    keywords: ['hungry', 'hunger', 'eating a lot', 'always hungry', 'increased appetite', 'polyphagia'],
    category: 'diabetes', weight: 2
  },
  blurred_vision: {
    keywords: ['blurred vision', 'blurry vision', 'vision problems', 'can\'t see clearly', 'eyesight'],
    category: 'diabetes', weight: 2
  },
  slow_healing: {
    keywords: ['slow healing', 'wounds heal slowly', 'cuts heal slowly', 'sores', 'infections'],
    category: 'diabetes', weight: 2
  },
  numbness_tingling: {
    keywords: ['numbness', 'tingling', 'pins and needles', 'numb feet', 'numb hands', 'neuropathy'],
    category: 'diabetes', weight: 2
  },
  dark_patches: {
    keywords: ['dark patches', 'dark skin', 'acanthosis', 'skin darkening', 'dark neck'],
    category: 'diabetes', weight: 2
  },
  frequent_infections: {
    keywords: ['frequent infections', 'yeast infection', 'urinary infection', 'skin infection', 'recurring infection'],
    category: 'diabetes', weight: 2
  },

  // Heart-only symptoms
  chest_pain: {
    keywords: ['chest pain', 'chest pressure', 'chest tightness', 'chest discomfort', 'angina', 'pain in chest'],
    category: 'heart', weight: 5
  },
  shortness_of_breath: {
    keywords: ['shortness of breath', 'breathless', 'breathing difficulty', 'can\'t breathe', 'breathe hard', 'dyspnea', 'difficulty breathing'],
    category: 'heart', weight: 4
  },
  irregular_heartbeat: {
    keywords: ['irregular heartbeat', 'heart racing', 'palpitations', 'heart pounding', 'arrhythmia', 'heart flutter', 'fast heart', 'skipping beats'],
    category: 'heart', weight: 3
  },
  arm_pain: {
    keywords: ['arm pain', 'left arm pain', 'pain in arm', 'jaw pain', 'neck pain', 'shoulder pain', 'radiating pain'],
    category: 'heart', weight: 4
  },
  cold_sweats: {
    keywords: ['cold sweats', 'sweating', 'clammy', 'night sweats', 'breaking out in sweat'],
    category: 'heart', weight: 3
  },
  swelling: {
    keywords: ['swelling', 'swollen ankles', 'swollen feet', 'swollen legs', 'edema', 'fluid retention'],
    category: 'heart', weight: 2
  },
  dizziness: {
    keywords: ['dizzy', 'dizziness', 'lightheaded', 'lightheadedness', 'vertigo', 'faint', 'fainting'],
    category: 'heart', weight: 3
  },
  nausea: {
    keywords: ['nausea', 'nauseous', 'feeling sick', 'vomiting', 'throwing up'],
    category: 'heart', weight: 2
  },
  jaw_pain: {
    keywords: ['jaw pain', 'jaw ache', 'jaw discomfort'],
    category: 'heart', weight: 3
  },

  // Shared symptoms (can indicate either)
  fatigue: {
    keywords: ['fatigue', 'tired', 'exhausted', 'no energy', 'weakness', 'lethargic', 'worn out'],
    category: 'both', weight: 2
  },
  headache: {
    keywords: ['headache', 'head pain', 'migraine', 'head hurts'],
    category: 'both', weight: 1
  }
};

// ── Condition-Specific Follow-Up Questions ─────────────────────────
// Heart questions ONLY
const HEART_QUESTIONS = {
  chest_pain_location: {
    question: "Can you describe where exactly you feel the chest pain? Is it on the left side, center, or all across?",
    options: ['Left side / center of chest', 'Across the whole chest', 'Right side or variable'],
    scores: [5, 4, 1],
    triggeredBy: ['chest_pain'],
    leadsTo: { 0: ['chest_pain_duration', 'chest_pain_severity'], 1: ['chest_pain_duration', 'chest_pain_severity'], 2: [] }
  },
  chest_pain_duration: {
    question: "How long does the chest pain typically last when it occurs?",
    options: ['More than 20 minutes continuously', '5 to 20 minutes', 'Less than 5 minutes'],
    scores: [5, 3, 1]
  },
  chest_pain_severity: {
    question: "How would you rate the intensity of your chest pain?",
    options: ['Severe — feels like crushing or squeezing', 'Moderate — clearly uncomfortable', 'Mild — slight discomfort'],
    scores: [5, 3, 1],
    leadsTo: { 0: ['arm_radiation', 'sweating_with_pain'], 1: ['exertion_trigger'], 2: [] }
  },
  arm_radiation: {
    question: "Does the pain spread to your left arm, shoulder, jaw, or neck?",
    options: ['Yes, clearly radiates to arm/jaw/neck', 'Some mild spreading', 'No, pain stays in the chest'],
    scores: [5, 2, 0]
  },
  sweating_with_pain: {
    question: "Do you break out in a cold sweat when the chest pain occurs?",
    options: ['Yes, significant cold sweats', 'Slightly sweaty', 'No sweating with pain'],
    scores: [4, 1, 0]
  },
  exertion_trigger: {
    question: "Does physical activity or exertion trigger or worsen your symptoms?",
    options: ['Yes, symptoms start or worsen with activity', 'Somewhat related to activity', 'No, symptoms occur even at rest'],
    scores: [3, 2, 4]
  },
  breathing_at_rest: {
    question: "Do you experience shortness of breath even when resting or lying down?",
    options: ['Yes, even at rest', 'Only during physical activity', 'No breathing issues'],
    scores: [5, 2, 0],
    triggeredBy: ['shortness_of_breath']
  },
  breathing_when_lying: {
    question: "Does your breathing worsen when you lie down flat?",
    options: ['Yes, I need to prop myself up', 'Slightly worse', 'No difference'],
    scores: [4, 2, 0],
    triggeredBy: ['shortness_of_breath']
  },
  palpitation_frequency: {
    question: "How often do you experience heart racing or palpitations?",
    options: ['Daily or almost daily', 'A few times a week', 'Occasionally'],
    scores: [4, 2, 1],
    triggeredBy: ['irregular_heartbeat']
  },
  fainting_episodes: {
    question: "Have you experienced any episodes of fainting or near-fainting?",
    options: ['Yes, I have fainted', 'Felt very close to fainting', 'No fainting episodes'],
    scores: [5, 3, 0]
  },
  leg_swelling: {
    question: "Have you noticed swelling in your ankles, legs, or feet?",
    options: ['Yes, noticeable and persistent', 'Mild occasional swelling', 'No swelling'],
    scores: [3, 1, 0],
    triggeredBy: ['swelling']
  },
  heart_family_history: {
    question: "Is there a history of heart disease, heart attack, or stroke in your immediate family?",
    options: ['Yes, parent or sibling had heart disease', 'Some extended family history', 'No known family history'],
    scores: [4, 2, 0]
  },
  heart_bp: {
    question: "Have you been diagnosed with high blood pressure or are you on BP medication?",
    options: ['Yes, diagnosed with hypertension', 'Borderline or unsure', 'Normal blood pressure'],
    scores: [3, 1, 0]
  },
  heart_cholesterol: {
    question: "Do you have known high cholesterol levels?",
    options: ['Yes, diagnosed high cholesterol', 'Not sure / never tested', 'Normal cholesterol'],
    scores: [3, 1, 0]
  },
  heart_smoking: {
    question: "Do you currently smoke or have a history of smoking?",
    options: ['Yes, current smoker', 'Former smoker / occasional', 'Never smoked'],
    scores: [3, 1, 0]
  },
  heart_age: {
    question: "What is your age range?",
    options: ['Over 55 years', '40-55 years', 'Under 40 years'],
    scores: [3, 2, 0]
  },
  heart_exercise: {
    question: "How would you describe your physical activity level?",
    options: ['Sedentary — very little exercise', 'Moderate — some activity weekly', 'Active — exercise regularly'],
    scores: [2, 1, 0]
  }
};

// Diabetes questions ONLY
const DIABETES_QUESTIONS = {
  urination_frequency: {
    question: "How frequently are you urinating compared to your normal pattern?",
    options: ['Much more than usual, including waking at night', 'Somewhat more frequent', 'About normal'],
    scores: [4, 2, 0],
    triggeredBy: ['frequent_urination'],
    leadsTo: { 0: ['urination_night', 'thirst_level'], 1: ['thirst_level'], 2: [] }
  },
  urination_night: {
    question: "How many times do you typically wake up at night to urinate?",
    options: ['3 or more times', '1-2 times', 'Rarely or never'],
    scores: [3, 1, 0]
  },
  thirst_level: {
    question: "How would you describe your thirst levels throughout the day?",
    options: ['Constantly thirsty, drinking fluids all day', 'More thirsty than usual', 'Normal thirst'],
    scores: [4, 2, 0],
    triggeredBy: ['excessive_thirst']
  },
  weight_change_detail: {
    question: "Have you experienced any unexplained weight changes in the past few months?",
    options: ['Lost significant weight without dieting', 'Some unintended weight change', 'Weight has been stable'],
    scores: [3, 1, 0],
    triggeredBy: ['unexplained_weight_loss'],
    leadsTo: { 0: ['appetite_change'], 1: ['appetite_change'], 2: [] }
  },
  appetite_change: {
    question: "Has your appetite changed recently?",
    options: ['Yes, I feel excessively hungry even after eating', 'Slightly increased appetite', 'Normal or decreased appetite'],
    scores: [3, 1, 0],
    triggeredBy: ['increased_hunger']
  },
  vision_changes: {
    question: "Have you noticed any blurring or changes in your eyesight?",
    options: ['Yes, vision is noticeably blurry', 'Occasional blurriness', 'Vision is clear'],
    scores: [2, 1, 0],
    triggeredBy: ['blurred_vision']
  },
  wound_healing: {
    question: "Have you noticed that cuts, bruises, or wounds take longer to heal than expected?",
    options: ['Yes, healing is very slow', 'Somewhat slower than usual', 'Wounds heal normally'],
    scores: [2, 1, 0],
    triggeredBy: ['slow_healing']
  },
  tingling_details: {
    question: "Where do you experience numbness or tingling, and how often?",
    options: ['Hands and/or feet, daily', 'Occasionally in extremities', 'No numbness or tingling'],
    scores: [3, 1, 0],
    triggeredBy: ['numbness_tingling']
  },
  skin_changes: {
    question: "Have you noticed any dark, velvety patches on your skin, especially around the neck or armpits?",
    options: ['Yes, noticeable dark patches', 'Some minor skin changes', 'No skin changes'],
    scores: [2, 1, 0]
  },
  blood_sugar_history: {
    question: "Have you ever been told you have pre-diabetes or borderline blood sugar levels?",
    options: ['Yes, diagnosed pre-diabetic or high sugar', 'Not sure / never tested', 'Normal sugar levels tested'],
    scores: [4, 1, 0]
  },
  diabetes_family_history: {
    question: "Is there a history of diabetes (Type 1 or Type 2) in your immediate family?",
    options: ['Yes, parent or sibling has diabetes', 'Some extended family history', 'No known family history'],
    scores: [3, 2, 0]
  },
  diabetes_bmi: {
    question: "How would you describe your current body weight?",
    options: ['Overweight or obese', 'Slightly above normal', 'Normal or underweight'],
    scores: [3, 1, 0]
  },
  diabetes_age: {
    question: "What is your age range?",
    options: ['Over 45 years', '30-45 years', 'Under 30 years'],
    scores: [2, 1, 0]
  },
  diabetes_activity: {
    question: "How physically active are you on a typical week?",
    options: ['Sedentary — very little movement', 'Moderate — some walking or activity', 'Active — exercise 3+ times a week'],
    scores: [2, 1, 0]
  },
  diabetes_diet: {
    question: "How would you describe your typical diet?",
    options: ['High in sugar, processed foods, and refined carbs', 'Mix of healthy and unhealthy', 'Mostly healthy, whole foods'],
    scores: [2, 1, 0]
  }
};

// ── Question pools by condition ────────────────────────────────────
const QUESTION_POOLS = {
  heart: HEART_QUESTIONS,
  diabetes: DIABETES_QUESTIONS
};

// ── Core Functions ─────────────────────────────────────────────────

export function analyzeSymptoms(text) {
  const lower = text.toLowerCase();
  const detected = [];

  for (const [key, symptom] of Object.entries(SYMPTOM_DB)) {
    for (const kw of symptom.keywords) {
      if (lower.includes(kw)) {
        detected.push({ key, ...symptom });
        break;
      }
    }
  }

  return detected;
}

/**
 * Classify the overall condition based on detected symptoms.
 * Returns 'heart', 'diabetes', 'both', or 'unrelated'.
 */
export function classifyCondition(detectedSymptoms) {
  if (detectedSymptoms.length === 0) return 'unrelated';

  let heartWeight = 0;
  let diabetesWeight = 0;

  for (const s of detectedSymptoms) {
    if (s.category === 'heart') heartWeight += s.weight;
    else if (s.category === 'diabetes') diabetesWeight += s.weight;
    else if (s.category === 'both') { heartWeight += s.weight; diabetesWeight += s.weight; }
  }

  const hasHeart = heartWeight > 0;
  const hasDiabetes = diabetesWeight > 0;

  // Only flag both if BOTH have strong independent signals
  if (hasHeart && hasDiabetes) {
    const heartOnly = detectedSymptoms.some(s => s.category === 'heart');
    const diabetesOnly = detectedSymptoms.some(s => s.category === 'diabetes');
    if (heartOnly && diabetesOnly) return 'both';
    // If only "both" category symptoms, pick the stronger signal
    if (heartWeight > diabetesWeight) return 'heart';
    if (diabetesWeight > heartWeight) return 'diabetes';
    return 'both';
  }

  if (hasHeart) return 'heart';
  if (hasDiabetes) return 'diabetes';
  return 'unrelated';
}

/**
 * Build the intelligent question sequence for a given condition.
 * Questions are ordered by relevance to the detected symptoms,
 * with triggered questions first, then risk factors.
 */
export function buildQuestionQueue(condition, detectedSymptoms) {
  if (condition === 'unrelated') return { heart: [], diabetes: [] };

  const conditions = condition === 'both' ? ['heart', 'diabetes'] : [condition];
  const queues = {};

  for (const cond of conditions) {
    const pool = QUESTION_POOLS[cond];
    const symptomKeys = new Set(detectedSymptoms.filter(s => s.category === cond || s.category === 'both').map(s => s.key));
    const triggered = [];
    const general = [];

    for (const [qKey, qData] of Object.entries(pool)) {
      if (qData.triggeredBy && qData.triggeredBy.some(t => symptomKeys.has(t))) {
        triggered.push(qKey);
      } else if (!qData.triggeredBy) {
        general.push(qKey);
      }
    }

    // Triggered (most relevant) first, then general/risk factors
    queues[cond] = [...triggered, ...general];
  }

  return queues;
}

/**
 * Get the next best question to ask, given context.
 * Considers: remaining queue, previous answers (leadsTo), and data sufficiency.
 */
export function getNextQuestion(condition, queue, askedKeys, answers) {
  const asked = new Set(askedKeys);
  const pool = QUESTION_POOLS[condition];

  // First check if any previously answered question has a leadsTo
  // that should be prioritized
  for (const prevKey of [...askedKeys].reverse()) {
    const prevQ = pool[prevKey];
    if (prevQ?.leadsTo && answers[prevKey] !== undefined) {
      const ansIdx = answers[prevKey];
      const leads = prevQ.leadsTo[ansIdx];
      if (leads) {
        for (const lKey of leads) {
          if (!asked.has(lKey) && pool[lKey]) {
            return lKey;
          }
        }
      }
    }
  }

  // Otherwise pick next from the queue
  for (const qKey of queue) {
    if (!asked.has(qKey) && pool[qKey]) {
      return qKey;
    }
  }

  return null;
}

/**
 * Check if we have enough data points to make a prediction for a condition.
 * We need a minimum number of answered questions to be confident.
 */
export function hasEnoughData(condition, askedKeys) {
  const pool = QUESTION_POOLS[condition];
  const relevantAsked = askedKeys.filter(k => pool[k]);
  // At least 5 questions answered, or we've asked 60% of the pool
  const totalQuestions = Object.keys(pool).length;
  return relevantAsked.length >= 5 || relevantAsked.length >= Math.ceil(totalQuestions * 0.6);
}

export function getQuestionData(condition, key) {
  return QUESTION_POOLS[condition]?.[key] || null;
}

/**
 * Detect emergency conditions from symptoms and answers.
 */
export function isEmergency(detectedSymptoms, answers) {
  const symptomKeys = new Set(detectedSymptoms.map(s => s.key));
  const hasChestPain = symptomKeys.has('chest_pain');
  const hasBreathing = symptomKeys.has('shortness_of_breath');
  const hasDizziness = symptomKeys.has('dizziness');
  const hasArmPain = symptomKeys.has('arm_pain');
  const hasSweats = symptomKeys.has('cold_sweats');

  // Multiple severe heart symptoms = emergency
  if (hasChestPain && (hasBreathing || hasDizziness || hasArmPain || hasSweats)) return true;

  // Severe chest pain with long duration
  const severeChest = answers['chest_pain_severity'] === 0;
  const longDuration = answers['chest_pain_duration'] === 0;
  if (severeChest && longDuration) return true;
  if (hasChestPain && answers['breathing_at_rest'] === 0) return true;

  return false;
}

/**
 * Get a contextual intro message about what condition was detected.
 */
export function getConditionIntro(condition, detectedSymptoms) {
  const names = detectedSymptoms.map(s => s.key.replace(/_/g, ' ')).join(', ');

  if (condition === 'heart') {
    return `Based on your symptoms (**${names}**), these appear to be **heart-related** indicators. I'll now ask you some focused questions about your cardiovascular health to assess your risk level. Please answer as accurately as possible.`;
  }
  if (condition === 'diabetes') {
    return `Based on your symptoms (**${names}**), these appear to be **diabetes-related** indicators. I'll now ask you some focused questions about your metabolic health to assess your risk level. Please answer as accurately as possible.`;
  }
  if (condition === 'both') {
    return `Based on your symptoms (**${names}**), some indicators relate to **heart health** and others to **diabetes**. I'll assess both conditions separately, starting with the most relevant questions for each. Please answer as accurately as possible.`;
  }
  return '';
}

export function getConditionLabel(condition) {
  if (condition === 'heart') return 'Heart Disease / Stroke';
  if (condition === 'diabetes') return 'Diabetes';
  return 'Health';
}

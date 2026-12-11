/* Diet & Lifestyle Recommendation Engine
 * Generates personalized diet plans and lifestyle suggestions
 * based on risk type, level, and user lifestyle answers.
 */

const MEAL_PLANS = {
  diabetes: {
    high: {
      breakfast: [
        'Steel-cut oatmeal with chia seeds, cinnamon, and walnuts',
        'Greek yogurt parfait with berries and flaxseeds',
        'Scrambled eggs with spinach and whole-grain toast'
      ],
      lunch: [
        'Grilled chicken salad with quinoa, avocado, and olive oil dressing',
        'Lentil soup with mixed vegetables and whole-grain bread',
        'Turkey and vegetable lettuce wraps with hummus'
      ],
      dinner: [
        'Baked salmon with steamed broccoli and brown rice',
        'Grilled tofu stir-fry with bell peppers and snap peas',
        'Lean chicken breast with roasted sweet potatoes and green beans'
      ],
      snacks: [
        'Handful of almonds or mixed nuts (unsalted)',
        'Celery sticks with almond butter',
        'Small apple with a tablespoon of peanut butter',
        'Cucumber slices with Greek yogurt dip'
      ]
    },
    moderate: {
      breakfast: [
        'Whole-grain cereal with low-fat milk and mixed berries',
        'Avocado toast on whole-wheat bread with poached egg',
        'Smoothie with spinach, banana, protein powder, and almond milk'
      ],
      lunch: [
        'Mediterranean bowl with chickpeas, feta, tomatoes, and olive oil',
        'Brown rice bowl with grilled vegetables and lean protein',
        'Whole-wheat pasta with tomato sauce and mixed vegetables'
      ],
      dinner: [
        'Grilled fish with steamed asparagus and quinoa',
        'Chicken stir-fry with brown rice and mixed vegetables',
        'Bean and vegetable curry with cauliflower rice'
      ],
      snacks: [
        'Fresh fruit (apple, berries, or citrus)',
        'Trail mix with nuts and dried cranberries',
        'Whole-grain crackers with cheese',
        'Yogurt with a drizzle of honey'
      ]
    }
  },
  heart: {
    high: {
      breakfast: [
        'Oatmeal with blueberries, walnuts, and ground flaxseed',
        'Whole-grain toast with avocado and tomato slices',
        'Fruit smoothie with kale, banana, and flax seeds'
      ],
      lunch: [
        'Grilled salmon with mixed greens and lemon vinaigrette',
        'Black bean and quinoa bowl with salsa and avocado',
        'Mediterranean salad with chickpeas, olives, and olive oil'
      ],
      dinner: [
        'Baked cod with roasted vegetables and wild rice',
        'Grilled chicken with steamed broccoli and sweet potato',
        'Vegetable and lentil stew with a multi-grain roll'
      ],
      snacks: [
        'Unsalted almonds or walnuts',
        'Fresh berries or sliced kiwi',
        'Dark chocolate (70%+ cocoa, 1 small square)',
        'Carrot sticks with hummus'
      ]
    },
    moderate: {
      breakfast: [
        'Muesli with fresh fruit and low-fat yogurt',
        'Egg-white omelet with mushrooms and peppers',
        'Whole-grain pancakes with fresh strawberries'
      ],
      lunch: [
        'Tuna salad (olive oil-based) with whole-wheat crackers',
        'Minestrone soup with whole-grain breadstick',
        'Grilled chicken wrap with leafy greens and hummus'
      ],
      dinner: [
        'Baked chicken with roasted Brussels sprouts and brown rice',
        'Shrimp and vegetable stir-fry with sesame oil',
        'Turkey meatballs with marinara sauce and zucchini noodles'
      ],
      snacks: [
        'Apple slices with almond butter',
        'Mixed nuts and seeds',
        'Low-fat cheese with whole-grain crackers',
        'Edamame pods'
      ]
    }
  }
};

const LIFESTYLE_TIPS = {
  diabetes: {
    high: [
      'Monitor blood sugar levels multiple times daily',
      'Follow a low-glycemic index (GI) diet strictly',
      'Exercise for at least 30 minutes daily — walking, swimming, or cycling',
      'Drink at least 8-10 glasses of water daily',
      'Get 7-8 hours of quality sleep every night',
      'Manage stress through meditation, yoga, or deep breathing',
      'Avoid processed foods, sugary drinks, and white bread',
      'Keep a food and symptom diary',
      'Schedule regular checkups every 3 months'
    ],
    moderate: [
      'Reduce sugar intake gradually and replace with natural sweeteners',
      'Include more fiber-rich foods like vegetables, legumes, and whole grains',
      'Exercise at least 5 times a week for 30 minutes',
      'Stay well-hydrated throughout the day',
      'Prioritize sleep and maintain a consistent sleep schedule',
      'Limit alcohol consumption',
      'Learn to read food nutrition labels',
      'Get blood sugar checked every 6 months'
    ],
    low: [
      'Maintain a balanced diet with plenty of fruits and vegetables',
      'Stay active with regular exercise you enjoy',
      'Stay hydrated and limit sugary beverages',
      'Get annual health screenings',
      'Manage stress through hobbies and social connections'
    ]
  },
  heart: {
    high: [
      'Strictly follow a heart-healthy diet (DASH or Mediterranean)',
      'Limit sodium intake to less than 1,500mg per day',
      'Quit smoking immediately if applicable',
      'Exercise under medical guidance — start with light walking',
      'Monitor blood pressure daily',
      'Take all prescribed medications on schedule',
      'Manage stress — consider cardiac rehabilitation programs',
      'Get 7-8 hours of sleep; treat sleep apnea if present',
      'Avoid heavy lifting and intense exertion until cleared by doctor',
      'Keep emergency contacts readily available'
    ],
    moderate: [
      'Follow a low-sodium, heart-healthy diet',
      'Exercise regularly — 150 minutes of moderate activity per week',
      'Monitor blood pressure and cholesterol regularly',
      'Reduce stress through mindfulness or counseling',
      'Limit alcohol to moderate amounts',
      'Maintain a healthy weight',
      'Include omega-3 rich foods (salmon, walnuts, flaxseed)',
      'Get regular cardiac checkups'
    ],
    low: [
      'Continue a heart-healthy lifestyle',
      'Stay physically active with a mix of cardio and strength training',
      'Eat plenty of fruits, vegetables, and whole grains',
      'Monitor blood pressure periodically',
      'Manage stress effectively',
      'Avoid excessive caffeine and alcohol'
    ]
  }
};

export function generateDietPlan(riskType, riskLevel, lifestyleAnswers = {}) {
  const effectiveLevel = riskLevel === 'low' ? 'moderate' : riskLevel;
  const meals = MEAL_PLANS[riskType]?.[effectiveLevel] || MEAL_PLANS.diabetes.moderate;

  // Pick varied meals
  const plan = {
    breakfast: meals.breakfast[Math.floor(Math.random() * meals.breakfast.length)],
    lunch: meals.lunch[Math.floor(Math.random() * meals.lunch.length)],
    dinner: meals.dinner[Math.floor(Math.random() * meals.dinner.length)],
    snacks: meals.snacks.slice(0, 3)
  };

  // Adjust based on lifestyle answers
  const adjustments = [];
  if (lifestyleAnswers.water === 'low') {
    adjustments.push('🚰 Increase water intake to at least 8 glasses per day. Set hourly reminders.');
  }
  if (lifestyleAnswers.sleep === 'poor') {
    adjustments.push('😴 Improve sleep hygiene: limit screens before bed, maintain a consistent schedule.');
  }
  if (lifestyleAnswers.exercise === 'none') {
    adjustments.push('🏃 Start with 15-minute walks daily and gradually increase to 30 minutes.');
  }
  if (lifestyleAnswers.food === 'fast_food') {
    adjustments.push('🍔 Replace fast food with home-cooked meals. Meal prep on weekends to save time.');
  }

  return { plan, adjustments };
}

export function getLifestyleTips(riskType, riskLevel) {
  return LIFESTYLE_TIPS[riskType]?.[riskLevel] || LIFESTYLE_TIPS.diabetes.low;
}

export const LIFESTYLE_QUESTIONS = [
  {
    key: 'food',
    question: 'What best describes your daily eating habits?',
    options: ['Home-cooked balanced meals', 'Mix of home and outside food', 'Mostly fast food / processed food'],
    values: ['healthy', 'mixed', 'fast_food']
  },
  {
    key: 'exercise',
    question: 'How often do you exercise?',
    options: ['Daily (30+ minutes)', '2-3 times a week', 'Rarely or never'],
    values: ['daily', 'sometimes', 'none']
  },
  {
    key: 'sleep',
    question: 'How is your sleep quality?',
    options: ['7-8 hours of good sleep', '5-6 hours, okay quality', 'Less than 5 hours / poor quality'],
    values: ['good', 'fair', 'poor']
  },
  {
    key: 'water',
    question: 'How much water do you drink daily?',
    options: ['8+ glasses', '4-7 glasses', 'Less than 4 glasses'],
    values: ['good', 'moderate', 'low']
  }
];

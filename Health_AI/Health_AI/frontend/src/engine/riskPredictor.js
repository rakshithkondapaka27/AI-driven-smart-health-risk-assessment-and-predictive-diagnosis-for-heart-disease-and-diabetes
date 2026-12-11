/* Risk Prediction Engine v2
 * Calculates condition-specific risk scores using the new
 * condition-separated question pools.
 */

import { getQuestionData } from './symptomAnalyzer';

export function calculateRisk(condition, detectedSymptoms, answers) {
  const results = {};
  const conditions = condition === 'both' ? ['heart', 'diabetes'] : [condition];

  for (const cond of conditions) {
    let score = 0;
    let maxScore = 0;

    // Score from detected symptoms for this condition
    for (const sym of detectedSymptoms) {
      if (sym.category === cond || sym.category === 'both') {
        score += sym.weight;
        maxScore += sym.weight;
      }
    }

    // Score from answered questions for this condition
    for (const [qKey, ansIndex] of Object.entries(answers)) {
      const qData = getQuestionData(cond, qKey);
      if (!qData || !qData.scores) continue;

      score += qData.scores[ansIndex] || 0;
      maxScore += qData.scores[0]; // max possible score for this question
    }

    const percent = maxScore > 0 ? Math.min(Math.round((score / maxScore) * 100), 100) : 0;
    const level = getLevel(percent);

    results[cond] = {
      score: percent,
      level,
      details: cond === 'diabetes' ? getDiabetesDetails(percent) : getHeartDetails(percent)
    };
  }

  return results;
}

function getLevel(pct) {
  if (pct >= 60) return 'high';
  if (pct >= 30) return 'moderate';
  return 'low';
}

function getDiabetesDetails(pct) {
  if (pct >= 60) {
    return {
      summary: 'Your symptoms and risk factors strongly suggest a significant risk of diabetes. Immediate medical evaluation is highly recommended.',
      steps: [
        'Schedule an appointment with an endocrinologist or diabetologist immediately',
        'Get a fasting blood glucose test and HbA1c test',
        'Monitor your blood sugar levels if you have a glucometer',
        'Reduce sugar and refined carbohydrate intake starting today',
        'Maintain a food diary to track your eating patterns',
        'Stay hydrated but avoid sugary drinks'
      ]
    };
  }
  if (pct >= 30) {
    return {
      summary: 'Some of your symptoms align with early signs of diabetes. A checkup would help rule out or catch it early.',
      steps: [
        'Schedule a routine blood sugar screening with your doctor',
        'Reduce intake of processed sugars and refined carbs',
        'Increase physical activity — aim for 30 minutes daily',
        'Monitor for symptoms like increased thirst or frequent urination',
        'Consider a balanced diet rich in fiber and whole grains',
        'Maintain a healthy weight'
      ]
    };
  }
  return {
    summary: 'Your current symptoms show a low risk for diabetes. Maintaining a healthy lifestyle will help keep it that way.',
    steps: [
      'Continue maintaining a balanced diet',
      'Stay physically active regularly',
      'Get annual health checkups including blood sugar screening',
      'Stay hydrated and manage stress levels',
      'Monitor for any new symptoms'
    ]
  };
}

function getHeartDetails(pct) {
  if (pct >= 60) {
    return {
      summary: 'Your symptoms indicate a potentially serious cardiovascular risk. Seek medical attention as soon as possible.',
      steps: [
        'Contact a cardiologist or visit the emergency room immediately',
        'If experiencing acute chest pain, call emergency services (911/112)',
        'Get an ECG, echocardiogram, and cardiac enzymes test',
        'Avoid strenuous physical activity until cleared by a doctor',
        'Take prescribed medications as directed',
        'Monitor blood pressure regularly'
      ]
    };
  }
  if (pct >= 30) {
    return {
      summary: 'Some cardiovascular risk factors are present. A cardiac checkup would be advisable to assess your heart health.',
      steps: [
        'Schedule an appointment with a cardiologist for evaluation',
        'Get your blood pressure and cholesterol levels checked',
        'Reduce sodium intake and eat heart-healthy foods',
        'Start a moderate exercise routine (walking, swimming)',
        'Quit smoking if applicable',
        'Manage stress through relaxation techniques'
      ]
    };
  }
  return {
    summary: 'Your heart-related risk appears to be low based on your symptoms. Keep up heart-healthy habits.',
    steps: [
      'Continue regular cardiovascular exercise',
      'Maintain a heart-healthy diet low in saturated fats',
      'Get regular blood pressure and cholesterol checks',
      'Manage stress and ensure adequate sleep',
      'Avoid excessive alcohol consumption'
    ]
  };
}

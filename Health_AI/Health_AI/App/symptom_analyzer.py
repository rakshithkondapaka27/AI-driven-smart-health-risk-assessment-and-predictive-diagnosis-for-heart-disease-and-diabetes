# Symptom Analysis Engine for Streamlit
# Ported from symptomAnalyzer.js

SYMPTOM_DB = {
    # Diabetes-only symptoms
    'frequent_urination': {
        'keywords': ['frequent urination', 'urinate often', 'urinating a lot', 'peeing a lot', 'bathroom often', 'polyuria'],
        'category': 'diabetes', 'weight': 3
    },
    'excessive_thirst': {
        'keywords': ['thirsty', 'thirst', 'drinking a lot', 'dry mouth', 'polydipsia', 'excessive thirst'],
        'category': 'diabetes', 'weight': 3
    },
    'unexplained_weight_loss': {
        'keywords': ['weight loss', 'losing weight', 'lost weight', 'getting thin', 'unintentional weight loss'],
        'category': 'diabetes', 'weight': 2
    },
    'increased_hunger': {
        'keywords': ['hungry', 'hunger', 'eating a lot', 'always hungry', 'increased appetite', 'polyphagia'],
        'category': 'diabetes', 'weight': 2
    },
    'blurred_vision': {
        'keywords': ['blurred vision', 'blurry vision', 'vision problems', "can't see clearly", 'eyesight'],
        'category': 'diabetes', 'weight': 2
    },
    'slow_healing': {
        'keywords': ['slow healing', 'wounds heal slowly', 'cuts heal slowly', 'sores', 'infections'],
        'category': 'diabetes', 'weight': 2
    },
    'numbness_tingling': {
        'keywords': ['numbness', 'tingling', 'pins and needles', 'numb feet', 'numb hands', 'neuropathy'],
        'category': 'diabetes', 'weight': 2
    },
    'dark_patches': {
        'keywords': ['dark patches', 'dark skin', 'acanthosis', 'skin darkening', 'dark neck'],
        'category': 'diabetes', 'weight': 2
    },
    'frequent_infections': {
        'keywords': ['frequent infections', 'yeast infection', 'urinary infection', 'skin infection', 'recurring infection'],
        'category': 'diabetes', 'weight': 2
    },

    # Heart-only symptoms
    'chest_pain': {
        'keywords': ['chest pain', 'chest hurts', 'pain in chest', 'heart pain', 'angina'],
        'category': 'heart', 'weight': 4
    },
    'shortness_of_breath': {
        'keywords': ['shortness of breath', 'breathless', 'difficulty breathing', 'dyspnea', 'can\'t breathe'],
        'category': 'heart', 'weight': 3
    },
    'palpitations': {
        'keywords': ['palpitations', 'heart racing', 'irregular heartbeat', 'heart pounding', 'arrhythmia'],
        'category': 'heart', 'weight': 3
    },
    'fatigue': {
        'keywords': ['fatigue', 'tired', 'exhausted', 'weakness', 'low energy'],
        'category': 'both', 'weight': 2
    },
    'dizziness': {
        'keywords': ['dizziness', 'dizzy', 'lightheaded', 'vertigo'],
        'category': 'heart', 'weight': 2
    },
    'swelling': {
        'keywords': ['swelling', 'edema', 'swollen feet', 'swollen ankles', 'fluid retention'],
        'category': 'heart', 'weight': 2
    },
    'nausea': {
        'keywords': ['nausea', 'sick', 'vomiting', 'throw up'],
        'category': 'heart', 'weight': 2
    },

    # Both conditions
    'high_blood_pressure': {
        'keywords': ['high blood pressure', 'hypertension', 'bp high', 'blood pressure'],
        'category': 'both', 'weight': 3
    },
    'family_history': {
        'keywords': ['family history', 'hereditary', 'runs in family', 'genetic'],
        'category': 'both', 'weight': 2
    }
}

QUESTIONS_DB = {
    'heart': [
        "What is your age?",
        "Do you experience chest pain? (yes/no)",
        "Do you feel shortness of breath?",
        "Do you have high blood pressure?",
        "Does pain spread to left arm or jaw?",
        "What is your body type? (lean / average / overweight)",
        "Do you exercise regularly?"
    ],
    'diabetes': [
        "What is your age?",
        "Do you feel excessive thirst?",
        "Do you urinate frequently?",
        "Have you noticed sudden weight loss?",
        "Do you feel fatigue often?",
        "What is your body type? (lean / average / overweight)",
        "Do you exercise regularly?"
    ],
    'both': [
        "What is your age?",
        "Do you experience chest pain? (yes/no)",
        "Do you feel shortness of breath?",
        "Do you have high blood pressure?",
        "Does pain spread to left arm or jaw?",
        "Do you feel excessive thirst?",
        "Do you urinate frequently?",
        "Have you noticed sudden weight loss?",
        "Do you feel fatigue often?",
        "What is your body type? (lean / average / overweight)",
        "Do you exercise regularly?"
    ]
}

def analyze_symptoms(text):
    """Analyze text for symptoms and return detected symptoms with scores."""
    text_lower = text.lower()
    detected = []
    
    for symptom_key, symptom_data in SYMPTOM_DB.items():
        for keyword in symptom_data['keywords']:
            if keyword in text_lower:
                detected.append({
                    'symptom': symptom_key,
                    'category': symptom_data['category'],
                    'weight': symptom_data['weight']
                })
                break  # Only add once per symptom
    
    return detected

def classify_condition(detected_symptoms):
    """Classify the condition based on detected symptoms."""
    if not detected_symptoms:
        return 'unrelated'
    
    categories = {}
    total_weight = 0
    
    for symptom in detected_symptoms:
        cat = symptom['category']
        weight = symptom['weight']
        categories[cat] = categories.get(cat, 0) + weight
        total_weight += weight
    
    # Determine primary condition
    if 'heart' in categories and 'diabetes' in categories:
        if categories['heart'] > categories['diabetes']:
            return 'heart'
        elif categories['diabetes'] > categories['heart']:
            return 'diabetes'
        else:
            return 'both'
    elif 'heart' in categories:
        return 'heart'
    elif 'diabetes' in categories:
        return 'diabetes'
    elif 'both' in categories:
        return 'both'
    else:
        return 'unrelated'

def get_relevant_questions(condition):
    """Get questions relevant to the condition."""
    if condition in QUESTIONS_DB:
        return QUESTIONS_DB[condition]
    else:
        return QUESTIONS_DB['both']  # Default to both

def has_enough_data(answers, condition):
    """Check if we have enough data for assessment."""
    required_questions = len(get_relevant_questions(condition))
    return len(answers) >= required_questions

def is_emergency(text):
    """Check if symptoms indicate emergency."""
    emergency_keywords = [
        'severe chest pain', 'unconscious', 'not breathing', 'heart attack',
        'stroke', 'seizure', 'severe bleeding', 'broken bone'
    ]
    text_lower = text.lower()
    return any(keyword in text_lower for keyword in emergency_keywords)
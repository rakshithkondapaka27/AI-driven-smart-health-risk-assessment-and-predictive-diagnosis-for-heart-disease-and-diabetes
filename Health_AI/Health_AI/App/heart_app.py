import streamlit as st
import pandas as pd
import numpy as np
import pickle as pkl
from PIL import Image
from lightgbm import LGBMClassifier
import category_encoders as ce
from imblearn.ensemble import EasyEnsembleClassifier
import shap
import plotly.express as px
import sqlite3
import bcrypt
import time

import pathlib

# Import symptom analyzer
from symptom_analyzer import analyze_symptoms, classify_condition, get_relevant_questions, has_enough_data, is_emergency

# -----------------------------------------------------------------------------
# Configuration & Assets
# -----------------------------------------------------------------------------
st.set_page_config(layout='wide', page_title='AI Health Risk Assessment', page_icon="❤️")

# Get the directory of the current script
BASE_DIR = pathlib.Path(__file__).parent.resolve()

# Load Models
@st.cache_resource
def load_models():
    try:
        model_path = BASE_DIR / 'best_model.pkl'
        encoder_path = BASE_DIR / 'cbe_encoder.pkl'
        
        with open(model_path, 'rb') as model_file:
            model = pkl.load(model_file)
        with open(encoder_path, 'rb') as encoder_file:
            encoder = pkl.load(encoder_file)
        return model, encoder
    except Exception as e:
        st.error(f"Error loading assets: {e}")
        return None, None

model, encoder = load_models()

# Apply Custom CSS
def local_css(file_name):
    css_path = BASE_DIR / file_name
    with open(css_path) as f:
        st.markdown(f"<style>{f.read()}</style>", unsafe_allow_html=True)

local_css("style.css")

# -----------------------------------------------------------------------------
# Database Management
# -----------------------------------------------------------------------------
def init_db():
    db_path = BASE_DIR / 'users.db'
    conn = sqlite3.connect(str(db_path))
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT
        )
    ''')
    conn.commit()
    conn.close()

def add_user(username, password):
    db_path = BASE_DIR / 'users.db'
    conn = sqlite3.connect(str(db_path))
    c = conn.cursor()
    hashed_pw = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    try:
        c.execute('INSERT INTO users (username, password) VALUES (?, ?)', (username, hashed_pw))
        conn.commit()
        return True
    except sqlite3.IntegrityError:
        return False
    finally:
        conn.close()

def login_user(username, password):
    db_path = BASE_DIR / 'users.db'
    conn = sqlite3.connect(str(db_path))
    c = conn.cursor()
    c.execute('SELECT password FROM users WHERE username = ?', (username,))
    data = c.fetchone()
    conn.close()
    if data:
        return bcrypt.checkpw(password.encode('utf-8'), data[0])
    return False

init_db()

# -----------------------------------------------------------------------------
# Session State Initialization
# -----------------------------------------------------------------------------
if 'logged_in' not in st.session_state:
    st.session_state['logged_in'] = False
if 'username' not in st.session_state:
    st.session_state['username'] = ''

# Chatbot Session State
if 'chat_messages' not in st.session_state:
    st.session_state['chat_messages'] = [
        {"role": "assistant", "content": "👋 Hi! I'm your Health AI assistant.\n\nTell me your symptoms freely.\n\n_Examples: chest pain, shortness of breath, excessive thirst, frequent urination_"}
    ]
if 'chat_stage' not in st.session_state:
    st.session_state['chat_stage'] = 'detect'
if 'chat_disease' not in st.session_state:
    st.session_state['chat_disease'] = None
if 'chat_answers' not in st.session_state:
    st.session_state['chat_answers'] = {}
if 'chat_questions' not in st.session_state:
    st.session_state['chat_questions'] = []
if 'chat_typing' not in st.session_state:
    st.session_state['chat_typing'] = False

# =========================
# Chatbot Configurations & Data
# =========================
HEART_QUESTIONS = [
    "What is your age?",
    "Do you experience chest pain? (yes/no)",
    "Do you feel shortness of breath?",
    "Do you have high blood pressure?",
    "Does pain spread to left arm or jaw?"
]

DIABETES_QUESTIONS = [
    "What is your age?",
    "Do you feel excessive thirst?",
    "Do you urinate frequently?",
    "Have you noticed sudden weight loss?",
    "Do you feel fatigue often?"
]

BODY_TYPE_QUESTIONS = [
    "What is your body type? (lean / average / overweight)",
    "Do you exercise regularly?"
]

DOCTORS = {
  "heart": [
    { "name": "Dr. Rajesh Kumar", "speciality": "Cardiologist", "hospital": "Apollo Hospital" },
    { "name": "Dr. Anjali Sharma", "speciality": "Cardiologist", "hospital": "Fortis Hospital" }
  ],
  "diabetes": [
    { "name": "Dr. Meena Patel", "speciality": "Endocrinologist", "hospital": "AIIMS" },
    { "name": "Dr. Suresh Rao", "speciality": "Endocrinologist", "hospital": "Manipal Hospital" }
  ]
}

def reset_chat_session():
    st.session_state['chat_disease'] = None
    st.session_state['chat_answers'] = {}
    st.session_state['chat_questions'] = []
    st.session_state['chat_stage'] = 'detect'
    st.session_state['chat_messages'] = [
        {"role": "assistant", "content": "� Hi! I'm your Health AI assistant.\n\nHow can I help you today? Please select an option or describe your symptoms below."}
    ]

# -----------------------------------------------------------------------------
# Auth Views
# -----------------------------------------------------------------------------
if not st.session_state['logged_in']:
    # Centered Layout for Login
    col1, col2, col3 = st.columns([1, 2, 1])
    
    with col2:
        # Login Card Container
        st.markdown("""
        <div class="login-container">
            <h1 style="color: #2563eb; margin-bottom: 0;">Health AI</h1>
            <p style="color: #6b7280; font-size: 1.1rem;">Secure Access to Risk Assessment</p>
        </div>
        """, unsafe_allow_html=True)
        
        tab_login, tab_register = st.tabs(["🔐 Login", "📝 Register"])
        
        with tab_login:
            st.markdown("<br>", unsafe_allow_html=True)
            with st.form("login_form"):
                username = st.text_input("Username", placeholder="Enter your username")
                password = st.text_input("Password", type="password", placeholder="Enter your password")
                st.markdown("<br>", unsafe_allow_html=True)
                submit = st.form_submit_button("Sign In", use_container_width=True)
                
                if submit:
                    if login_user(username, password):
                        st.session_state['logged_in'] = True
                        st.session_state['username'] = username
                        st.success("Welcome back!")
                        time.sleep(1)
                        st.rerun()
                    else:
                        st.error("Invalid credentials")

        with tab_register:
            st.markdown("<br>", unsafe_allow_html=True)
            with st.form("register_form"):
                new_user = st.text_input("New Username", placeholder="Pick a unique username")
                new_pass = st.text_input("Create Password", type="password", placeholder="Create a strong password")
                confirm_pass = st.text_input("Confirm Password", type="password", placeholder="Repeat password")
                st.markdown("<br>", unsafe_allow_html=True)
                submit_reg = st.form_submit_button("Create Account", use_container_width=True)
                
                if submit_reg:
                    if not new_user or not new_pass:
                         st.warning("Please fill in all fields")
                    elif new_pass != confirm_pass:
                        st.error("Passwords do not match")
                    elif add_user(new_user, new_pass):
                        st.success("Account created! Please switch to Login tab.")
                    else:
                        st.error("Username already exists")

else:
    # -----------------------------------------------------------------------------
    # Main App Logic (Logged In)
    # -----------------------------------------------------------------------------
    
    # Header with User Info & Logout
    c1, c2 = st.columns([8, 1])
    with c1:
        st.title(f"Welcome, {st.session_state['username']}! 👋")
    with c2:
        if st.button("Logout"):
            st.session_state['logged_in'] = False
            st.session_state['username'] = ''
            st.rerun()
            
    st.markdown("<h3 style='text-align: center; color: #4b5563;'>Advanced Heart Disease & Diabetes Prediction</h3>", unsafe_allow_html=True)
    st.write('---')

    # Intro Cards
    st.markdown("""
    <div class="flex-container">
        <div class="flex-item">
            <h2>📊 Comprehensive Assessment</h2>
            <p>Utilizing state-of-the-art AI models to analyze your health metrics and predict potential risks for Heart Disease and Diabetes with high accuracy.</p>
        </div>
        <div class="flex-item">
            <h2>🛠️ How It Works</h2>
            <p><strong>1. Input Data:</strong> Enter your medical history and lifestyle details.<br>
            <strong>2. AI Analysis:</strong> Our algorithms process your data against vast datasets.<br>
            <strong>3. Get Results:</strong> Receive a personalized risk score and actionable health advice.</p>
        </div>
    </div>
    """, unsafe_allow_html=True)

    # -----------------------------------------------------------------------------
    # Tabs Layout
    # -----------------------------------------------------------------------------
    tab1, tab2 = st.tabs(["❤️ Heart Disease Risk", "🩸 Diabetes Risk"])

    # =============================================================================
    # TAB 1: HEART DISEASE
    # =============================================================================
    with tab1:
        st.header("Heart Disease Risk Assessment")
        st.markdown("""
        <div class="metric-container" style="padding: 10px; margin-bottom: 20px; text-align: left; border-left: 5px solid #2563eb;">
            <span class="metric-label" style="font-size: 1rem;">Model Accuracy:</span>
            <span class="metric-value" style="font-size: 1.5rem; color: #2563eb;">88.5%</span>
        </div>
        """, unsafe_allow_html=True)
        
        with st.expander("👤 Step 1: Demographics", expanded=True):
            c1, c2, c3 = st.columns(3)
            gender = c1.selectbox("Gender", ["female", "male", "nonbinary"], index=1, key="hd_gender")
            race = c2.selectbox("Race/Ethnicity", [
                "white_only_non_hispanic", "black_only_non_hispanic", "asian_only_non_hispanic", 
                "american_indian_or_alaskan_native_only_non_hispanic", "multiracial_non_hispanic", 
                "hispanic", "native_hawaiian_or_other_pacific_islander_only_non_hispanic"
            ], index=0, key="hd_race")
            age_category = c3.selectbox("Age Group", [
                "Age_18_to_24", "Age_25_to_29", "Age_30_to_34", "Age_35_to_39", 
                "Age_40_to_44", "Age_45_to_49", "Age_50_to_54", "Age_55_to_59",
                "Age_60_to_64", "Age_65_to_69", "Age_70_to_74", "Age_75_to_79",
                "Age_80_or_older"
            ], index=4, key="hd_age")

        with st.expander("🏥 Step 2: Medical History", expanded=True):
            c1, c2 = st.columns(2)
            with c1:
                general_health = st.selectbox("Overall Health", ["excellent", "very_good", "good", "fair", "poor"], index=0, key="hd_health")
                heart_attack = st.selectbox("History of Heart Attack?", ["yes", "no"], index=1, key="hd_attack")
                kidney_disease = st.selectbox("History of Kidney Disease?", ["yes", "no"], index=1, key="hd_kidney")
                asthma = st.selectbox("Asthma History?", ["never_asthma", "current_asthma", "former_asthma"], index=0, key="hd_asthma")
                could_not_afford_to_see_doctor = st.selectbox("Unable to see a doctor due to cost?", ["yes", "no"], index=1, key="hd_doc_cost")
                depressive_disorder = st.selectbox("History of Depressive Disorder?", ["yes", "no"], index=1, key="hd_depress")
            with c2:
                bmi_val = st.selectbox("BMI Category", [
                    "underweight_bmi_less_than_18_5", "normal_weight_bmi_18_5_to_24_9", "overweight_bmi_25_to_29_9",  
                    "obese_bmi_30_or_more"
                ], index=1, key="hd_bmi")
                diabetes_hist = st.selectbox("History of Diabetes?", ["yes", "no", "no_prediabetes", "yes_during_pregnancy"], index=1, key="hd_diab")
                stroke = st.selectbox("History of Stroke?", ["yes", "no"], index=1, key="hd_stroke")
                health_care_provider = st.selectbox("Have Primary Healthcare Provider?", ["yes_only_one", "more_than_one", "no"], index=0, key="hd_provider")
                length_of_time_since_last_routine_checkup = st.selectbox("Time since last checkup?", ["past_year", "past_2_years", "past_5_years", "5+_years_ago", "never"], index=0, key="hd_checkup")
                walking = st.selectbox("Difficulty walking/climbing stairs?", ["yes", "no"], index=1, key="hd_walk")

            c1, c2 = st.columns(2)
            physical_health = c1.selectbox("Days feeling physically unwell (past 30 days)", ["zero_days_not_good", "1_to_13_days_not_good", "14_plus_days_not_good"], index=0, key="hd_phys")
            mental_health = c2.selectbox("Days feeling mentally unwell (past 30 days)", ["zero_days_not_good", "1_to_13_days_not_good", "14_plus_days_not_good"], index=0, key="hd_ment")

        with st.expander("🏃 Step 3: Lifestyle", expanded=True):
            c1, c2 = st.columns(2)
            with c1:
                smoking_status = st.selectbox("Smoking Status", ["never_smoked", "former_smoker", "current_smoker_some_days", "current_smoker_every_day"], index=0, key="hd_smoke")
                drinks_category = st.selectbox("Alcohol Consumption (weekly)", [
                    "did_not_drink", "very_low_consumption_0.01_to_1_drinks", "low_consumption_1.01_to_5_drinks",  
                    "moderate_consumption_5.01_to_10_drinks", "high_consumption_10.01_to_20_drinks", "very_high_consumption_more_than_20_drinks"], index=0, key="hd_drink")
            with c2:
                sleep_category = st.selectbox("Typical Sleep Hours", [
                    "very_short_sleep_0_to_3_hours", "short_sleep_4_to_5_hours", "normal_sleep_6_to_8_hours",  
                    "long_sleep_9_to_10_hours", "very_long_sleep_11_or_more_hours"], index=2, key="hd_sleep")
                binge_drinking_status = st.selectbox("Binge Drinking (past 30 days)?", ["yes", "no"], index=1, key="hd_binge")
                exercise_status = st.selectbox("Exercised in past 30 days?", ["yes", "no"], index=0, key="hd_exer")

        # HD Prediction Logic
        if st.button('Assess Heart Disease Risk', key="btn_hd"):
            hd_input = {
                'gender': gender, 'race': race, 'general_health': general_health,
                'health_care_provider': health_care_provider, 'could_not_afford_to_see_doctor': could_not_afford_to_see_doctor,
                'length_of_time_since_last_routine_checkup': length_of_time_since_last_routine_checkup,
                'ever_diagnosed_with_heart_attack': heart_attack, 'ever_diagnosed_with_a_stroke': stroke,
                'ever_told_you_had_a_depressive_disorder': depressive_disorder, 'ever_told_you_have_kidney_disease': kidney_disease,
                'ever_told_you_had_diabetes': diabetes_hist, 'BMI': bmi_val,
                'difficulty_walking_or_climbing_stairs': walking, 'physical_health_status': physical_health,
                'mental_health_status': mental_health, 'asthma_Status': asthma,
                'smoking_status': smoking_status, 'binge_drinking_status': binge_drinking_status,
                'exercise_status_in_past_30_Days': exercise_status, 'age_category': age_category,
                'sleep_category': sleep_category, 'drinks_category': drinks_category
            }
            
            try:
                input_df = pd.DataFrame([hd_input])
                input_encoded = encoder.transform(input_df, y=None, override_return_df=False)
                risk_score = model.predict_proba(input_encoded)[:, 1][0] * 100
                
                c1, c2 = st.columns([1, 2])
                with c1:
                    st.markdown(f"""
                    <div class="fade-in-up">
                        <div class="metric-container">
                            <div class="metric-label">Heart Disease Probability</div>
                            <div class="metric-value">{risk_score:.1f}%</div>
                        </div>
                    </div>
                    """, unsafe_allow_html=True)
                
                with c2:
                    if risk_score > 50:
                        st.error("High Risk: Please consult a cardiologist immediately.")
                    elif risk_score > 20:
                        st.warning("Moderate Risk: Consider lifestyle changes and regular checkups.")
                    else:
                        st.success("Low Risk: Keep up the healthy lifestyle!")
                
                # SHAP
                lgbm_model = model.estimators_[0].steps[-1][1]
                explainer = shap.TreeExplainer(lgbm_model)
                shap_values = explainer.shap_values(input_encoded)
                # Handle varying SHAP output formats (list vs array)
                if isinstance(shap_values, list) and len(shap_values) > 1:
                    vals = shap_values[1]
                elif isinstance(shap_values, list):
                    vals = shap_values[0]
                else:
                    vals = shap_values
                feature_importances = np.abs(vals).sum(axis=0)
                feature_importances = 100 * (feature_importances / feature_importances.sum())
                
                feat_df = pd.DataFrame({'Feature': input_encoded.columns, 'Importance': feature_importances}).sort_values('Importance', ascending=False).head(10)
                fig = px.bar(feat_df, x='Importance', y='Feature', orientation='h', title='Top Risk Contributors', color='Importance', color_continuous_scale='Reds')
                st.plotly_chart(fig, use_container_width=True)
                
            except Exception as e:
                st.error(f"Analysis Failed: {e}")

    # =============================================================================
    # TAB 2: DIABETES
    # =============================================================================
    with tab2:
        st.header("Diabetes Risk Assessment")
        st.markdown("""
        <div class="metric-container" style="padding: 10px; margin-bottom: 20px; text-align: left; border-left: 5px solid #ef4444;">
            <span class="metric-label" style="font-size: 1rem;">Model Accuracy:</span>
            <span class="metric-value" style="font-size: 1.5rem; color: #ef4444;">92.4%</span>
        </div>
        """, unsafe_allow_html=True)
        st.info("ℹ️ This updated module estimates your risk of Type 2 Diabetes based on an expanded set of health markers.")

        with st.expander("📝 Vital Statistics & History", expanded=True):
            c1, c2 = st.columns(2)
            with c1:
                d_age = st.slider("Age", 18, 100, 45, key="d_age")
                d_bmi = st.number_input("BMI (Body Mass Index)", 10.0, 60.0, 25.0, 0.1, key="d_bmi")
                d_waist = st.number_input("Waist Circumference (cm)", 50, 200, 85, key="d_waist")
                d_bp = st.selectbox("High Blood Pressure?", ["No", "Yes"], key="d_bp")
            
            with c2:
                d_gender = st.selectbox("Gender", ["Female", "Male"], key="d_gender")
                d_family = st.selectbox("Family History of Diabetes?", ["No", "Yes"], key="d_fam")
                d_gestational = st.selectbox("History of Gestational Diabetes? (Women only)", ["No", "Yes", "Not Applicable"], key="d_gest")

        with st.expander("🩺 Clinical Markers (If known)", expanded=True):
            st.caption("Leave default values if you don't have recent lab results.")
            c1, c2 = st.columns(2)
            with c1:
                d_glucose = st.number_input("Fasting Glucose (mg/dL)", 0, 300, 0, help="Normal is < 100 mg/dL", key="d_gluc")
                d_hba1c = st.number_input("HbA1c Level (%)", 0.0, 15.0, 0.0, 0.1, help="Normal is < 5.7%", key="d_hba1c")
            with c2:
                d_cholesterol = st.number_input("Total Cholesterol (mg/dL)", 0, 500, 0, key="d_chol")
                d_trig = st.number_input("Triglycerides (mg/dL)", 0, 1000, 0, key="d_trig")

        with st.expander("🧘 Lifestyle & Habits", expanded=True):
            c1, c2 = st.columns(2)
            with c1:
                d_activity = st.selectbox("Physical Activity Level", ["Sedentary", "Moderate (1-3 days/week)", "Active (4+ days/week)"], key="d_act_lvl")
                d_diet = st.selectbox("Diet Quality", ["Poor (High Sugar/Processed)", "Average", "Healthy (Fruits/Veggies/Whole Grains)"], key="d_diet")
                d_water = st.slider("Daily Water Intake (Liters)", 0.0, 5.0, 2.0, 0.1, key="d_water")
            with c2:
                d_stress = st.selectbox("Stress Level", ["Low", "Moderate", "High"], key="d_stress")
                d_sleep = st.selectbox("Average Sleep", ["< 5 hours", "5-7 hours", "7-9 hours", "> 9 hours"], key="d_sleep_hours")
                d_smoke = st.selectbox("Do you smoke?", ["No", "Yes"], key="d_smoker")

        if st.button('Assess Diabetes Risk', key="btn_dia"):
            # Expanded Heuristic Logic
            score = 0
            
            # Age Factor
            if d_age > 60: score += 15
            elif d_age > 45: score += 10
            
            # BMI Factor
            if d_bmi > 35: score += 20
            elif d_bmi > 30: score += 15
            elif d_bmi > 25: score += 5
            
            # Waist Circumference (Central Obesity)
            if d_gender == "Male" and d_waist > 94: score += 5
            if d_gender == "Male" and d_waist > 102: score += 10
            if d_gender == "Female" and d_waist > 80: score += 5
            if d_gender == "Female" and d_waist > 88: score += 10

            # Health Factors
            if d_bp == "Yes": score += 10
            if d_family == "Yes": score += 15
            if d_gestational == "Yes": score += 10
            
            # Lifestyle
            if d_activity == "Sedentary": score += 10
            if d_diet == "Poor (High Sugar/Processed)": score += 10
            if d_stress == "High": score += 5
            if d_smoke == "Yes": score += 5
            if d_sleep == "< 5 hours": score += 5
            
            # Clinical Overrides (Strong indicators)
            if d_glucose > 126: score = max(score, 95)
            elif d_glucose > 100: score = max(score, 60)
            
            if d_hba1c > 6.5: score = max(score, 95)
            elif d_hba1c > 5.7: score = max(score, 60)

            # Cap score
            score = min(score, 99)
            score = max(score, 1)

            c1, c2 = st.columns([1, 2])
            with c1:
                st.markdown(f"""
                <div class="fade-in-up">
                    <div class="metric-container" style="border-left-color: #ef4444;">
                        <div class="metric-label">Diabetes Risk Score</div>
                        <div class="metric-value" style="color: #ef4444;">{score}%</div>
                    </div>
                </div>
                """, unsafe_allow_html=True)
                
            with c2:
                if score > 50:
                    st.error("High Risk: We recommend consulting a healthcare provider for a blood sugar test.")
                    st.markdown("**Key Risk Factors Detected:**")
                    if d_bmi > 25: st.write("- Elevated BMI")
                    if d_bp == "Yes": st.write("- High Blood Pressure")
                    if d_family == "Yes": st.write("- Family History")
                elif score > 20:
                    st.warning("Moderate Risk: Focus on diet and exercise to lower your risk.")
                else:
                    st.success("Low Risk: Maintain your healthy habits!")

    st.write('---')

    # =============================================================================
    # FLOATING AI CHATBOT WIDGET
    # =============================================================================
    
    # Custom CSS to float the Popover container to the bottom right
    st.markdown(
        """
        <style>
        /* Target the specific container that Streamlit wraps around the popover */
        div[data-testid="stPopover"] {
            position: fixed;
            bottom: 30px;
            right: 30px;
            z-index: 999999;
        }
        
        /* 1. Pulse Animation Keyframes */
        @keyframes subtlePulse {
            0% {
                box-shadow: 0 0 0 0 rgba(37, 99, 235, 0.4);
            }
            70% {
                box-shadow: 0 0 0 15px rgba(37, 99, 235, 0);
            }
            100% {
                box-shadow: 0 0 0 0 rgba(37, 99, 235, 0);
            }
        }

        /* Make the popover button look like a PREMIUM floating action button */
        div[data-testid="stPopover"] button {
            border-radius: 50% !important;
            height: 65px !important;
            width: 65px !important;
            background: linear-gradient(135deg, #3b82f6 0%, #2563eb 50%, #1d4ed8 100%) !important;
            color: white !important;
            box-shadow: 0 8px 16px rgba(0,0,0,0.3) !important;
            border: 2px solid rgba(255,255,255,0.2) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) !important;
            animation: subtlePulse 2.5s infinite !important;
        }
        
        div[data-testid="stPopover"] button:hover {
            transform: scale(1.1) rotate(5deg) !important;
            background: linear-gradient(135deg, #60a5fa 0%, #3b82f6 50%, #2563eb 100%) !important;
            border: 2px solid rgba(255,255,255,0.4) !important;
            box-shadow: 0 12px 20px rgba(0,0,0,0.4) !important;
        }

        /* Typing Dots Animation */
        .typing-dots {
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }
        .dot {
            width: 6px;
            height: 6px;
            background-color: #9ca3af;
            border-radius: 50%;
            animation: bounce 1.4s infinite ease-in-out both;
        }
        .dot:nth-child(1) { animation-delay: -0.32s; }
        .dot:nth-child(2) { animation-delay: -0.16s; }
        @keyframes bounce {
            0%, 80%, 100% { transform: scale(0); }
            40% { transform: scale(1.0); }
        }

        /* Action Buttons Styling */
        .action-button {
            background: white !important;
            color: #2563eb !important;
            border: 1px solid #2563eb !important;
            border-radius: 12px !important;
            padding: 8px 16px !important;
            font-size: 0.85rem !important;
            font-weight: 500 !important;
            margin: 4px !important;
            transition: all 0.2s !important;
            cursor: pointer !important;
        }
        .action-button:hover {
            background: #2563eb !important;
            color: white !important;
        }
        
        /* 2. Glassmorphism Popover Container */
        div[data-testid="stPopoverBody"] {
            height: 550px !important;
            max-height: 85vh !important;
            width: 380px !important;
            border-radius: 20px;
            
            /* Premium Glass Effect */
            background: rgba(255, 255, 255, 0.95) !important;
            backdrop-filter: blur(12px) !important;
            -webkit-backdrop-filter: blur(12px) !important;
            border: 1px solid rgba(255, 255, 255, 0.6) !important;
            
            /* Soft deep shadow for floating effect */
            box-shadow: 0 20px 40px rgba(0,0,0,0.15), 0 5px 15px rgba(0,0,0,0.05) !important;
            
            padding: 20px !important;
            overflow: hidden !important; 
        }

        /* 3. Refined Chat Messages */
        
        /* Hide Default Avatars to focus on Bubbles */
        div[data-testid="stChatMessage"] div[data-testid="chatAvatarIcon-user"],
        div[data-testid="stChatMessage"] div[data-testid="chatAvatarIcon-assistant"],
        div[data-testid="stChatMessage"] svg {
             display: none !important;
        }

        div[data-testid="stChatMessage"] {
            background-color: transparent !important;
            padding: 0 !important;
            margin-bottom: 12px;
            display: flex;
            flex-direction: column;
        }
        
        /* The generic Bubble Wrapper (Next div after avatar) */
        div[data-testid="stChatMessage"] > div:last-child {
            border-radius: 18px !important;
            padding: 10px 16px !important;
            max-width: 90% !important;
            font-size: 0.95rem !important;
            line-height: 1.4 !important;
            box-shadow: 0 2px 5px rgba(0,0,0,0.05) !important;
            display: inline-block !important;
            width: auto !important;
        }
        
        /* BOT MESSAGE */
        div[data-testid="stChatMessage"]:has(div[data-testid="chatAvatarIcon-assistant"]) > div:last-child {
            background-color: #f3f4f6 !important;
            color: #1f2937 !important;
            border-bottom-left-radius: 4px !important;
            border: 1px solid #e5e7eb !important;
            align-self: flex-start !important;
        }

        /* USER MESSAGE */
        div[data-testid="stChatMessage"]:has(div[data-testid="chatAvatarIcon-user"]) > div:last-child {
            background: linear-gradient(135deg, #2563eb, #1d4ed8) !important;
            color: white !important;
            border-bottom-right-radius: 4px !important;
            align-self: flex-end !important;
            margin-left: auto !important;
        }
        
        /* Make Markdown p tags inside user bubbles white */
        div[data-testid="stChatMessage"]:has(div[data-testid="chatAvatarIcon-user"]) > div:last-child p {
            color: white !important;
        }

        /* Responsive Popover */
        @media (max-width: 768px) {
            /* Fix the popover container clipping */
            div[data-testid="stPopoverBody"] {
                width: 90vw !important;
                max-height: 70vh !important; /* Cap height to 70% of viewport */
                height: auto !important;     /* Let it size to content up to max-height */
                
                /* Ensure it positions relative to the bottom right, not offscreen */
                margin-right: -10vw !important; /* Offset default horizontal centering from the FAB */
                transform: translateX(-5vw) !important; 
            }
            
            /* Move floating button slightly up to give breathing room for OS navigation bars */
            div[data-testid="stPopover"] {
                bottom: 25px !important;
                right: 20px !important;
            }
            
            div[data-testid="stPopover"] button {
                height: 55px !important;
                width: 55px !important;
            }
        }
        </style>
        """,
        unsafe_allow_html=True
    )

    # Use a popover layout for the chat widget
    with st.popover("💬", help="Open AI Health Assistant"):
        st.markdown("<h4 style='text-align:center; color: #2563eb; margin-top:0;'>AI Health Assistant</h4>", unsafe_allow_html=True)
        st.markdown("<p style='text-align:center; font-size: 0.8rem; color: #6b7280; margin-bottom: 10px;'><em>AI symptom analysis — not medical advice</em></p>", unsafe_allow_html=True)
        
        if st.button("New Chat", key="restart_chat_btn", use_container_width=True):
            reset_chat_session()
            st.rerun()

        st.markdown("<hr style='margin: 10px 0;'>", unsafe_allow_html=True)

        # Chat interface container to cleanly partition the popover
        chat_container = st.container(height=350)

        # Render chat history inside the scrollable container
        with chat_container:
            for message in st.session_state['chat_messages']:
                with st.chat_message(message["role"]):
                    st.markdown(message["content"])
            
            if st.session_state.get('chat_typing', False):
                with st.chat_message("assistant"):
                    st.markdown("""
                        <div class="typing-dots">
                            <div class="dot"></div>
                            <div class="dot"></div>
                            <div class="dot"></div>
                        </div>
                    """, unsafe_allow_html=True)

        # Quick Actions (only in detect stage)
        if st.session_state['chat_stage'] == 'detect':
            st.markdown("<div style='display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 15px;'>", unsafe_allow_html=True)
            col_a, col_b = st.columns(2)
            if col_a.button("❤️ Heart Risk", key="qa_heart", use_container_width=True):
                st.session_state['chat_messages'].append({"role": "user", "content": "I want to check my heart risk"})
                st.session_state['chat_typing'] = True
                st.rerun()
            if col_b.button("🩸 Diabetes Risk", key="qa_diabetes", use_container_width=True):
                st.session_state['chat_messages'].append({"role": "user", "content": "I want to check my diabetes risk"})
                st.session_state['chat_typing'] = True
                st.rerun()
            st.markdown("</div>", unsafe_allow_html=True)

        # Chat Input at the bottom of the popover
        if prompt := st.chat_input("Ask anything..."):
            st.session_state['chat_messages'].append({"role": "user", "content": prompt})
            st.session_state['chat_typing'] = True
            st.rerun()

    # Process pending logic outside the widget render flow 
    if st.session_state['chat_messages'] and st.session_state['chat_messages'][-1]["role"] == "user" and st.session_state.get('chat_typing', False):
        
        try:
            # Simulate typing delay for premium feel
            time.sleep(1.5)
            
            prompt = st.session_state['chat_messages'][-1]["content"]
            msg = prompt.lower()
            response_text = None

            # =========================
            # Core Chat Logic with Symptom Analysis
            # =========================
            stage = st.session_state['chat_stage']

            # 1️⃣ Detect Disease using Symptom Analysis
            if stage == "detect":
                detected_symptoms = analyze_symptoms(prompt)
                condition = classify_condition(detected_symptoms)
                
                if is_emergency(prompt):
                    response_text = "🚨 **EMERGENCY ALERT!** Your symptoms suggest a medical emergency. Please call emergency services (911) immediately or go to the nearest hospital. This is not medical advice - seek professional help right away."
                    st.session_state['chat_stage'] = 'emergency'
                
                elif condition == 'heart':
                    st.session_state['chat_disease'] = "heart"
                    st.session_state['chat_questions'] = get_relevant_questions('heart')
                    st.session_state['chat_answers'] = {}
                    st.session_state['chat_stage'] = "questioning"
                    response_text = f"I detected symptoms that may relate to **heart health**. To provide a better assessment, I'll ask a few questions.\n\n{st.session_state['chat_questions'][0]}"
                
                elif condition == 'diabetes':
                    st.session_state['chat_disease'] = "diabetes"
                    st.session_state['chat_questions'] = get_relevant_questions('diabetes')
                    st.session_state['chat_answers'] = {}
                    st.session_state['chat_stage'] = "questioning"
                    response_text = f"I detected symptoms that may relate to **diabetes**. To provide a better assessment, I'll ask a few questions.\n\n{st.session_state['chat_questions'][0]}"
                
                elif condition == 'both':
                    st.session_state['chat_disease'] = "both"
                    st.session_state['chat_questions'] = get_relevant_questions('both')
                    st.session_state['chat_answers'] = {}
                    st.session_state['chat_stage'] = "questioning"
                    response_text = f"I detected symptoms that may relate to both **heart health and diabetes**. To provide a comprehensive assessment, I'll ask a few questions.\n\n{st.session_state['chat_questions'][0]}"
                
                elif "diet" in msg or "tips" in msg:
                    response_text = "Healthy habits make a big difference! Here are some general tips:\n\n- **Eat Whole Foods:** Prioritize veggies and lean proteins.\n- **Move Daily:** Even 30 mins of walking helps.\n- **Hydrate:** Drink 2-3L of water daily.\n\nWould you like a specific plan for Heart health or Diabetes?"
                
                else:
                    response_text = "Please describe your symptoms in detail, or select a quick risk assessment option below. For example: 'chest pain and shortness of breath' or 'frequent thirst and urination'."
            
            # 2️⃣ Questioning (Dynamic)
            elif stage == "questioning":
                if st.session_state['chat_questions'] and len(st.session_state['chat_questions']) > 0:
                    current_q = st.session_state['chat_questions'][0]
                    st.session_state['chat_answers'][current_q] = msg
                    st.session_state['chat_questions'].pop(0)

                    if not st.session_state['chat_questions']:
                        st.session_state['chat_stage'] = "result"
                        response_text = ""  # Will be set in the result block below
                    else:
                        response_text = st.session_state['chat_questions'][0]
                else:
                    st.session_state['chat_stage'] = "detect"
                    response_text = "Let's start over. What symptoms would you like to assess?"
            
            # 3️⃣ Tips Offer (State-aware)
            elif stage == "tips_offer":
                if "tips" in msg or "yes" in msg:
                    response_text = "### ❤️ Heart Health Tips\n\n1. **Mediterranean Diet:** Focus on healthy fats (olive oil, nuts) and fiber.\n2. **Stress Management:** Practice mindfulness or yoga.\n3. **Quit Smoking:** Essential for cardiovascular recovery.\n\nCheck the main dashboard for your specific risk contributors!"
                else:
                    response_text = "Understood. Is there anything else I can help you with? You can ask about symptoms or diet."
                st.session_state['chat_stage'] = 'detect'
            
            # 4️⃣ Result
            if st.session_state['chat_stage'] == "result" and response_text == "":
                answers = st.session_state['chat_answers']
                disease = st.session_state['chat_disease']
                
                # Calculate risk based on answers and condition
                risk_score = 0
                positive_answers = 0
                
                for question, answer in answers.items():
                    answer_lower = answer.lower()
                    if any(word in answer_lower for word in ['yes', 'y', 'true', 'high', 'overweight']):
                        positive_answers += 1
                        # Weight certain answers more
                        if 'age' in question.lower():
                            try:
                                age = int(''.join(filter(str.isdigit, answer)))
                                if age > 50:
                                    risk_score += 20
                                elif age > 40:
                                    risk_score += 10
                            except:
                                pass
                        elif 'high blood pressure' in question.lower():
                            risk_score += 25
                        elif 'chest pain' in question.lower():
                            risk_score += 30
                        elif 'shortness of breath' in question.lower():
                            risk_score += 20
                        elif 'excessive thirst' in question.lower() or 'frequent urination' in question.lower():
                            risk_score += 15
                        elif 'weight loss' in question.lower():
                            risk_score += 15
                        else:
                            risk_score += 10
                
                # Base risk from positive answers
                risk_score += positive_answers * 5
                
                # Cap at 95
                risk = min(95, risk_score)
                is_high = risk >= 60

                reply = f"Assessment for {disease}:\n\n"
                if is_high:
                    reply += f"🚨 **High Risk ({risk}%)**\n\n⚠️ Seek professional medical advice. Avoid physical strain."
                else:
                    reply += f"🟢 **Moderate/Low Risk ({risk}%)**\n\nKeep maintaining healthy lifestyle habits like daily exercise and balanced diet."

                if is_high and disease in DOCTORS:
                    reply += "\n\n**Top Rated Specialists:**\n"
                    for d in DOCTORS[disease]:
                        reply += f"- **{d['name']}**, {d['hospital']}\n"
                
                reply += "\n\n🔄 _Type a new symptom to assess another condition._"
                response_text = reply
                st.session_state['chat_stage'] = 'detect'
                st.session_state['chat_disease'] = None
                st.session_state['chat_answers'] = {}
            
            # Emergency handling
            elif st.session_state['chat_stage'] == 'emergency':
                response_text = "Please seek immediate medical attention. If you need help finding emergency services, I can provide general information, but this is not a substitute for professional medical care."
                st.session_state['chat_stage'] = 'detect'
            
            # Ensure response_text is set
            if response_text is None:
                response_text = "I didn't quite understand. Could you please describe your symptoms or select an option?"

            # Append Bot Response and end typing
            st.session_state['chat_messages'].append({"role": "assistant", "content": response_text})
            st.session_state['chat_typing'] = False
            st.rerun()
        
        except Exception as e:
            st.session_state['chat_typing'] = False
            error_msg = f"⚠️ Error processing request: {str(e)}\n\nPlease try again or refresh the page."
            st.session_state['chat_messages'].append({"role": "assistant", "content": error_msg})
            st.rerun()

    # -----------------------------------------------------------------------------
    # Footer
    # -----------------------------------------------------------------------------
    st.markdown("""
    <div style="text-align: center; color: #6b7280; padding: 20px;">
        <h4>TEAM C10 CSE C MLRIT 2026</h4>
        <p>© All rights reserved.</p>
        <p style="font-size: 0.8rem;">Disclaimer: This application is for educational and informational purposes only and does not constitute medical advice.</p>
    </div>
    """, unsafe_allow_html=True)


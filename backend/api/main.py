"""
FastAPI Backend Server
======================
Provides REST API endpoints for the Customer Churn Prediction System.

Endpoints:
- GET  /api/health           - Health check
- GET  /api/analytics        - Dashboard analytics data
- GET  /api/model-performance - Model evaluation results
- POST /api/predict          - Single customer churn prediction
- GET  /api/feature-importance - Feature importance data
- GET  /api/risk-customers   - At-risk customers list
"""

import os
import json
import sys
from typing import Optional

import numpy as np
import pandas as pd
import joblib
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Paths
BASE_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
MODELS_DIR = os.path.join(BASE_DIR, "models")
DATA_DIR = os.path.join(BASE_DIR, "data")

app = FastAPI(
    title="Customer Churn Prediction API",
    description="API for predicting customer churn using ensemble learning",
    version="1.0.0",
)

# CORS - allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global model references
model = None
scaler = None
feature_columns = None
numerical_columns = None


def load_model():
    """Load the trained model and preprocessing artifacts."""
    global model, scaler, feature_columns, numerical_columns
    try:
        model = joblib.load(os.path.join(MODELS_DIR, "best_model.joblib"))
        scaler = joblib.load(os.path.join(MODELS_DIR, "scaler.joblib"))
        feature_columns = joblib.load(os.path.join(MODELS_DIR, "feature_columns.joblib"))
        numerical_columns = joblib.load(os.path.join(MODELS_DIR, "numerical_columns.joblib"))
        print("✓ Model and artifacts loaded successfully")
    except FileNotFoundError as e:
        print(f"⚠ Model not found: {e}")
        print("  Run train_model.py first to train and save the model.")


@app.on_event("startup")
async def startup():
    load_model()


# --- Pydantic Models ---

class CustomerInput(BaseModel):
    """Input schema for customer churn prediction."""
    gender: str = Field(..., description="Male or Female")
    SeniorCitizen: int = Field(..., ge=0, le=1, description="1 if senior citizen, 0 otherwise")
    Partner: str = Field(..., description="Yes or No")
    Dependents: str = Field(..., description="Yes or No")
    tenure: int = Field(..., ge=0, le=72, description="Months as a customer")
    PhoneService: str = Field(..., description="Yes or No")
    MultipleLines: str = Field(..., description="Yes, No, or No phone service")
    InternetService: str = Field(..., description="DSL, Fiber optic, or No")
    OnlineSecurity: str = Field(..., description="Yes, No, or No internet service")
    OnlineBackup: str = Field(..., description="Yes, No, or No internet service")
    DeviceProtection: str = Field(..., description="Yes, No, or No internet service")
    TechSupport: str = Field(..., description="Yes, No, or No internet service")
    StreamingTV: str = Field(..., description="Yes, No, or No internet service")
    StreamingMovies: str = Field(..., description="Yes, No, or No internet service")
    Contract: str = Field(..., description="Month-to-month, One year, or Two year")
    PaperlessBilling: str = Field(..., description="Yes or No")
    PaymentMethod: str = Field(
        ...,
        description="Electronic check, Mailed check, Bank transfer (automatic), or Credit card (automatic)",
    )
    MonthlyCharges: float = Field(..., ge=0, description="Monthly charges in dollars")
    TotalCharges: float = Field(..., ge=0, description="Total charges in dollars")


class PredictionResponse(BaseModel):
    """Response schema for churn prediction."""
    prediction: str
    churn_probability: float
    risk_category: str
    important_factors: list
    recommendations: list


# --- Endpoints ---

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "model_loaded": model is not None,
        "message": "Customer Churn Prediction API is running",
    }


@app.get("/api/analytics")
async def get_analytics():
    """Return dashboard analytics data."""
    analytics_path = os.path.join(MODELS_DIR, "analytics.json")
    if not os.path.exists(analytics_path):
        raise HTTPException(status_code=404, detail="Analytics data not found. Train the model first.")

    with open(analytics_path) as f:
        return json.load(f)


@app.get("/api/model-performance")
async def get_model_performance():
    """Return model evaluation results."""
    eval_path = os.path.join(MODELS_DIR, "evaluation_results.json")
    if not os.path.exists(eval_path):
        raise HTTPException(status_code=404, detail="Evaluation results not found. Train the model first.")

    with open(eval_path) as f:
        return json.load(f)


@app.get("/api/feature-importance")
async def get_feature_importance():
    """Return feature importance data."""
    eval_path = os.path.join(MODELS_DIR, "evaluation_results.json")
    if not os.path.exists(eval_path):
        raise HTTPException(status_code=404, detail="Evaluation results not found.")

    with open(eval_path) as f:
        data = json.load(f)

    return {
        "feature_importance": data.get("feature_importance", {}),
        "shap_summary": data.get("shap_summary"),
    }


@app.get("/api/risk-customers")
async def get_risk_customers():
    """Return at-risk customers list."""
    analytics_path = os.path.join(MODELS_DIR, "analytics.json")
    if not os.path.exists(analytics_path):
        raise HTTPException(status_code=404, detail="Analytics data not found.")

    with open(analytics_path) as f:
        data = json.load(f)

    return data.get("risk_analysis", {})


@app.post("/api/predict", response_model=PredictionResponse)
async def predict_churn(customer: CustomerInput):
    """Predict customer churn for a single customer."""
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model not loaded. Train the model first by running train_model.py.",
        )

    try:
        # Create DataFrame from input
        input_data = customer.model_dump()
        df_input = pd.DataFrame([input_data])

        # One-hot encode
        df_encoded = pd.get_dummies(df_input, drop_first=True, dtype=int)

        # Align with training features
        for col in feature_columns:
            if col not in df_encoded.columns:
                df_encoded[col] = 0
        df_encoded = df_encoded[feature_columns]

        # Scale numerical features
        df_encoded[numerical_columns] = scaler.transform(df_encoded[numerical_columns])

        # Predict
        prediction = model.predict(df_encoded)[0]
        probability = model.predict_proba(df_encoded)[0]
        churn_prob = float(probability[1])

        # Risk category
        if churn_prob >= 0.7:
            risk = "High"
        elif churn_prob >= 0.4:
            risk = "Medium"
        else:
            risk = "Low"

        # Feature importance for this prediction
        important_factors = get_prediction_factors(input_data, churn_prob)

        # Retention recommendations
        recommendations = get_recommendations(input_data, churn_prob, risk)

        return PredictionResponse(
            prediction="Likely to Churn" if prediction == 1 else "Unlikely to Churn",
            churn_probability=round(churn_prob * 100, 1),
            risk_category=risk,
            important_factors=important_factors,
            recommendations=recommendations,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


def get_prediction_factors(input_data, churn_prob):
    """Determine important factors for a specific prediction."""
    factors = []

    # Contract type
    if input_data["Contract"] == "Month-to-month":
        factors.append({
            "factor": "Month-to-month contract",
            "direction": "increases",
            "impact": "high",
            "explanation": "Customers on month-to-month contracts tend to have higher churn rates as there is no commitment binding them.",
        })
    elif input_data["Contract"] == "Two year":
        factors.append({
            "factor": "Two-year contract",
            "direction": "decreases",
            "impact": "high",
            "explanation": "Long-term contracts are associated with lower churn, as customers have made a longer commitment.",
        })

    # Tenure
    if input_data["tenure"] < 12:
        factors.append({
            "factor": f"Short tenure ({input_data['tenure']} months)",
            "direction": "increases",
            "impact": "high",
            "explanation": "New customers (under 12 months) tend to have higher churn rates, possibly before they become fully engaged.",
        })
    elif input_data["tenure"] > 48:
        factors.append({
            "factor": f"Long tenure ({input_data['tenure']} months)",
            "direction": "decreases",
            "impact": "medium",
            "explanation": "Long-tenured customers are typically more loyal and less likely to churn.",
        })

    # Internet service
    if input_data["InternetService"] == "Fiber optic":
        factors.append({
            "factor": "Fiber optic internet",
            "direction": "increases",
            "impact": "medium",
            "explanation": "Fiber optic customers show higher churn in the data, possibly due to higher costs or service expectations.",
        })

    # Monthly charges
    if input_data["MonthlyCharges"] > 70:
        factors.append({
            "factor": f"High monthly charges (${input_data['MonthlyCharges']:.2f})",
            "direction": "increases",
            "impact": "medium",
            "explanation": "Higher monthly charges are associated with increased churn risk.",
        })
    elif input_data["MonthlyCharges"] < 30:
        factors.append({
            "factor": f"Low monthly charges (${input_data['MonthlyCharges']:.2f})",
            "direction": "decreases",
            "impact": "low",
            "explanation": "Lower monthly charges are associated with reduced churn risk.",
        })

    # Payment method
    if input_data["PaymentMethod"] == "Electronic check":
        factors.append({
            "factor": "Electronic check payment",
            "direction": "increases",
            "impact": "medium",
            "explanation": "Electronic check payments are associated with higher churn in the data, possibly indicating less automated commitment.",
        })

    # Online security
    if input_data["OnlineSecurity"] == "No" and input_data["InternetService"] != "No":
        factors.append({
            "factor": "No online security",
            "direction": "increases",
            "impact": "medium",
            "explanation": "Customers without online security add-ons tend to show higher churn rates.",
        })

    # Tech support
    if input_data["TechSupport"] == "No" and input_data["InternetService"] != "No":
        factors.append({
            "factor": "No tech support",
            "direction": "increases",
            "impact": "medium",
            "explanation": "Lack of tech support service is associated with higher churn, possibly due to unresolved issues.",
        })

    # Senior citizen
    if input_data["SeniorCitizen"] == 1:
        factors.append({
            "factor": "Senior citizen",
            "direction": "increases",
            "impact": "low",
            "explanation": "Senior citizens show slightly higher churn rates in the dataset.",
        })

    # Dependents
    if input_data["Dependents"] == "No" and input_data["Partner"] == "No":
        factors.append({
            "factor": "No partner or dependents",
            "direction": "increases",
            "impact": "low",
            "explanation": "Single customers without dependents may have fewer ties to their current service provider.",
        })

    return factors[:6]  # Return top 6 factors


def get_recommendations(input_data, churn_prob, risk):
    """Generate retention recommendations based on the prediction."""
    recommendations = []

    if risk in ["High", "Medium"]:
        if input_data["Contract"] == "Month-to-month":
            recommendations.append({
                "action": "Offer contract upgrade",
                "detail": "Consider offering a discounted one-year or two-year contract to increase commitment and reduce churn risk.",
                "priority": "high",
            })

        if input_data["MonthlyCharges"] > 70:
            recommendations.append({
                "action": "Review pricing",
                "detail": "The customer has high monthly charges. Consider offering a loyalty discount or bundle pricing.",
                "priority": "high",
            })

        if input_data["OnlineSecurity"] == "No" and input_data["InternetService"] != "No":
            recommendations.append({
                "action": "Offer online security",
                "detail": "Adding online security service may increase customer satisfaction and engagement.",
                "priority": "medium",
            })

        if input_data["TechSupport"] == "No" and input_data["InternetService"] != "No":
            recommendations.append({
                "action": "Offer tech support",
                "detail": "Adding tech support could help resolve issues faster and improve the customer experience.",
                "priority": "medium",
            })

        if input_data["PaymentMethod"] == "Electronic check":
            recommendations.append({
                "action": "Suggest automatic payment",
                "detail": "Moving to automatic bank transfer or credit card payments may improve retention.",
                "priority": "medium",
            })

        if input_data["tenure"] < 12:
            recommendations.append({
                "action": "New customer engagement",
                "detail": "This is a relatively new customer. Proactive outreach and onboarding support could help build loyalty.",
                "priority": "high",
            })

        recommendations.append({
            "action": "Personal outreach",
            "detail": f"Customer has a {round(churn_prob * 100, 1)}% churn probability. Consider assigning a dedicated account manager for personal follow-up.",
            "priority": "high" if risk == "High" else "medium",
        })
    else:
        recommendations.append({
            "action": "Maintain service quality",
            "detail": "This customer appears satisfied. Continue providing excellent service to maintain retention.",
            "priority": "low",
        })
        recommendations.append({
            "action": "Loyalty program",
            "detail": "Consider enrolling in a loyalty rewards program to reinforce positive engagement.",
            "priority": "low",
        })

    return recommendations[:5]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

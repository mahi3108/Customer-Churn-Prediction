"""
Model Training and Evaluation Script
=====================================
Trains multiple classification models, evaluates them with cross-validation,
creates an ensemble Voting Classifier, and saves the best model.

Models:
1. Logistic Regression (baseline)
2. Decision Tree Classifier
3. Random Forest Classifier
4. Gradient Boosting Classifier
5. Extra Trees Classifier
6. Voting Classifier (soft-voting ensemble)

Evaluation Metrics:
- Accuracy, Precision, Recall, F1-Score, ROC-AUC
- Confusion Matrix, Classification Report, ROC Curve data

The best model is selected based on ROC-AUC score on the test set.
"""

import os
import sys
import json
import time
import warnings

import numpy as np
import pandas as pd
import joblib
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import (
    RandomForestClassifier,
    GradientBoostingClassifier,
    ExtraTreesClassifier,
    VotingClassifier,
)
from sklearn.model_selection import cross_val_score
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report,
    roc_curve,
)

warnings.filterwarnings("ignore")

# Add parent to path so we can import preprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from preprocess import preprocess_pipeline

MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")


def get_models():
    """Define all models to train."""
    models = {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, random_state=42, C=1.0
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=10, min_samples_split=5, random_state=42
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=200, max_depth=15, min_samples_split=5,
            random_state=42, n_jobs=-1
        ),
        "Gradient Boosting": GradientBoostingClassifier(
            n_estimators=200, max_depth=5, learning_rate=0.1, random_state=42
        ),
        "Extra Trees": ExtraTreesClassifier(
            n_estimators=200, max_depth=15, min_samples_split=5,
            random_state=42, n_jobs=-1
        ),
    }
    return models


def evaluate_model(model, X_test, y_test, model_name):
    """Evaluate a single model and return metrics."""
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    metrics = {
        "accuracy": round(accuracy_score(y_test, y_pred), 4),
        "precision": round(precision_score(y_test, y_pred, zero_division=0), 4),
        "recall": round(recall_score(y_test, y_pred, zero_division=0), 4),
        "f1_score": round(f1_score(y_test, y_pred, zero_division=0), 4),
        "roc_auc": round(roc_auc_score(y_test, y_prob), 4),
    }

    cm = confusion_matrix(y_test, y_pred)
    metrics["confusion_matrix"] = cm.tolist()

    # ROC curve data (sampled for JSON storage)
    fpr, tpr, thresholds = roc_curve(y_test, y_prob)
    # Sample to keep JSON small
    n_points = min(100, len(fpr))
    indices = np.linspace(0, len(fpr) - 1, n_points, dtype=int)
    metrics["roc_curve"] = {
        "fpr": [round(float(fpr[i]), 4) for i in indices],
        "tpr": [round(float(tpr[i]), 4) for i in indices],
    }

    report = classification_report(y_test, y_pred, output_dict=True)
    metrics["classification_report"] = {
        k: {mk: round(mv, 4) for mk, mv in v.items()} if isinstance(v, dict) else round(v, 4)
        for k, v in report.items()
    }

    return metrics


def train_all_models():
    """Train all models, evaluate, build ensemble, and save the best."""
    os.makedirs(MODELS_DIR, exist_ok=True)

    # Preprocess data
    X_train, X_test, y_train, y_test, feature_cols = preprocess_pipeline()

    print("\n\n=== Model Training & Evaluation ===\n")

    models = get_models()
    all_results = {}
    trained_models = {}

    # Train and evaluate each model
    for name, model in models.items():
        print(f"\nTraining {name}...")
        start = time.time()

        # Train
        model.fit(X_train, y_train)
        train_time = round(time.time() - start, 2)

        # Cross-validation on training data (5-fold)
        cv_scores = cross_val_score(model, X_train, y_train, cv=5, scoring="roc_auc")

        # Evaluate on test set
        metrics = evaluate_model(model, X_test, y_test, name)
        metrics["cv_roc_auc_mean"] = round(cv_scores.mean(), 4)
        metrics["cv_roc_auc_std"] = round(cv_scores.std(), 4)
        metrics["training_time_seconds"] = train_time

        all_results[name] = metrics
        trained_models[name] = model

        print(f"  Accuracy:  {metrics['accuracy']:.4f}")
        print(f"  Precision: {metrics['precision']:.4f}")
        print(f"  Recall:    {metrics['recall']:.4f}")
        print(f"  F1-Score:  {metrics['f1_score']:.4f}")
        print(f"  ROC-AUC:   {metrics['roc_auc']:.4f}")
        print(f"  CV ROC-AUC: {metrics['cv_roc_auc_mean']:.4f} ± {metrics['cv_roc_auc_std']:.4f}")
        print(f"  Time:      {train_time}s")

    # Build Voting Classifier (soft voting for probability estimates)
    print("\n\nTraining Voting Classifier (Ensemble)...")
    start = time.time()
    voting_clf = VotingClassifier(
        estimators=[
            ("lr", models["Logistic Regression"]),
            ("rf", models["Random Forest"]),
            ("gb", models["Gradient Boosting"]),
            ("et", models["Extra Trees"]),
        ],
        voting="soft",
        n_jobs=-1,
    )
    voting_clf.fit(X_train, y_train)
    train_time = round(time.time() - start, 2)

    cv_scores = cross_val_score(voting_clf, X_train, y_train, cv=5, scoring="roc_auc")
    metrics = evaluate_model(voting_clf, X_test, y_test, "Voting Classifier")
    metrics["cv_roc_auc_mean"] = round(cv_scores.mean(), 4)
    metrics["cv_roc_auc_std"] = round(cv_scores.std(), 4)
    metrics["training_time_seconds"] = train_time

    all_results["Voting Classifier"] = metrics
    trained_models["Voting Classifier"] = voting_clf

    print(f"  Accuracy:  {metrics['accuracy']:.4f}")
    print(f"  Precision: {metrics['precision']:.4f}")
    print(f"  Recall:    {metrics['recall']:.4f}")
    print(f"  F1-Score:  {metrics['f1_score']:.4f}")
    print(f"  ROC-AUC:   {metrics['roc_auc']:.4f}")
    print(f"  CV ROC-AUC: {metrics['cv_roc_auc_mean']:.4f} ± {metrics['cv_roc_auc_std']:.4f}")

    # Select best model based on ROC-AUC
    best_name = max(all_results, key=lambda k: all_results[k]["roc_auc"])
    best_model = trained_models[best_name]

    print(f"\n\n{'=' * 50}")
    print(f"BEST MODEL: {best_name}")
    print(f"ROC-AUC: {all_results[best_name]['roc_auc']:.4f}")
    print(f"{'=' * 50}")

    # Save best model
    joblib.dump(best_model, os.path.join(MODELS_DIR, "best_model.joblib"))
    print(f"\n✓ Best model saved to: {os.path.join(MODELS_DIR, 'best_model.joblib')}")

    # Save all trained models
    for name, model in trained_models.items():
        safe_name = name.lower().replace(" ", "_")
        joblib.dump(model, os.path.join(MODELS_DIR, f"{safe_name}.joblib"))

    # Feature importance (from tree-based models)
    feature_importance = {}
    for name in ["Random Forest", "Gradient Boosting", "Extra Trees"]:
        model = trained_models[name]
        importances = model.feature_importances_
        fi = sorted(
            zip(feature_cols, importances), key=lambda x: x[1], reverse=True
        )
        feature_importance[name] = [
            {"feature": f, "importance": round(float(imp), 4)} for f, imp in fi
        ]

    # Average feature importance across tree models
    avg_importance = {}
    for name, fi_list in feature_importance.items():
        for item in fi_list:
            feat = item["feature"]
            if feat not in avg_importance:
                avg_importance[feat] = []
            avg_importance[feat].append(item["importance"])

    avg_fi = [
        {"feature": f, "importance": round(np.mean(imps), 4)}
        for f, imps in avg_importance.items()
    ]
    avg_fi.sort(key=lambda x: x["importance"], reverse=True)
    feature_importance["Average"] = avg_fi

    # SHAP explanations (using the best tree-based model)
    shap_summary = None
    try:
        import shap

        print("\nComputing SHAP explanations...")
        # Use a sample for speed
        X_sample = X_test.iloc[:100] if len(X_test) > 100 else X_test

        # Use TreeExplainer for tree-based models, otherwise KernelExplainer
        if best_name in ["Random Forest", "Gradient Boosting", "Extra Trees", "Decision Tree"]:
            explainer = shap.TreeExplainer(best_model)
            shap_values = explainer.shap_values(X_sample)
        else:
            # For Voting Classifier or Logistic Regression, use a tree model for SHAP
            tree_model = trained_models.get("Random Forest", trained_models.get("Gradient Boosting"))
            explainer = shap.TreeExplainer(tree_model)
            shap_values = explainer.shap_values(X_sample)

        # For binary classification, shap_values may be a list [class_0, class_1]
        if isinstance(shap_values, list):
            shap_vals = shap_values[1]  # positive class
        else:
            shap_vals = shap_values

        # Mean absolute SHAP values
        mean_shap = np.abs(shap_vals).mean(axis=0)
        shap_fi = sorted(
            zip(feature_cols, mean_shap), key=lambda x: x[1], reverse=True
        )
        shap_summary = [
            {"feature": f, "mean_shap_value": round(float(v), 4)} for f, v in shap_fi
        ]
        print(f"✓ SHAP explanations computed for {len(X_sample)} samples")
    except Exception as e:
        print(f"⚠ SHAP computation skipped: {e}")

    # Save evaluation results
    evaluation = {
        "best_model": best_name,
        "best_model_roc_auc": all_results[best_name]["roc_auc"],
        "selection_criterion": "Highest ROC-AUC score on held-out test set",
        "test_set_size": len(y_test),
        "train_set_size": len(y_train),
        "models": all_results,
        "feature_importance": feature_importance,
        "shap_summary": shap_summary,
    }

    eval_path = os.path.join(MODELS_DIR, "evaluation_results.json")
    with open(eval_path, "w") as f:
        json.dump(evaluation, f, indent=2)
    print(f"✓ Evaluation results saved to: {eval_path}")

    # Generate dataset analytics for the dashboard
    generate_analytics()

    return evaluation


def generate_analytics():
    """Generate analytics data from the original dataset for the dashboard."""
    raw_path = os.path.join(DATA_DIR, "telco_churn.csv")
    if not os.path.exists(raw_path):
        return

    df = pd.read_csv(raw_path)

    # Clean TotalCharges
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
    df["TotalCharges"].fillna(df["MonthlyCharges"], inplace=True)

    analytics = {}

    # Overview stats
    total = len(df)
    churned = (df["Churn"] == "Yes").sum()
    stayed = total - churned
    analytics["overview"] = {
        "total_customers": int(total),
        "churned": int(churned),
        "stayed": int(stayed),
        "churn_rate": round(churned / total * 100, 1),
    }

    # Churn by gender
    gender_churn = df.groupby(["gender", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_gender"] = {
        g: {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for g, row in gender_churn.iterrows()
    }

    # Churn by contract type
    contract_churn = df.groupby(["Contract", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_contract"] = {
        c: {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for c, row in contract_churn.iterrows()
    }

    # Churn by payment method
    payment_churn = df.groupby(["PaymentMethod", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_payment"] = {
        p: {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for p, row in payment_churn.iterrows()
    }

    # Churn by internet service
    internet_churn = df.groupby(["InternetService", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_internet"] = {
        i: {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for i, row in internet_churn.iterrows()
    }

    # Churn by tenure groups
    df["tenure_group"] = pd.cut(
        df["tenure"],
        bins=[0, 12, 24, 48, 60, 72],
        labels=["0-12", "13-24", "25-48", "49-60", "61-72"],
    )
    tenure_churn = df.groupby(["tenure_group", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_tenure"] = {
        str(t): {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for t, row in tenure_churn.iterrows()
    }

    # Churn by monthly charges groups
    df["charges_group"] = pd.cut(
        df["MonthlyCharges"],
        bins=[0, 30, 50, 70, 90, 120],
        labels=["$0-30", "$30-50", "$50-70", "$70-90", "$90-120"],
    )
    charges_churn = df.groupby(["charges_group", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_charges"] = {
        str(c): {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
        for c, row in charges_churn.iterrows()
    }

    # Churn by senior citizen
    senior_churn = df.groupby(["SeniorCitizen", "Churn"]).size().unstack(fill_value=0)
    analytics["churn_by_senior"] = {
        ("Senior" if s == 1 else "Non-Senior"): {
            "Yes": int(row.get("Yes", 0)),
            "No": int(row.get("No", 0)),
        }
        for s, row in senior_churn.iterrows()
    }

    # Service usage
    services = [
        "PhoneService", "MultipleLines", "InternetService",
        "OnlineSecurity", "OnlineBackup", "DeviceProtection",
        "TechSupport", "StreamingTV", "StreamingMovies",
    ]
    service_analytics = {}
    for svc in services:
        if svc in df.columns:
            svc_churn = df.groupby([svc, "Churn"]).size().unstack(fill_value=0)
            service_analytics[svc] = {
                str(s): {"Yes": int(row.get("Yes", 0)), "No": int(row.get("No", 0))}
                for s, row in svc_churn.iterrows()
            }
    analytics["service_analytics"] = service_analytics

    # Risk analysis - predict risk for all customers
    try:
        model = joblib.load(os.path.join(MODELS_DIR, "best_model.joblib"))
        scaler = joblib.load(os.path.join(MODELS_DIR, "scaler.joblib"))
        feature_cols = joblib.load(os.path.join(MODELS_DIR, "feature_columns.joblib"))
        num_cols = joblib.load(os.path.join(MODELS_DIR, "numerical_columns.joblib"))

        df_pred = df.copy()
        if "customerID" in df_pred.columns:
            customer_ids = df_pred["customerID"].values
        else:
            customer_ids = [f"CUST-{i}" for i in range(len(df_pred))]

        df_pred = df_pred.drop(columns=["customerID", "Churn", "tenure_group", "charges_group"], errors="ignore")
        df_pred = pd.get_dummies(df_pred, drop_first=True, dtype=int)

        # Align columns
        for col in feature_cols:
            if col not in df_pred.columns:
                df_pred[col] = 0
        df_pred = df_pred[feature_cols]

        # Scale
        df_pred[num_cols] = scaler.transform(df_pred[num_cols])

        # Predict
        probabilities = model.predict_proba(df_pred)[:, 1]

        # Create risk categories
        risk_customers = []
        for i, (cid, prob) in enumerate(zip(customer_ids, probabilities)):
            if prob >= 0.7:
                risk = "High"
            elif prob >= 0.4:
                risk = "Medium"
            else:
                risk = "Low"

            risk_customers.append({
                "customer_id": str(cid),
                "churn_probability": round(float(prob) * 100, 1),
                "risk_category": risk,
                "tenure": int(df.iloc[i]["tenure"]) if i < len(df) else 0,
                "monthly_charges": float(df.iloc[i]["MonthlyCharges"]) if i < len(df) else 0,
                "contract": str(df.iloc[i]["Contract"]) if i < len(df) else "Unknown",
            })

        # Sort by probability descending
        risk_customers.sort(key=lambda x: x["churn_probability"], reverse=True)

        analytics["risk_analysis"] = {
            "high_risk_count": sum(1 for r in risk_customers if r["risk_category"] == "High"),
            "medium_risk_count": sum(1 for r in risk_customers if r["risk_category"] == "Medium"),
            "low_risk_count": sum(1 for r in risk_customers if r["risk_category"] == "Low"),
            "top_risk_customers": risk_customers[:50],  # Top 50 at-risk
        }
    except Exception as e:
        print(f"⚠ Risk analysis generation skipped: {e}")
        analytics["risk_analysis"] = {
            "high_risk_count": 0,
            "medium_risk_count": 0,
            "low_risk_count": 0,
            "top_risk_customers": [],
        }

    analytics_path = os.path.join(MODELS_DIR, "analytics.json")
    with open(analytics_path, "w") as f:
        json.dump(analytics, f, indent=2)
    print(f"✓ Analytics data saved to: {analytics_path}")


if __name__ == "__main__":
    train_all_models()

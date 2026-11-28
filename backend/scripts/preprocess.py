"""
Data Preprocessing Module
=========================
Handles cleaning, encoding, and splitting the Telco Customer Churn dataset.

Steps:
1. Load raw CSV
2. Clean missing / invalid values
3. Remove duplicates
4. Encode categorical features (one-hot and label encoding)
5. Scale numerical features
6. Handle class imbalance with SMOTE
7. Split into train/test with stratification (no data leakage)
"""

import os
import json
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
import joblib

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
MODELS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "models")
RAW_PATH = os.path.join(DATA_DIR, "telco_churn.csv")


def load_data():
    """Load the raw dataset."""
    if not os.path.exists(RAW_PATH):
        raise FileNotFoundError(
            f"Dataset not found at {RAW_PATH}. Run download_data.py first."
        )
    df = pd.read_csv(RAW_PATH)
    print(f"Loaded dataset: {df.shape[0]} rows, {df.shape[1]} columns")
    return df


def clean_data(df):
    """Clean missing values and duplicates."""
    df = df.copy()

    # TotalCharges may have spaces for new customers with 0 tenure
    if "TotalCharges" in df.columns:
        df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
        # Fill NaN TotalCharges with MonthlyCharges (customers with 0 tenure)
        mask = df["TotalCharges"].isna()
        if mask.any():
            print(f"  Filling {mask.sum()} missing TotalCharges values")
            df.loc[mask, "TotalCharges"] = df.loc[mask, "MonthlyCharges"]

    # Remove duplicate rows
    n_dupes = df.duplicated().sum()
    if n_dupes > 0:
        print(f"  Removing {n_dupes} duplicate rows")
        df = df.drop_duplicates()

    # Drop customerID - not a feature
    if "customerID" in df.columns:
        df = df.drop(columns=["customerID"])

    print(f"After cleaning: {df.shape[0]} rows, {df.shape[1]} columns")
    return df


def encode_features(df):
    """Encode categorical features and prepare for modeling."""
    df = df.copy()

    # Target encoding
    df["Churn"] = df["Churn"].map({"Yes": 1, "No": 0})

    # Identify categorical and numerical columns
    target = "Churn"
    categorical_cols = df.select_dtypes(include=["object"]).columns.tolist()
    numerical_cols = df.select_dtypes(include=["int64", "float64"]).columns.tolist()
    numerical_cols = [c for c in numerical_cols if c != target]

    print(f"  Categorical features: {len(categorical_cols)}")
    print(f"  Numerical features: {len(numerical_cols)}")

    # One-hot encode categorical features
    df_encoded = pd.get_dummies(df, columns=categorical_cols, drop_first=True, dtype=int)

    feature_cols = [c for c in df_encoded.columns if c != target]

    return df_encoded, feature_cols, numerical_cols


def preprocess_pipeline(test_size=0.2, random_state=42):
    """
    Full preprocessing pipeline.
    Returns X_train, X_test, y_train, y_test plus metadata.
    Data is split BEFORE scaling to prevent data leakage.
    """
    os.makedirs(MODELS_DIR, exist_ok=True)

    # 1. Load and clean
    print("\n=== Data Preprocessing Pipeline ===\n")
    df = load_data()
    df_clean = clean_data(df)

    # 2. Encode
    print("\nEncoding features...")
    df_encoded, feature_cols, numerical_cols = encode_features(df_clean)

    X = df_encoded[feature_cols]
    y = df_encoded["Churn"]

    print(f"\nClass distribution:")
    print(f"  No Churn (0): {(y == 0).sum()} ({(y == 0).mean() * 100:.1f}%)")
    print(f"  Churn (1):    {(y == 1).sum()} ({(y == 1).mean() * 100:.1f}%)")

    # 3. Train-test split BEFORE scaling (prevent data leakage)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )
    print(f"\nTrain set: {X_train.shape[0]} samples")
    print(f"Test set:  {X_test.shape[0]} samples")

    # 4. Scale numerical features (fit on train only)
    # Find which encoded columns correspond to our numerical columns
    num_cols_in_encoded = [c for c in numerical_cols if c in X_train.columns]

    scaler = StandardScaler()
    X_train[num_cols_in_encoded] = scaler.fit_transform(X_train[num_cols_in_encoded])
    X_test[num_cols_in_encoded] = scaler.transform(X_test[num_cols_in_encoded])

    # 5. Handle class imbalance with SMOTE on training data only
    try:
        from imblearn.over_sampling import SMOTE

        smote = SMOTE(random_state=random_state)
        X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
        print(f"\nAfter SMOTE oversampling:")
        print(f"  Train set: {X_train_res.shape[0]} samples")
        print(f"  No Churn: {(y_train_res == 0).sum()}")
        print(f"  Churn:    {(y_train_res == 1).sum()}")
        X_train, y_train = X_train_res, y_train_res
    except ImportError:
        print("\n⚠ imbalanced-learn not installed. Skipping SMOTE.")

    # 6. Save preprocessing artifacts
    joblib.dump(scaler, os.path.join(MODELS_DIR, "scaler.joblib"))
    joblib.dump(feature_cols, os.path.join(MODELS_DIR, "feature_columns.joblib"))
    joblib.dump(num_cols_in_encoded, os.path.join(MODELS_DIR, "numerical_columns.joblib"))

    # Save feature info for the API
    feature_info = {
        "feature_columns": feature_cols,
        "numerical_columns": num_cols_in_encoded,
        "total_features": len(feature_cols),
    }
    with open(os.path.join(MODELS_DIR, "feature_info.json"), "w") as f:
        json.dump(feature_info, f, indent=2)

    print(f"\n✓ Preprocessing complete. {len(feature_cols)} features prepared.")
    return X_train, X_test, y_train, y_test, feature_cols


if __name__ == "__main__":
    X_train, X_test, y_train, y_test, features = preprocess_pipeline()
    print(f"\nX_train shape: {X_train.shape}")
    print(f"X_test shape:  {X_test.shape}")
    print(f"Features: {features[:5]}... ({len(features)} total)")

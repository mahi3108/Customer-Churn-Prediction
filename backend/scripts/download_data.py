"""
Dataset Download Script
=======================
Downloads the IBM Telco Customer Churn dataset.

Source: IBM Sample Data Sets
URL: https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/master/data/Telco-Customer-Churn.csv

If the download fails, a synthetic demonstration dataset is generated instead.
"""

import os
import sys
import pandas as pd
import numpy as np

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
OUTPUT_PATH = os.path.join(DATA_DIR, "telco_churn.csv")

DATASET_URL = (
    "https://raw.githubusercontent.com/IBM/telco-customer-churn-on-icp4d/"
    "master/data/Telco-Customer-Churn.csv"
)


def download_dataset():
    """Try to download the IBM Telco Customer Churn dataset."""
    try:
        import requests

        print(f"Downloading dataset from:\n  {DATASET_URL}")
        response = requests.get(DATASET_URL, timeout=30)
        response.raise_for_status()

        os.makedirs(DATA_DIR, exist_ok=True)
        with open(OUTPUT_PATH, "wb") as f:
            f.write(response.content)

        df = pd.read_csv(OUTPUT_PATH)
        print(f"✓ Dataset downloaded successfully: {len(df)} rows, {len(df.columns)} columns")
        print(f"  Saved to: {OUTPUT_PATH}")
        return True
    except Exception as e:
        print(f"⚠ Download failed: {e}")
        return False


def generate_synthetic_dataset(n_samples=7043):
    """Generate a synthetic dataset that mirrors the Telco Churn schema."""
    print("Generating synthetic demonstration dataset...")
    np.random.seed(42)

    customer_ids = [f"{i + 1:04d}-{''.join(np.random.choice(list('ABCDEFGHIJKLMNOPQRSTUVWXYZ'), 5))}" for i in range(n_samples)]

    gender = np.random.choice(["Male", "Female"], n_samples)
    senior_citizen = np.random.choice([0, 1], n_samples, p=[0.84, 0.16])
    partner = np.random.choice(["Yes", "No"], n_samples, p=[0.48, 0.52])
    dependents = np.random.choice(["Yes", "No"], n_samples, p=[0.30, 0.70])

    tenure = np.random.exponential(scale=25, size=n_samples).astype(int)
    tenure = np.clip(tenure, 0, 72)

    phone_service = np.random.choice(["Yes", "No"], n_samples, p=[0.90, 0.10])
    multiple_lines_options = ["Yes", "No", "No phone service"]
    multiple_lines = np.where(
        phone_service == "No",
        "No phone service",
        np.random.choice(["Yes", "No"], n_samples, p=[0.42, 0.58]),
    )

    internet_service = np.random.choice(
        ["DSL", "Fiber optic", "No"], n_samples, p=[0.34, 0.44, 0.22]
    )

    def internet_dependent(yes_prob=0.4):
        return np.where(
            internet_service == "No",
            "No internet service",
            np.random.choice(["Yes", "No"], n_samples, p=[yes_prob, 1 - yes_prob]),
        )

    online_security = internet_dependent(0.29)
    online_backup = internet_dependent(0.34)
    device_protection = internet_dependent(0.34)
    tech_support = internet_dependent(0.29)
    streaming_tv = internet_dependent(0.38)
    streaming_movies = internet_dependent(0.39)

    contract = np.random.choice(
        ["Month-to-month", "One year", "Two year"], n_samples, p=[0.55, 0.21, 0.24]
    )
    paperless_billing = np.random.choice(["Yes", "No"], n_samples, p=[0.59, 0.41])
    payment_method = np.random.choice(
        [
            "Electronic check",
            "Mailed check",
            "Bank transfer (automatic)",
            "Credit card (automatic)",
        ],
        n_samples,
        p=[0.34, 0.23, 0.22, 0.21],
    )

    monthly_charges = np.random.uniform(18.0, 118.0, n_samples).round(2)
    total_charges = (monthly_charges * tenure + np.random.normal(0, 50, n_samples)).round(2)
    total_charges = np.maximum(total_charges, monthly_charges)

    # Churn probability influenced by realistic factors
    churn_prob = np.full(n_samples, 0.26)
    churn_prob += np.where(contract == "Month-to-month", 0.20, -0.15)
    churn_prob += np.where(internet_service == "Fiber optic", 0.10, 0.0)
    churn_prob += np.where(tenure < 12, 0.15, -0.05)
    churn_prob += np.where(monthly_charges > 70, 0.08, -0.03)
    churn_prob += np.where(payment_method == "Electronic check", 0.08, 0.0)
    churn_prob += np.where(online_security == "Yes", -0.10, 0.0)
    churn_prob += np.where(tech_support == "Yes", -0.08, 0.0)
    churn_prob += np.where(senior_citizen == 1, 0.05, 0.0)
    churn_prob = np.clip(churn_prob, 0.05, 0.90)
    churn = np.array(["Yes" if np.random.random() < p else "No" for p in churn_prob])

    df = pd.DataFrame(
        {
            "customerID": customer_ids,
            "gender": gender,
            "SeniorCitizen": senior_citizen,
            "Partner": partner,
            "Dependents": dependents,
            "tenure": tenure,
            "PhoneService": phone_service,
            "MultipleLines": multiple_lines,
            "InternetService": internet_service,
            "OnlineSecurity": online_security,
            "OnlineBackup": online_backup,
            "DeviceProtection": device_protection,
            "TechSupport": tech_support,
            "StreamingTV": streaming_tv,
            "StreamingMovies": streaming_movies,
            "Contract": contract,
            "PaperlessBilling": paperless_billing,
            "PaymentMethod": payment_method,
            "MonthlyCharges": monthly_charges,
            "TotalCharges": total_charges,
            "Churn": churn,
        }
    )

    os.makedirs(DATA_DIR, exist_ok=True)
    df.to_csv(OUTPUT_PATH, index=False)
    churn_rate = (df["Churn"] == "Yes").mean() * 100
    print(f"✓ Synthetic dataset generated: {len(df)} rows, {len(df.columns)} columns")
    print(f"  Churn rate: {churn_rate:.1f}%")
    print(f"  Saved to: {OUTPUT_PATH}")
    print("  ⚠ This is a SYNTHETIC dataset for demonstration purposes.")


def main():
    if os.path.exists(OUTPUT_PATH):
        df = pd.read_csv(OUTPUT_PATH)
        print(f"Dataset already exists: {len(df)} rows at {OUTPUT_PATH}")
        if "--force" not in sys.argv:
            print("Use --force to re-download.")
            return

    if not download_dataset():
        generate_synthetic_dataset()


if __name__ == "__main__":
    main()

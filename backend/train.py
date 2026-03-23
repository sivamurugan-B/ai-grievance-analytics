"""
Model Training Script — run this ONCE before starting the API.

Usage
-----
    cd backend
    python train.py                                   # looks for CSV one level up
    python train.py path/to/your_dataset.csv          # explicit path

What it does
------------
1. Loads the CSV (columns: text, department, intent, severity, location)
2. Builds a shared TF-IDF vectorizer (unigrams + bigrams + trigrams)
3. Trains two Logistic Regression classifiers:
      • dept_model   → predicts Department
      • intent_model → predicts Intent
4. Saves vectorizer.pkl, dept_model.pkl, intent_model.pkl to models/
"""

import os
import sys
import pickle
import logging

import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(message)s")
logger = logging.getLogger(__name__)

MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")


def train(csv_path: str) -> None:
    os.makedirs(MODEL_DIR, exist_ok=True)

    # ------------------------------------------------------------------
    # 1. Load dataset
    # ------------------------------------------------------------------
    logger.info(f"Loading dataset: {csv_path}")
    df = pd.read_csv(csv_path)

    required_cols = {"text", "department", "intent"}
    if not required_cols.issubset(df.columns):
        raise ValueError(f"CSV must contain columns: {required_cols}. Found: {set(df.columns)}")

    df = df.dropna(subset=["text", "department", "intent"])
    logger.info(f"Rows after cleaning: {len(df)}")
    logger.info(f"Department distribution:\n{df['department'].value_counts()}\n")
    logger.info(f"Intent distribution:\n{df['intent'].value_counts()}\n")

    X = df["text"].astype(str)
    y_dept   = df["department"]
    y_intent = df["intent"]

    # ------------------------------------------------------------------
    # 2. TF-IDF vectorizer (shared between both classifiers)
    # ------------------------------------------------------------------
    logger.info("Fitting TF-IDF vectorizer …")
    vectorizer = TfidfVectorizer(
        max_features=8000,
        ngram_range=(1, 3),      # unigrams, bigrams, trigrams
        sublinear_tf=True,       # apply log(1+tf) to dampen high frequencies
        stop_words="english",
    )
    X_tfidf = vectorizer.fit_transform(X)
    logger.info(f"Vocabulary size: {X_tfidf.shape[1]}")

    # ------------------------------------------------------------------
    # 3. Train Department classifier
    # ------------------------------------------------------------------
    logger.info("\n--- Training Department Classifier ---")
    Xtr, Xte, ytr, yte = train_test_split(
        X_tfidf, y_dept, test_size=0.2, random_state=42, stratify=y_dept
    )
    dept_model = LogisticRegression(max_iter=1000, C=1.0, solver="lbfgs", multi_class="multinomial")
    dept_model.fit(Xtr, ytr)
    preds = dept_model.predict(Xte)
    logger.info(f"Accuracy: {accuracy_score(yte, preds):.4f}")
    logger.info(f"\n{classification_report(yte, preds)}")

    # ------------------------------------------------------------------
    # 4. Train Intent classifier
    # ------------------------------------------------------------------
    logger.info("\n--- Training Intent Classifier ---")
    Xtr, Xte, ytr, yte = train_test_split(
        X_tfidf, y_intent, test_size=0.2, random_state=42, stratify=y_intent
    )
    intent_model = LogisticRegression(max_iter=1000, C=1.0, solver="lbfgs", multi_class="multinomial")
    intent_model.fit(Xtr, ytr)
    preds = intent_model.predict(Xte)
    logger.info(f"Accuracy: {accuracy_score(yte, preds):.4f}")
    logger.info(f"\n{classification_report(yte, preds)}")

    # ------------------------------------------------------------------
    # 5. Persist models
    # ------------------------------------------------------------------
    logger.info("\nSaving models to models/ …")
    def save(obj, name):
        path = os.path.join(MODEL_DIR, name)
        with open(path, "wb") as f:
            pickle.dump(obj, f)
        logger.info(f"  Saved → {path}")

    save(vectorizer,   "vectorizer.pkl")
    save(dept_model,   "dept_model.pkl")
    save(intent_model, "intent_model.pkl")
    logger.info("\nTraining complete. You can now start the API server.")


if __name__ == "__main__":
    default_csv = os.path.join(
        os.path.dirname(__file__), "..", "advanced_indian_grievances_2000.csv"
    )
    csv_file = sys.argv[1] if len(sys.argv) > 1 else default_csv

    if not os.path.exists(csv_file):
        logger.error(f"CSV not found: {csv_file}")
        logger.error("Usage:  python train.py [path/to/dataset.csv]")
        sys.exit(1)

    train(csv_file)

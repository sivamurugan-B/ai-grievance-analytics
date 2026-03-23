"""
ML Model module — TF-IDF + Logistic Regression classifiers.

Exposes a single predict(text) function that returns:
    (department, intent, dept_confidence, intent_confidence)

Models are loaded once at import time from the models/ directory.
Run train.py first to generate the pickle files.
"""

import os
import pickle
import logging
from typing import Tuple

logger = logging.getLogger(__name__)

_MODEL_DIR    = os.path.join(os.path.dirname(__file__), "models")
_VEC_PATH     = os.path.join(_MODEL_DIR, "vectorizer.pkl")
_DEPT_PATH    = os.path.join(_MODEL_DIR, "dept_model.pkl")
_INTENT_PATH  = os.path.join(_MODEL_DIR, "intent_model.pkl")

# Module-level singletons — loaded once, reused for every request
_vectorizer   = None
_dept_model   = None
_intent_model = None


def load_models() -> None:
    """Load all three pickle files into module globals."""
    global _vectorizer, _dept_model, _intent_model
    for path, label in [(_VEC_PATH, "vectorizer"), (_DEPT_PATH, "dept_model"), (_INTENT_PATH, "intent_model")]:
        if not os.path.exists(path):
            raise FileNotFoundError(
                f"Model file '{path}' not found. "
                "Please run  python train.py  from the backend/ directory first."
            )
    with open(_VEC_PATH,    "rb") as f: _vectorizer   = pickle.load(f)
    with open(_DEPT_PATH,   "rb") as f: _dept_model   = pickle.load(f)
    with open(_INTENT_PATH, "rb") as f: _intent_model = pickle.load(f)
    logger.info("ML models loaded successfully.")


def predict(text: str) -> Tuple[str, str, float, float]:
    """
    Classify a complaint text.

    Returns
    -------
    department        : predicted department label
    intent            : predicted intent label
    dept_confidence   : max probability for department prediction (0-1)
    intent_confidence : max probability for intent prediction (0-1)
    """
    if _vectorizer is None:
        load_models()

    features = _vectorizer.transform([text])

    department        = _dept_model.predict(features)[0]
    intent            = _intent_model.predict(features)[0]
    dept_confidence   = float(max(_dept_model.predict_proba(features)[0]))
    intent_confidence = float(max(_intent_model.predict_proba(features)[0]))

    return department, intent, round(dept_confidence, 3), round(intent_confidence, 3)


# Eager load on import so the first API call is not slow
try:
    load_models()
except FileNotFoundError as e:
    logger.warning(str(e))

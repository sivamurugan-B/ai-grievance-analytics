"""
Root Cause Analysis (RCA) module.
Extracts top TF-IDF keywords and aggregates statistics from stored complaints.
"""

import logging
from collections import Counter

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

from database import get_all_complaints

logger = logging.getLogger(__name__)


def get_top_keywords(n: int = 15) -> list:
    """
    Use TF-IDF across all complaint texts to surface the most
    discriminative n-gram phrases. Returns a list of dicts
    {keyword, score} sorted by relevance descending.
    """
    complaints = get_all_complaints()
    texts = [c.get("text", "") for c in complaints if c.get("text")]

    if not texts:
        return []

    try:
        vec = TfidfVectorizer(
            stop_words="english",
            max_features=200,
            ngram_range=(1, 2),
            sublinear_tf=True,
        )
        matrix      = vec.fit_transform(texts)
        names       = vec.get_feature_names_out()
        avg_scores  = np.asarray(matrix.mean(axis=0)).flatten()
        top_idx     = avg_scores.argsort()[::-1][:n]

        return [
            {"keyword": names[i], "score": round(float(avg_scores[i]), 4)}
            for i in top_idx
        ]
    except Exception as e:
        logger.error(f"TF-IDF keyword extraction failed: {e}")
        return []


def get_department_stats() -> dict:
    """Complaint counts grouped by department."""
    complaints = get_all_complaints()
    return dict(Counter(c.get("department", "Unknown") for c in complaints))


def get_intent_stats() -> dict:
    """Complaint counts grouped by intent."""
    complaints = get_all_complaints()
    return dict(Counter(c.get("intent", "Unknown") for c in complaints))


def get_severity_distribution() -> dict:
    """Complaint counts grouped by severity level (Low / Medium / High)."""
    complaints = get_all_complaints()
    return dict(Counter(c.get("severity_level", "Unknown") for c in complaints))


def get_location_stats(top_n: int = 5) -> list:
    """Top N locations by complaint volume."""
    complaints = get_all_complaints()
    counts = Counter(
        c.get("location", "").strip()
        for c in complaints
        if c.get("location", "").strip()
    )
    return [
        {"location": loc, "count": cnt}
        for loc, cnt in counts.most_common(top_n)
    ]

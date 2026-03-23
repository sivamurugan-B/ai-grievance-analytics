"""
Severity Engine — computes a 0-10 severity score for each complaint.

Formula:  Severity = Sentiment × Impact × Urgency  (then scaled ×10)

• Sentiment  — TextBlob polarity inverted so negative text → higher score
• Impact     — department-based weight, boosted by critical keywords
• Urgency    — keyword tiers: immediate > asap > time-based > default
"""

from textblob import TextBlob
import logging

logger = logging.getLogger(__name__)

# --- Keyword tiers for urgency detection ---
_URGENT_HIGH  = ["urgent", "immediately", "emergency", "critical", "life-threatening", "dangerous"]
_URGENT_MED   = ["as soon as possible", "asap", "priority", "quickly", "soon"]
_URGENT_TIME  = ["days", "hours", "weeks", "long time", "months"]

# --- Base impact weight per department (0-1) ---
_DEPT_IMPACT = {
    "Health":      1.00,
    "Water":       0.75,
    "Electricity": 0.70,
    "Roads":       0.65,
    "Sanitation":  0.55,
}

# --- Critical keyword boosters ---
_BOOST_HIGH = ["hospital", "ambulance", "doctor", "death", "injury", "accident", "fire"]
_BOOST_MED  = ["water supply", "power cut", "blackout", "flooding", "pothole"]


def _sentiment_score(text: str) -> float:
    """
    TextBlob polarity: −1 (very negative) → 1 (very positive).
    We invert so angry/negative complaints score higher.
    Clamped to [0.30, 1.0] so even neutral text gets a base score.
    """
    polarity = TextBlob(text).sentiment.polarity
    return max(0.30, (1.0 - polarity) / 2.0)


def _urgency_score(text: str) -> float:
    """Return 0.4–1.0 based on urgency keyword tier."""
    t = text.lower()
    if any(k in t for k in _URGENT_HIGH):
        return 1.0
    if any(k in t for k in _URGENT_MED):
        return 0.80
    if any(k in t for k in _URGENT_TIME):
        return 0.65
    return 0.50


def _impact_score(text: str, department: str) -> float:
    """
    Start from department baseline; boost for critical keywords
    so e.g. "ambulance delay" always scores high even under Sanitation.
    """
    base = _DEPT_IMPACT.get(department, 0.55)
    t = text.lower()
    if any(k in t for k in _BOOST_HIGH):
        base = max(base, 0.90)
    elif any(k in t for k in _BOOST_MED):
        base = max(base, 0.70)
    return base


def compute_severity(text: str, department: str) -> dict:
    """
    Compute severity and return a structured dict:
        score      — float 0-10
        level      — "Low" | "Medium" | "High"
        components — individual sub-scores for transparency
    """
    sentiment = _sentiment_score(text)
    urgency   = _urgency_score(text)
    impact    = _impact_score(text, department)

    raw   = sentiment * urgency * impact          # 0 – 1
    score = round(raw * 10, 2)                   # 0 – 10

    if score >= 6.0:
        level = "High"
    elif score >= 3.0:
        level = "Medium"
    else:
        level = "Low"

    return {
        "score": score,
        "level": level,
        "components": {
            "sentiment": round(sentiment, 3),
            "urgency":   round(urgency,   3),
            "impact":    round(impact,    3),
        },
    }

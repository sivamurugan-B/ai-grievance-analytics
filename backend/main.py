"""
Grievance Analytics System — FastAPI Application

REST Endpoints
--------------
POST /submit   Accept a complaint → classify + score severity → store → return results
GET  /analytics Summary stats: totals, department/intent/severity breakdowns, top locations
GET  /rca       Root cause analysis: top TF-IDF keywords, most-reported department
GET  /complaints List recent stored complaints (query param: limit)
GET  /          Health check
"""

import logging
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from model    import predict
from severity import compute_severity
from rca      import (
    get_top_keywords,
    get_department_stats,
    get_intent_stats,
    get_severity_distribution,
    get_location_stats,
)
from database import insert_complaint, get_all_complaints, get_complaint_count

# ---------------------------------------------------------------------------
logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Grievance Analytics System API",
    description="AI-powered complaint classification, severity scoring & analytics",
    version="1.0.0",
)

# Allow all origins during development — restrict in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Pydantic request / response models
# ---------------------------------------------------------------------------

class ComplaintRequest(BaseModel):
    text:     str           = Field(..., min_length=10, description="Complaint text (min 10 chars)")
    location: Optional[str] = Field(default="", description="City / area of the issue")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/", tags=["Health"])
async def root():
    return {"status": "running", "service": "Grievance Analytics API v1.0"}


@app.post("/submit", tags=["Complaints"])
async def submit_complaint(req: ComplaintRequest):
    """
    Accept a complaint text and optional location.
    Returns predicted department, intent, severity score + breakdown.
    """
    try:
        # 1. Classify
        department, intent, dept_conf, intent_conf = predict(req.text)

        # 2. Compute severity
        sev = compute_severity(req.text, department)

        # 3. Persist
        record = {
            "text":               req.text,
            "location":           req.location,
            "department":         department,
            "intent":             intent,
            "severity_score":     sev["score"],
            "severity_level":     sev["level"],
            "severity_components": sev["components"],
        }
        complaint_id = insert_complaint(record)

        return {
            "id":                  complaint_id,
            "department":          department,
            "intent":              intent,
            "severity_score":      sev["score"],
            "severity_level":      sev["level"],
            "severity_components": sev["components"],
            "confidence": {
                "department": dept_conf,
                "intent":     intent_conf,
            },
        }

    except ConnectionError as e:
        logger.error(f"DB unavailable: {e}")
        raise HTTPException(status_code=503, detail="Database unavailable. Is MongoDB running?")
    except FileNotFoundError as e:
        logger.error(f"Model missing: {e}")
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        logger.exception("Unexpected error in /submit")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/analytics", tags=["Analytics"])
async def get_analytics():
    """
    Aggregated statistics: total complaints, department distribution,
    intent distribution, severity levels, and top complaint locations.
    """
    try:
        return {
            "total_complaints":     get_complaint_count(),
            "by_department":        get_department_stats(),
            "by_intent":            get_intent_stats(),
            "severity_distribution": get_severity_distribution(),
            "top_locations":        get_location_stats(top_n=5),
        }
    except Exception as e:
        logger.exception("Error in /analytics")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/rca", tags=["Analytics"])
async def get_rca():
    """
    Root Cause Analysis: top TF-IDF keywords from all complaints
    and the most-reported department.
    """
    try:
        keywords  = get_top_keywords(n=15)
        dept_stats = get_department_stats()
        top_dept  = max(dept_stats, key=dept_stats.get) if dept_stats else "N/A"

        return {
            "top_keywords":              keywords,
            "most_reported_department":  top_dept,
            "department_breakdown":      dept_stats,
        }
    except Exception as e:
        logger.exception("Error in /rca")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/complaints", tags=["Complaints"])
async def list_complaints(limit: int = Query(default=20, ge=1, le=200)):
    """Return up to `limit` most-recent complaints."""
    try:
        all_c = get_all_complaints()
        return {"complaints": all_c[-limit:], "total": len(all_c)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

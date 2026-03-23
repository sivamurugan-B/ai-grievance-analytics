"""
Database module — MongoDB connection and CRUD operations.
All complaint records are stored and retrieved here.
"""

import os
import logging
from datetime import datetime
from pymongo import MongoClient
from pymongo.errors import ServerSelectionTimeoutError

logger = logging.getLogger(__name__)

# Configurable via environment variable; defaults to local MongoDB
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = "grievance_db"
COLLECTION_NAME = "complaints"


def get_collection():
    """Create a fresh MongoDB client and return the complaints collection."""
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
        client.server_info()          # Raises if MongoDB is unreachable
        return client[DB_NAME][COLLECTION_NAME]
    except ServerSelectionTimeoutError as e:
        logger.error(f"MongoDB connection failed: {e}")
        raise ConnectionError("Cannot reach MongoDB. Is mongod running?")


def insert_complaint(data: dict) -> str:
    """Persist a complaint document and return its string ID."""
    col = get_collection()
    data["timestamp"] = datetime.utcnow().isoformat()
    result = col.insert_one(data)
    return str(result.inserted_id)


def get_all_complaints() -> list:
    """Return all complaints, excluding the internal _id field."""
    col = get_collection()
    return list(col.find({}, {"_id": 0}))


def get_complaint_count() -> int:
    """Return total number of stored complaints."""
    col = get_collection()
    return col.count_documents({})

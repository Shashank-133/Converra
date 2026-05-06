"""
Optional persistence for last meeting (summary + transcript).
Used by Summary/Report and Analytics. Single-file storage for hackathon demo.
"""

import json
import os
from datetime import datetime
from typing import Any, Dict, Optional

# Store under backend/data (git-ignored) for hackathon demo
_DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'data')
MEETING_FILE = os.path.join(_DATA_DIR, 'last_meeting.json')


def save_meeting(
    transcript: str,
    key_points: list,
    summary_data: Dict[str, Any],
    participants: Optional[list] = None,
) -> None:
    """Persist last meeting result for report/dashboard."""
    try:
        os.makedirs(_DATA_DIR, exist_ok=True)
        payload = {
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'transcript': transcript,
            'key_points': key_points or [],
            'participants': participants or [],
            'summary': summary_data,
        }
        with open(MEETING_FILE, 'w', encoding='utf-8') as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"[meeting_store] save failed: {e}")


def load_last_meeting() -> Optional[Dict[str, Any]]:
    """Load last meeting data if available."""
    try:
        if not os.path.isfile(MEETING_FILE):
            return None
        with open(MEETING_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"[meeting_store] load failed: {e}")
        return None

"""
Report generator: builds HTML (and optionally other formats) from structured
summary + transcript for post-meeting reports. Used by Analytics & Reporting.
"""

from typing import Any, Dict
import html


def _escape(s: str) -> str:
    return html.escape(s) if s else ""


def build_report_html(
    meeting_data: Dict[str, Any],
    title: str = "Meeting Report",
) -> str:
    """
    Build a standalone HTML report from persisted meeting data.
    Input: meeting_data from load_last_meeting() (timestamp, transcript,
    key_points, participants, summary).
    """
    ts = meeting_data.get("timestamp") or ""
    transcript = meeting_data.get("transcript") or ""
    key_points_raw = meeting_data.get("key_points") or []
    participants = meeting_data.get("participants") or []
    summary_block = meeting_data.get("summary") or {}

    summary_text = (
        summary_block.get("summary")
        or summary_block.get("summary_text")
        or ""
    )
    key_points = (
        summary_block.get("keyPoints")
        or summary_block.get("key_points")
        or key_points_raw
    )
    decisions = summary_block.get("decisions") or []
    action_items = (
        summary_block.get("actionItems")
        or summary_block.get("action_items")
        or []
    )
    unresolved = (
        summary_block.get("unresolvedTopics")
        or summary_block.get("unresolved_topics")
        or []
    )

    parts = [
        "<!DOCTYPE html>",
        "<html lang=\"en\">",
        "<head>",
        "<meta charset=\"UTF-8\">",
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">",
        f"<title>{_escape(title)}</title>",
        "<style>",
        "body { font-family: system-ui, sans-serif; max-width: 720px; "
        "margin: 0 auto; padding: 1.5rem; line-height: 1.5; }",
        "h1 { font-size: 1.5rem; border-bottom: 1px solid #ccc; padding-bottom: 0.5rem; }",
        "h2 { font-size: 1.15rem; margin-top: 1.25rem; margin-bottom: 0.5rem; }",
        "ul { padding-left: 1.25rem; }",
        "li { margin-bottom: 0.25rem; }",
        ".meta { color: #666; font-size: 0.9rem; margin-bottom: 1rem; }",
        ".transcript { white-space: pre-wrap; background: #f5f5f5; "
        "padding: 1rem; border-radius: 6px; font-size: 0.9rem; }",
        ".action-item { margin-bottom: 0.5rem; }",
        "</style>",
        "</head>",
        "<body>",
        f"<h1>{_escape(title)}</h1>",
        f"<p class=\"meta\">Date: {_escape(ts)}</p>",
    ]

    if participants:
        pjoin = _escape(", ".join(participants))
        parts.append(f"<p class=\"meta\">Participants: {pjoin}</p>")

    if summary_text:
        parts.extend([
            "<h2>Summary</h2>",
            f"<p>{_escape(summary_text)}</p>",
        ])

    if key_points:
        parts.append("<h2>Key Points</h2><ul>")
        for kp in key_points:
            parts.append(f"<li>{_escape(kp)}</li>")
        parts.append("</ul>")

    if decisions:
        parts.append("<h2>Decisions</h2><ul>")
        for d in decisions:
            parts.append(f"<li>{_escape(d)}</li>")
        parts.append("</ul>")

    if action_items:
        parts.append("<h2>Action Items</h2><ul>")
        for ai in action_items:
            task = ai.get("task") or "Task"
            assignee = ai.get("assignee") or "Unassigned"
            deadline = ai.get("deadline") or ""
            line = f"<strong>{_escape(task)}</strong> — {_escape(assignee)}"
            if deadline and str(deadline) != "Not specified":
                line += f" (Due: {_escape(str(deadline))})"
            parts.append(f"<li class=\"action-item\">{line}</li>")  # noqa: E501
        parts.append("</ul>")

    if unresolved:
        parts.append("<h2>Unresolved Topics</h2><ul>")
        for u in unresolved:
            parts.append(f"<li>{_escape(u)}</li>")
        parts.append("</ul>")

    if transcript:
        parts.extend([
            "<h2>Transcript</h2>",
            f"<div class=\"transcript\">{_escape(transcript)}</div>",
        ])

    parts.extend(["</body>", "</html>"])
    return "\n".join(parts)

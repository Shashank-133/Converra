"""
Summary API Routes
Handles POST /api/summary endpoint for generating structured meeting summaries
"""

from flask import Blueprint, request, jsonify, Response
from flask_cors import cross_origin
import asyncio
from services.summary_service import SummaryService
from services.meeting_store import save_meeting, load_last_meeting
from services.report_generator import build_report_html

summary_routes = Blueprint('summary_routes', __name__)
summary_service = SummaryService()


@summary_routes.route('/api/summary', methods=['POST', 'OPTIONS'])
@cross_origin()
def generate_summary():
    """
    Generate structured summary from meeting transcript and key points
    
    Request Body:
    {
        "transcript": "Full meeting transcript text",
        "key_points": ["Key point 1", "Key point 2", ...],
        "participants": ["Participant 1", "Participant 2", ...]  // Optional
    }
    
    Response Body:
    {
        "success": true,
        "data": {
            "key_points": ["Main discussion points"],
            "decisions": ["Decisions made"],
            "action_items": [
                {
                    "task": "Action to be taken",
                    "assignee": "Person responsible",
                    "deadline": "Deadline if specified"
                }
            ],
            "summary_text": "Concise paragraph summary",
            "confidence_score": 0.85
        },
        "message": "Summary generated successfully"
    }
    
    Error Response:
    {
        "success": false,
        "error": "Error message",
        "message": "Failed to generate summary"
    }
    """
    
    if request.method == 'OPTIONS':
        return '', 200
    
    try:
        # Validate request data
        if not request.is_json:
            return jsonify({
                'success': False,
                'error': 'Content-Type must be application/json',
                'message': 'Invalid request format'
            }), 400
        
        data = request.get_json() or {}
        
        # Validate required fields
        transcript = (data.get('transcript') or '').strip()
        key_points = data.get('key_points', [])
        participants = data.get('participants', [])  # Optional
        
        # Ensure key_points is a list
        if isinstance(key_points, str):
            key_points = [key_points]
        elif not isinstance(key_points, list):
            key_points = []
        
        # Validate transcript
        if not transcript:
            return jsonify({
                'success': False,
                'error': 'Transcript is required and cannot be empty',
                'message': 'Missing required field: transcript'
            }), 400
        
        # Generate summary using the service
        try:
            # Run async function in sync context
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            summary = loop.run_until_complete(
                summary_service.generate_structured_summary(transcript, key_points)
            )
            loop.close()
            
            # Participant hints: try to assign unassigned action items
            action_items = list(summary.action_items)
            if participants and action_items:
                for action_item in action_items:
                    if action_item.get('assignee') == 'Unassigned':
                        for participant in participants:
                            if participant.lower() in summary.summary_text.lower():
                                action_item['assignee'] = participant
                                break

            # Response: backend shape + frontend-shaped fields (Summary page & Chatbot)
            response_data = {
                'key_points': summary.key_points,
                'decisions': summary.decisions,
                'action_items': action_items,
                'summary_text': summary.summary_text,
                'confidence_score': summary.confidence_score,
                'unresolved_topics': getattr(summary, 'unresolved_topics', []) or [],
                'summary': summary.summary_text,
                'keyPoints': summary.key_points,
                'actionItems': action_items,
                'unresolvedTopics': getattr(summary, 'unresolved_topics', []) or [],
            }

            # Optional: persist last meeting for report/dashboard
            try:
                save_meeting(transcript, key_points, response_data, participants)
            except Exception as store_err:
                print(f"[summary_routes] save_meeting failed: {store_err}")

            return jsonify({
                'success': True,
                'data': response_data,
                'message': 'Summary generated successfully'
            }), 200
            
        except Exception as service_error:
            print(f"Summary service error: {service_error}")
            return jsonify({
                'success': False,
                'error': 'Failed to generate summary using AI service',
                'message': 'AI service temporarily unavailable'
            }), 500
            
    except Exception as e:
        print(f"Summary API error: {e}")
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Internal server error'
        }), 500


@summary_routes.route('/api/summary/health', methods=['GET'])
@cross_origin()
def health_check():
    """
    Health check endpoint for summary service
    
    Returns:
    {
        "status": "healthy",
        "service": "summary_service",
        "api_available": true/false
    }
    """
    try:
        api_available = summary_service.api_base != 'mock' and summary_service.api_key is not None
        
        return jsonify({
            'status': 'healthy',
            'service': 'summary_service',
            'api_available': api_available,
            'api_base': summary_service.api_base,
            'model': summary_service.model
        }), 200
    except Exception as e:
        return jsonify({
            'status': 'unhealthy',
            'service': 'summary_service',
            'error': str(e)
        }), 500


@summary_routes.route('/api/summary/demo', methods=['GET'])
@cross_origin()
def demo_summary():
    """
    Demo endpoint that returns a sample structured summary
    
    Useful for frontend development and testing
    """
    demo_data = {
        'key_points': [
            'Discussion about project timeline and milestones',
            'Review of budget allocation and resource needs',
            'Planning for upcoming client presentation',
            'Technical architecture decisions'
        ],
        'decisions': [
            'Project deadline extended by 2 weeks',
            'Budget approved for additional resources',
            'Client presentation scheduled for next Friday',
            'React framework chosen for frontend development'
        ],
        'action_items': [
            {
                'task': 'Update project timeline with new deadline',
                'assignee': 'Project Manager',
                'deadline': 'End of this week'
            },
            {
                'task': 'Prepare budget proposal for additional resources',
                'assignee': 'Finance Team',
                'deadline': 'Next Tuesday'
            },
            {
                'task': 'Create presentation slides for client meeting',
                'assignee': 'Sales Team',
                'deadline': 'Next Thursday'
            }
        ],
        'summary_text': 'The meeting covered project timeline adjustments, budget approvals, and preparation for an upcoming client presentation. Key decisions included extending the project deadline by 2 weeks and approving additional budget for resources. Action items were assigned to update timelines, prepare budget proposals, and create client presentation materials.',
        'confidence_score': 0.92,
        'unresolved_topics': ['Follow-up on client feedback timeline']
    }
    
    return jsonify({
        'success': True,
        'data': demo_data,
        'message': 'Demo summary data'
    }), 200


@summary_routes.route('/api/meeting/latest', methods=['GET'])
@cross_origin()
def get_last_meeting():
    """
    Return last persisted meeting (transcript + summary) for report/dashboard.
    Returns 404 if none saved yet.
    """
    data = load_last_meeting()
    if not data:
        return jsonify({
            'success': False,
            'error': 'No meeting data found',
            'message': 'No meeting has been saved yet'
        }), 404
    return jsonify({'success': True, 'data': data}), 200


@summary_routes.route('/api/meeting/report', methods=['GET'])
@cross_origin()
def download_report():
    """
    Generate and return meeting report as downloadable HTML file.
    Uses last persisted meeting; 404 if none.
    """
    data = load_last_meeting()
    if not data:
        return jsonify({
            'success': False,
            'error': 'No meeting data found',
            'message': 'No meeting has been saved yet. End a meeting with summary first.'
        }), 404
    html_content = build_report_html(data)
    return Response(
        html_content,
        mimetype='text/html',
        headers={
            'Content-Disposition': 'attachment; filename=meeting-report.html',
        },
    )

"""
AI Service Layer for Structured Meeting Summary Generation
Provides prompt templates and LLM integration for extracting key points, decisions, and action items
"""

import json
import os
from typing import Dict, List, Optional
import requests
from dataclasses import dataclass


@dataclass
class StructuredSummary:
    """Data structure for meeting summary output (aligned with frontend schema)"""
    key_points: List[str]
    decisions: List[str]
    action_items: List[Dict[str, str]]  # [{"task": "...", "assignee": "...", "deadline": "..."}]
    summary_text: str
    confidence_score: float
    unresolved_topics: List[str] = None  # optional for backward compat

    def __post_init__(self):
        if self.unresolved_topics is None:
            self.unresolved_topics = []


class SummaryService:
    """Service for generating structured meeting summaries using LLM APIs (OpenAI, Anthropic, or Nebius)"""
    
    NEBIUS_ENDPOINT = 'https://api.tokenfactory.nebius.com/v1/chat/completions'
    # Use 8B-fast for lower latency; set NEBIUS_SUMMARY_MODEL env to override (e.g. meta-llama/Llama-3.3-70B-Instruct)
    NEBIUS_MODEL = os.getenv('NEBIUS_SUMMARY_MODEL', 'meta-llama/Meta-Llama-3.1-8B-Instruct-fast')

    def __init__(self):
        self.api_key = (
            os.getenv('NEBIUS_API_KEY') or
            os.getenv('OPENAI_API_KEY') or
            os.getenv('ANTHROPIC_API_KEY')
        )
        self.api_base = self._get_api_base()
        self.model = os.getenv('LLM_MODEL', 'gpt-3.5-turbo')
        
    def _get_api_base(self) -> str:
        """Determine API base URL based on available API keys (Nebius preferred for Converra)"""
        if os.getenv('NEBIUS_API_KEY'):
            return 'nebius'
        if os.getenv('OPENAI_API_KEY'):
            return 'https://api.openai.com/v1'
        if os.getenv('ANTHROPIC_API_KEY'):
            return 'https://api.anthropic.com/v1'
        return 'mock'
    
    def _create_structured_prompt(self, transcript: str, key_points: List[str]) -> str:
        """Create prompt for structured summary generation"""
        key_points_text = "\n".join([f"- {kp}" for kp in key_points]) if key_points else "No key points provided"
        
        prompt = f"""
You are an eConverra meeting analyst. Analyze the following meeting transcript and extract structured information.

TRANSCRIPT:
{transcript}

KEY POINTS:
{key_points_text}

TASK: Extract and organize the meeting content into the following JSON structure:
{{
    "key_points": [
        "Main discussion points and topics covered"
    ],
    "decisions": [
        "Specific decisions made during the meeting"
    ],
    "action_items": [
        {{
            "task": "Specific action to be taken",
            "assignee": "Person responsible (if mentioned, otherwise 'Unassigned')",
            "deadline": "Deadline (if mentioned, otherwise 'Not specified')"
        }}
    ],
    "summary_text": "A concise paragraph summary of the entire meeting",
    "confidence_score": 0.85,
    "unresolved_topics": [
        "Topics discussed but not resolved, or questions left open"
    ]
}}

GUIDELINES:
- Extract only information explicitly mentioned in the transcript
- For action items, identify tasks, responsible people, and deadlines
- If information is not available, use appropriate placeholders
- Keep key points concise and focused
- Ensure all JSON syntax is valid
- Confidence score should reflect how much structured information was found (0.0-1.0)

Respond with ONLY the JSON object, no additional text:
"""
        return prompt
    
    def _create_fallback_prompt(self, transcript: str, key_points: List[str]) -> str:
        """Simplified prompt for when structured extraction fails"""
        combined_text = transcript
        if key_points:
            combined_text += "\n\nKey Points: " + "\n".join([f"- {kp}" for kp in key_points])
        
        prompt = f"""
Summarize this meeting transcript and identify:
1. Key discussion points
2. Any decisions made
3. Action items with responsibilities

TRANSCRIPT:
{combined_text}

Provide a clear, organized summary in paragraph form.
"""
        return prompt
    
    async def generate_structured_summary(self, transcript: str, key_points: List[str]) -> StructuredSummary:
        """Generate structured summary using LLM API"""
        if not transcript or not transcript.strip():
            return StructuredSummary(
                key_points=["No transcript available"],
                decisions=["No decisions recorded"],
                action_items=[],
                summary_text="No meeting content to summarize.",
                confidence_score=0.0,
                unresolved_topics=[],
            )
        
        try:
            if self.api_base == 'mock':
                return self._generate_mock_summary(transcript, key_points)
            
            # Try structured extraction first
            structured_prompt = self._create_structured_prompt(transcript, key_points)
            response = await self._call_llm_api(structured_prompt, use_json_mode=True)
            
            if response:
                try:
                    data = json.loads(response)
                    # Map to dataclass (LLM may omit unresolved_topics)
                    return StructuredSummary(
                        key_points=data.get('key_points', []),
                        decisions=data.get('decisions', []),
                        action_items=data.get('action_items', []),
                        summary_text=data.get('summary_text', ''),
                        confidence_score=float(data.get('confidence_score', 0.5)),
                        unresolved_topics=data.get('unresolved_topics', []),
                    )
                except (json.JSONDecodeError, KeyError, TypeError):
                    pass
            
            # Fallback to simple summary
            fallback_prompt = self._create_fallback_prompt(transcript, key_points)
            simple_response = await self._call_llm_api(fallback_prompt, use_json_mode=False)
            
            return self._parse_simple_response(simple_response)
            
        except Exception as e:
            print(f"Error generating summary: {e}")
            return self._generate_error_summary()
    
    async def _call_llm_api(self, prompt: str, use_json_mode: bool = False) -> Optional[str]:
        """Call the appropriate LLM API based on configuration (Nebius, OpenAI, or Anthropic)"""
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.api_key}'
        }
        
        if self.api_base == 'nebius':
            return await self._call_nebius_api(prompt, headers)
        if 'openai' in self.api_base:
            return await self._call_openai_api(prompt, headers, use_json_mode)
        if 'anthropic' in self.api_base:
            return await self._call_anthropic_api(prompt, headers)
        return None
    
    async def _call_openai_api(self, prompt: str, headers: Dict, use_json_mode: bool) -> Optional[str]:
        """Call OpenAI API"""
        data = {
            'model': self.model,
            'messages': [{'role': 'user', 'content': prompt}],
            'temperature': 0.3
        }
        
        if use_json_mode:
            data['response_format'] = {'type': 'json_object'}
        
        try:
            response = requests.post(
                f"{self.api_base}/chat/completions",
                headers=headers,
                json=data,
                timeout=30
            )
            
            if response.status_code == 200:
                return response.json()['choices'][0]['message']['content']
            else:
                print(f"OpenAI API error: {response.status_code} - {response.text}")
                return None
                
        except Exception as e:
            print(f"OpenAI API call failed: {e}")
            return None

    async def _call_nebius_api(self, prompt: str, headers: Dict) -> Optional[str]:
        """Call Nebius Token Factory API (OpenAI-compatible)."""
        payload = {
            'model': self.NEBIUS_MODEL,
            'messages': [
                {
                    'role': 'system',
                    'content': 'You are an eConverra meeting analyst. Respond with valid JSON only. No markdown, no explanation.'
                },
                {'role': 'user', 'content': prompt}
            ],
            'temperature': 0.3,
            'max_tokens': 2048,
        }
        try:
            response = requests.post(
                self.NEBIUS_ENDPOINT,
                headers=headers,
                json=payload,
                timeout=25
            )
            if response.status_code != 200:
                print(f"Nebius API error: {response.status_code} - {response.text}")
                return None
            data = response.json()
            raw = (data.get('choices') or [{}])[0].get('message', {}).get('content') or ''
            if not raw:
                return None
            # Strip markdown code fences if present
            raw = raw.strip()
            if raw.startswith('```json'):
                raw = raw[7:]
            if raw.startswith('```'):
                raw = raw[3:]
            if raw.endswith('```'):
                raw = raw[:-3]
            return raw.strip()
        except Exception as e:
            print(f"Nebius API call failed: {e}")
            return None

    async def _call_anthropic_api(self, prompt: str, headers: Dict) -> Optional[str]:
        """Call Anthropic Claude API"""
        headers['x-api-key'] = self.api_key
        headers.pop('Authorization', None)  # Anthropic uses x-api-key
        
        data = {
            'model': 'claude-3-sonnet-20240229',
            'max_tokens': 2000,
            'messages': [{'role': 'user', 'content': prompt}]
        }
        
        try:
            response = requests.post(
                f"{self.api_base}/messages",
                headers=headers,
                json=data,
                timeout=30
            )
            
            if response.status_code == 200:
                return response.json()['content'][0]['text']
            else:
                print(f"Anthropic API error: {response.status_code} - {response.text}")
                return None
                
        except Exception as e:
            print(f"Anthropic API call failed: {e}")
            return None
    
    def _parse_simple_response(self, response: str) -> StructuredSummary:
        """Parse simple text response into structured format"""
        if not response:
            return self._generate_error_summary()
        
        # Basic parsing - look for keywords
        lines = response.split('\n')
        key_points = []
        decisions = []
        action_items = []
        
        current_section = None
        for line in lines:
            line = line.strip()
            if not line:
                continue
                
            if 'key point' in line.lower() or 'discussion' in line.lower():
                current_section = 'key_points'
            elif 'decision' in line.lower():
                current_section = 'decisions'
            elif 'action' in line.lower() or 'task' in line.lower():
                current_section = 'action_items'
            elif current_section and line.startswith(('-', '•', '*')):
                content = line.lstrip('-•* ').strip()
                if current_section == 'key_points':
                    key_points.append(content)
                elif current_section == 'decisions':
                    decisions.append(content)
                elif current_section == 'action_items':
                    action_items.append({
                        'task': content,
                        'assignee': 'Unassigned',
                        'deadline': 'Not specified'
                    })
        
        # If no structured content found, treat entire response as summary
        if not key_points and not decisions and not action_items:
            return StructuredSummary(
                key_points=[response[:200] + "..." if len(response) > 200 else response],
                decisions=[],
                action_items=[],
                summary_text=response,
                confidence_score=0.3,
                unresolved_topics=[],
            )
        return StructuredSummary(
            key_points=key_points or ["General discussion covered"],
            decisions=decisions or ["No specific decisions recorded"],
            action_items=action_items,
            summary_text=response[:300] + "..." if len(response) > 300 else response,
            confidence_score=0.6,
            unresolved_topics=[],
        )
    
    def _generate_mock_summary(self, transcript: str, key_points: List[str]) -> StructuredSummary:
        """Generate mock summary for demo purposes when no API key is available"""
        # Simple keyword-based extraction for demo
        transcript_lower = transcript.lower()
        
        # Extract potential action items
        action_keywords = ['will', 'should', 'need to', 'going to', 'plan to']
        action_items = []
        for keyword in action_keywords:
            if keyword in transcript_lower:
                action_items.append({
                    'task': f"Action item related to {keyword}",
                    'assignee': 'Unassigned',
                    'deadline': 'Not specified'
                })
        
        # Extract potential decisions
        decision_keywords = ['decided', 'agreed', 'concluded', 'settled on']
        decisions = []
        for keyword in decision_keywords:
            if keyword in transcript_lower:
                decisions.append(f"Decision made regarding {keyword}")
        
        return StructuredSummary(
            key_points=key_points if key_points else ["Meeting discussion took place"],
            decisions=decisions if decisions else ["No specific decisions identified"],
            action_items=action_items[:3],
            summary_text=f"Meeting covered various topics. {len(key_points)} key points were identified.",
            confidence_score=0.4,
            unresolved_topics=[],
        )
    
    def _generate_error_summary(self) -> StructuredSummary:
        """Generate fallback summary when API calls fail"""
        return StructuredSummary(
            key_points=["Unable to process transcript"],
            decisions=["No decisions available due to processing error"],
            action_items=[],
            summary_text="An error occurred while generating the meeting summary. Please try again.",
            confidence_score=0.0,
            unresolved_topics=[],
        )

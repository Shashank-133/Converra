/**
 * Summary prompt templates for structured meeting analysis
 * Builds prompts for LLM to extract structured information from meeting transcripts
 */

/**
 * Builds a comprehensive prompt for meeting summary analysis
 * @param {string} transcript - Full meeting transcript text
 * @param {string[]} keyPoints - Optional array of key points from host
 * @returns {string} Complete prompt for LLM
 */
export function buildSummaryPrompt(transcript, keyPoints = []) {
  const keyPointsText = keyPoints.length > 0 
    ? `\nHOST-IDENTIFIED KEY POINTS:\n${keyPoints.map((point, index) => `${index + 1}. ${point}`).join('\n')}\n`
    : '';

  const prompt = `You are an eConverra meeting analyst tasked with analyzing a meeting transcript and extracting structured information. Your analysis must be accurate, comprehensive, and based only on the provided content.

MEETING TRANSCRIPT:
${transcript}${keyPointsText}

ANALYSIS REQUIREMENTS:
Extract and organize the meeting content into the following EXACT JSON structure:
{
  "summary": "A concise 2-3 sentence overview of the entire meeting, capturing the main purpose and outcome",
  "keyPoints": [
    "Main discussion topics and important points covered during the meeting"
  ],
  "decisions": [
    "Specific decisions that were made, agreed upon, or concluded during the meeting"
  ],
  "actionItems": [
    {
      "task": "Specific action or task that needs to be completed",
      "assignee": "Person or team responsible (use 'Unassigned' if not specified)",
      "deadline": "Due date or timeframe (use 'Not specified' if not mentioned)"
    }
  ],
  "unresolvedTopics": [
    "Topics that were discussed but not resolved, or questions that remain unanswered"
  ]
}

GUIDELINES:
1. Extract ONLY information explicitly mentioned in the transcript
2. For action items, identify specific tasks, responsible parties, and deadlines
3. If information is not available, use appropriate placeholders like "Unassigned" or "Not specified"
4. Keep key points concise but comprehensive (3-7 items maximum)
5. Include only actual decisions made, not discussions or opinions
6. Unresolved topics should be items that were raised but not concluded
7. Ensure all JSON syntax is valid - use double quotes, proper commas, no trailing commas
8. The summary should capture the essence of the meeting in 2-3 sentences
9. Be factual and objective - do not infer information not present in the transcript

RESPONSE FORMAT:
Respond with ONLY the JSON object. No additional text, explanations, or markdown formatting. The response must start with { and end with }.

JSON:`;

  return prompt;
}

/**
 * Validates that the structured summary matches the expected schema
 * @param {object} summary - The parsed summary object
 * @returns {boolean} True if schema is valid
 */
export function validateSummarySchema(summary) {
  const requiredFields = ['summary', 'keyPoints', 'decisions', 'actionItems', 'unresolvedTopics'];
  
  // Check all required fields exist
  for (const field of requiredFields) {
    if (!(field in summary)) {
      return false;
    }
  }
  
  // Check array fields
  const arrayFields = ['keyPoints', 'decisions', 'actionItems', 'unresolvedTopics'];
  for (const field of arrayFields) {
    if (!Array.isArray(summary[field])) {
      return false;
    }
  }
  
  // Check action items structure
  for (const actionItem of summary.actionItems) {
    if (!actionItem.task || !actionItem.assignee || !actionItem.deadline) {
      return false;
    }
  }
  
  return true;
}

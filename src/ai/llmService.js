/**
 * LLM Service for calling Nebius AI API (OpenAI-compatible)
 * Handles structured summary generation using Llama-3.3-70B-Instruct (Nebius Token Factory)
 */

import { buildSummaryPrompt, validateSummarySchema } from './summaryPrompt.js';

/**
 * Calls Nebius AI API with the provided prompt
 * @param {string} prompt - The complete prompt for LLM
 * @returns {Promise<object|null>} Structured JSON response or null on error
 */
async function callNebius(prompt) {
  const apiKey = process.env.REACT_APP_NEBIUS_KEY;

  console.log('[llmService] REACT_APP_NEBIUS_KEY present:', apiKey ? 'YES (' + apiKey.substring(0, 8) + '...)' : 'NO — check .env and restart dev server');

  if (!apiKey) {
    console.error('[llmService] Cannot call Nebius — API key missing. Add REACT_APP_NEBIUS_KEY to .env and restart npm start.');
    return null;
  }

  // Nebius Token Factory. Use 8B-fast for faster responses (override with REACT_APP_NEBIUS_MODEL)
  const endpoint = 'https://api.tokenfactory.nebius.com/v1/chat/completions';
  const model = process.env.REACT_APP_NEBIUS_MODEL || 'meta-llama/Meta-Llama-3.1-8B-Instruct-fast';
  console.log('[llmService] Making Nebius API request...', model);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: 'You are an eConverra meeting analyst. You always respond with valid JSON only. No markdown, no explanation, no extra text. Just the raw JSON object.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1024,
        top_p: 0.95,
      })
    });

    console.log('[llmService] Nebius API response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '(could not read error body)');
      console.error('[llmService] Nebius API error body:', errorBody);
      return null;
    }

    const data = await response.json();
    console.log('[llmService] Nebius API response received');

    if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
      const rawText = data.choices[0].message.content;
      console.log('[llmService] Raw text from Nebius (first 200 chars):', rawText.substring(0, 200));

      // Strip markdown fences if present
      let cleanedText = rawText.trim();
      if (cleanedText.startsWith('```json')) cleanedText = cleanedText.substring(7);
      if (cleanedText.startsWith('```')) cleanedText = cleanedText.substring(3);
      if (cleanedText.endsWith('```')) cleanedText = cleanedText.substring(0, cleanedText.length - 3);
      cleanedText = cleanedText.trim();

      try {
        const parsedResponse = JSON.parse(cleanedText);
        if (validateSummarySchema(parsedResponse)) {
          console.log('[llmService] Schema validation passed — returning structured summary');
          return parsedResponse;
        } else {
          console.warn('[llmService] Response failed schema validation:', parsedResponse);
          return null;
        }
      } catch (parseError) {
        console.error('[llmService] Failed to parse JSON response:', parseError);
        console.log('[llmService] Cleaned text that failed parse:', cleanedText);
        return null;
      }
    } else {
      console.error('[llmService] Unexpected Nebius API response structure:', JSON.stringify(data).substring(0, 300));
      return null;
    }
  } catch (error) {
    console.error('[llmService] Network/fetch error calling Nebius API:', error);
    return null;
  }
}

/**
 * Generates a structured summary from transcript and key points.
 * @param {string} transcript - Full meeting transcript text
 * @param {string[]} keyPoints - Optional array of key points from host
 * @returns {Promise<object|null>} Structured summary object or null on error
 */
export async function generateStructuredSummary(transcript, keyPoints = []) {
  console.log('[llmService] generateStructuredSummary called. Transcript length:', transcript?.length ?? 0, '| Key points:', keyPoints?.length ?? 0);

  if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
    console.warn('[llmService] Invalid or empty transcript — aborting');
    return null;
  }

  const normalizedKeyPoints = Array.isArray(keyPoints) ? keyPoints : [];

  try {
    const prompt = buildSummaryPrompt(transcript, normalizedKeyPoints);
    console.log('[llmService] Prompt built, length:', prompt.length, '— calling Nebius now...');

    const structuredResponse = await callNebius(prompt);

    if (structuredResponse) {
      console.log('[llmService] Returning structured Nebius response');
      return {
        summary: structuredResponse.summary || 'No summary available',
        keyPoints: Array.isArray(structuredResponse.keyPoints) ? structuredResponse.keyPoints : [],
        decisions: Array.isArray(structuredResponse.decisions) ? structuredResponse.decisions : [],
        actionItems: Array.isArray(structuredResponse.actionItems)
          ? structuredResponse.actionItems.map(item => ({
              task: item.task || 'Unknown task',
              assignee: item.assignee || 'Unassigned',
              deadline: item.deadline || 'Not specified'
            }))
          : [],
        unresolvedTopics: Array.isArray(structuredResponse.unresolvedTopics) ? structuredResponse.unresolvedTopics : []
      };
    } else {
      console.warn('[llmService] callNebius returned null — no structured summary available');
      return null;
    }
  } catch (error) {
    console.error('[llmService] Unexpected error in generateStructuredSummary:', error);
    return null;
  }
}

/**
 * Fallback mock summary — ONLY for explicit testing without an API key.
 * Never called during normal operation.
 */
export function generateMockSummary(transcript, keyPoints = []) {
  console.warn('[llmService] generateMockSummary called — this is mock/test data only');
  return {
    summary: `[MOCK] Meeting covered various topics with ${keyPoints.length} key points.`,
    keyPoints: keyPoints.length > 0 ? keyPoints : ['Meeting discussion took place'],
    decisions: ['No specific decisions identified'],
    actionItems: [],
    unresolvedTopics: ['No unresolved topics identified']
  };
}

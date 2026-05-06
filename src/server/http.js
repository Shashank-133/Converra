/**
 * Minimal HTTP client for API calls.
 */

// STATIC import — dynamic import was failing silently
import { generateStructuredSummary } from '../ai/llmService.js';

export function checkInternetConnection() {
  return !navigator.onLine;
}

const getApiBase = () => {
  const base = process.env.REACT_APP_API_URL;
  return base ? base.replace(/\/$/, '') : '';
};

/**
 * Download a blob as a file.
 */
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Client-side screenshot: capture screen/tab via getDisplayMedia, one frame to PNG.
 * Works without backend. User picks what to share (screen/window/tab).
 */
async function captureScreenClient() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    alert('Screen capture not supported in this browser. Use Chrome or Edge.');
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.muted = true;
    await new Promise((res, rej) => {
      video.onloadeddata = () => res();
      video.onerror = rej;
    });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    stream.getTracks().forEach((t) => t.stop());
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    if (blob) downloadBlob(blob, `screenshot-${Date.now()}.png`);
  } catch (err) {
    if (err?.name === 'NotAllowedError') return;
    console.warn('[http] Client screenshot failed:', err?.message);
    alert('Screenshot cancelled or failed. Allow screen share when prompted.');
  }
}

/** Screenshot: try backend first if REACT_APP_API_URL set; else use client-side capture. */
export async function onScreenshotClick() {
  const apiBase = getApiBase();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/screen-shot`, { method: 'GET' });
      if (res.ok) {
        const blob = await res.blob();
        downloadBlob(blob, `screenshot-${Date.now()}.png`);
        return;
      }
    } catch (err) {
      console.warn('[http] Backend screenshot failed, using client capture:', err?.message);
    }
  }
  await captureScreenClient();
}

/** Calls backend stop-record when REACT_APP_API_URL is set. */
export async function stopVideoRecording() {
  const apiBase = getApiBase();
  if (!apiBase) return;
  try {
    const res = await fetch(`${apiBase}/stop-record`, { method: 'GET' });
    if (!res.ok) throw new Error(res.statusText);
    const text = await res.text();
    console.log('[http] Stop recording:', text);
  } catch (err) {
    console.warn('[http] Stop recording failed:', err?.message);
  }
}

/** Start backend recording; no-op if REACT_APP_API_URL not set. Returns true if started. */
export async function startVideoRecording() {
  const apiBase = getApiBase();
  if (!apiBase) return false;
  try {
    const res = await fetch(`${apiBase}/start-record`, { method: 'GET' });
    return res.ok;
  } catch (err) {
    console.warn('[http] Start recording failed:', err?.message);
    return false;
  }
}

/**
 * Generates a structured summary: tries backend POST /api/summary when REACT_APP_API_URL is set,
 * otherwise uses client-side Nebius (generateStructuredSummary).
 */
export async function generateChatbotSummary(text, keyPoints = []) {
  console.log('[http] generateChatbotSummary CALLED. Text length:', text?.length ?? 0);

  if (!text || !text.trim()) {
    console.warn('[http] Empty text — returning empty response');
    return {
      summary: 'No content to summarize',
      keyPoints: ['No meeting content available'],
      decisions: ['No decisions available'],
      actionItems: [],
      unresolvedTopics: []
    };
  }

  const apiBase = process.env.REACT_APP_API_URL;
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase.replace(/\/$/, '')}/api/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: text, key_points: keyPoints || [] }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success && json.data) {
        const d = json.data;
        return {
          summary: d.summary ?? d.summary_text ?? '',
          keyPoints: d.keyPoints ?? d.key_points ?? [],
          decisions: d.decisions ?? [],
          actionItems: d.actionItems ?? d.action_items ?? [],
          unresolvedTopics: d.unresolvedTopics ?? d.unresolved_topics ?? [],
        };
      }
    } catch (err) {
      console.warn('[http] Backend summary failed, using client-side:', err.message);
    }
  }

  try {
    console.log('[http] Calling generateStructuredSummary (client-side)...');
    const structuredSummary = await generateStructuredSummary(text, keyPoints);
    console.log('[http] Result:', structuredSummary ? 'SUCCESS' : 'NULL');

    if (structuredSummary) {
      return structuredSummary;
    }

    console.warn('[http] Summary returned null — showing fallback');
    return {
      summary: `Could not generate AI summary. Transcript preview: ${text.slice(0, 200)}`,
      keyPoints: ['AI summary unavailable — check console for API errors'],
      decisions: ['No decisions recorded'],
      actionItems: [],
      unresolvedTopics: ['Unable to determine unresolved topics']
    };
  } catch (error) {
    console.error('[http] Error in generateChatbotSummary:', error);
    return {
      summary: `Error generating summary. Preview: ${text.slice(0, 200)}`,
      keyPoints: ['Error during AI analysis — check console'],
      decisions: ['No decisions recorded'],
      actionItems: [],
      unresolvedTopics: ['Error during processing']
    };
  }
}

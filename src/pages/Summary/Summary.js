import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { generateChatbotSummary } from '../../server/http';
import { AppContext } from '../../AppContext';
import './Summary.css';

const apiBase = () => {
  const base = process.env.REACT_APP_API_URL;
  return base ? base.replace(/\/$/, '') : '';
};

function buildReportHTML(summary, transcript) {
  const esc = (s) => (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const s = summary || {};
  const keyPoints = s.keyPoints || [];
  const decisions = s.decisions || [];
  const actionItems = s.actionItems || [];
  const unresolved = s.unresolvedTopics || [];
  const date = new Date().toISOString();
  let html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Meeting Report</title>`;
  html += `<style>body{font-family:system-ui,sans-serif;max-width:720px;margin:0 auto;padding:1.5rem;line-height:1.5}`;
  html += `h1{font-size:1.5rem;border-bottom:1px solid #ccc}h2{font-size:1.15rem;margin-top:1.25rem}`;
  html += `ul{padding-left:1.25rem}.meta{color:#666;font-size:.9rem}.transcript{white-space:pre-wrap;background:#f5f5f5;padding:1rem;border-radius:6px}</style></head><body>`;
  html += `<h1>Meeting Report</h1><p class="meta">Date: ${esc(date)}</p>`;
  if (s.summary) html += `<h2>Summary</h2><p>${esc(s.summary)}</p>`;
  if (keyPoints.length) {
    html += '<h2>Key Points</h2><ul>';
    keyPoints.forEach((kp) => { html += `<li>${esc(kp)}</li>`; });
    html += '</ul>';
  }
  if (decisions.length) {
    html += '<h2>Decisions</h2><ul>';
    decisions.forEach((d) => { html += `<li>${esc(d)}</li>`; });
    html += '</ul>';
  }
  if (actionItems.length) {
    html += '<h2>Action Items</h2><ul>';
    actionItems.forEach((ai) => {
      const task = esc(ai.task || 'Task');
      const assignee = esc(ai.assignee || 'Unassigned');
      const due = ai.deadline && ai.deadline !== 'Not specified' ? ` (Due: ${esc(ai.deadline)})` : '';
      html += `<li><strong>${task}</strong> — ${assignee}${due}</li>`;
    });
    html += '</ul>';
  }
  if (unresolved.length) {
    html += '<h2>Unresolved Topics</h2><ul>';
    unresolved.forEach((u) => { html += `<li>${esc(u)}</li>`; });
    html += '</ul>';
  }
  if (transcript) html += `<h2>Transcript</h2><div class="transcript">${esc(transcript)}</div>`;
  html += '</body></html>';
  return html;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Summary() {
  const { appData } = useContext(AppContext);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const transcript = appData?.transcriptionMsg?.trim() || '';
    const keyPoints = Array.isArray(appData?.keyPoints) ? appData.keyPoints : [];

    if (!transcript) {
      setSummary({
        summary: 'No transcript from this meeting.',
        keyPoints: keyPoints.length ? keyPoints : ['No key points captured'],
        decisions: ['No decisions recorded'],
        actionItems: [],
        unresolvedTopics: [],
      });
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    generateChatbotSummary(transcript, keyPoints)
      .then((data) => {
        if (!cancelled) {
          setSummary(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Failed to generate summary');
          setSummary(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [appData?.transcriptionMsg, appData?.keyPoints]);

  if (loading) {
    return (
      <div className="summary-page" style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Meeting Summary</h1>
        <p>Generating summary...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="summary-page" style={{ padding: '2rem', textAlign: 'center' }}>
        <h1>Meeting Summary</h1>
        <p style={{ color: '#c00' }}>{error}</p>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  const s = summary || {};
  const keyPoints = s.keyPoints || [];
  const decisions = s.decisions || [];
  const actionItems = s.actionItems || [];
  const unresolvedTopics = s.unresolvedTopics || [];

  const handleDownloadReport = async () => {
    const base = apiBase();
    if (base) {
      try {
        const res = await fetch(`${base}/api/meeting/report`);
        if (res.ok) {
          const blob = await res.blob();
          downloadBlob(blob, 'meeting-report.html');
          return;
        }
      } catch (err) {
        console.warn('Report download from backend failed:', err?.message);
      }
    }
    const html = buildReportHTML(summary, appData?.transcriptionMsg || '');
    const blob = new Blob([html], { type: 'text/html' });
    downloadBlob(blob, 'meeting-report.html');
  };

  return (
    <div className="summary-page" style={{ padding: '2rem', maxWidth: 720, margin: '0 auto' }}>
      <h1>Meeting Summary</h1>
      <p style={{ marginBottom: '1.5rem' }}>
        <Link to="/">← Back to Home</Link>
        {' · '}
        <button type="button" className="btn-download" onClick={handleDownloadReport}>
          Download report
        </button>
      </p>

      {s.summary && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Summary</h2>
          <p style={{ whiteSpace: 'pre-wrap' }}>{s.summary}</p>
        </section>
      )}

      {keyPoints.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Key Points</h2>
          <ul style={{ paddingLeft: '1.25rem' }}>
            {keyPoints.map((point, i) => (
              <li key={i} style={{ marginBottom: '0.25rem' }}>{point}</li>
            ))}
          </ul>
        </section>
      )}

      {decisions.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Decisions</h2>
          <ul style={{ paddingLeft: '1.25rem' }}>
            {decisions.map((d, i) => (
              <li key={i} style={{ marginBottom: '0.25rem' }}>{d}</li>
            ))}
          </ul>
        </section>
      )}

      {actionItems.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Action Items</h2>
          <ul style={{ paddingLeft: '1.25rem', listStyle: 'none' }}>
            {actionItems.map((item, i) => (
              <li key={i} style={{ marginBottom: '0.5rem', paddingLeft: 0 }}>
                <strong>{item.task || 'Task'}</strong>
                {' — '}{item.assignee || 'Unassigned'}
                {item.deadline && item.deadline !== 'Not specified' && ` (Due: ${item.deadline})`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {unresolvedTopics.length > 0 && (
        <section style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Unresolved Topics</h2>
          <ul style={{ paddingLeft: '1.25rem' }}>
            {unresolvedTopics.map((topic, i) => (
              <li key={i} style={{ marginBottom: '0.25rem' }}>{topic}</li>
            ))}
          </ul>
        </section>
      )}

      {!s.summary && keyPoints.length === 0 && decisions.length === 0 && actionItems.length === 0 && unresolvedTopics.length === 0 && (
        <p>No structured summary available for this meeting.</p>
      )}
    </div>
  );
}

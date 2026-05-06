import React, { useContext, useRef, useState } from 'react';
import { AppContext } from '../../AppContext';
import './Model.css';

const apiBase = () => {
  const base = process.env.REACT_APP_API_URL;
  return base ? base.replace(/\/$/, '') : '';
};

/**
 * Modal for name input, key points, and notes upload.
 */
export default function Model({ setUserName }) {
  const { appState, setAppState, setAppData } = useContext(AppContext);
  const { model = {} } = appState || {};
  const { modelType, modelMsg, modelNeedInput } = model;
  const fileInputRef = useRef(null);
  const [notesUploadStatus, setNotesUploadStatus] = useState(null);

  const handleClose = () => {
    setNotesUploadStatus(null);
    setAppState((prev) => ({
      ...prev,
      model: { ...prev.model, showModel: false },
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const input = e.target?.querySelector('input[type="text"]') || e.target?.querySelector('textarea');
    const value = input?.value?.trim();
    if (modelType === 'keys' && value && typeof setAppData === 'function') {
      setAppData((prev) => ({
        ...prev,
        keyPoints: [...(prev.keyPoints || []), value],
      }));
      if (input) input.value = '';
      handleClose();
      return;
    }
    if (modelNeedInput && setUserName && value) {
      setUserName(value);
    }
    handleClose();
  };

  const handleNotesUpload = async (e) => {
    const file = e.target?.files?.[0];
    if (!file) return;
    const base = apiBase();
    if (!base) {
      setNotesUploadStatus('Set REACT_APP_API_URL to upload notes.');
      return;
    }
    setNotesUploadStatus('Uploading...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${base}/upload-notes`, { method: 'POST', body: formData });
      const text = await res.text();
      if (!res.ok) {
        setNotesUploadStatus(text || 'Upload failed');
        return;
      }
      setAppData((prev) => ({
        ...prev,
        notesLists: [...(prev.notesLists || []), file.name],
      }));
      setNotesUploadStatus('Uploaded: ' + file.name);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setNotesUploadStatus('Error: ' + (err?.message || 'Network error'));
    }
  };

  const showKeyPointForm = modelNeedInput || modelType === 'keys';
  const showNotesUpload = modelType === 'notes';

  return (
    <div className="model-overlay">
      <div className="model-content">
        <p>{modelMsg || 'Modal'}</p>
        {showKeyPointForm && (
          <form onSubmit={handleSubmit}>
            <input type="text" placeholder="Enter key point or name" />
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="submit">Submit</button>
              <button type="button" onClick={handleClose}>Cancel</button>
            </div>
          </form>
        )}
        {showNotesUpload && (
          <div style={{ marginTop: '12px' }}>
            <input ref={fileInputRef} type="file" onChange={handleNotesUpload} />
            {notesUploadStatus && <p className="notes-status">{notesUploadStatus}</p>}
            <button type="button" onClick={handleClose}>Close</button>
          </div>
        )}
        {!showKeyPointForm && !showNotesUpload && (
          <button type="button" onClick={handleClose}>Close</button>
        )}
      </div>
    </div>
  );
}

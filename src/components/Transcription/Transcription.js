import { faTimes, faUserFriends } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useContext, useEffect, useRef, useState } from "react";
import { AppContext } from '../../AppContext';
import "./Transcription.css";

const Transcription = ({ setMeetingState }) => {
  const { appData, setAppData, participantsData } = useContext(AppContext);
  const numberOfParticipants = Object.keys(participantsData.participants || {}).length;
  const [interimTranscript, setInterimTranscript] = useState('');
  const isActiveRef = useRef(true);
  const micOnRef = useRef(true);
  const micOn = appData.micOn !== false;
  micOnRef.current = micOn;
  const supportsSpeech = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    const SpeechRecognitionAPI = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognitionAPI || !micOn) {
      if (!micOn) setInterimTranscript('');
      return;
    }
    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          setAppData(prev => ({
            ...prev,
            transcriptionMsg: (prev.transcriptionMsg || '') + transcript + '. ',
          }));
          setInterimTranscript('');
        } else {
          interim += transcript;
        }
      }
      if (interim) setInterimTranscript(interim);
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        console.error('Speech recognition error:', event.error);
      }
    };

    recognition.onend = () => {
      if (!isActiveRef.current || !micOnRef.current) return;
      setInterimTranscript('');
      setTimeout(() => {
        if (!isActiveRef.current || !micOnRef.current) return;
        try {
          recognition.start();
        } catch (_) {}
      }, 100);
    };

    isActiveRef.current = true;
    try {
      recognition.start();
    } catch (e) {
      console.warn('Transcription start failed:', e?.message);
    }

    return () => {
      isActiveRef.current = false;
      setInterimTranscript('');
      try { recognition.abort(); } catch (_) {}
    };
  }, [setAppData, micOn]);

  function toggleTranscription() {
    setMeetingState((prev) => ({
      showTranscripts: !prev.showTranscripts,
    }));

    setAppData(prev => ({
      ...prev,
      transcriptionMsg: prev.transcriptionMsg,
    }));
  }

  return (
    <>
      <div className={`messenger-container from-left mx-2 my-3`}>
          <div className="messenger-header text-2xl">
            <h1>Converra Transcriber</h1>
            <FontAwesomeIcon
              className="icon transition-opa z-10"
              onClick={toggleTranscription}
              icon={faTimes}
            />
          </div>
          <div className="flex justify-center gap-3 pb-2">
            <div className="">
              <FontAwesomeIcon className="" icon={faUserFriends} />
            </div>
            <p>Participants ({numberOfParticipants})</p>
          </div>
        <hr />
        <div className="transcript-section pl-6 pr-3 pt-1 text-left">
          {!supportsSpeech && (
            <p className="transcript-unsupported">Speech recognition is not supported in this browser. Use Chrome or Edge for transcription.</p>
          )}
          {supportsSpeech && !micOn && (
            <p className="transcript-muted">Turn the mic on to transcribe.</p>
          )}
          {appData.transcriptionMsg ? (
            <p>{appData.transcriptionMsg}</p>
          ) : null}
          {interimTranscript ? (
            <p className="transcript-interim">{interimTranscript}</p>
          ) : null}
          {supportsSpeech && micOn && !appData.transcriptionMsg && !interimTranscript && (
            <p className="animate-pulse infinite">Talk to display transcription...</p>
          )}
        </div>
      </div>
    </>
  );
};

export default Transcription;

import {
  faAlignLeft,
  faCamera,
  faCircle,
  faComments,
  faDesktop,
  faKey,
  faLink,
  faLinkSlash,
  faMessage,
  faMicrophone,
  faMicrophoneSlash,
  faNoteSticky,
  faPhone,
  faSlash,
  faVideo,
  faVideoSlash
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Tooltip as ReactTooltip } from 'react-tooltip';
import { AppContext } from '../../AppContext';
import { onScreenshotClick, stopVideoRecording, startVideoRecording } from "../../server/http";
import Model from "../Model/Model";
import "./MeetingFooter.css";

const MeetingFooter = (props) => {
  const { appState, setAppState, setAppData } = useContext(AppContext);
  const { meetingState, setMeetingState, onMicClick, onVideoClick, onScreenClick } = props;
  const navigate = useNavigate();
  const onMicClickRef = useRef(onMicClick);
  const onVideoClickRef = useRef(onVideoClick);
  const setAppDataRef = useRef(setAppData);
  onMicClickRef.current = onMicClick;
  onVideoClickRef.current = onVideoClick;
  setAppDataRef.current = setAppData;
  const [streamState, setStreamState] = useState({
    mic: true,
    video: true,
    screen: false,
  });
  const [recording, setRecording] = useState(false);

  const handleEndCall = () => {
    stopVideoRecording();
    navigate('/summary');
  };

  const micClick = () => {
    setStreamState((currentState) => {
      return {
        ...currentState,
        mic: !currentState.mic,
      };
    });
  };

  const handleVideoClick = () => {
    setStreamState((currentState) => ({
      ...currentState,
      video: !currentState.video,
    }));
  };

  const handleScreenClick = () => {
    onScreenClick(setScreenState);
  };

  const setScreenState = (isEnabled) => {
    setStreamState((currentState) => {
      return {
        ...currentState,
        screen: isEnabled,
      };
    });
  };

  function onClickIcon(modelType) {
    if(modelType==='keys'){
      setAppState({
        loaderShow: false,
        model: {
          showModel: true,
          modelNeedInput: true,
          modelType: 'keys',
          modelMsg: "Enter a Key Points on this meeting:"
        }
      });
    }else if(modelType==='notes'){
      setAppState({
        loaderShow: false,
        model: {
          showModel: true,
          modelType: 'notes',
          modelMsg: "Upload the notes or materials:"
        }
      });
    }
  }

  // Sync mic state to parent; use refs so we don't depend on callback identity (would cause loop with Redux)
  useEffect(() => {
    if (typeof setAppDataRef.current === 'function') {
      setAppDataRef.current((prev) => ({ ...prev, micOn: streamState.mic }));
    }
    if (typeof onMicClickRef.current === 'function') onMicClickRef.current(streamState.mic);
  }, [streamState.mic]);

  // Sync video state to parent; use ref so we don't depend on onVideoClick identity (would cause loop)
  useEffect(() => {
    if (typeof onVideoClickRef.current === 'function') onVideoClickRef.current(streamState.video);
  }, [streamState.video]);

  return (
    <>
      <ReactTooltip id="tooltip" effect="solid" />
      {appState.model.showModel && (
        <Model />
      )}
      <div className="meeting-footer">
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${!streamState.mic ? "active" : ""}`}
            title={streamState.mic ? "Mute Audio" : "Unmute Audio"}
            onClick={micClick}
          >
            <FontAwesomeIcon
              icon={!streamState.mic ? faMicrophoneSlash : faMicrophone}
            />
          </div>
          <span className="meeting-control-label">Mic</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${!streamState.video ? "active" : ""}`}
            title={streamState.video ? "Hide Video" : "Show Video"}
            onClick={handleVideoClick}
          >
            <FontAwesomeIcon icon={!streamState.video ? faVideoSlash : faVideo} />
          </div>
          <span className="meeting-control-label">Camera</span>
        </div>
        <div className="meeting-control-item">
          <div className="meeting-icons" onClick={onScreenshotClick}
            title="Take Screenshot (browser or server)"
          >
            <FontAwesomeIcon icon={faCamera} />
          </div>
          <span className="meeting-control-label">Screenshot</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${recording ? "active" : ""}`}
            title={recording ? "Stop recording" : "Start recording"}
            onClick={async () => {
              if (recording) {
                await stopVideoRecording();
                setRecording(false);
              } else {
                const ok = await startVideoRecording();
                setRecording(!!ok);
              }
            }}
          >
            <FontAwesomeIcon icon={faCircle} />
          </div>
          <span className="meeting-control-label">Record</span>
        </div>
        <div className="meeting-control-item">
          <div
            className="meeting-icons"
            title="Share Screen"
            onClick={handleScreenClick}
            disabled={streamState.screen}
          >
            <FontAwesomeIcon icon={faDesktop} />
          </div>
          <span className="meeting-control-label">Share</span>
        </div>
        <div className="meeting-control-item">
          <div className="meeting-icons active" onClick={handleEndCall}
            title="End Call">
            <FontAwesomeIcon icon={faPhone} />
          </div>
          <span className="meeting-control-label">Leave</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${props.meetingState.meetingInfo ? "" : "active"}`}
            title={props.meetingState.meetingInfo ? "Close Link Info" : "Link Info"}
            onClick={() =>
              setMeetingState((prev) => ({
                ...prev,
                meetingInfo: !prev.meetingInfo,
              }))
            }
          >
            <FontAwesomeIcon
              icon={meetingState.meetingInfo ? faLink : faLinkSlash}
            />
          </div>
          <span className="meeting-control-label">Link</span>
        </div>
        <div className="meeting-control-item">
          <div className={`meeting-icons ${appState.model.showModel && appState.model.modelType === 'keys' ? "" : "active"}`} onClick={()=>onClickIcon('keys')}
            title="Key Points">
            {appState.model.showModel && appState.model.modelType === 'keys' ? (
              <FontAwesomeIcon icon={faKey} />
            ) : (
              <>
                <FontAwesomeIcon
                  icon={faSlash}
                  className="absolute mobile-hide"
                />
                <FontAwesomeIcon
                  icon={faKey}
                  className="relative"
                />
              </>
            )}
          </div>
          <span className="meeting-control-label">Key Points</span>
        </div>
        <div className="meeting-control-item">
          <div className={`meeting-icons ${appState.model.showModel && appState.model.modelType === 'notes' ? "" : "active"}`} onClick={()=>onClickIcon('notes')}
            title="Notes">
            {appState.model.showModel && appState.model.modelType === 'notes' ? (
              <FontAwesomeIcon icon={faNoteSticky} />
            ) : (
              <>
                <FontAwesomeIcon
                  icon={faSlash}
                  className="absolute mobile-hide"
                />
                <FontAwesomeIcon
                  icon={faNoteSticky}
                  className="relative"
                />
              </>
            )}
          </div>
          <span className="meeting-control-label">Notes</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${meetingState.showTranscripts ? "" : "active"}`}
            title="Transcription"
            onClick={() =>
              setMeetingState((prev) => ({
                showTranscripts: !prev.showTranscripts,
              }))
            }
          >
            {meetingState.showTranscripts ? (
              <FontAwesomeIcon icon={faAlignLeft} />
            ) : (
              <>
                <FontAwesomeIcon
                  icon={faSlash}
                  className="absolute mobile-hide"
                />
                <FontAwesomeIcon
                  icon={faAlignLeft}
                  className="relative"
                />
              </>
            )}
          </div>
          <span className="meeting-control-label">Transcript</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${meetingState.showMessage ? "" : "active"}`}
            title="Message"
            onClick={() => {
              setMeetingState((prev) => ({
                showMessage: !prev.showMessage,
              }))
            }}
          >
            {meetingState.showMessage ? (
              <FontAwesomeIcon icon={faComments} />
            ) : (
              <>
                <FontAwesomeIcon
                  icon={faSlash}
                  className="absolute mobile-hide"
                />
                <FontAwesomeIcon
                  icon={faComments}
                  className="relative"
                />
              </>
            )}
          </div>
          <span className="meeting-control-label">Message</span>
        </div>
        <div className="meeting-control-item">
          <div
            className={`meeting-icons ${meetingState.showChatbot ? "" : "active"}`}
            title="Chatbot"
            onClick={() => {
              setMeetingState((prev) => ({
                showChatbot: !prev.showChatbot,
              }))
            }}
          >
            {meetingState.showChatbot ? (
              <FontAwesomeIcon icon={faMessage} />
            ) : (
              <>
                <FontAwesomeIcon
                  icon={faSlash}
                  className="absolute mobile-hide"
                />
                <FontAwesomeIcon
                  icon={faMessage}
                  className="relative"
                />
              </>
            )}
          </div>
          <span className="meeting-control-label">Chat</span>
        </div>
      </div>
    </>
  );
};


export default MeetingFooter;

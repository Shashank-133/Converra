import React, { useEffect, useRef } from "react";
import Card from "../../Shared/Card/Card.component";
import { faMicrophoneSlash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./Participant.css";

export const Participant = (props) => {
  const {
    curentIndex,
    currentParticipant,
    hideVideo,
    videoRef,
    localStream,
    showAvatar,
    currentUser,
  } = props;
  const localVideoRef = useRef(null);
  const refToUse = videoRef || localVideoRef;
  // When this participant is "You" and has localStream, attach it to the video element
  useEffect(() => {
    const el = refToUse.current;
    if (!localStream || !el) return;
    el.srcObject = localStream;
    el.muted = true;
    el.play().catch(() => {});
  }, [localStream]);
  if (!currentParticipant) return <></>;
  const videoOn = currentParticipant.video !== false || currentParticipant.screen === true;
  return (
    <div className={`participant ${hideVideo ? "hide" : ""}`}>
      <Card>
        <video
          ref={refToUse}
          className="video"
          id={`participantVideo${curentIndex}`}
          autoPlay
          playsInline
          muted
          style={{ display: videoOn ? 'block' : 'none' }}
        ></video>
        {!currentParticipant.audio && (
          <FontAwesomeIcon
            className="muted"
            icon={faMicrophoneSlash}
            title="Muted"
          />
        )}
        {showAvatar && (
          <div
            style={{ background: currentParticipant.avatarColor }}
            className="avatar"
          >
            {currentParticipant.name[0]}
          </div>
        )}
        <div className="name">
          {currentParticipant.name}
          {currentUser ? "(You)" : ""}
        </div>
      </Card>
    </div>
  );
};

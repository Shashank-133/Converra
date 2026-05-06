import React, { useRef } from "react";
import "./Participants.css";
import { connect } from "react-redux";
import { Participant } from "./Participant/Participant.component";

const Participants = (props) => {
  const videoRef = useRef(null);
  const participantsMap = props.participants || {};
  const participantKey = Object.keys(participantsMap);

  const currentUser = props.currentUser && typeof props.currentUser === 'object'
    ? Object.values(props.currentUser)[0]
    : null;

  const totalCount = participantKey.length + (currentUser ? 1 : 0);
  let gridCol = totalCount <= 1 ? 1 : totalCount <= 4 ? 2 : 4;
  const gridColSize = totalCount <= 4 ? 1 : 2;
  let gridRowSize = totalCount <= 4 ? Math.max(1, totalCount) : Math.ceil(totalCount / 2);

  const screenPresenter = participantKey.find((element) => {
    const currentParticipant = participantsMap[element];
    return currentParticipant && currentParticipant.screen;
  });

  if (screenPresenter) {
    gridCol = 1;
    gridRowSize = 2;
  }
  const participants = participantKey.map((element, index) => {
    const currentParticipant = participantsMap[element];
    if (!currentParticipant) return null;
    const isCurrentUser = currentParticipant.currentUser;
    if (isCurrentUser) {
      return null;
    }
    const pc = currentParticipant.peerConnection;
    const remoteStream = new MediaStream();
    let curentIndex = index;
    if (pc) {
      pc.ontrack = (event) => {
        event.streams[0].getTracks().forEach((track) => {
          remoteStream.addTrack(track);
        });
        const videElement = document.getElementById(
          `participantVideo${curentIndex}`
        );
        if (videElement) videElement.srcObject = remoteStream;
      };
    }

    return (
      <Participant
        key={curentIndex}
        currentParticipant={currentParticipant}
        curentIndex={curentIndex}
        hideVideo={screenPresenter && screenPresenter !== element}
        showAvatar={
          !currentParticipant.video &&
          !currentParticipant.screen &&
          currentParticipant.name
        }
      />
    );
  });
  return (
    <div
      style={{
        "--grid-size": gridCol,
        "--grid-col-size": gridColSize,
        "--grid-row-size": gridRowSize,
      }}
      className={`participants`}
    >
      {participants}
      {currentUser && (
        <Participant
          currentParticipant={currentUser}
          curentIndex={participantKey.length}
          hideVideo={screenPresenter && !currentUser.screen}
          videoRef={videoRef}
          localStream={props.stream}
          showAvatar={!currentUser.video && !currentUser.screen && currentUser.name}
          currentUser={true}
        />
      )}
    </div>
  );
};

const mapStateToProps = (state) => {
  return {
    participants: state.participants,
    currentUser: state.currentUser,
    stream: state.mainStream,
  };
};

export default connect(mapStateToProps)(Participants);

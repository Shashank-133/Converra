import React, { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { setMainStream, setUser } from '../../store/actioncreator';
import MainScreen from '../../components/MainScreen/MainScreen.component';

/**
 * Wrapper that starts camera/mic and sets Redux state ONCE.
 * This component is NOT connected to Redux, so when we dispatch,
 * it does not re-render and the effect cannot run again (no infinite loop).
 */
export default function MeetStreamInit({ name }) {
  const dispatch = useDispatch();
  const didInit = useRef(false);
  const nameRef = useRef(name);
  nameRef.current = name;

  useEffect(() => {
    const n = nameRef.current;
    if (!n || didInit.current) return;
    didInit.current = true;
    let stream = null;
    let cancelled = false;

    navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((mediaStream) => {
        if (cancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = mediaStream;
        dispatch(setMainStream(mediaStream));
        const userId = `local-${Date.now()}`;
        dispatch(setUser({
          [userId]: {
            name: nameRef.current,
            video: true,
            audio: true,
            screen: false,
            currentUser: true,
          },
        }));
      })
      .catch((err) => {
        console.error('[MeetStreamInit] getUserMedia failed:', err);
        didInit.current = false;
      });

    return () => {
      cancelled = true;
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
    // Empty deps: run once on mount. This component is not connected so store updates don't re-run this.
  }, []);

  return <MainScreen name={name} />;
}

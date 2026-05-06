import { createContext, useRef, useState, useMemo } from 'react';
export const AppContext = createContext({
  appState: {},
  setAppState: () => { },
  appData: {},
  setAppData: () => { },
  participantsData: {},
  setParticipantsData: () => { },
});

export default function AppContextProvider({ children }) {
  const userKeyRef = useRef(Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15));

  const [participantsData, setParticipantsData] = useState({
    id: '',
    name: '',
    isHost: false,
    participants: [{}]
  });

  const storedAppData = typeof localStorage !== 'undefined' ? JSON.parse(localStorage.getItem('appData') || 'null') : null;
  const profileColor = storedAppData ? storedAppData.profileColor : '';
  const [appData, setAppData] = useState({
    transcriptionMsg: '',
    keyPoints: [],
    meetMode: 'Casual',
    profileColor: profileColor,
    notesLists: [],
    micOn: true,
  });

  const [appState, setAppState] = useState({
    model: {
      showModel: false,
      modelNeedInput: false,
      modelMsg: '',
      modelType: '',
    },
    loaderShow: false,
    loaderMsg: '',
    calendar: {
      showCalendar: false,
      calendarDate: '',
    },
  });

  // Memoize context value to avoid triggering all consumers on every provider render
  const appContextValues = useMemo(() => ({
    appState,
    setAppState,
    appData,
    setAppData,
    participantsData,
    setParticipantsData,
    userKeyRef,
    userKey: userKeyRef.current,
  }), [appState, appData, participantsData]);

  return (
    <AppContext.Provider value={appContextValues}>
      {children}
    </AppContext.Provider>
  );
}

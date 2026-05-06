import { faChain, faKeyboard, faVideo, faRocket, faShieldAlt, faUsers, faChartLine, faBrain, faSun, faMoon } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useContext, useEffect, useRef, useState } from 'react';
import Calendar from 'react-calendar';
import { Link, useNavigate } from 'react-router-dom';
import { AppContext } from '../../AppContext';
import Loader from '../../AppLoader';
import Header from '../../components/Header/Header';
import Model from '../../components/Model/Model';
import firepadRef from '../../server/firebase';
import { checkInternetConnection } from "../../server/http";
import "./Home.css";

const FeaturePill = ({ icon, label }) => (
  <div className="cv-pill">
    <div className="cv-pill-icon">
      <FontAwesomeIcon icon={icon} />
    </div>
    <span>{label}</span>
  </div>
);

export default function Home({ setUserName }) {
  const navigate = useNavigate();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    if (checkInternetConnection()) {
      navigate('/internet', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const inputRef = useRef(null);
  const joinRef = useRef(null);
  const { appState, setAppState } = useContext(AppContext);

  function handleCalendar() {
    setAppState((prev) => ({
      ...prev,
      calendar: {
        ...prev.calendar,
        showCalendar: !prev.calendar.showCalendar,
      },
    }));
  }

  function handleSettings() {
    setAppState({
      ...appState,
      model: {
        showModel: true,
        modelType: 'settings',
        modelMsg: "Settings:",
      },
    });
  }

  const handleCalendarChange = (selectedDate) => {
    const dateString = selectedDate.toISOString();
    localStorage.setItem('selectedDate', dateString);
    const currentDate = new Date();
    const selectedDateObj = new Date(dateString);
    const isPastDate = selectedDateObj.setHours(0, 0, 0, 0) < currentDate.setHours(0, 0, 0, 0);
    setAppState((prev) => ({
      ...prev,
      calendar: {
        showCalendar: !prev.calendar.showCalendar,
        calendarDate: dateString,
      },
      loaderShow: false,
      model: {
        showModel: true,
        modelType: isPastDate ? 'invalid' : 'date',
        modelMsg: isPastDate
          ? 'Invalid date. Please select a future date.'
          : `Meeting Scheduled Successfully!\n Join meeting on ${selectedDateObj.toLocaleDateString('en-US', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}`,
      },
    }));
  };

  const handleNewMeeting = () => {
    const name = inputRef.current.value.trim();
    const joinValue = joinRef.current.value.trim();
    const isValidInput = /^[a-zA-Z\s]*$/.test(name);
    if (!isValidInput || name === '') {
      setAppState({
        ...appState,
        loaderShow: false,
        model: { showModel: true, modelNeedInput: false, modelMsg: "Enter a valid Name!" },
      });
    } else if (joinValue) {
      setAppState({
        ...appState,
        loaderShow: false,
        model: { showModel: true, modelNeedInput: false, modelMsg: "You cannot join and host the meeting at same time!" },
      });
    } else {
      setAppState({
        loaderShow: false,
        model: {
          showModel: true,
          modelNeedInput: false,
          modelType: 'add-mail',
          modelMsg: "Would you like to send notifications via email? If yes, please upload the file having email in it.",
        },
      });
      setUserName(name);
    }
  };

  const urlParams = new URLSearchParams(window.location.search);
  const joinKey = urlParams.get("id");
  useEffect(() => {
    if (joinKey) joinRef.current.value = joinKey;
    window.history.replaceState(null, "Meet", window.location.pathname);
  }, [joinKey]);

  const handleJoinClick = async () => {
    setAppState({ ...appState, loaderShow: true });
    const joinValue = joinRef.current.value;
    try {
      const snapshot = await firepadRef.root.once('value');
      const allKeys = snapshot.exists() ? Object.keys(snapshot.val()) : [];
      if (allKeys.includes(joinValue)) {
        setAppState((prev) => ({
          ...prev,
          loaderShow: false,
          model: { showModel: true, modelNeedInput: true, modelType: 'join', modelMsg: 'Enter Name to Join Meeting:' },
        }));
      } else {
        setAppState((prev) => ({
          ...prev,
          loaderShow: false,
          model: { showModel: true, modelNeedInput: false, modelMsg: 'Meeting ID is invalid!' },
        }));
        joinRef.current.value = '';
      }
    } catch (error) {
      console.error("Error fetching data from Firebase:", error);
      alert("Error fetching data from Firebase. Please check console for details.");
    }
  };

  return (
    <>
      {appState.loaderShow && <Loader message={"Getting Info..."} />}
      {appState.model.showModel && (
        appState.model.modelNeedInput ? <Model setUserName={setUserName} /> : <Model />
      )}
      {appState.calendar && appState.calendar.showCalendar && (
        <div className="cv-calendar-overlay">
          <div className="cv-calendar-box">
            <Calendar
              className="react-calendar"
              onChange={handleCalendarChange}
              value={appState.calendar.calendarDate || new Date()}
            />
            <button className="cv-calendar-close" onClick={handleCalendar}>Close</button>
          </div>
        </div>
      )}

      <div className={`cv-root ${isDark ? 'dark' : 'light'} ${isLoaded ? 'loaded' : ''}`}>
        {/* Orbs */}
        <div className="cv-orb cv-orb1" />
        <div className="cv-orb cv-orb2" />
        <div className="cv-orb cv-orb3" />

        {/* Particles */}
        <div className="cv-particles">
          {[...Array(18)].map((_, i) => (
            <div key={i} className="cv-particle" style={{ '--delay': `${i * 1.1}s`, '--left': `${(i * 5.5) % 100}%` }} />
          ))}
        </div>

        {/* Navbar */}
        <nav className="cv-nav">
          <span className="cv-logo">Converra</span>
          <div className="cv-nav-links">
            <span>Features</span>
            <span>Pricing</span>
            <span>Docs</span>
            <span onClick={handleCalendar}>Calendar</span>
            <span onClick={handleSettings}>Settings</span>
          </div>
          <div className="cv-nav-right">
            <button className="cv-nav-signin">Sign in</button>
            <button className="cv-theme-toggle" onClick={() => setIsDark(!isDark)}>
              <FontAwesomeIcon icon={isDark ? faSun : faMoon} />
              {isDark ? 'Light' : 'Dark'}
            </button>
          </div>
        </nav>

        {/* Hero */}
        <main className="cv-hero">
          <div className="cv-badge">
            <div className="cv-badge-dot" />
            AI-powered video meetings
          </div>

          <p className="cv-eyebrow">Welcome to</p>
          <h1 className="cv-h1">Converra</h1>

          <p className="cv-subtitle">
            <span>Premium video meetings,</span> now free for everyone.{' '}
            Re-engineered for secure, intelligent collaboration.
          </p>

          <div className="cv-pills">
            <FeaturePill icon={faShieldAlt} label="Bank-grade security" />
            <FeaturePill icon={faUsers} label="Up to 18 participants" />
            <FeaturePill icon={faBrain} label="AI transcription" />
            <FeaturePill icon={faChartLine} label="Real-time analytics" />
          </div>

          <div className="cv-inputs">
            <div className="cv-input-row">
              <div className="cv-input-wrap">
                <FontAwesomeIcon icon={faKeyboard} className="cv-input-icon" />
                <input ref={inputRef} className="cv-input" placeholder="Enter your name to host" />
              </div>
              <button className="cv-btn-primary" onClick={handleNewMeeting}>
                <FontAwesomeIcon icon={faVideo} />
                New Meeting
              </button>
            </div>
            <div className="cv-input-row">
              <div className="cv-input-wrap">
                <FontAwesomeIcon icon={faKeyboard} className="cv-input-icon" />
                <input ref={joinRef} className="cv-input" placeholder="Enter meeting code or link" />
              </div>
              <button className="cv-btn-secondary" onClick={handleJoinClick}>
                <FontAwesomeIcon icon={faChain} />
                Join Meeting
              </button>
            </div>
          </div>
        </main>

        {/* Stats */}
        <div className="cv-stats">
          <div className="cv-stat">
            <div className="cv-stat-num">10M+</div>
            <div className="cv-stat-lbl">Active users</div>
          </div>
          <div className="cv-stat">
            <div className="cv-stat-num">99.9%</div>
            <div className="cv-stat-lbl">Uptime</div>
          </div>
          <div className="cv-stat">
            <div className="cv-stat-num">150+</div>
            <div className="cv-stat-lbl">Countries</div>
          </div>
        </div>

        {/* Help text */}
        <div className="cv-help">
          <Link to="/" className="cv-help-link">
            Learn how Converra uses AI to make every meeting smarter →
          </Link>
        </div>
      </div>
    </>
  );
}
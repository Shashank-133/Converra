// Header.jsx

import {
  faCalendarAlt,
  faExclamationCircle,
  faGear,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from 'react';
import './Header.css';

export default function Header({ handleCalendar, handleSettings }) {
  return (
    <header className="header-nav">
      <div className="header-nav-logo">
        <img
          className="header-nav-logo-img"
          src={process.env.PUBLIC_URL + '/logo.png'}
          alt="Converra Logo"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
        <span className="header-nav-logo-text">Converra</span>
      </div>
      <div className="header-nav-actions">
        <button className="head-icon-item" title="Help">
          <FontAwesomeIcon className="head-icon-svg" icon={faExclamationCircle} />
          <span className="head-icon-label">Help</span>
        </button>
        <button className="head-icon-item" onClick={handleCalendar} title="Calendar">
          <FontAwesomeIcon className="head-icon-svg" icon={faCalendarAlt} />
          <span className="head-icon-label">Calendar</span>
        </button>
        <button className="head-icon-item" onClick={handleSettings} title="Settings">
          <FontAwesomeIcon className="head-icon-svg" icon={faGear} />
          <span className="head-icon-label">Settings</span>
        </button>
      </div>
    </header>
  );
}

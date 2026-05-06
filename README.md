<h1 align="center">Converra 🚀</h1>

<p align="center">
  <strong>AI-Powered Meeting Intelligence Platform</strong><br/>
  Turn live conversations into structured decisions and actionable outcomes.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/Python-Flask-3776AB?logo=python" />
  <img src="https://img.shields.io/badge/Firebase-Realtime-FFCA28?logo=firebase" />
  <img src="https://img.shields.io/badge/AI-LLM%20Powered-blueviolet" />
</p>


---

## 📸 Screenshots

| Home Page (Light) | Home Page (Dark) |
|---|---|
| ![Home Light](screenshots/1.png) | ![Home Dark](screenshots/4.png) |

| Live Transcription | Meeting Screen |
|---|---|
| ![Transcription](screenshots/3.png) | ![Meeting](screenshots/2.png) |
---

## 📖 Overview

Converra is an AI-powered video conferencing platform that goes beyond recording meetings. It listens in real time, understands context, extracts decisions and action items, and generates structured summaries — turning unstructured discussion into clear, accountable outcomes.

**One-line pitch:** *"Converra transforms live conversations into structured decisions and actionable outcomes using real-time generative AI."*

---

## ✨ Features

### ✅ Working Now

| Feature | Status | Notes |
|---|---|---|
| Create & join meetings | ✅ Working | Via Firebase room ID |
| Share meeting link | ✅ Working | Copy to clipboard |
| Live transcription | ✅ Working | Browser speech recognition (Chrome/Edge) |
| In-meeting chatbot | ✅ Working | Answers questions, reads Excel data |
| Key points (manual) | ✅ Working | Host adds points used in summary |
| Structured AI summary | ✅ Working | Key points, decisions, action items |
| Download meeting report | ✅ Working | HTML report via backend or client-side |
| Camera / mic / screen share | ✅ Working | Local stream only |
| Offline detection | ✅ Working | Redirects to no-internet page |
| Backend summary API | ✅ Working | POST `/api/summary` via LLM |
| Email meeting summary | ✅ Working | Send post-meeting summary via email |

---

## 🧠 AI & GenAI Usage

Converra uses generative AI to:

- Analyze live meeting transcripts in real time
- Identify intent, decisions, and commitments
- Generate dynamic structured summaries
- Detect unresolved topics and action items
- Extract task assignments with assignee and deadline
- Power an in-meeting chatbot with meeting context awareness

This is not just post-meeting summarization — it is real-time reasoning over live human conversation.

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router, Redux, Tailwind CSS |
| Backend | Python (Flask), Node.js |
| Database / Auth | Firebase (Realtime DB, room management) |
| AI / LLM | LLM integration via `llmService.js` + `summary_service.py` |
| Communication | WebRTC (camera, mic, screen share) |
| File handling | XLSX (Excel parsing for chatbot timetable/student data) |
| Reporting | HTML report generation, optional backend report download |

---

## 📁 Project Structure

```
Converra/
├── src/
│   ├── ai/
│   │   ├── llmService.js          # LLM API integration
│   │   └── summaryPrompt.js       # Summary prompt templates
│   ├── components/
│   │   ├── Chatbot/               # In-meeting AI chatbot
│   │   ├── Header/                # App header
│   │   ├── MainScreen/            # Meeting screen layout
│   │   ├── MeetingFooter/         # Meeting controls bar
│   │   ├── Participants/          # Participants panel
│   │   ├── Transcription/         # Live transcript panel
│   │   └── Shared/                # Reusable UI components
│   ├── pages/
│   │   ├── Home/                  # Landing page (create/join meeting)
│   │   ├── Meet/                  # Active meeting page
│   │   └── Summary/               # Post-meeting summary page
│   ├── store/                     # Redux state management
│   └── server/                    # Firebase config
├── backend/
│   ├── app.py                     # Flask entry point
│   ├── routes/
│   │   ├── summary_routes.py      # POST /api/summary
│   │   ├── video_routes.py        # Video/recording routes
│   │   └── files_routes.py        # File upload routes
│   ├── services/
│   │   ├── summary_service.py     # LLM-powered summary logic
│   │   ├── report_generator.py    # HTML report generation
│   │   └── meeting_store.py       # In-memory meeting state
│   ├── Chatbot/
│   │   ├── app.py                 # Chatbot backend
│   │   ├── botFunctions.js        # Bot logic functions
│   │   └── botMessagesHandle.js   # Message routing
│   ├── templates/
│   │   └── index.html             # Flask template
│   ├── requirements.txt
│   └── .env.example
├── package.json
├── tailwind.config.js
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js ≥ 16
- Python ≥ 3.10
- A Firebase project (Realtime Database enabled)
- An LLM API key (OpenAI / Gemini / compatible)

### Frontend Setup

```bash
# Clone the repo
git clone https://github.com/Shashank-133/Converra.git
cd Converra

# Install dependencies
npm install

# Create .env file at root
cp .env.example .env   # or create manually

# Add your config
REACT_APP_FIREBASE_API_KEY=your_key
REACT_APP_FIREBASE_AUTH_DOMAIN=your_domain
REACT_APP_FIREBASE_DATABASE_URL=your_db_url
REACT_APP_FIREBASE_PROJECT_ID=your_project_id
REACT_APP_API_URL=http://localhost:5000   # backend URL
NEBIUS_API_KEY=your_nebius_token_factory_api_key

# Start the app
npm start
```

### Backend Setup

```bash
cd backend

# Create a virtual environment
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Add your LLM API key and Firebase credentials

# Run the backend
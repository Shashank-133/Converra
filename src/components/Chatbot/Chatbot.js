import { faPaperPlane, faRefresh } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React, { useContext, useEffect, useRef, useState } from "react";
import { AppContext } from "../../AppContext";
import { generateChatbotSummary } from '../../server/http';
import "./Chatbot.css";
import { readStudentDatafromxl, readTimeTableFile } from "./data/botFunctions";
import { findResponse } from "./data/botMessagesHandle";

export default function Chatbot() {
  const { appData } = useContext(AppContext);

  // without Transcription Message:
  // const toTranscribe = appData.keyPoints.length !== 0 ? ' key points discussed: ' + appData.keyPoints.join(', ') : '';
  
  // with Transcription Message:
  const toTranscribe = appData.transcriptionMsg + (appData.keyPoints.length !== 0 ? ' key points discussed: ' + appData.keyPoints.join(', ') : ''); 

  // Retrieve messages from local storage if available, otherwise use default messages
  const [messages, setMessages] = useState(() => {
    const storedMessages = localStorage.getItem('messages');
    return storedMessages ? JSON.parse(storedMessages) : [
      { id: "bot", text: "Hello.. I'm listening! Go on.." },
      // other default messages
    ];
  });
  const inputRef = useRef(null);
  const messageContainerRef = useRef(null);
  const lastSummaryRef = useRef(null);
  const isAnyMessageAnimating = messages.some(message => message.animate);
  const usnexp = /\b[0-9]{1}[A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}\b/i;

  function isGreetingOrSmallTalk(input) {
    const t = input.toLowerCase().trim();
    if (t.length <= 2 && /^(hi|ok|no)$/.test(t)) return true;
    if (/^(hello|hey|hi there|hey there|bye|goodbye|thanks|thank you|okay|ok\b|good|nice|cool|great)$/.test(t)) return true;
    if (/^how are you|how r u|what'?s up|whats up|good morning|good night|take care$/i.test(t)) return true;
    if (/^yes$|^no$|^yeah$|^nope$/i.test(t)) return true;
    return false;
  }

  function buildFullSummaryHtml(summary) {
    if (!summary) return '';
    const esc = (s) => (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const full = [];
    if (summary.summary) full.push(`<p><strong>Summary:</strong></p><p>${esc(summary.summary)}</p>`);
    if (summary.keyPoints?.length) {
      full.push('<p><strong>Key Points:</strong></p><ul>' + summary.keyPoints.map((p) => `<li>${esc(p)}</li>`).join('') + '</ul>');
    }
    if (summary.decisions?.length) {
      full.push('<p><strong>Decisions:</strong></p><ul>' + summary.decisions.map((d) => `<li>${esc(d)}</li>`).join('') + '</ul>');
    }
    if (summary.actionItems?.length) {
      full.push('<p><strong>Action Items:</strong></p><ul>' + summary.actionItems.map((item) => {
        let li = `<strong>${esc(item.task || 'Task')}</strong> — ${esc(item.assignee || 'Unassigned')}`;
        if (item.deadline && item.deadline !== 'Not specified') li += ` (Due: ${esc(item.deadline)})`;
        return '<li>' + li + '</li>';
      }).join('') + '</ul>');
    }
    return full.length ? full.join('') : '';
  }

  function answerFromSummary(input, summary) {
    if (!summary) return '';
    const esc = (s) => (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const lower = input.toLowerCase().trim();
    if (isGreetingOrSmallTalk(lower)) return '';

    if (/\b(action\s*items?|tasks?|who\s*(will|is)\s*(doing|responsible)|assignee|todo)\b/.test(lower) && summary.actionItems?.length) {
      let html = '<p><strong>Action Items:</strong></p><ul>';
      summary.actionItems.forEach((item) => {
        html += `<li><strong>${esc(item.task || 'Task')}</strong> — ${esc(item.assignee || 'Unassigned')}`;
        if (item.deadline && item.deadline !== 'Not specified') html += ` (Due: ${esc(item.deadline)})`;
        html += '</li>';
      });
      return html + '</ul>';
    }
    if (/\b(decision|decided|agreed)\b/.test(lower) && summary.decisions?.length) {
      let html = '<p><strong>Decisions:</strong></p><ul>';
      summary.decisions.forEach((d) => { html += `<li>${esc(d)}</li>`; });
      return html + '</ul>';
    }
    if (/\b(key\s*points?|main\s*points?|highlights?)\b/.test(lower) && summary.keyPoints?.length) {
      let html = '<p><strong>Key Points:</strong></p><ul>';
      summary.keyPoints.forEach((p) => { html += `<li>${esc(p)}</li>`; });
      return html + '</ul>';
    }
    if (/\b(unresolved|open\s*questions?|pending)\b/.test(lower) && summary.unresolvedTopics?.length) {
      let html = '<p><strong>Unresolved Topics:</strong></p><ul>';
      summary.unresolvedTopics.forEach((u) => { html += `<li>${esc(u)}</li>`; });
      return html + '</ul>';
    }

    const fullHtml = buildFullSummaryHtml(summary);
    if (fullHtml) return fullHtml + '<p><i>💡 You can also ask for "action items", "decisions", or "key points" only.</i></p>';
    return '';
  }

  function output(input) {
    userMessageSend({ text: input });
    const lowerInput = input.toLowerCase();
    const includesUsn = ["student", "rollno", "details", "usn"].some(keyword => lowerInput.includes(keyword));
    const usn = usnexp.test(lowerInput) ? lowerInput.match(usnexp)[0] : null;

    const includesMeeting = ["meeting", "Talk about this meeting", "What is this meeting about"].some(keyword => lowerInput.includes(keyword));
    const includesTimeTable = ["time table", "time", "table"].some(keyword => lowerInput.includes(keyword));

    if (includesMeeting) {
      if (toTranscribe) {
        (async () => {
          // Show "Analyzing..." immediately so user sees feedback
          const typingId = `typing-${Date.now()}`;
          setMessages((prev) => [
            ...prev,
            { id: 'bot', _typingId: typingId, text: '', typing: 'Analyzing...', delay: 999999, animate: true, defaultClass: '' },
          ]);
          let summary;
          try {
            summary = await generateChatbotSummary(appData.transcriptionMsg, appData.keyPoints);
          } catch (err) {
            summary = { summary: 'Sorry, summary generation failed. Please try again.' };
          }
          // Format structured summary for chatbot display
          let formattedSummary = '';
          if (summary.summary) {
            formattedSummary += `<p><strong>Meeting Summary:</strong></p><p>${summary.summary}</p>`;
          }
          if (summary.keyPoints && summary.keyPoints.length > 0) {
            formattedSummary += `<p><strong>Key Points:</strong></p><ul>`;
            summary.keyPoints.forEach(point => {
              formattedSummary += `<li>${point}</li>`;
            });
            formattedSummary += `</ul>`;
          }
          if (summary.decisions && summary.decisions.length > 0) {
            formattedSummary += `<p><strong>Decisions Made:</strong></p><ul>`;
            summary.decisions.forEach(decision => {
              formattedSummary += `<li>${decision}</li>`;
            });
            formattedSummary += `</ul>`;
          }
          if (summary.actionItems && summary.actionItems.length > 0) {
            formattedSummary += `<p><strong>Action Items:</strong></p><ul>`;
            summary.actionItems.forEach(item => {
              formattedSummary += `<li><strong>${item.task}</strong> - ${item.assignee}`;
              if (item.deadline && item.deadline !== 'Not specified') {
                formattedSummary += ` (Due: ${item.deadline})`;
              }
              formattedSummary += `</li>`;
            });
            formattedSummary += `</ul>`;
          }
          if (summary.unresolvedTopics && summary.unresolvedTopics.length > 0) {
            formattedSummary += `<p><strong>Unresolved Topics:</strong></p><ul>`;
            summary.unresolvedTopics.forEach(topic => {
              formattedSummary += `<li>${topic}</li>`;
            });
            formattedSummary += `</ul>`;
          }
          const displayText = formattedSummary || summary.summary || 'Unable to generate a structured summary.';
          lastSummaryRef.current = summary;
          setMessages((prev) =>
            prev.map((msg) =>
              msg._typingId === typingId
                ? { ...msg, text: displayText, typing: '', animate: false, _typingId: undefined }
                : msg
            )
          );
        })();
      }
      else {
        botMessageSend({ text: '<i>Unable to generate a summary. waiting for host to provide summary or key-points<i>' })
      }
    } else if (includesTimeTable) {
      readTimeTableFile()
        .then(message => { botMessageSend(message) })
    } else if (includesUsn || usn) {
      if (usn) {
        readStudentDatafromxl(usn)
          .then(message => { botMessageSend(message) })
      } else {
        botMessageSend({ text: "Enter Student Rollno 📝" });
      }
    } else {
      const fromSummary = lastSummaryRef.current ? answerFromSummary(lowerInput, lastSummaryRef.current) : '';
      if (fromSummary) {
        botMessageSend({ text: fromSummary });
      } else {
        botMessageSend({ text: findResponse(lowerInput) });
      }
    }
  }

  function userMessageSend(...messages) {
    const updatedMessages = messages.map((message) => {
      const { text, defaultClass } = message;
      const newMessage = { id: "user", text, defaultClass };
      return newMessage;
    });
    setMessages((prevMessages) => [...prevMessages, ...updatedMessages]);
  }

  function botMessageSend(...messages) {
    //  { text, typing, delay, defaultClass }
    const defaultTyping = 'Typing...';
    const defaultDelay = 1000;
    const updatedMessages = messages.map((message) => {
      const { text, typing, delay, defaultClass } = message;
      const typingValue = typing !== undefined ? typing : defaultTyping;
      const delayValue = delay !== undefined ? delay : defaultDelay;
      const newMessage = { id: "bot", text, typing: typingValue, delay: delayValue, animate: true, defaultClass };
      setTimeout(() => {
        setMessages((prevMessages) => 
          prevMessages.map(msg => 
            msg === newMessage ? { ...msg, animate: false } : msg
          )
        );
      }, delayValue);
      return newMessage;
    });
    setMessages((prevMessages) => [...prevMessages, ...updatedMessages]);
  }

  function handleInputSend(btnMessage) {
    const messageToSend = typeof btnMessage === 'string' ? btnMessage : inputRef.current.value;
    if (messageToSend) {
      output(messageToSend);
      inputRef.current.value = "";
    }
  }

  function reset() {
    setMessages([{ id: "bot", text: "Hello.. I'm listening! Go on.." }]);
  }

  useEffect(() => {
    if (messageContainerRef.current) {
      localStorage.setItem('messages', JSON.stringify(messages));
      messageContainerRef.current.scrollTop = messageContainerRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup: Clear chatbot messages from localStorage on unmount to prevent PII leakage
  useEffect(() => {
    return () => {
      localStorage.removeItem('messages');
    };
  }, []);

  return (
    <div className="chatbot">
      <div id="botheader">
        <h1>Converra Chat</h1>
        <button className="send" onClick={reset}>
          <div className="circle refresh">
            <FontAwesomeIcon className="icon-block" icon={faRefresh} />
          </div>
        </button>
      </div>
      <hr />
      <div
        id="message-section"
        ref={messageContainerRef}
        className="message-container"
      >
        {messages.map((message, index) => (
          <span
            className={`message ${message.id === 'bot' && message.animate ? 'typing-animation' : ''}`}
            key={index}
            id={message.id}
          >
            {message.animate ? (
              <span>{message.typing}</span>
            ) : (
              <span className={`${message.defaultClass && message.defaultClass}`}>
                <span dangerouslySetInnerHTML={{ __html: message.text }} />
              </span>
            )}
          </span>
        ))}
      </div>
      <div className="chat-footer">
        <div className="allquickbtn">
          <button
            tabIndex="1"
            className="quickmessage"
            onClick={() => handleInputSend("Talk about this meeting 📝")}
            disabled={isAnyMessageAnimating}
          >
            Talk about this meeting 📝
          </button>
          <button
            tabIndex="4"
            className="quickmessage"
            onClick={() => handleInputSend("What is this meeting about?🤔")}
            disabled={isAnyMessageAnimating}
          >
            What is this meeting about?🤔
          </button>
        </div>
        <div id="input-section" className="flex justify-between">
          <div className="w-full flex">
            <input
              ref={inputRef}
              className="flex-1 bg-gray-700 rounded-[1rem] ml-1 pl-4 text-white"
              type="text"
              placeholder="Type a message..."
              tabIndex="3"
              onKeyDown={(e) => e.key === 'Enter' && handleInputSend()}
              disabled={isAnyMessageAnimating}
            />
          </div>
          <button
            type="submit"
            className="send"
            onClick={handleInputSend}
            tabIndex="3"
            disabled={isAnyMessageAnimating}
          >
            <div className="circle">
              <FontAwesomeIcon className="icon-block" icon={faPaperPlane} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

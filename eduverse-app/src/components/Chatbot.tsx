"use client";

import { useState, useRef, useEffect } from "react";
import { Bot } from "lucide-react";
import dynamic from "next/dynamic";
const ReactMarkdown = dynamic(() => import("react-markdown"));

interface Message {
  role: "user" | "bot";
  text: string;
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "👋 Hi! I'm EduBot. How can I help you today? Ask me about courses, meetings, career guidance, or anything else!",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isLoading, isOpen]);

  const handleSend = async () => {
    if (isLoading || !input.trim()) return;

    const userMessage = input.trim();
    setInput("");

    // Add user message to state
    const newMessages: Message[] = [
      ...messages,
      { role: "user", text: userMessage },
    ];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      // Send history (excluding the first welcome message and the current user message)
      const historyForApi = newMessages.slice(1, -1).map((msg) => ({
        role: msg.role === "bot" ? "model" : "user",
        text: msg.text,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          history: historyForApi.slice(-12),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessages((prev) => [...prev, { role: "bot", text: data.text }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.error || "Please open the on-device tutor.",
          },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "⚠️ Network error. Please try again later." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  return (
    <>
      <button
        className="chatbot-btn"
        id="chatbotBtn"
        aria-label="Open chat"
        onClick={() => setIsOpen(true)}
      >
        <Bot aria-hidden="true" size={26} />
      </button>

      <div
        className={`chatbot-panel ${isOpen ? "open" : ""}`}
        id="chatbotPanel"
      >
        <div className="chatbot-header">
          <h4>
            <Bot aria-hidden="true" size={26} /> &nbsp;EduBot
          </h4>
          <button
            className="chatbot-close"
            id="chatbotClose"
            aria-label="Close chat"
            onClick={() => setIsOpen(false)}
          >
            ✕
          </button>
        </div>
        <a
          style={{ padding: "12px", color: "#6240d0", background: "white" }}
          href="/studio#tutor"
        >
          Open on-device tutor →
        </a>
        <small
          style={{
            padding: "6px 12px",
            color: "var(--text-dark)",
            background: "var(--panel)",
          }}
        >
          Cloud providers may retain prompts for training. Keep personal
          information out of chat.
        </small>
        <div className="chatbot-messages" id="chatMessages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-msg ${msg.role}`}>
              {msg.role === "bot" && idx > 0 ? (
                <ReactMarkdown skipHtml components={{ img: () => null }}>
                  {msg.text}
                </ReactMarkdown>
              ) : (
                msg.text
              )}
            </div>
          ))}
          {isLoading && (
            <div className="chat-msg bot typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <div className="chatbot-input">
          <input
            type="text"
            id="chatInput"
            maxLength={3000}
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <button
            id="chatSend"
            aria-label="Send message"
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
          >
            <i className="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </>
  );
}

import { useState, useRef, useEffect } from "react";
import { apiRequest } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Chatbot() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "bot", text: 'Bonjour ! Demandez-moi "quel livre me conseiller ?" ou "un livre similaire à ..." et je fouillerai le catalogue pour vous.' },
  ]);
  const [input, setInput] = useState("");
  const historyRef = useRef([]);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text) return;

    if (!user) {
      setMessages((m) => [...m, { role: "bot", text: "Connectez-vous pour discuter avec l'assistant." }]);
      return;
    }

    setMessages((m) => [...m, { role: "user", text }, { role: "bot", text: "…", pending: true }]);
    setInput("");

    try {
      const data = await apiRequest("/chatbot", {
        method: "POST",
        auth: true,
        body: { message: text, historique: historyRef.current },
      });
      historyRef.current.push({ role: "user", content: text });
      historyRef.current.push({ role: "assistant", content: data.reply });
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "bot", text: data.reply };
        return copy;
      });
    } catch (err) {
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "bot", text: "Désolé, une erreur est survenue : " + err.message };
        return copy;
      });
    }
  }

  return (
    <>
      <button id="chatbot-toggle" title="Assistant Smart Library" onClick={() => setOpen((o) => !o)}>
        💬
      </button>
      <div id="chatbot-panel" className={open ? "open" : ""}>
        <div className="chatbot-header">🤖 Assistant Smart Library</div>
        <div className="chatbot-messages" ref={listRef}>
          {messages.map((m, i) => (
            <div key={i} className={`chatbot-msg ${m.role === "user" ? "user" : "bot"}`}>
              {m.text}
            </div>
          ))}
        </div>
        <div className="chatbot-input-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Écrivez votre question..."
          />
          <button onClick={send}>➤</button>
        </div>
      </div>
    </>
  );
}

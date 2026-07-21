import { useEffect, useState, useCallback } from "react";
import { apiRequest } from "../lib/api.js";

// ⚠️ Ce composant suppose que ton backend expose GET /api/auth/captcha
// renvoyant { captchaId, question } (ex: "7 + 3"), et que login/register
// acceptent { captchaId, captchaAnswer } dans le body.
// Si ton implémentation utilise d'autres noms de champs, adapte les 3
// endroits marqués ci-dessous (ou dis-moi le contrat exact et je corrige).
export default function Captcha({ onChange }) {
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await apiRequest("/auth/captcha"); // <- endpoint à confirmer
      setChallenge(data);
      setAnswer("");
      onChange({ captchaId: data.captchaId, captchaAnswer: "" });
    } catch (err) {
      setError("Captcha indisponible pour le moment.");
    }
  }, [onChange]);

  useEffect(() => {
    load();
  }, [load]);

  function handleAnswerChange(e) {
    const val = e.target.value;
    setAnswer(val);
    onChange({ captchaId: challenge?.captchaId, captchaAnswer: val });
  }

  if (error) return <p className="error-msg">{error}</p>;

  return (
    <div className="form-group">
      <label>Vérification anti-robot</label>
      <div className="captcha-box">
        <span className="captcha-question">{challenge ? challenge.question : "…"} =</span>
        <input
          type="text"
          inputMode="numeric"
          value={answer}
          onChange={handleAnswerChange}
          placeholder="?"
          style={{ width: 70, padding: "8px 10px", borderRadius: 8, border: "1.5px solid var(--line)" }}
          required
        />
        <button type="button" className="captcha-refresh" title="Nouveau captcha" onClick={load}>
          ⟳
        </button>
      </div>
    </div>
  );
}

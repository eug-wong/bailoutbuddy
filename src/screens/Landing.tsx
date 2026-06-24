import { useState } from "react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../firebase";
import { setIdentity, setPhoneNumber, ensureDefaultPrompts } from "../lib/store";
import { Google, Phone } from "../components/icons";

type Props = { onComplete: () => void };

export function Landing({ onComplete }: Props) {
  const [step, setStep] = useState<"auth" | "phone">(
    localStorage.getItem("user") ? "phone" : "auth"
  );
  const [name, setName] = useState(localStorage.getItem("user") || "");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const digits = phone.replace(/\D/g, "");
  const phoneValid = digits.length >= 10;

  async function signIn() {
    setError("");
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      setIdentity(result.user.displayName || "Friend", result.user.photoURL || "");
      setName(result.user.displayName || "Friend");
      setStep("phone");
    } catch (e) {
      console.error("Sign-in failed:", e);
      setError("Sign-in was cancelled or blocked. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submitPhone(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneValid) return;
    setPhoneNumber(phone.trim());
    ensureDefaultPrompts();
    onComplete();
  }

  return (
    <div className="landing">
      <div className="landing-top rise">
        <div className="wordmark">
          <span className="dot" />
          BailoutBuddy
        </div>
        <span className="step-pill">{step === "auth" ? "01 / 02" : "02 / 02"}</span>
      </div>

      {step === "auth" ? (
        <>
          <div className="landing-hero">
            <span className="eyebrow rise" style={{ "--i": 1 } as React.CSSProperties}>
              Your discreet exit
            </span>
            <h1 className="rise" style={{ "--i": 2 } as React.CSSProperties}>
              Need an <em>out?</em>
            </h1>
            <p className="rise" style={{ "--i": 3 } as React.CSSProperties}>
              Schedule a perfectly-timed phone call and slip away from any
              meeting, date, or dinner — gracefully.
            </p>

            <div className="ticket rise" style={{ "--i": 4 } as React.CSSProperties}>
              <div className="ring">
                <Phone />
              </div>
              <div className="ticket-body">
                <strong>Incoming call</strong>
                <span>“Mom calling”</span>
              </div>
              <span className="mono">90s</span>
            </div>
          </div>

          <div className="rise" style={{ "--i": 5 } as React.CSSProperties}>
            <button className="google-btn" onClick={signIn} disabled={busy}>
              <Google />
              {busy ? "Connecting…" : "Continue with Google"}
            </button>
            {error && (
              <p className="fine" style={{ color: "var(--accent)", marginTop: 10 }}>
                {error}
              </p>
            )}
            <p className="fine" style={{ marginTop: 14 }}>
              We only use your account to recognize you. No spam, ever.
            </p>
          </div>
        </>
      ) : (
        <form onSubmit={submitPhone} style={{ display: "contents" }}>
          <div className="landing-hero">
            <span className="eyebrow rise">Hi, {name.split(" ")[0]}</span>
            <h1 className="rise" style={{ "--i": 1 } as React.CSSProperties}>
              Where should we <em>ring?</em>
            </h1>
            <p className="rise" style={{ "--i": 2 } as React.CSSProperties}>
              We’ll call this number when you trigger a bailout. Standard rates
              apply.
            </p>

            <div className="rise" style={{ "--i": 3 } as React.CSSProperties}>
              <label className="eyebrow field-label" htmlFor="phone">
                Phone number
              </label>
              <input
                id="phone"
                className="input mono"
                type="tel"
                inputMode="tel"
                autoFocus
                placeholder="+1 555 000 1234"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="rise" style={{ "--i": 4 } as React.CSSProperties}>
            <button className="btn btn-accent btn-block" type="submit" disabled={!phoneValid}>
              Enter BailoutBuddy
            </button>
            <p className="fine" style={{ marginTop: 14 }}>
              Saved on this device. You can change it anytime by signing out.
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { BottomSheet } from "../components/BottomSheet";
import { Clock, Help, Logout, Pencil, Phone, Plus } from "../components/icons";
import {
  LEAD_SECONDS,
  deletePrompt,
  ensureDefaultPrompts,
  getQueue,
  getSession,
  savePrompt,
  scheduleCall,
  signOut,
  type QueueItem,
} from "../lib/store";

const HELP_MAILTO =
  "mailto:hackathonw2024@gmail.com?subject=BailoutBuddy%20help&body=Hi%20BailoutBuddy%20team%2C%20I%20need%20help%20with...";

type Props = { onSignOut: () => void };

export function Home({ onSignOut }: Props) {
  const session = getSession();
  const [prompts, setPrompts] = useState<string[]>(() => ensureDefaultPrompts());
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  const [pickerOpen, setPickerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [armedUntil, setArmedUntil] = useState<number | null>(null);
  const [toast, setToast] = useState("");

  const refreshQueue = useCallback(async () => {
    try {
      setQueue(await getQueue());
    } catch (e) {
      console.error("Could not load queue:", e);
    }
  }, []);

  useEffect(() => {
    refreshQueue();
  }, [refreshQueue]);

  // single 1s heartbeat drives all countdowns
  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (armedUntil !== null && now >= armedUntil) setArmedUntil(null);
  }, [now, armedUntil]);

  function flash(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function queueCall(prompt: string) {
    // Arm optimistically so the dial responds instantly, then confirm the write.
    const ringsAt = Math.floor(Date.now() / 1000) + LEAD_SECONDS;
    setArmedUntil(ringsAt);
    flash(`“${prompt}” — ringing in ${LEAD_SECONDS}s`);
    try {
      await scheduleCall(prompt);
      refreshQueue();
    } catch (e) {
      console.error("Failed to schedule call:", e);
      setArmedUntil(null);
      flash("Couldn’t reach the server — try again");
    }
  }

  async function triggerInstant() {
    if (armedUntil !== null) return;
    const pool = prompts.length ? prompts : ensureDefaultPrompts();
    const prompt = pool[Math.floor(Math.random() * pool.length)];
    await queueCall(prompt);
  }

  async function pickPrompt(prompt: string) {
    setPickerOpen(false);
    await queueCall(prompt);
  }

  function addPrompt(e: React.FormEvent) {
    e.preventDefault();
    const value = draft.trim();
    if (!value) return;
    setPrompts(savePrompt(value));
    setDraft("");
    setEditorOpen(false);
    flash("Prompt saved");
  }

  function removePrompt(prompt: string) {
    setPrompts(deletePrompt(prompt));
  }

  function logOut() {
    signOut();
    onSignOut();
  }

  const armedRemaining = armedUntil !== null ? Math.max(0, armedUntil - now) : null;
  const firstName = (session?.user || "Friend").split(" ")[0];

  return (
    <div className="home">
      <div className="topbar rise">
        <div className="avatar">
          {session?.icon ? (
            <img src={session.icon} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="fallback">{firstName.charAt(0).toUpperCase()}</span>
          )}
          <span className="who">
            {firstName}
            <small className="mono">{session?.phoneNumber}</small>
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <a className="iconbtn" href={HELP_MAILTO} title="Get help" aria-label="Get help">
            <Help />
          </a>
          <button className="iconbtn" onClick={logOut} title="Sign out" aria-label="Sign out">
            <Logout />
          </button>
        </div>
      </div>

      <div className="home-body">
        <section className="panic rise" style={{ "--i": 1 } as React.CSSProperties}>
          <div className="eyebrow">{armedRemaining !== null ? "Bailout armed" : "Tap to escape"}</div>
          <button
            className={`dial ${armedRemaining !== null ? "armed" : ""}`}
            onClick={triggerInstant}
            disabled={armedRemaining !== null}
          >
            {armedRemaining !== null ? (
              <span className="label">
                <span className="count mono">{formatClock(armedRemaining)}</span>
                <span className="small">until ring</span>
              </span>
            ) : (
              <span className="label">
                <Phone width={30} height={30} />
                <span className="big">Call me</span>
                <span className="small">90 sec delay</span>
              </span>
            )}
          </button>
          <p className="hint">
            {armedRemaining !== null
              ? "Stay cool. Your phone is about to ring."
              : "Fires a random saved prompt to your phone."}
          </p>
        </section>

        <section className="rise" style={{ "--i": 2 } as React.CSSProperties}>
          <div className="actions">
            <button className="action" onClick={() => setPickerOpen(true)}>
              <span className="ic">
                <Clock />
              </span>
              <strong>Schedule a call</strong>
              <span>Pick a specific prompt to ring you</span>
            </button>
            <button
              className="action"
              onClick={() => {
                setDraft("");
                setEditorOpen(true);
              }}
            >
              <span className="ic">
                <Pencil />
              </span>
              <strong>New prompt</strong>
              <span>Write your own cover story</span>
            </button>
          </div>
        </section>

        <section className="rise" style={{ "--i": 3 } as React.CSSProperties}>
          <div className="section-head">
            <h2>Upcoming calls</h2>
            <button className="linkbtn" onClick={refreshQueue}>
              Refresh
            </button>
          </div>
          {queue.length === 0 ? (
            <div className="queue">
              <div className="queue-empty">No calls scheduled yet.</div>
            </div>
          ) : (
            <div className="queue">
              {queue.map((item, i) => {
                const remaining = item.time - now;
                return (
                  <div className="qrow" key={`${item.time}-${i}`}>
                    {remaining > 0 ? <span className="pulse" /> : <span className="pulse" style={{ background: "var(--faint)" }} />}
                    <span className="qprompt">{item.prompt}</span>
                    <span className="qtime">{relativeTime(remaining)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Prompt picker */}
      <BottomSheet
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Schedule a bailout"
        subtitle={`We’ll ring you ${LEAD_SECONDS} seconds after you pick.`}
      >
        <div className="chips">
          {prompts.length === 0 && (
            <p className="fine">No prompts yet — add one first.</p>
          )}
          {prompts.map((prompt, i) => (
            <button className="chip" key={prompt + i} onClick={() => pickPrompt(prompt)}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              {prompt}
              <span
                className="del"
                role="button"
                aria-label={`Delete ${prompt}`}
                onClick={(e) => {
                  e.stopPropagation();
                  removePrompt(prompt);
                }}
              >
                Delete
              </span>
            </button>
          ))}
        </div>
        <button
          className="btn btn-ghost btn-block"
          style={{ marginTop: 14 }}
          onClick={() => {
            setPickerOpen(false);
            setDraft("");
            setEditorOpen(true);
          }}
        >
          <Plus /> New prompt
        </button>
      </BottomSheet>

      {/* Prompt editor */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title="Save a prompt"
        subtitle="A short label you'll recognize when the call comes in."
      >
        <form onSubmit={addPrompt} className="sheet-stack">
          <input
            className="input"
            autoFocus
            placeholder="e.g. Babysitter emergency"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={60}
          />
          <div className="row">
            <button
              type="button"
              className="btn btn-ghost grow"
              onClick={() => setEditorOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary grow" disabled={!draft.trim()}>
              Save prompt
            </button>
          </div>
        </form>
      </BottomSheet>

      {toast && (
        <div className="toast">
          <span className="pulse" style={{ width: 7, height: 7, borderRadius: "50%", background: "#ff9a82" }} />
          {toast}
        </div>
      )}
    </div>
  );
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function relativeTime(remaining: number): string {
  if (remaining <= 0) return "ringing…";
  if (remaining < 60) return `in ${remaining}s`;
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return `in ${m}:${String(s).padStart(2, "0")}`;
}

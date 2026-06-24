import { useState } from "react";
import { Landing } from "./screens/Landing";
import { Home } from "./screens/Home";
import { getSession } from "./lib/store";

export function App() {
  const [authed, setAuthed] = useState(() => getSession() !== null);

  return (
    <div className="app">
      <div className="device">
        {authed ? (
          <Home onSignOut={() => setAuthed(false)} />
        ) : (
          <Landing onComplete={() => setAuthed(true)} />
        )}
      </div>
    </div>
  );
}

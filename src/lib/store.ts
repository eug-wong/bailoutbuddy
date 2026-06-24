import { ref, set, get } from "firebase/database";
import { uid } from "./uid";
import { db } from "../firebase";

/**
 * Data contract (kept identical to the original hackathon backend):
 *   /users/{user}/prompts/{uid}  -> string            (saved prompt templates)
 *   /users/{user}/Queue/{uid}    -> { time, prompt }   (this user's scheduled calls)
 *   /queue/{uid}                 -> { id, user }       (global worker queue the backend polls)
 *
 * `user` is the Google display name stored in localStorage. The backend polls
 * /queue and rings the user at the scheduled unix time, so these shapes must not change.
 */

export const LEAD_SECONDS = 90;

export type QueueItem = {
  prompt: string;
  time: number; // unix seconds
};

export type Session = {
  user: string;
  icon: string;
  phoneNumber: string;
};

const KEYS = {
  user: "user",
  icon: "icon",
  phone: "phoneNumber",
  prompts: "prompts",
} as const;

export const DEFAULT_PROMPTS = [
  "Mom calling",
  "Work emergency",
  "Roommate locked out",
  "Dog got sick",
  "Pipe burst at home",
];

export function getSession(): Session | null {
  const user = localStorage.getItem(KEYS.user);
  const phoneNumber = localStorage.getItem(KEYS.phone);
  if (!user || !phoneNumber) return null;
  return { user, phoneNumber, icon: localStorage.getItem(KEYS.icon) || "" };
}

export function setIdentity(user: string, icon: string): void {
  localStorage.setItem(KEYS.user, user);
  localStorage.setItem(KEYS.icon, icon);
}

export function setPhoneNumber(phone: string): void {
  localStorage.setItem(KEYS.phone, phone);
  const user = localStorage.getItem(KEYS.user);
  if (user) {
    // Additive leaf write so the backend can map a user to a number if it wants to.
    void set(ref(db, `/users/${user}/phoneNumber`), phone).catch(() => {});
  }
}

export function signOut(): void {
  localStorage.removeItem(KEYS.user);
  localStorage.removeItem(KEYS.icon);
  localStorage.removeItem(KEYS.phone);
}

export function getPrompts(): string[] {
  const raw = localStorage.getItem(KEYS.prompts);
  if (!raw) return [];
  try {
    return Object.values(JSON.parse(raw) as Record<string, string>);
  } catch {
    return [];
  }
}

export function ensureDefaultPrompts(): string[] {
  const existing = getPrompts();
  if (existing.length > 0) return existing;
  localStorage.setItem(KEYS.prompts, JSON.stringify(DEFAULT_PROMPTS));
  return DEFAULT_PROMPTS;
}

export function savePrompt(prompt: string): string[] {
  const next = [...getPrompts(), prompt];
  localStorage.setItem(KEYS.prompts, JSON.stringify(next));

  const user = localStorage.getItem(KEYS.user);
  if (user) {
    void set(ref(db, `/users/${user}/prompts/${uid()}`), prompt).catch((e) =>
      console.error("Failed to persist prompt:", e)
    );
  }
  return next;
}

export function deletePrompt(prompt: string): string[] {
  const next = getPrompts().filter((p) => p !== prompt);
  localStorage.setItem(KEYS.prompts, JSON.stringify(next));
  return next;
}

/**
 * Queue a disruption. `at` is the unix-seconds time the call should ring;
 * defaults to LEAD_SECONDS from now.
 */
export async function scheduleCall(prompt: string, at?: number): Promise<void> {
  const user = localStorage.getItem(KEYS.user);
  if (!user || !prompt) return;

  const time = at ?? Math.floor(Date.now() / 1000) + LEAD_SECONDS;
  const id = uid();

  await Promise.all([
    set(ref(db, `/users/${user}/Queue/${id}`), { time, prompt }),
    set(ref(db, `/queue/${id}`), { id: time, user }),
  ]);
}

export async function getQueue(): Promise<QueueItem[]> {
  const user = localStorage.getItem(KEYS.user);
  if (!user) return [];

  const snapshot = await get(ref(db, `/users/${user}/Queue/`));
  if (!snapshot.exists()) return [];

  const data = snapshot.val() as Record<string, QueueItem>;
  return Object.values(data)
    .filter((item) => item && typeof item.time === "number")
    .sort((a, b) => a.time - b.time);
}

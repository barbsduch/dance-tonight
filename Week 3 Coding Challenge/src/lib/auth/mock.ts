// LOCAL MOCK ONLY. Lets the full slice 1 flow run on localhost before Supabase exists.
// Everything lives in this browser's localStorage. Nothing leaves the device, no real
// emails are sent: "emails" go to a local test inbox shown on screen.
// Never used when the Supabase keys are set (see ./index.ts).

import {
  Account,
  AuthBackend,
  AuthError,
  DancerPreferences,
  OnboardingStatus,
  OrganiserProfile,
  Profile,
  SignUpInput,
} from "./types";

const DB_KEY = "dt-mock-db-v1";
const SESSION_KEY = "dt-mock-session";
const OUTBOX_KEY = "dt-mock-outbox";
const FAIL_KEY = "dt-mock-fail-next";

const LINK_LIFETIME_MS = 60 * 60 * 1000; // 1 hour (D17)
const MAX_FAILED_LOGINS = 5;
const FAILED_WINDOW_MS = 15 * 60 * 1000;
const DELAY_MS = 600; // long enough to see loading states

interface MockUser {
  id: string;
  email: string;
  passwordHash: string;
  emailConfirmedAt: string | null;
  createdAt: string;
  profile: Profile & { confirmed_18_plus_at: string; privacy_accepted_at: string; privacy_version: string };
  dancer?: DancerPreferences;
  organiser?: OrganiserProfile;
}

interface MockToken {
  token: string;
  userId: string;
  kind: "signup" | "recovery";
  expiresAt: number;
  used: boolean;
}

interface MockDb {
  users: MockUser[];
  tokens: MockToken[];
  failedLogins: Record<string, number[]>;
}

export interface MockEmail {
  id: string;
  to: string;
  kind: "signup" | "recovery";
  link: string;
  sentAt: number;
}

const wait = (ms = DELAY_MS) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now();
const normaliseEmail = (e: string) => e.trim().toLowerCase();
const randomId = () => crypto.randomUUID();

async function hash(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(`dance-tonight-mock:${text}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

const loadDb = (): MockDb => read<MockDb>(DB_KEY, { users: [], tokens: [], failedLogins: {} });
const saveDb = (db: MockDb) => write(DB_KEY, db);

/** Local test helper: make the next save or send fail, to see error states. */
export function setMockFailNext(on: boolean) {
  if (on) window.localStorage.setItem(FAIL_KEY, "1");
  else window.localStorage.removeItem(FAIL_KEY);
  window.dispatchEvent(new Event("dt-mock-change"));
}
export function getMockFailNext(): boolean {
  try {
    return window.localStorage.getItem(FAIL_KEY) === "1";
  } catch {
    return false;
  }
}
function maybeFail() {
  if (getMockFailNext()) {
    setMockFailNext(false);
    throw new AuthError("network");
  }
}

export function readMockOutbox(): MockEmail[] {
  return read<MockEmail[]>(OUTBOX_KEY, []);
}

function sendMockEmail(db: MockDb, user: MockUser, kind: MockToken["kind"]) {
  const token = randomId();
  db.tokens.push({ token, userId: user.id, kind, expiresAt: now() + LINK_LIFETIME_MS, used: false });
  const link = `/auth/confirm?mock_token=${token}&type=${kind}`;
  const outbox = readMockOutbox();
  outbox.unshift({ id: randomId(), to: user.email, kind, link, sentAt: now() });
  write(OUTBOX_KEY, outbox.slice(0, 20));
  window.dispatchEvent(new Event("dt-mock-change"));
}

function toAccount(user: MockUser): Account {
  const { id, account_type, onboarding_status, onboarding_step } = user.profile;
  return {
    email: user.email,
    profile: { id, account_type, onboarding_status, onboarding_step },
    dancer: user.dancer ? { ...user.dancer, styles: [...user.dancer.styles] } : undefined,
    organiser: user.organiser ? { ...user.organiser, roles: [...user.organiser.roles] } : undefined,
  };
}

export class MockAuthBackend implements AuthBackend {
  readonly kind = "mock" as const;
  private listeners = new Set<() => void>();

  private emit() {
    this.listeners.forEach((l) => l());
  }

  private currentUser(db = loadDb()): MockUser | null {
    const id = read<string | null>(SESSION_KEY, null);
    return id ? db.users.find((u) => u.id === id) ?? null : null;
  }

  private requireUser(db: MockDb): MockUser {
    const user = this.currentUser(db);
    if (!user) throw new AuthError("not_signed_in");
    return user;
  }

  onChange(listener: () => void) {
    this.listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY || e.key === DB_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      this.listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  async getAccount() {
    await wait(250);
    const user = this.currentUser();
    return user ? toAccount(user) : null;
  }

  async signUp(input: SignUpInput) {
    await wait();
    maybeFail();
    const db = loadDb();
    const email = normaliseEmail(input.email);
    if (db.users.some((u) => u.email === email)) throw new AuthError("email_taken");
    if (input.password.length < 8) throw new AuthError("weak_password");
    const id = randomId();
    const at = new Date().toISOString();
    const user: MockUser = {
      id,
      email,
      passwordHash: await hash(input.password),
      emailConfirmedAt: null,
      createdAt: at,
      profile: {
        id,
        account_type: input.accountType,
        onboarding_status: "not_started",
        onboarding_step: 0,
        confirmed_18_plus_at: at,
        privacy_accepted_at: at,
        privacy_version: input.privacyVersion,
      },
      // Same as the database trigger: one empty row of the right kind, never both (D16).
      ...(input.accountType === "dancer"
        ? { dancer: { styles: [], level: null, city: null } }
        : { organiser: { public_name: null, roles: [], city: null, public_link: null } }),
    };
    db.users.push(user);
    sendMockEmail(db, user, "signup");
    saveDb(db);
  }

  async resendConfirmation(email: string) {
    await wait();
    maybeFail();
    const db = loadDb();
    const user = db.users.find((u) => u.email === normaliseEmail(email));
    // Same answer whether or not the account exists.
    if (user && !user.emailConfirmedAt) {
      sendMockEmail(db, user, "signup");
      saveDb(db);
    }
  }

  async handleEmailLink(params: URLSearchParams) {
    await wait();
    const db = loadDb();
    const t = db.tokens.find((x) => x.token === params.get("mock_token"));
    if (!t || t.used || t.expiresAt < now()) throw new AuthError("link_expired");
    const user = db.users.find((u) => u.id === t.userId);
    if (!user) throw new AuthError("link_expired");
    t.used = true;
    if (t.kind === "signup" && !user.emailConfirmedAt) user.emailConfirmedAt = new Date().toISOString();
    if (t.kind === "recovery" && !user.emailConfirmedAt) user.emailConfirmedAt = new Date().toISOString();
    saveDb(db);
    write(SESSION_KEY, user.id);
    this.emit();
    return t.kind;
  }

  async signIn(email: string, password: string) {
    await wait();
    maybeFail();
    const db = loadDb();
    const key = normaliseEmail(email);
    const recent = (db.failedLogins[key] ?? []).filter((t) => t > now() - FAILED_WINDOW_MS);
    if (recent.length >= MAX_FAILED_LOGINS) throw new AuthError("too_many_requests");
    const user = db.users.find((u) => u.email === key);
    if (!user || user.passwordHash !== (await hash(password))) {
      db.failedLogins[key] = [...recent, now()];
      saveDb(db);
      throw new AuthError("invalid_credentials");
    }
    if (!user.emailConfirmedAt) throw new AuthError("email_not_confirmed");
    delete db.failedLogins[key];
    saveDb(db);
    write(SESSION_KEY, user.id);
    this.emit();
    return toAccount(user);
  }

  async signOut() {
    await wait(200);
    window.localStorage.removeItem(SESSION_KEY);
    this.emit();
  }

  async requestPasswordReset(email: string) {
    await wait();
    maybeFail();
    const db = loadDb();
    const user = db.users.find((u) => u.email === normaliseEmail(email));
    if (user) {
      sendMockEmail(db, user, "recovery");
      saveDb(db);
    }
  }

  async updatePassword(newPassword: string) {
    await wait();
    maybeFail();
    if (newPassword.length < 8) throw new AuthError("weak_password");
    const db = loadDb();
    const user = this.requireUser(db);
    user.passwordHash = await hash(newPassword);
    saveDb(db);
    this.emit();
  }

  async saveDancerPreferences(patch: Partial<DancerPreferences>) {
    await wait();
    maybeFail();
    const db = loadDb();
    const user = this.requireUser(db);
    if (user.profile.account_type !== "dancer" || !user.dancer) throw new AuthError("not_signed_in");
    user.dancer = { ...user.dancer, ...patch };
    saveDb(db);
    this.emit();
  }

  async saveOrganiserProfile(patch: Partial<OrganiserProfile>) {
    await wait();
    maybeFail();
    const db = loadDb();
    const user = this.requireUser(db);
    if (user.profile.account_type !== "organiser" || !user.organiser) throw new AuthError("not_signed_in");
    user.organiser = { ...user.organiser, ...patch };
    saveDb(db);
    this.emit();
  }

  async setOnboarding(status: OnboardingStatus, step: number) {
    await wait(150);
    const db = loadDb();
    const user = this.requireUser(db);
    // Same rules as the database (S2, D4).
    if (user.profile.account_type === "organiser") {
      if (status === "skipped") throw new Error("Organisers can't skip onboarding.");
      const o = user.organiser!;
      if (status === "done" && (!o.public_name || o.roles.length === 0 || !o.city)) {
        throw new Error("Organiser onboarding isn't complete.");
      }
    }
    user.profile.onboarding_status = status;
    user.profile.onboarding_step = step;
    saveDb(db);
    this.emit();
  }

  async deleteAccount() {
    await wait();
    maybeFail();
    const db = loadDb();
    const user = this.requireUser(db);
    db.users = db.users.filter((u) => u.id !== user.id);
    db.tokens = db.tokens.filter((t) => t.userId !== user.id);
    saveDb(db);
    write(OUTBOX_KEY, readMockOutbox().filter((m) => m.to !== user.email));
    window.localStorage.removeItem(SESSION_KEY);
    this.emit();
  }
}

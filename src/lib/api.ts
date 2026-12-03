import type { AdminUserRow, AppState, Person } from "./calc.ts";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(path, {
    method: init.method ?? "GET",
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

  const text = await res.text();
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!res.ok) {
    throw new ApiError(res.status, String(data.error ?? `HTTP ${res.status}`));
  }
  return data as T;
}

/**
 * Merker, ob dieses Gerät angemeldet ist.
 *
 * **Kein Token, kein Geheimnis.** Die Sitzung liegt in einem HttpOnly-Cookie
 * (`mitfahr_session`) und ist für JavaScript absichtlich unsichtbar — so kann
 * ein eingeschleustes Skript sie nicht stehlen. Hier wird nur gemerkt, ob es
 * sich lohnt, beim Start `/api/state` zu fragen; die eigentliche Prüfung macht
 * immer der Server.
 */
const MERKER = "mitfahr.angemeldet";

export function getToken(): string | null {
  try {
    return localStorage.getItem(MERKER);
  } catch {
    return null;
  }
}

export function setToken(_wert?: string): void {
  try {
    localStorage.setItem(MERKER, "1");
  } catch {
    /* kein localStorage (privater Modus) — dann fragt der Server */
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(MERKER);
  } catch {
    /* siehe oben */
  }
}

/**
 * Allgemeiner Aufruf für Komponenten, die keinen eigenen Eintrag im `api`-Objekt
 * brauchen (etwa `/api/debts` oder gruppenbezogene Pfade).
 *
 * Eigentlich heißt die Funktion intern `request`; `apiCall` ist der Name, unter
 * dem sie in den Komponenten importiert wird. Ohne diesen Export schlug der
 * Typprüfstand mit "has no exported member 'apiCall'" fehl, gebaut hat es
 * trotzdem — weil Vite ungeprüft bündelt. Genau solche Lücken soll `tsc` finden.
 */
export function apiCall<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  return request<T>(path, init);
}

export interface Place {
  label: string;
  lat: number;
  lon: number;
  /** Art des Treffers, z. B. "Schule" oder "Bahnhof" */
  category?: string | null;
}

export interface TripPayload {
  date: string;
  driverId: number;
  passengerIds: number[];
  direction: "HIN" | "RUECK" | "BOTH";
  km?: number;
  kmReturn?: number;
  fromLabel?: string | null;
  toLabel?: string | null;
  note?: string | null;
}

export const api = {
  state: () => request<AppState>("/api/state"),

  addTrip: (payload: TripPayload) => request<{ state: AppState }>("/api/trips", { method: "POST", body: payload }),

  deleteTrip: (id: number) => request<{ state: AppState }>(`/api/trips/${id}`, { method: "DELETE" }),

  settle: (debtorId: number, creditorId?: number) =>
    request<{ state: AppState; total: number }>("/api/payments/settle", {
      method: "POST",
      body: { debtorId, creditorId },
    }),

  refreshPrice: () => request<AppState["fuelPrice"]>("/api/fuel-price?refresh=1"),

  saveSettings: (patch: Partial<AppState["settings"]>) =>
    request<{ state: AppState }>("/api/settings", { method: "PUT", body: patch }),

  // ── Anmeldung ──────────────────────────────────────────────────────────
  publicPersons: () => request<{ persons: Person[] }>("/api/public/persons"),

  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    personId: number | null;
  }) => request<{ state: AppState }>("/api/auth/register", { method: "POST", body: payload }),

  login: (email: string, password: string) =>
    request<{ state: AppState }>("/api/auth/login", { method: "POST", body: { email, password } }),

  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST", body: {} }),

  forgotPassword: (email: string) =>
    request<{ ok: boolean }>("/api/auth/forgot", { method: "POST", body: { email } }),

  verifyCode: (email: string, code: string) =>
    request<{ resetToken: string }>("/api/auth/verify-code", { method: "POST", body: { email, code } }),

  resetPassword: (resetToken: string, password: string) =>
    request<{ state: AppState | null }>("/api/auth/reset-password", {
      method: "POST",
      body: { resetToken, password },
    }),

  saveHome: (home: { label: string; lat: number; lon: number } | null) =>
    request<{ state: AppState }>("/api/me/home", { method: "PUT", body: { home } }),

  // ── Admin ──────────────────────────────────────────────────────────────
  adminUsers: () => request<{ users: AdminUserRow[] }>("/api/admin/users"),

  adminSetPassword: (id: number, password: string) =>
    request<{ ok: boolean; email: string }>(`/api/admin/users/${id}/password`, {
      method: "POST",
      body: { password },
    }),

  adminDeleteUser: (id: number) =>
    request<{ ok: boolean; personKept: boolean }>(`/api/admin/users/${id}`, { method: "DELETE" }),

  searchPlaces: (query: string) => request<{ results: Place[] }>(`/api/geo/search?q=${encodeURIComponent(query)}`),

  routeKm: (from: { lat: number; lon: number }, to: { lat: number; lon: number }) =>
    request<{ km: number }>(`/api/geo/route?from=${from.lat},${from.lon}&to=${to.lat},${to.lon}`),
};

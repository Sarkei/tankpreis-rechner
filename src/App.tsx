import {
  HandCoins,
  Plus,
  Route,
  Users,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { AppSettings, AppState, HomePlace, Person, Trip } from "./lib/calc.ts";
import { ApiError, api, type TripPayload } from "./lib/api.ts";
import { eur, kmLabel, pricePerLiter } from "./lib/format.ts";
import { TripDialog } from "./components/TripDialog.tsx";
import { TripList } from "./components/TripList.tsx";
import { DebtMatrix } from "./components/DebtMatrix.tsx";
import { SettingsDialog } from "./components/SettingsDialog.tsx";
import { ConfirmDialog, type ConfirmState } from "./components/ConfirmDialog.tsx";
import { FilterMenu } from "./components/FilterMenu.tsx";
import { AuthScreen } from "./pages/AuthScreen.tsx";
import { AdminDialog } from "./pages/AdminDialog.tsx";
import { PersonenPage } from "./pages/Personen.tsx";
import { KontoPage } from "./pages/Konto.tsx";
import { Button } from "./components/ui.tsx";
import { AppShell, Kennzahlen, Seitenkopf } from "./design/AppShell.tsx";

type Tab = "fahrten" | "zahlungen" | "personen" | "konto";

const PUNKTE = [
  { id: "fahrten", label: "Fahrten", icon: <Route className="h-4 w-4" /> },
  { id: "zahlungen", label: "Zahlungen", icon: <HandCoins className="h-4 w-4" /> },
  { id: "personen", label: "Personen", icon: <Users className="h-4 w-4" /> },
  { id: "konto", label: "Konto", icon: <UserRound className="h-4 w-4" /> },
];

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [guestPersons, setGuestPersons] = useState<Person[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("fahrten");
  const [driverFilter, setDriverFilter] = useState<number | null>(null);
  const [passengerFilter, setPassengerFilter] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [tripOpen, setTripOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 2800);
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await api.state();
      setState(data);
      setLoadError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setState(null);
        try {
          const { persons } = await api.publicPersons();
          setGuestPersons(persons);
        } catch {
          setGuestPersons([]);
        }
      } else {
        setLoadError(err instanceof Error ? err.message : "Daten konnten nicht geladen werden");
      }
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function guard<T>(action: () => Promise<T>, success?: string): Promise<T | undefined> {
    setBusy(true);
    try {
      const result = await action();
      if (success) notify(success);
      return result;
    } catch (err) {
      notify(err instanceof Error ? err.message : "Etwas ist schiefgelaufen");
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  if (!authReady) {
    return (
      <div className="app">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center gap-3 px-5">
          <div className="h-8 w-40 rounded-lg bg-surface-2" />
          <div className="h-24 rounded-xl border border-line bg-surface" />
          <div className="h-24 rounded-xl border border-line bg-surface" />
          <p className="text-sm text-muted">Einen Moment…</p>
        </div>
      </div>
    );
  }

  if (loadError && !state) {
    return (
      <div className="app">
        <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-sm text-muted">{loadError}</p>
          <div className="flex gap-2">
            <Button onClick={() => void load()}>Erneut laden</Button>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Neu starten
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!state) {
    return <AuthScreen persons={guestPersons} onAuthenticated={(next) => setState(next)} />;
  }

  const { persons, trips, matrix, settings, fuelPrice, me } = state;
  const mePersonId = me?.personId ?? null;

  const driverOptions = persons.filter((person) => trips.some((trip) => trip.driverId === person.id));
  const passengerOptions = persons.filter((person) =>
    trips.some((trip) => trip.passengers.some((passenger) => passenger.id === person.id))
  );

  const visibleTrips = trips.filter((trip) => {
    if (driverFilter !== null && trip.driverId !== driverFilter) return false;
    if (passengerFilter !== null && !trip.passengers.some((p) => p.id === passengerFilter)) return false;
    return true;
  });

  const kilometer = trips.reduce((sum, trip) => sum + trip.km, 0);

  async function addTrip(payload: TripPayload): Promise<boolean> {
    const result = await guard(() => api.addTrip(payload));
    if (!result) return false;
    setState(result.state);
    notify("Fahrt gespeichert");
    return true;
  }

  function requestDeleteTrip(trip: Trip) {
    setConfirm({
      title: "Fahrt löschen?",
      message: `${trip.direction === "HIN" ? "Hinfahrt" : "Rückfahrt"} vom ${trip.date} mit ${trip.driverName} (${trip.km} km) wird gelöscht – die Beträge verschwinden aus der Abrechnung.`,
      confirmLabel: "Löschen",
      danger: true,
      onConfirm: async () => {
        setConfirmBusy(true);
        const result = await guard(() => api.deleteTrip(trip.id));
        if (result) {
          setState(result.state);
          notify("Fahrt gelöscht");
        }
        setConfirmBusy(false);
        setConfirm(null);
      },
    });
  }

  function requestSettle(debtorId: number, creditorId: number | null) {
    const debtor = persons.find((person) => person.id === debtorId);
    if (!debtor) return;
    const creditor = creditorId ? persons.find((person) => person.id === creditorId) : null;

    const amount = creditor
      ? (matrix.cells[`${creditor.id}:${debtor.id}`] ?? 0)
      : (matrix.colTotals[String(debtor.id)] ?? 0);
    if (amount <= 0) return;

    setConfirm({
      title: "Schulden begleichen",
      message: creditor
        ? `${debtor.name} hat ${eur(amount)} an ${creditor.name} bezahlt. Wirklich als bezahlt markieren?`
        : `${debtor.name} begleicht alle offenen Beträge (${eur(amount)}). Wirklich als bezahlt markieren?`,
      confirmLabel: "Ja, bezahlt",
      onConfirm: async () => {
        setConfirmBusy(true);
        const result = await guard(() => api.settle(debtorId, creditorId ?? undefined));
        if (result) {
          setState(result.state);
          notify(`${debtor.name}: ${eur(result.total)} beglichen`);
        }
        setConfirmBusy(false);
        setConfirm(null);
      },
    });
  }

  async function saveSettings(patch: Partial<AppSettings>) {
    const result = await guard(() => api.saveSettings(patch));
    if (result) {
      setState(result.state);
      setSettingsOpen(false);
      notify("Einstellungen gespeichert");
    }
  }

  async function saveHome(home: HomePlace | null) {
    const result = await guard(() => api.saveHome(home));
    if (result) {
      setState(result.state);
      notify(home ? "Zuhause-Adresse gespeichert" : "Zuhause-Adresse entfernt");
    }
  }

  async function refreshPrice() {
    const price = await guard(() => api.refreshPrice());
    if (price) {
      setState((current) => (current ? { ...current, fuelPrice: price } : current));
      notify(price.price ? `Aktueller Preis: ${pricePerLiter(price.price)}/l` : "Kein Preis gefunden");
    }
  }

  async function logout() {
    await guard(() => api.logout());
    setState(null);
    setDriverFilter(null);
    setPassengerFilter(null);
    await load();
  }

  return (
    <AppShell
      name="MitFahr"
      unterzeile="Fahrgemeinschaft"
      icon="/icon-192.png"
      punkte={PUNKTE}
      aktiv={tab}
      onNavigate={(id) => setTab(id as Tab)}
      rechts={
        me ? (
          <span className="hidden text-xs text-muted sm:inline">
            {me.firstName} {me.lastName}
          </span>
        ) : null
      }
      onAbmelden={() => void logout()}
      fussRechts={<span>{settings.consumption.toLocaleString("de-DE")} l/100 km · PLZ {settings.plz}</span>}
    >
      <div className="mx-auto w-full max-w-3xl pb-16">
        {tab === "fahrten" && (
          <>
            <Seitenkopf
              badge="Fahrgemeinschaft"
              titel="Fahrten"
              satz="Jede Fahrt wird nach Spritkosten geteilt. Was hier steht, schuldet dir oder du ihm."
            />
            <Kennzahlen
              werte={[
                { wert: eur(matrix.total), label: "noch offen", akzent: matrix.total > 0 },
                { wert: String(trips.length), label: "Fahrten" },
                { wert: kmLabel(kilometer), label: "zusammen" },
              ]}
            />

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-surface p-1">
                <FilterMenu label="Fahrer" options={driverOptions} value={driverFilter} onChange={setDriverFilter} />
                <FilterMenu
                  label="Mitfahrer"
                  options={passengerOptions}
                  value={passengerFilter}
                  onChange={setPassengerFilter}
                />
                {(driverFilter !== null || passengerFilter !== null) && (
                  <button
                    onClick={() => {
                      setDriverFilter(null);
                      setPassengerFilter(null);
                    }}
                    className="rounded-lg px-2 py-1.5 text-xs text-muted hover:bg-surface-2 hover:text-ink"
                  >
                    zurücksetzen
                  </button>
                )}
              </div>
              <Button onClick={() => setTripOpen(true)} className="shrink-0">
                <Plus className="h-4 w-4" />
                Fahrt
              </Button>
            </div>

            {driverFilter === mePersonId && mePersonId !== null && (
              <p className="mb-3 px-1 text-xs text-muted">Zeigt nur deine eigenen Fahrten als Fahrer.</p>
            )}

            {visibleTrips.length === 0 && trips.length > 0 && (driverFilter !== null || passengerFilter !== null) ? (
              <div className="leer-filter">
                <p className="leer-filter__text">Keine Fahrt passt zu diesen Filtern.</p>
                <button
                  type="button"
                  className="leer-filter__reset"
                  onClick={() => {
                    setDriverFilter(null);
                    setPassengerFilter(null);
                  }}
                >
                  Filter zurücksetzen
                </button>
              </div>
            ) : visibleTrips.length === 0 ? (
              <div className="rounded-xl border border-line bg-surface px-4 py-8 text-center">
                <Route className="mx-auto h-6 w-6 text-muted" />
                <p className="mt-3 text-sm text-muted">Noch keine Fahrt erfasst.</p>
                <Button onClick={() => setTripOpen(true)} className="mt-4">
                  <Plus className="h-4 w-4" />
                  Erste Fahrt eintragen
                </Button>
              </div>
            ) : (
              <TripList
                trips={visibleTrips}
                onDelete={requestDeleteTrip}
                canDelete={(trip) => Boolean(me?.isAdmin) || trip.driverId === mePersonId}
                myPersonId={mePersonId}
              />
            )}
          </>
        )}

        {tab === "zahlungen" && (
          <>
            <Seitenkopf
              badge="Abrechnung"
              titel="Zahlungen"
              satz="Zeile: wer ausgelegt hat. Spalte: wer es schuldet. Antippen markiert als bezahlt."
            />
            <Kennzahlen
              werte={[
                { wert: eur(matrix.total), label: "offen gesamt", akzent: matrix.total > 0 },
                { wert: String(matrix.drivers.length), label: "haben ausgelegt" },
                { wert: String(matrix.passengers.length), label: "schulden etwas" },
              ]}
            />
            <DebtMatrix
              matrix={matrix}
              onSettle={requestSettle}
              canSettle={(debtorId) => Boolean(me?.isAdmin) || debtorId === mePersonId}
              myPersonId={mePersonId}
            />
          </>
        )}

        {tab === "personen" && (
          <>
            <Seitenkopf
              badge="Fahrgemeinschaft"
              titel="Personen"
              satz="Wer fährt, wer fährt mit und bei wem noch etwas offen ist."
            />
            <PersonenPage persons={persons} trips={trips} matrix={matrix} me={me} />
          </>
        )}

        {tab === "konto" && (
          <>
            <Seitenkopf
              badge="Konto"
              titel="Konto"
              satz="Zuhause-Adresse, Preisquelle und Benachrichtigungen für dieses Gerät."
            />
            <KontoPage
              me={me}
              fuelPrice={fuelPrice}
              busy={busy}
              onRefresh={refreshPrice}
              onSaveHome={saveHome}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenAdmin={me?.isAdmin ? () => setAdminOpen(true) : undefined}
              onLogout={logout}
            />
          </>
        )}
      </div>

      <TripDialog
        open={tripOpen}
        persons={persons}
        settings={settings}
        fuelPrice={fuelPrice}
        me={me}
        busy={busy}
        onClose={() => setTripOpen(false)}
        onSubmit={addTrip}
      />

      <SettingsDialog
        open={settingsOpen}
        settings={settings}
        fuelPrice={fuelPrice}
        me={me}
        canEditGlobal={Boolean(me?.isAdmin)}
        busy={busy}
        onClose={() => setSettingsOpen(false)}
        onSave={saveSettings}
        onRefresh={refreshPrice}
        onSaveHome={saveHome}
      />

      <AdminDialog
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        notify={notify}
        onDataChanged={() => void load()}
      />

      <ConfirmDialog
        state={confirm}
        busy={confirmBusy}
        onClose={() => {
          if (!confirmBusy) setConfirm(null);
        }}
      />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
          <div className="pointer-events-auto rounded-xl border border-line-strong bg-surface-2 px-4 py-2.5 text-sm text-ink shadow-lg shadow-black/40">
            {toast}
          </div>
        </div>
      )}
    </AppShell>
  );
}

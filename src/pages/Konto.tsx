import { Cog, RefreshCw, ShieldCheck, LogOut, Home } from "lucide-react";
import { useEffect, useState } from "react";
import type { FuelPriceState, HomePlace, MeUser } from "../lib/calc.ts";
import { ageLabel, pricePerLiter } from "../lib/format.ts";
import { RouteField } from "../components/RouteField.tsx";
import { Button } from "../components/ui.tsx";
import PushKarte from "../components/PushKarte";

/**
 * Konto: wer bin ich, wo wohne ich, woher kommt der Preis, was kommt aufs Handy.
 *
 * Die globalen Werte (PLZ, Kraftstoff, Verbrauch) bleiben im Einstellungsdialog —
 * dort hängen sie an der Admin-Rolle, und ein zweiter Speicherweg für dieselben
 * Felder wäre genau die Doppelrechnung, die dieses Projekt vermeidet.
 */
export function KontoPage({
  me,
  fuelPrice,
  busy,
  onRefresh,
  onSaveHome,
  onOpenSettings,
  onOpenAdmin,
  onLogout,
}: {
  me: MeUser | null;
  fuelPrice: FuelPriceState;
  busy: boolean;
  onRefresh: () => Promise<void>;
  onSaveHome: (home: HomePlace | null) => Promise<void>;
  onOpenSettings: () => void;
  onOpenAdmin?: () => void;
  onLogout: () => Promise<void>;
}) {
  const [home, setHome] = useState<HomePlace | null>(me?.home ?? null);
  const [homeBusy, setHomeBusy] = useState(false);

  useEffect(() => {
    setHome(me?.home ?? null);
  }, [me?.home]);

  const quelle =
    fuelPrice.source === "manual"
      ? "manuell gesetzt"
      : fuelPrice.source === "clever-tanken"
        ? `clever-tanken · ${fuelPrice.fuelLabel} · PLZ ${fuelPrice.plz}`
        : fuelPrice.source === "cache"
          ? `zwischengespeichert · ${ageLabel(fuelPrice.fetchedAt)}`
          : "kein Preis verfügbar";

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-line bg-surface px-4 py-3">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">Angemeldet als</span>
        <p className="mt-1 text-sm font-medium text-ink">
          {me ? `${me.firstName} ${me.lastName}` : "unbekannt"}
        </p>
        <p className="truncate text-xs text-muted">
          {me?.email}
          {me?.isAdmin ? " · Admin" : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={onOpenSettings}>
            <Cog className="h-4 w-4" />
            Einstellungen
          </Button>
          {me?.isAdmin && onOpenAdmin && (
            <Button variant="secondary" onClick={onOpenAdmin}>
              <ShieldCheck className="h-4 w-4" />
              Verwaltung
            </Button>
          )}
          <Button variant="secondary" onClick={() => void onLogout()}>
            <LogOut className="h-4 w-4" />
            Abmelden
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-wide text-muted">Tankpreis</span>
          <button
            onClick={() => void onRefresh()}
            disabled={busy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-50"
          >
            <RefreshCw className={"h-3.5 w-3.5 " + (busy ? "animate-spin" : "")} />
            neu holen
          </button>
        </div>
        <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
          {pricePerLiter(fuelPrice.price)}
          {fuelPrice.price ? <span className="text-sm font-normal text-muted">/l</span> : null}
        </p>
        <p className="text-xs text-muted">{quelle}</p>
        {fuelPrice.error && <p className="mt-1 text-xs text-warn">{fuelPrice.error}</p>}
      </section>

      <section className="rounded-xl border border-line bg-surface px-4 py-3">
        <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
          <Home className="h-3.5 w-3.5" />
          Meine Zuhause-Adresse
        </span>
        <div className="mt-2">
          <RouteField
            label="Adresse"
            value={home}
            onChange={setHome}
            placeholder="z. B. Bahnhofstraße 5 Traunstein"
          />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-xs text-muted">
            {me?.home ? "Steht beim Anlegen einer Fahrt als Schnellwahl bereit." : "Noch keine Adresse gespeichert."}
          </p>
          <div className="flex shrink-0 gap-2">
            {home && (
              <Button
                variant="secondary"
                disabled={homeBusy}
                onClick={async () => {
                  setHomeBusy(true);
                  await onSaveHome(null);
                  setHome(null);
                  setHomeBusy(false);
                }}
              >
                entfernen
              </Button>
            )}
            <Button
              disabled={homeBusy || !home}
              onClick={async () => {
                if (!home) return;
                setHomeBusy(true);
                await onSaveHome(home);
                setHomeBusy(false);
              }}
            >
              {homeBusy ? "…" : "speichern"}
            </Button>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface px-4 py-3">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">Benachrichtigungen</span>
        <div className="mt-2">
          <PushKarte beschreibung="Nachrichten aufs Handy, auch wenn die App geschlossen ist." />
        </div>
      </section>
    </div>
  );
}

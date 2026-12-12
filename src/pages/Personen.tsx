import { Users } from "lucide-react";
import type { Matrix, MeUser, Person, Trip } from "../lib/calc.ts";
import { eur, kmLabel } from "../lib/format.ts";

/**
 * Wer ist in der Fahrgemeinschaft und wie steht er da.
 *
 * Alle Zahlen kommen aus dem Zustand, den der Server ohnehin liefert
 * (`trips` und `matrix`) — keine zweite Rechnung, kein eigener Endpunkt.
 */
export function PersonenPage({
  persons,
  trips,
  matrix,
  me,
}: {
  persons: Person[];
  trips: Trip[];
  matrix: Matrix;
  me: MeUser | null;
}) {
  const zeilen = persons
    .map((person) => {
      const alsFahrer = trips.filter((trip) => trip.driverId === person.id);
      const alsMitfahrer = trips.filter((trip) => trip.passengers.some((p) => p.id === person.id));
      const km = alsFahrer.reduce((sum, trip) => sum + trip.km, 0);
      const eingenommen = matrix.rowTotals[String(person.id)] ?? 0;
      const offen = matrix.colTotals[String(person.id)] ?? 0;
      return { person, alsFahrer: alsFahrer.length, alsMitfahrer: alsMitfahrer.length, km, eingenommen, offen };
    })
    .sort((a, b) => b.alsFahrer + b.alsMitfahrer - (a.alsFahrer + a.alsMitfahrer));

  if (zeilen.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-surface px-4 py-8 text-center">
        <Users className="mx-auto h-6 w-6 text-muted" />
        <p className="mt-3 text-sm text-muted">Noch niemand in der Fahrgemeinschaft.</p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {zeilen.map((zeile) => {
        const ich = me?.personId === zeile.person.id;
        const ruhig = zeile.alsFahrer === 0 && zeile.alsMitfahrer === 0;
        return (
          <li
            key={zeile.person.id}
            className="rounded-xl border border-line bg-surface px-4 py-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-sm font-medium text-ink">
                {zeile.person.name}
                {ich && <span className="ml-1.5 text-xs font-normal text-muted">du</span>}
              </span>
              <span className={"shrink-0 text-sm tabular-nums " + (zeile.offen > 0 ? "text-warn" : "text-muted")}>
                {zeile.offen > 0 ? `${eur(zeile.offen)} offen` : "ausgeglichen"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted">
              {ruhig
                ? "noch keine Fahrt"
                : `${zeile.alsFahrer}× gefahren · ${zeile.alsMitfahrer}× mitgefahren${
                    zeile.km > 0 ? ` · ${kmLabel(zeile.km)}` : ""
                  }`}
            </p>
            {zeile.eingenommen > 0 && (
              <p className="mt-0.5 text-xs text-muted">
                bekommt noch {eur(zeile.eingenommen)} von den Mitfahrern
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

import type { CogoOp, SurveyPoint } from "@survey/cogo";
import { FieldRow } from "@survey/ui";

export interface CogoFormState {
  from: SurveyPoint;
  to: SurveyPoint;
  bearing: number;
  distance: number;
  deflection: number;
  legs: string;
  controls: string;
  observations: string;
}

export const DEFAULT_FORM: CogoFormState = {
  from: { easting: 500000, northing: 1200000 },
  to: { easting: 500100, northing: 1200000 },
  bearing: 90,
  distance: 100,
  deflection: 45,
  legs: "90,100\n0,100\n270,100\n180,100",
  controls: "A,500000,1200000\nB,500200,1200000",
  observations: "A,225,141.4214\nB,135,141.4214\nC,0,73.2051",
};

interface CogoOperationFormsProps {
  op: CogoOp;
  form: CogoFormState;
  onChange: (patch: Partial<CogoFormState>) => void;
}

export function CogoOperationForms({ op, form, onChange }: CogoOperationFormsProps) {
  if (op === "traverse") {
    return (
      <FieldRow label="Legs (bearing,distance per line)">
        <textarea
          className="min-h-24 w-full rounded border px-2 py-1 font-mono text-xs"
          value={form.legs}
          onChange={(e) => onChange({ legs: e.target.value })}
          data-testid="cogo-legs"
        />
      </FieldRow>
    );
  }

  if (op === "resection") {
    return (
      <>
        <FieldRow label="Controls (id,e,n)">
          <textarea
            className="min-h-20 w-full rounded border px-2 py-1 font-mono text-xs"
            value={form.controls}
            onChange={(e) => onChange({ controls: e.target.value })}
          />
        </FieldRow>
        <FieldRow label="Observations (controlId,bearing,dist)">
          <textarea
            className="min-h-20 w-full rounded border px-2 py-1 font-mono text-xs"
            value={form.observations}
            onChange={(e) => onChange({ observations: e.target.value })}
          />
        </FieldRow>
      </>
    );
  }

  return (
    <>
      <PointFields
        label="From (E, N)"
        point={form.from}
        onChange={(from) => onChange({ from })}
      />
      {(op === "inverse" || op === "bearing" || op === "azimuth") && (
        <PointFields
          label="To (E, N)"
          point={form.to}
          onChange={(to) => onChange({ to })}
        />
      )}
      {op !== "inverse" && op !== "bearing" && op !== "azimuth" && op !== "chainage" && (
        <>
          <FieldRow label="Bearing (°)">
            <input
              type="number"
              className="w-full rounded border px-2 py-1"
              value={form.bearing}
              onChange={(e) => onChange({ bearing: Number(e.target.value) })}
            />
          </FieldRow>
          <FieldRow label="Distance (m)">
            <input
              type="number"
              className="w-full rounded border px-2 py-1"
              value={form.distance}
              onChange={(e) => onChange({ distance: Number(e.target.value) })}
            />
          </FieldRow>
        </>
      )}
      {op === "deflection" && (
        <FieldRow label="Deflection (°)">
          <input
            type="number"
            className="w-full rounded border px-2 py-1"
            value={form.deflection}
            onChange={(e) => onChange({ deflection: Number(e.target.value) })}
          />
        </FieldRow>
      )}
    </>
  );
}

function PointFields({
  label,
  point,
  onChange,
}: {
  label: string;
  point: SurveyPoint;
  onChange: (p: SurveyPoint) => void;
}) {
  return (
    <FieldRow label={label}>
      <div className="flex gap-2">
        <input
          type="number"
          className="w-full rounded border px-2 py-1"
          value={point.easting}
          onChange={(e) => onChange({ ...point, easting: Number(e.target.value) })}
          placeholder="E"
        />
        <input
          type="number"
          className="w-full rounded border px-2 py-1"
          value={point.northing}
          onChange={(e) => onChange({ ...point, northing: Number(e.target.value) })}
          placeholder="N"
        />
      </div>
    </FieldRow>
  );
}

export function buildCogoInput(
  op: CogoOp,
  form: CogoFormState,
): Record<string, unknown> {
  if (op === "traverse") {
    const legs = parseLegs(form.legs);
    return {
      points: [{ id: "P1", ...form.from }],
      legs,
      adjust: true,
    };
  }
  if (op === "resection") {
    return {
      controls: parseControls(form.controls),
      observations: parseObservations(form.observations),
    };
  }
  if (op === "inverse" || op === "bearing" || op === "azimuth") {
    return { from: form.from, to: form.to };
  }
  if (op === "deflection") {
    return {
      from: form.from,
      bearing: form.bearing,
      deflection: form.deflection,
      distance: form.distance,
    };
  }
  if (op === "chainage") {
    return { start: form.from, end: form.to };
  }
  return { from: form.from, bearing: form.bearing, distance: form.distance };
}

function parseLegs(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [b, d] = line.split(",").map((x) => Number(x.trim()));
      return { bearing: b, distance: d };
    });
}

function parseControls(text: string): SurveyPoint[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [id, e, n] = line.split(",").map((x) => x.trim());
      return { id, easting: Number(e), northing: Number(n) };
    });
}

function parseObservations(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [fromControlId, bearing, distance] = line.split(",").map((x) => x.trim());
      return {
        fromControlId,
        bearing: Number(bearing),
        distance: Number(distance),
      };
    });
}

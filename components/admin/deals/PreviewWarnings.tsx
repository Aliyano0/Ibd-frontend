"use client";

/** Warnings and overlaps from a deal preview, in the same amber/blue boxes the sale preview uses. */
export function PreviewNotes({
  warnings,
  overlaps,
  overlapHint,
}: {
  warnings: string[];
  overlaps: Array<{ id: string; name: string }>;
  overlapHint: string;
}) {
  return (
    <>
      {warnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <ul className="space-y-0.5">
            {warnings.map((w) => (
              <li key={w} className="font-body text-xs text-amber-900">
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}
      {overlaps.length > 0 && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
          <p className="font-body text-sm font-bold text-blue-900">Other live deals overlap</p>
          <p className="mt-0.5 font-body text-xs text-blue-900">{overlapHint}</p>
          <ul className="mt-1 space-y-0.5">
            {overlaps.map((o) => (
              <li key={o.id} className="font-body text-xs text-blue-900">
                {o.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

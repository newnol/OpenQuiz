import { ReactNode } from "react";

import { Card } from "@/components/card";

export function StatsCard({ label, value, helper }: { label: string; value: ReactNode; helper?: ReactNode }) {
  return (
    <Card>
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <div className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{value}</div>
      {helper ? <div className="mt-2 text-sm text-slate-500">{helper}</div> : null}
    </Card>
  );
}

"use client";
import type { FieldDef } from "@/lib/form-config";

type Props = {
  field: FieldDef;
  value: string | boolean;
  onChange: (name: string, value: string | boolean) => void;
};

const base =
  "w-full rounded-xl bg-slate-50 px-4 py-3 text-base text-slate-900 ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-indigo-500";

export default function FieldInput({ field, value, onChange }: Props) {
  const id = `f-${field.name}`;

  if (field.type === "bool") {
    const on = value === true;
    return (
      <button type="button" role="switch" aria-checked={on}
        onClick={() => onChange(field.name, !on)}
        className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-sm font-bold ring-1 transition-colors ${
          on ? "bg-emerald-50 text-emerald-700 ring-emerald-300" : "bg-slate-50 text-slate-500 ring-slate-200"
        }`}>
        <span>{field.label}</span>
        <span className="text-lg">{on ? "✓" : "○"}</span>
      </button>
    );
  }

  const str = String(value ?? "");
  let control;

  if (field.type === "select") {
    // Une valeur ancienne absente de la liste reste sélectionnable.
    const options = str && !field.options?.includes(str) ? [str, ...(field.options ?? [])] : field.options ?? [];
    control = (
      <select id={id} value={str} required={field.required} className={base}
        onChange={(e) => onChange(field.name, e.target.value)}>
        <option value="">—</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  } else if (field.type === "textarea") {
    control = (
      <textarea id={id} value={str} rows={3} placeholder={field.placeholder} className={`${base} resize-y`}
        onChange={(e) => onChange(field.name, e.target.value)} />
    );
  } else {
    control = (
      <div className="relative">
        <input id={id} type={field.type} value={str} required={field.required}
          placeholder={field.placeholder} inputMode={field.inputMode}
          step={field.type === "number" ? "any" : undefined}
          className={`${base} ${field.mono ? "font-mono" : ""} ${field.suffix ? "pr-10" : ""}`}
          onChange={(e) => onChange(field.name, e.target.value)} />
        {field.suffix && (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">{field.suffix}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`space-y-1 ${field.wide ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="ml-1 text-xs font-bold uppercase tracking-wide text-slate-500">
        {field.label}{field.required && <span className="text-red-500"> *</span>}
      </label>
      {control}
    </div>
  );
}

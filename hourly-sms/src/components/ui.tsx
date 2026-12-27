import { useState } from "react";
import { EventTime, Notes, eventAt, hhmm, isManual, pad } from "../lib/format";
import { Contact, LogItem } from "../lib/storage";

export function Card({
  title,
  children,
  right,
}: {
  title: string;
  children: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {right}
      </div>
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

export const Input = (
  p: React.InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }
) => {
  const { mono, className, ...rest } = p;
  return (
    <input
      {...rest}
      className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 ${
        mono ? "font-mono" : ""
      } ${className || ""}`}
    />
  );
};

/** small number box with its unit */
export function Num({ label, unit, value, onChange }: {
  label?: string; unit?: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <label className="block min-w-0">
      {label && <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>}
      <span className="flex items-center gap-1.5">
        <Input inputMode="decimal" className="!w-24 min-w-0 text-center font-semibold"
          value={value} onChange={(e) => onChange(e.target.value)} />
        {unit && <span className="text-xs text-slate-500">{unit}</span>}
      </span>
    </label>
  );
}

export function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${
        on
          ? "border-indigo-600 bg-indigo-600 text-white"
          : "border-slate-300 bg-white text-slate-600"
      }`}
    >
      {on ? "● " : "○ "}
      {children}
    </button>
  );
}

export function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className="flex items-center gap-2 text-sm font-medium"
    >
      <span
        className={`relative h-5 w-9 rounded-full transition ${
          on ? "bg-indigo-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            on ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
      {label}
    </button>
  );
}

/** One report line with an optional "extra note" line under it */
export function Row({
  label,
  noteKey,
  notes,
  setNote,
  children,
}: {
  label: string;
  noteKey: string;
  notes: Notes;
  setNote: (key: string, patch: Partial<{ on: boolean; text: string }>) => void;
  children: React.ReactNode;
}) {
  const n = notes[noteKey] || { on: false, text: "" };
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <button
          type="button"
          onClick={() => setNote(noteKey, { on: !n.on })}
          className={`rounded-md px-2 py-0.5 text-xs font-medium ${
            n.on
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          {n.on ? "✕ remove note" : "＋ note"}
        </button>
      </div>
      {children}
      {n.on && (
        <Input
          autoFocus={!n.text}
          className="mt-2 border-amber-300 bg-amber-50"
          placeholder="Extra line under this row…"
          value={n.text}
          onChange={(e) => setNote(noteKey, { text: e.target.value })}
        />
      )}
    </div>
  );
}

/** Optional block (Outage reason / N.B) – hidden until switched on */
export function Optional({
  title,
  placeholder,
  on,
  text,
  onToggle,
  onText,
}: {
  title: string;
  placeholder: string;
  on: boolean;
  text: string;
  onToggle: (v: boolean) => void;
  onText: (v: string) => void;
}) {
  return (
    <div
      className={`rounded-xl border p-3 ${
        on ? "border-indigo-300 bg-indigo-50/50" : "border-dashed border-slate-300"
      }`}
    >
      <Switch on={on} onChange={onToggle} label={title} />
      {on && (
        <textarea
          rows={2}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[15px] outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder={placeholder}
          value={text}
          onChange={(e) => onText(e.target.value)}
        />
      )}
    </div>
  );
}

/** Saved numbers – stay saved for every hour */
export function ContactList({
  title,
  hint,
  items,
  onChange,
  multi,
}: {
  title: string;
  hint?: string;
  items: Contact[];
  onChange: (c: Contact[]) => void;
  /** true: one entry may hold several numbers (group) */
  multi?: boolean;
}) {
  const [name, setName] = useState("");
  const [num, setNum] = useState("");
  const [editId, setEditId] = useState("");

  const add = () => {
    const nums = num.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
    if (!nums.length) return;
    if (editId) {
      onChange(
        items.map((x) =>
          x.id === editId ? { ...x, name: name.trim(), number: nums.join(", ") } : x
        )
      );
      setEditId("");
      setName("");
      setNum("");
      return;
    }
    const entries = multi ? [nums.join(", ")] : nums;
    onChange([
      ...items,
      ...entries.map((number, i) => ({
        id: `${Date.now()}-${i}`,
        name: name.trim(),
        number,
        on: true,
      })),
    ]);
    setName("");
    setNum("");
  };

  // Contact Picker API: Android Chrome only
  const canPick = "contacts" in navigator && "ContactsManager" in window;
  const pick = async () => {
    try {
      const res: { name?: string[]; tel?: string[] }[] = await (
        navigator as any
      ).contacts.select(["name", "tel"], { multiple: true });
      const added = res.flatMap((r, i) =>
        r.tel?.[0]
          ? [{ id: `p${Date.now()}-${i}`, name: r.name?.[0] || "", number: r.tel[0], on: true }]
          : []
      );
      onChange([...items, ...added]);
    } catch {
      /* cancelled or blocked */
    }
  };

  return (
    <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-slate-500">
          {items.filter((i) => i.on).length}/{items.length} selected
        </span>
      </div>
      {hint && <p className="mb-2 text-xs text-slate-500">{hint}</p>}

      {items.length === 0 && (
        <p className="mb-2 text-xs italic text-slate-400">No saved numbers yet.</p>
      )}
      <ul className="mb-3 space-y-1.5">
        {items.map((c) => (
          <li
            key={c.id}
            className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-slate-200"
          >
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={c.on}
              onChange={() =>
                onChange(items.map((x) => (x.id === c.id ? { ...x, on: !x.on } : x)))
              }
            />
            <div className="min-w-0 flex-1 text-sm">
              <div className="truncate font-medium">{c.name || c.number}</div>
              {c.name && <div className="truncate text-xs text-slate-500">{c.number}</div>}
            </div>
            <button
              onClick={() => {
                setEditId(c.id);
                setName(c.name);
                setNum(c.number);
              }}
              className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium"
            >
              ✎ Edit
            </button>
            <button
              onClick={() => onChange(items.filter((x) => x.id !== c.id))}
              className="px-1 text-lg leading-none text-rose-500"
              aria-label="remove"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <Input
          placeholder="Name (optional)"
          className="!w-2/5"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          placeholder={multi ? "017…, 018…" : "Number"}
          inputMode="tel"
          value={num}
          onChange={(e) => setNum(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button
          onClick={add}
          className="rounded-lg bg-slate-800 px-3 text-sm font-medium text-white"
        >
          {editId ? "Save" : "Add"}
        </button>
      </div>
      {canPick ? (
        <button
          onClick={pick}
          className="mt-2 w-full rounded-lg border border-slate-300 bg-white py-2 text-sm font-medium"
        >
          📇 Add from phone contacts
        </button>
      ) : (
        <p className="mt-2 text-xs text-slate-400">
          Picking phone contacts works only in Chrome on Android.
        </p>
      )}
    </div>
  );
}

/** Only one SMS type is ON at a time */
export function OptionPicker({
  options,
  value,
  onChange,
}: {
  options: [string, string][];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="space-y-2">
      {options.map(([key, label]) => (
        <div
          key={key}
          className={`rounded-xl px-3 py-2.5 ${
            value === key
              ? "bg-indigo-50 ring-2 ring-indigo-500"
              : "bg-white ring-1 ring-slate-200"
          }`}
        >
          <Switch on={value === key} onChange={() => onChange(key)} label={label} />
        </div>
      ))}
    </div>
  );
}

const two = (from: number) => Array.from({ length: from }, (_, i) => pad(i));

/** 24-hour time, never AM/PM (the phone's own time box may show AM/PM) */
export function TimeSelect({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const [h = "00", m = "00"] = value.split(":");
  const cls =
    "rounded-lg border border-slate-300 bg-white px-2 py-2 font-mono disabled:bg-slate-100";
  return (
    <span className="inline-flex items-center gap-1">
      <select aria-label="Hour" className={cls} disabled={disabled} value={h}
        onChange={(e) => onChange(`${e.target.value}:${m}`)}>
        {two(24).map((x) => <option key={x}>{x}</option>)}
      </select>
      <b>:</b>
      <select aria-label="Minute" className={cls} disabled={disabled} value={m}
        onChange={(e) => onChange(`${h}:${e.target.value}`)}>
        {two(60).map((x) => <option key={x}>{x}</option>)}
      </select>
      <span className="ml-1 text-sm">hrs</span>
    </span>
  );
}

export function TimePick({
  value,
  now,
  onChange,
}: {
  value: EventTime;
  now: Date;
  onChange: (e: EventTime) => void;
}) {
  const manual = isManual(value, now);
  const fixed = (time: string) => ({ auto: false, time, setAt: Date.now() });
  return (
    <div className="flex flex-wrap items-center gap-3">
      <TimeSelect value={eventAt(value, now)} onChange={(t) => onChange(fixed(t))} />
      <Switch
        on={!manual}
        label="Current time"
        onChange={(auto) =>
          onChange(auto ? { auto: true, time: "", setAt: 0 } : fixed(hhmm(new Date())))
        }
      />
    </div>
  );
}

/** Preview of the selected SMS and its send buttons */
export function Message({
  text,
  actions,
  onCopy,
  note,
}: {
  text: string;
  actions: { label: string; cls: string; fn: () => void; disabled?: boolean }[];
  onCopy: () => void;
  note?: string;
}) {
  return (
    <Card title="👁 Preview">
      <div className="space-y-3">
        <pre className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-3 font-mono text-sm leading-relaxed ring-1 ring-slate-200">
          {text}
        </pre>
        {note && <p className="text-xs text-slate-500">{note}</p>}
        <div className="flex flex-wrap gap-2">
          {actions.map((a, i) => (
            <button
              key={i}
              disabled={a.disabled}
              onClick={a.fn}
              className={`${a.cls} rounded-lg px-4 py-2 text-sm font-medium text-white shadow-sm active:scale-95 disabled:opacity-40`}
            >
              {a.label}
            </button>
          ))}
          <button
            onClick={onCopy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium"
          >
            📋 Copy
          </button>
        </div>
      </div>
    </Card>
  );
}

/** Saved numbers stay locked; open with Edit only when something changes */
export function Saved(props: React.ComponentProps<typeof ContactList>) {
  const [open, setOpen] = useState(false);
  const picked = props.items.filter((i) => i.on);
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 text-sm">
          <div className="font-semibold">🔒 {props.title}</div>
          <div className="break-words text-slate-600">
            {picked.length ? picked.map((c) => c.name || c.number).join(", ") : "No number selected"}
          </div>
        </div>
        <button
          onClick={() => setOpen(!open)}
          className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
        >
          {open ? "Done" : "✎ Edit"}
        </button>
      </div>
      {open && (
        <div className="mt-3">
          <ContactList {...props} />
        </div>
      )}
    </div>
  );
}

export function Log({
  items,
  onClear,
}: {
  items: LogItem[];
  onClear: () => void;
}) {
  return (
    <Card title="🕘 Sent log">
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">Nothing sent yet.</p>
      ) : (
        <>
          <ul className="max-h-64 space-y-2 overflow-auto text-sm">
            {items.map((l, i) => (
              <li key={i} className="rounded-lg bg-slate-50 p-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <b className="text-slate-700">{l.channel}</b>
                  <span>{l.at}</span>
                </div>
                <pre className="mt-1 whitespace-pre-wrap font-sans text-xs">{l.text}</pre>
              </li>
            ))}
          </ul>
          <button onClick={onClear} className="mt-2 text-xs text-rose-600 underline">
            Clear log
          </button>
        </>
      )}
    </Card>
  );
}

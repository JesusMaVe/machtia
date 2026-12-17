import { useEffect, useRef, useState } from "react";
import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { CheckIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Habito, HabitoEditable, DiaSemana } from "../types";
import { horaHecho } from "../dias";
import { WeekStrip } from "./WeekStrip";

const MAX_HABITOS = 6;

interface HabitsCardProps {
  habitos: Habito[];
  semana: DiaSemana[];
  proximaLeccion: string | null;
  onMarcar: (id: string, hecho: boolean) => void;
  onGuardar: (habitos: HabitoEditable[]) => Promise<void>;
}

export function HabitsCard({ habitos, semana, proximaLeccion, onMarcar, onGuardar }: HabitsCardProps) {
  const [editando, setEditando] = useState(false);
  const editarRef = useRef<HTMLButtonElement>(null);
  const cerroEditor = useRef(false);
  const cerrarEditor = () => {
    cerroEditor.current = true;
    setEditando(false);
  };

  // The Edit button unmounts while editing; give focus back to it when the editor closes
  useEffect(() => {
    if (!editando && cerroEditor.current) {
      cerroEditor.current = false;
      editarRef.current?.focus();
    }
  }, [editando]);
  const hechos = habitos.filter((h) => h.hecho).length;

  return (
    <section aria-labelledby="habits-title" className="flex flex-col gap-3.5 rounded-[28px] bg-shell-surface p-6">
      <div className="flex items-baseline justify-between">
        <h2 id="habits-title" className="font-display text-2xl leading-7.5 font-semibold text-shell-ink">
          Today's habits
        </h2>
        {!editando && (
          <p className="font-display text-base leading-5 font-semibold text-shell-muted">
            {hechos} of {habitos.length} ·{" "}
            <Button
              ref={editarRef}
              onClick={() => setEditando(true)}
              aria-label="Edit habits"
              className="cursor-pointer text-shell-ink underline underline-offset-2"
            >
              Edit
            </Button>
          </p>
        )}
      </div>

      {editando ? (
        <HabitsEditor
          habitos={habitos}
          onCancel={cerrarEditor}
          onSave={async (lista) => {
            await onGuardar(lista);
            cerrarEditor();
          }}
        />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {habitos.map((habito) => (
            <li key={habito.id}>
              <HabitRow habito={habito} proximaLeccion={proximaLeccion} onMarcar={onMarcar} />
            </li>
          ))}
        </ul>
      )}

      <WeekStrip semana={semana} />
    </section>
  );
}

function HabitRow({
  habito,
  proximaLeccion,
  onMarcar,
}: {
  habito: Habito;
  proximaLeccion: string | null;
  onMarcar: (id: string, hecho: boolean) => void;
}) {
  const hora = horaHecho(habito.hechoA);
  const detalle = habito.hecho
    ? hora
      ? `Done at ${hora}`
      : "Done"
    : habito.tipo === "lecciones" && proximaLeccion
      ? `Up next: ${proximaLeccion}`
      : habito.detalle;

  return (
    <label
      className={cn(
        "flex items-center gap-3.5 rounded-2xl border-2 border-shell-ink px-4 py-3.5",
        habito.hecho ? "bg-shell-ink" : "bg-shell-bg shadow-[0_4px_0_#166088]",
        habito.tipo === "manual" && "cursor-pointer"
      )}
    >
      <Checkbox
        checked={habito.hecho}
        readOnly={habito.tipo === "lecciones"}
        aria-label={habito.titulo}
        aria-describedby={`habit-${habito.id}-detail`}
        onCheckedChange={(checked) => onMarcar(habito.id, checked === true)}
        className={cn(
          "grid size-7.5 shrink-0 place-items-center rounded-full border-[3px] outline-offset-2 focus-visible:outline-2 focus-visible:outline-shell-accent",
          habito.hecho ? "border-shell-bg bg-shell-bg" : "border-shell-ink"
        )}
      >
        <CheckboxIndicator>
          <CheckIcon aria-hidden="true" className="size-4 text-shell-ink" strokeWidth={3} />
        </CheckboxIndicator>
      </Checkbox>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span
          className={cn(
            "font-display text-[17px] leading-5.5 font-semibold",
            habito.hecho ? "text-shell-bg line-through" : "text-shell-ink"
          )}
        >
          {habito.titulo}
        </span>
        <span
          id={`habit-${habito.id}-detail`}
          className={cn("font-body text-[13px] leading-4.5", habito.hecho ? "text-shell-surface" : "text-shell-muted")}
        >
          {detalle}
        </span>
      </span>
    </label>
  );
}

interface Borrador extends HabitoEditable {
  clave: string;
}

function HabitsEditor({
  habitos,
  onCancel,
  onSave,
}: {
  habitos: Habito[];
  onCancel: () => void;
  onSave: (habitos: HabitoEditable[]) => Promise<void>;
}) {
  const [borrador, setBorrador] = useState<Borrador[]>(() =>
    habitos.map(({ id, titulo, detalle, tipo, meta }) => ({ clave: id, id, titulo, detalle, tipo, meta }))
  );
  const [error, setError] = useState<string | null>(null);

  const cambiar = (clave: string, cambio: Partial<Borrador>) =>
    setBorrador((lista) => lista.map((h) => (h.clave === clave ? { ...h, ...cambio } : h)));

  const guardar = async () => {
    setError(null);
    try {
      await onSave(borrador.map(({ clave: _clave, ...h }) => h));
    } catch (e) {
      setError(mensajeDeError(e));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {borrador.map((h, i) => (
          <li key={h.clave} className="flex items-start gap-2 rounded-2xl border-2 border-shell-ink bg-shell-bg p-3">
            <div className="flex min-w-0 grow flex-col gap-2">
              <Field>
                <FieldLabel className="sr-only">Habit {i + 1} name</FieldLabel>
                <Input
                  value={h.titulo}
                  maxLength={60}
                  required
                  placeholder="Habit name"
                  // First field on open, and each newly added habit (new rows have no id yet)
                  autoFocus={i === 0 || !h.id}
                  onValueChange={(titulo) => cambiar(h.clave, { titulo })}
                  className={inputClass}
                />
              </Field>
              <Field>
                <FieldLabel className="sr-only">Habit {i + 1} detail</FieldLabel>
                <Input
                  value={h.detalle}
                  maxLength={80}
                  placeholder="Detail (optional)"
                  onValueChange={(detalle) => cambiar(h.clave, { detalle })}
                  className={cn(inputClass, "text-[13px] font-normal")}
                />
              </Field>
              {h.tipo === "lecciones" && (
                <p className="font-body text-xs text-shell-muted">Checks itself when you finish a lesson.</p>
              )}
            </div>
            <Button
              aria-label={`Remove habit ${i + 1}`}
              disabled={borrador.length === 1}
              onClick={() => setBorrador((lista) => lista.filter((x) => x.clave !== h.clave))}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-shell-ink hover:bg-shell-surface data-disabled:cursor-not-allowed data-disabled:opacity-40"
            >
              <Trash2Icon aria-hidden="true" className="size-4" />
            </Button>
          </li>
        ))}
      </ul>

      {borrador.length < MAX_HABITOS && (
        <Button
          onClick={() =>
            setBorrador((lista) => [
              ...lista,
              { clave: crypto.randomUUID(), titulo: "", detalle: "", tipo: "manual", meta: 0 },
            ])
          }
          className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-shell-ink py-3 font-display font-semibold text-shell-ink hover:bg-shell-bg"
        >
          <PlusIcon aria-hidden="true" className="size-4" />
          Add habit
        </Button>
      )}

      {error && (
        <p role="alert" className="font-body text-sm text-shell-error">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          onClick={onCancel}
          className="cursor-pointer rounded-full px-4 py-2 font-display font-semibold text-shell-ink hover:bg-shell-bg"
        >
          Cancel
        </Button>
        <Button
          onClick={guardar}
          className="cursor-pointer rounded-full bg-shell-ink px-5 py-2 font-display font-semibold text-shell-bg data-pending:opacity-70"
        >
          Save habits
        </Button>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border-2 border-shell-surface bg-white/60 px-3 py-1.5 font-display font-semibold text-shell-ink outline-none focus:border-shell-accent";

export function mensajeDeError(e: unknown) {
  const data = (e as { data?: { error?: string } })?.data;
  return data?.error ?? "Something went wrong. Please try again.";
}

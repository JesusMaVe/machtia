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
    <section aria-labelledby="habits-title" className="flex flex-col gap-4 rounded-3xl bg-shell-fill p-5 shadow-card ring-1 ring-shell-hairline sm:p-6">
      <div className="flex items-baseline justify-between">
        <h2 id="habits-title" className="text-[22px] leading-7 font-bold text-shell-ink">
          Today's habits
        </h2>
        {!editando && (
          <p className="text-[15px] leading-5 text-shell-muted tabular-nums">
            {hechos} of {habitos.length} ·{" "}
            <Button
              ref={editarRef}
              onClick={() => setEditando(true)}
              aria-label="Edit habits"
              className="-mx-1.5 -my-1 cursor-pointer rounded-md px-1.5 py-1 font-semibold text-shell-accent outline-offset-2 transition-opacity duration-150 hover:opacity-70 focus-visible:outline-2 focus-visible:outline-shell-accent motion-safe:active:opacity-50"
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
        <ul className="swap-in -mx-2 flex flex-col">
          {habitos.map((habito) => (
            <li key={habito.id} className="border-shell-hairline [&+&]:border-t">
              <HabitRow habito={habito} proximaLeccion={proximaLeccion} onMarcar={onMarcar} />
            </li>
          ))}
        </ul>
      )}

      <WeekStrip semana={semana} hoyListo={hechos === habitos.length} />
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
        "-mx-px flex items-center gap-3.5 rounded-2xl px-2 py-3 select-none",
        habito.tipo === "manual" &&
          "cursor-pointer transition-[background-color,scale,translate] duration-150 ease-out hover:bg-shell-bg/60 active:bg-shell-bg motion-safe:active:scale-[0.985] motion-safe:active:duration-75"
      )}
    >
      <Checkbox
        checked={habito.hecho}
        readOnly={habito.tipo === "lecciones"}
        aria-label={habito.titulo}
        aria-describedby={`habit-${habito.id}-detail`}
        onCheckedChange={(checked) => onMarcar(habito.id, checked === true)}
        className={cn(
          "grid size-7 shrink-0 place-items-center rounded-full border-2 outline-offset-2 transition-[background-color,border-color] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-shell-accent",
          habito.hecho ? "border-shell-accent bg-shell-accent" : "border-shell-muted/45",
          habito.tipo === "lecciones" && !habito.hecho && "border-dashed"
        )}
      >
        <CheckboxIndicator className="grid place-items-center transition-[opacity,scale,translate] duration-300 ease-spring-bounce data-starting-style:opacity-0 motion-safe:data-starting-style:scale-50 data-ending-style:opacity-0 data-ending-style:duration-100 data-ending-style:ease-out">
          <CheckIcon aria-hidden="true" className="size-4 text-white" strokeWidth={3} />
        </CheckboxIndicator>
      </Checkbox>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span
          className={cn(
            "text-[17px] leading-5.5 font-medium transition-colors duration-200",
            habito.hecho ? "text-shell-muted" : "text-shell-ink"
          )}
        >
          {habito.titulo}
        </span>
        <span
          id={`habit-${habito.id}-detail`}
          className="text-[13px] leading-4.5 text-shell-muted"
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
    <div className="swap-in flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {borrador.map((h, i) => (
          <li key={h.clave} className="flex items-start gap-2 rounded-2xl bg-shell-bg/70 p-3 ring-1 ring-shell-hairline">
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
                <p className="text-xs text-shell-muted">Checks itself when you finish a lesson.</p>
              )}
            </div>
            <Button
              aria-label={`Remove habit ${i + 1}`}
              disabled={borrador.length === 1}
              onClick={() => setBorrador((lista) => lista.filter((x) => x.clave !== h.clave))}
              className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-shell-muted transition-[background-color,color,scale,translate] duration-150 ease-out hover:bg-shell-surface/60 hover:text-shell-error motion-safe:active:scale-[0.94] data-disabled:cursor-not-allowed data-disabled:opacity-40 data-disabled:hover:bg-transparent data-disabled:hover:text-shell-muted"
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
          className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 font-semibold text-shell-accent ring-1 ring-shell-hairline transition-[background-color,scale,translate] duration-150 ease-out hover:bg-shell-bg/70 motion-safe:active:scale-[0.98]"
        >
          <PlusIcon aria-hidden="true" className="size-4" />
          Add habit
        </Button>
      )}

      {error && (
        <p role="alert" className="text-sm text-shell-error">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <Button
          onClick={onCancel}
          className="cursor-pointer rounded-full px-4 py-2 font-semibold text-shell-ink transition-[background-color,scale,translate] duration-150 ease-out hover:bg-shell-bg motion-safe:active:scale-[0.97]"
        >
          Cancel
        </Button>
        <Button
          onClick={guardar}
          className="cursor-pointer rounded-full bg-shell-ink px-5 py-2 font-semibold text-white shadow-card transition-[scale,translate,opacity] duration-150 ease-out motion-safe:active:scale-[0.97] data-pending:opacity-70 data-pending:active:scale-100"
        >
          Save habits
        </Button>
      </div>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg bg-white px-3 py-1.5 font-medium text-shell-ink ring-1 ring-shell-hairline outline-none transition-shadow duration-150 focus:ring-2 focus:ring-shell-accent";

export function mensajeDeError(e: unknown) {
  const data = (e as { data?: { error?: string } })?.data;
  return data?.error ?? "Something went wrong. Please try again.";
}

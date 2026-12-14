"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { resetUserPasswordAction, setUserActiveAction } from "@/actions/users";
import {
  addMemberAction,
  addSeatAction,
  assignSeatAction,
  createWorkspaceAction,
  deleteSeatAction,
  deleteWorkspaceAction,
  endWorkspaceAction,
  moveSeatAction,
  removeMemberAction,
  terminateSeatAction,
  updateMemberAction,
  updateSeatAction,
  updateWorkspaceAction,
} from "@/actions/workspaces";
import { SecretPanel, type Secret } from "@/components/portal/user-forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { useAction } from "@/components/ui/use-action";
import type { ActionResult } from "@/lib/errors";
import {
  CONTRACT_LABEL,
  CONTRACT_TYPES,
  suggestSeatCode,
  type ContractTypeName,
} from "@/lib/validators/workspaces";
import type { BenchPerson, ClientNode, MemberNode, SeatNode } from "@/server/workspaces";

type Person = { id: string; name: string };
type Login = Omit<Secret, "contract">;

/** What the admin is doing right now. One dialog is open at a time. */
export type Target =
  | { kind: "add-client" }
  | { kind: "edit-client"; client: ClientNode }
  | { kind: "end-client"; client: ClientNode }
  | { kind: "delete-client"; client: ClientNode }
  | { kind: "add-member"; client: ClientNode }
  | { kind: "edit-member"; member: MemberNode }
  | { kind: "remove-member"; member: MemberNode }
  | { kind: "add-seat"; client: ClientNode; person?: Person }
  | { kind: "edit-seat"; seat: SeatNode }
  | { kind: "fill-seat"; seat: SeatNode }
  | { kind: "move-seat"; seat: SeatNode; client: ClientNode }
  | { kind: "vacate-seat"; seat: SeatNode; client: ClientNode }
  | { kind: "terminate-seat"; seat: SeatNode }
  | { kind: "delete-seat"; seat: SeatNode }
  | { kind: "reset-password"; user: Person }
  | { kind: "terminate-user"; user: Person };

type Shared = { onClose: () => void; showLogin: (secret: Secret) => void };

/* ── Small form parts ─────────────────────────────────────────────────────── */

function FormDialog({
  title,
  description,
  submitLabel,
  pending,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  description?: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: () => unknown;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()} title={title} description={description}>
      <form
        className="space-y-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void onSubmit();
        }}
      >
        {children}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" variant="brand" loading={pending}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function Confirm({
  title,
  text,
  label,
  onClose,
  run,
}: {
  title: string;
  text: string;
  label: string;
  onClose: () => void;
  run: () => Promise<ActionResult<unknown>>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()} size="sm" title={title}>
      <p className="text-sm leading-relaxed text-muted">{text}</p>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="danger"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            const result = await run();
            setBusy(false);
            if (result.ok) onClose();
          }}
        >
          {label}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function ContractField({
  value,
  onChange,
}: {
  value: ContractTypeName;
  onChange: (v: ContractTypeName) => void;
}) {
  return (
    <Field label="Contract type">
      <Select value={value} onChange={(e) => onChange(e.target.value as ContractTypeName)}>
        {CONTRACT_TYPES.map((c) => (
          <option key={c} value={c}>
            {CONTRACT_LABEL[c]}
          </option>
        ))}
      </Select>
    </Field>
  );
}

/** Plain form state with one setter per text field. */
function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const bind = (key: keyof T & string) => ({
    value: values[key],
    onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value })),
  });
  return { values, bind };
}

/* ── Clients ──────────────────────────────────────────────────────────────── */

function AddClient({ onClose, showLogin }: Shared) {
  const { values, bind } = useFields({ clientName: "", projectName: "", contactName: "", contactEmail: "" });
  const [contractType, setContract] = useState<ContractTypeName>("FULL_TIME");
  const { run, pending, fieldErrors } = useAction(createWorkspaceAction, {
    onSuccess: (login: Login) => showLogin({ ...login, contract: CONTRACT_LABEL[contractType] }),
  });
  return (
    <FormDialog
      title="Add client"
      description="Creates their own base and the first login for it."
      submitLabel="Create client and login"
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ ...values, contractType })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client name" required error={fieldErrors.clientName}>
          <Input required autoFocus {...bind("clientName")} />
        </Field>
        <Field label="Project name" required error={fieldErrors.projectName}>
          <Input required {...bind("projectName")} />
        </Field>
        <Field label="Contact person" required error={fieldErrors.contactName}>
          <Input required autoComplete="off" {...bind("contactName")} />
        </Field>
        <Field label="Login email" required error={fieldErrors.contactEmail}>
          <Input required type="email" autoComplete="off" {...bind("contactEmail")} />
        </Field>
      </div>
      <ContractField value={contractType} onChange={setContract} />
    </FormDialog>
  );
}

function EditClient({ client, onClose }: Shared & { client: ClientNode }) {
  const { values, bind } = useFields({ clientName: client.clientName, projectName: client.projectName });
  const [contractType, setContract] = useState(client.contractType);
  const { run, pending, fieldErrors } = useAction(updateWorkspaceAction, {
    success: "Client updated.",
    onSuccess: onClose,
  });
  return (
    <FormDialog
      title={`Edit ${client.clientName}`}
      submitLabel="Save changes"
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ id: client.id, ...values, contractType })}
    >
      <Field label="Client name" required error={fieldErrors.clientName}>
        <Input required {...bind("clientName")} />
      </Field>
      <Field label="Project name" required error={fieldErrors.projectName}>
        <Input required {...bind("projectName")} />
      </Field>
      <ContractField value={contractType} onChange={setContract} />
    </FormDialog>
  );
}

/* ── Client logins ────────────────────────────────────────────────────────── */

function MemberForm({
  client,
  member,
  onClose,
  showLogin,
}: Shared & { client?: ClientNode; member?: MemberNode }) {
  const { values, bind } = useFields({
    name: member?.name ?? "",
    email: member?.email ?? "",
    title: member?.title ?? "",
  });
  const add = useAction(addMemberAction, {
    onSuccess: (login: Login) =>
      showLogin({ ...login, contract: client ? CONTRACT_LABEL[client.contractType] : undefined }),
  });
  const save = useAction(updateMemberAction, { success: "Login updated.", onSuccess: onClose });
  const { pending, fieldErrors } = member ? save : add;
  return (
    <FormDialog
      title={member ? `Edit ${member.name}` : `Add a login for ${client?.clientName}`}
      description={member ? undefined : "For example the client's manager. They see this base only."}
      submitLabel={member ? "Save changes" : "Create login"}
      pending={pending}
      onClose={onClose}
      onSubmit={() =>
        member
          ? save.run({ id: member.id, ...values })
          : client && add.run({ workspaceId: client.id, ...values })
      }
    >
      <Field label="Full name" required error={fieldErrors.name}>
        <Input required autoComplete="off" {...bind("name")} />
      </Field>
      <Field label="Login email" required error={fieldErrors.email}>
        <Input required type="email" autoComplete="off" {...bind("email")} />
      </Field>
      <Field label="Position" hint="For example Owner or Manager." error={fieldErrors.title}>
        <Input {...bind("title")} />
      </Field>
    </FormDialog>
  );
}

/* ── Seats ────────────────────────────────────────────────────────────────── */

type Mode = "new" | "existing" | "vacant";

function AddSeat({
  client,
  person,
  bench,
  onClose,
  showLogin,
}: Shared & { client: ClientNode; person?: Person; bench: BenchPerson[] }) {
  const [mode, setMode] = useState<Mode>(person ? "existing" : "new");
  const [contractType, setContract] = useState<ContractTypeName>("FULL_TIME");
  const { values, bind } = useFields({
    name: "",
    email: "",
    title: "",
    userId: person?.id ?? "",
    code: suggestSeatCode(
      client.clientName,
      client.seats.map((s) => s.code),
    ),
  });
  const { run, pending, fieldErrors } = useAction(addSeatAction, {
    success: (login) => (login ? "" : `Added to ${client.clientName}.`),
    onSuccess: (login) =>
      login ? showLogin({ ...login, contract: CONTRACT_LABEL[contractType] }) : onClose(),
  });
  return (
    <FormDialog
      title={`Add employee to ${client.clientName}`}
      submitLabel={mode === "new" ? "Create login and attach" : "Attach"}
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ workspaceId: client.id, person: mode, contractType, ...values })}
    >
      <Field label="Who">
        <Select value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="new">New employee (creates a login)</option>
          <option value="existing">Existing employee without a client</option>
          <option value="vacant">Nobody yet, keep the place open</option>
        </Select>
      </Field>
      {mode === "new" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required error={fieldErrors.name}>
            <Input required autoComplete="off" {...bind("name")} />
          </Field>
          <Field label="Login email" required error={fieldErrors.email}>
            <Input required type="email" autoComplete="off" {...bind("email")} />
          </Field>
        </div>
      ) : null}
      {mode === "existing" ? (
        <Field
          label="Employee"
          required
          error={fieldErrors.userId}
          hint={bench.length ? undefined : "Everyone already has a client."}
        >
          <Select required {...bind("userId")}>
            <option value="">Choose…</option>
            {bench.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code name" required hint="The only name the client sees." error={fieldErrors.code}>
          <Input required {...bind("code")} />
        </Field>
        <Field label="Role" hint="For example Web developer." error={fieldErrors.title}>
          <Input {...bind("title")} />
        </Field>
      </div>
      <ContractField value={contractType} onChange={setContract} />
    </FormDialog>
  );
}

function EditSeat({ seat, onClose }: Shared & { seat: SeatNode }) {
  const { values, bind } = useFields({ code: seat.code, title: seat.title ?? "" });
  const [contractType, setContract] = useState(seat.contractType);
  const { run, pending, fieldErrors } = useAction(updateSeatAction, {
    success: "Employee code updated.",
    onSuccess: onClose,
  });
  return (
    <FormDialog
      title={`Update ${seat.code}`}
      submitLabel="Save changes"
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ id: seat.id, ...values, contractType })}
    >
      <Field label="Code name" required hint="The only name the client sees." error={fieldErrors.code}>
        <Input required {...bind("code")} />
      </Field>
      <Field label="Role" error={fieldErrors.title}>
        <Input {...bind("title")} />
      </Field>
      <ContractField value={contractType} onChange={setContract} />
    </FormDialog>
  );
}

function FillSeat({ seat, bench, onClose }: Shared & { seat: SeatNode; bench: BenchPerson[] }) {
  const { values, bind } = useFields({ userId: "" });
  const { run, pending, fieldErrors } = useAction(assignSeatAction, {
    success: `${seat.code} is now assigned.`,
    onSuccess: onClose,
  });
  return (
    <FormDialog
      title={seat.user ? `Replace ${seat.user.name}` : `Assign ${seat.code}`}
      description={`The code name ${seat.code}, its tasks and its reports carry on from where they are.`}
      submitLabel={seat.user ? "Replace" : "Assign"}
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ id: seat.id, ...values })}
    >
      <Field
        label="Employee"
        required
        error={fieldErrors.userId}
        hint={
          bench.length
            ? "People who are not with a client yet."
            : "Nobody is free. Add one under Employees first."
        }
      >
        <Select required {...bind("userId")}>
          <option value="">Choose…</option>
          {bench.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
      </Field>
    </FormDialog>
  );
}

function MoveSeat({
  seat,
  client,
  clients,
  onClose,
}: Shared & { seat: SeatNode; client: ClientNode; clients: ClientNode[] }) {
  const others = clients.filter((c) => c.id !== client.id);
  const codeFor = (c: ClientNode | undefined) =>
    c
      ? suggestSeatCode(
          c.clientName,
          c.seats.map((s) => s.code),
        )
      : "";
  const [workspaceId, setWorkspace] = useState(others[0]?.id ?? "");
  const [toSeatId, setSeat] = useState("");
  const [code, setCode] = useState(codeFor(others[0]));
  const target = others.find((c) => c.id === workspaceId);
  const { run, pending, fieldErrors } = useAction(moveSeatAction, {
    success: `${seat.user?.name} moved to ${target?.clientName}.`,
    onSuccess: onClose,
  });
  return (
    <FormDialog
      title={`Shift ${seat.user?.name} to another client`}
      description={`${seat.code} stays open at ${client.clientName} for a replacement.`}
      submitLabel="Shift"
      pending={pending}
      onClose={onClose}
      onSubmit={() => run({ fromSeatId: seat.id, workspaceId, toSeatId, code })}
    >
      <Field label="New client" required hint={others.length ? undefined : "Add another client first."}>
        <Select
          required
          value={workspaceId}
          onChange={(e) => {
            setWorkspace(e.target.value);
            setSeat("");
            setCode(codeFor(others.find((c) => c.id === e.target.value)));
          }}
        >
          {others.map((c) => (
            <option key={c.id} value={c.id}>
              {c.clientName}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Place">
        <Select value={toSeatId} onChange={(e) => setSeat(e.target.value)}>
          <option value="">New code name</option>
          {target?.seats
            .filter((s) => !s.user)
            .map((s) => (
              <option key={s.id} value={s.id}>
                Take over {s.code}
              </option>
            ))}
        </Select>
      </Field>
      {toSeatId ? null : (
        <Field label="Code name" required error={fieldErrors.code}>
          <Input required value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
      )}
    </FormDialog>
  );
}

/** There is no way back from this one, so the name has to be typed first. */
function DeleteClient({ client, onClose }: Shared & { client: ClientNode }) {
  const [typed, setTyped] = useState("");
  const { run, pending } = useAction(deleteWorkspaceAction, {
    success: "Client deleted.",
    onSuccess: onClose,
  });
  const matches = typed.trim().toLowerCase() === client.clientName.trim().toLowerCase();
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !pending && onClose()}
      size="sm"
      title={`Delete ${client.clientName}?`}
      description="Their logins, tasks, reports and messages are deleted for good. This cannot be undone. Employees keep their accounts."
    >
      <form
        className="space-y-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (matches) void run({ id: client.id });
        }}
      >
        <Field label={`Type ${client.clientName} to confirm`}>
          <Input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={pending} disabled={!matches}>
            Delete forever
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

/* ── The switchboard ──────────────────────────────────────────────────────── */

export function ClientDialogs({
  target,
  clients,
  bench,
  onClose,
}: {
  target: Target | null;
  clients: ClientNode[];
  bench: BenchPerson[];
  onClose: () => void;
}) {
  const [secret, setSecret] = useState<Secret | null>(null);
  const shared: Shared = {
    onClose,
    showLogin: (s) => {
      setSecret(s);
      onClose();
    },
  };
  const reset = useAction(resetUserPasswordAction, { onSuccess: setSecret });
  const active = useAction(setUserActiveAction, { success: "Account terminated." });
  const end = useAction(endWorkspaceAction, { success: "Client terminated." });
  const removeMember = useAction(removeMemberAction, { success: "Login removed." });
  const vacate = useAction(assignSeatAction, { success: "Removed from the client." });
  const terminate = useAction(terminateSeatAction, { success: "Account terminated." });
  const removeSeat = useAction(deleteSeatAction, { success: "Place deleted." });

  function body() {
    if (!target) return null;
    switch (target.kind) {
      case "add-client":
        return <AddClient {...shared} />;
      case "edit-client":
        return <EditClient {...shared} client={target.client} />;
      case "add-member":
        return <MemberForm {...shared} client={target.client} />;
      case "edit-member":
        return <MemberForm {...shared} member={target.member} />;
      case "add-seat":
        return <AddSeat {...shared} client={target.client} person={target.person} bench={bench} />;
      case "edit-seat":
        return <EditSeat {...shared} seat={target.seat} />;
      case "fill-seat":
        return <FillSeat {...shared} seat={target.seat} bench={bench} />;
      case "move-seat":
        return <MoveSeat {...shared} seat={target.seat} client={target.client} clients={clients} />;
      case "end-client":
        return (
          <Confirm
            title={`Terminate ${target.client.clientName}?`}
            text="All their logins are switched off at once and their team becomes free for other clients. Tasks, reports and messages are kept, and you can reactivate them later."
            label="Terminate client"
            onClose={onClose}
            run={() => end.run({ id: target.client.id, ended: true })}
          />
        );
      case "delete-client":
        return <DeleteClient {...shared} client={target.client} />;
      case "remove-member":
        return (
          <Confirm
            title={`Remove ${target.member.name}?`}
            text="Their login is deleted for good. Messages they sent stay in the base."
            label="Remove login"
            onClose={onClose}
            run={() => removeMember.run({ id: target.member.id })}
          />
        );
      case "vacate-seat":
        return (
          <Confirm
            title={`Remove ${target.seat.user?.name} from ${target.client.clientName}?`}
            text={`They lose access to this base but keep their GARVHEM login. ${target.seat.code} stays open for a replacement.`}
            label="Remove from client"
            onClose={onClose}
            run={() => vacate.run({ id: target.seat.id, userId: null })}
          />
        );
      case "terminate-seat":
        return (
          <Confirm
            title={`Terminate ${target.seat.user?.name}?`}
            text={`They are signed out at once and cannot log in. ${target.seat.code} stays open for a replacement.`}
            label="Terminate"
            onClose={onClose}
            run={() => terminate.run({ id: target.seat.id })}
          />
        );
      case "delete-seat":
        return (
          <Confirm
            title={`Delete ${target.seat.code}?`}
            text="The place is taken off this client. Reports and finished tasks stay in their history."
            label="Delete place"
            onClose={onClose}
            run={() => removeSeat.run({ id: target.seat.id })}
          />
        );
      case "reset-password":
        return (
          <Confirm
            title={`Update the password for ${target.user.name}?`}
            text="A new temporary password is generated and they are signed out everywhere."
            label="Generate new password"
            onClose={onClose}
            run={() => reset.run({ id: target.user.id })}
          />
        );
      case "terminate-user":
        return (
          <Confirm
            title={`Terminate ${target.user.name}?`}
            text="They are signed out at once and cannot log in. You can reactivate them under Employees."
            label="Terminate"
            onClose={onClose}
            run={() => active.run({ id: target.user.id, isActive: false })}
          />
        );
    }
  }

  return (
    <>
      {body()}
      <Dialog open={secret !== null} onOpenChange={(o) => !o && setSecret(null)} title="Login details">
        {secret ? <SecretPanel secret={secret} onDone={() => setSecret(null)} /> : null}
      </Dialog>
    </>
  );
}

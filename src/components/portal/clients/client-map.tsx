"use client";

import {
  ArrowLeftRight,
  Building2,
  CircleUserRound,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  UserMinus,
  UserPlus,
  UserX,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { endWorkspaceAction } from "@/actions/workspaces";
import { PageHeader } from "@/components/portal/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Avatar, EmptyState } from "@/components/ui/misc";
import { useAction } from "@/components/ui/use-action";
import { cn, plural } from "@/lib/utils";
import { CONTRACT_LABEL } from "@/lib/validators/workspaces";
import type { ClientMapData, ClientNode, MemberNode, SeatNode } from "@/server/workspaces";
import { ClientDialogs, type Target } from "./client-dialogs";

type Open = (target: Target) => void;

/** Every node on the map: a left click opens what you can do with it. */
function Node({
  label,
  children,
  menu,
  className,
}: {
  label: string;
  children: ReactNode;
  menu: ReactNode;
  className?: string;
}) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <button
          aria-label={label}
          className={cn(
            "flex w-full min-w-0 items-center gap-3 rounded-2xl text-left transition-[border-color,background-color,box-shadow]",
            className,
          )}
        >
          {children}
        </button>
      </MenuTrigger>
      <MenuContent align="start" className="w-60">
        {menu}
      </MenuContent>
    </Menu>
  );
}

/* ── One client and the lines to its people ───────────────────────────────── */

function MemberLine({ member, open }: { member: MemberNode; open: Open }) {
  return (
    <Node
      label={`${member.name}, client login`}
      className="-mx-2 w-[calc(100%+1rem)] rounded-xl px-2 py-1.5 hover:bg-white/8"
      menu={
        <>
          <MenuItem
            onSelect={() => open({ kind: "reset-password", user: { id: member.userId, name: member.name } })}
          >
            <KeyRound aria-hidden /> Update password
          </MenuItem>
          <MenuItem onSelect={() => open({ kind: "edit-member", member })}>
            <Pencil aria-hidden /> Edit name, email, position
          </MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger" onSelect={() => open({ kind: "remove-member", member })}>
            <UserX aria-hidden /> Remove login
          </MenuItem>
        </>
      }
    >
      <CircleUserRound className="size-4 shrink-0 text-white/50" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[13px] text-white/85">{member.name}</span>
      <span className="shrink-0 text-xs text-white/55">
        {member.hasLoggedIn ? (member.title ?? "Member") : "Not logged in yet"}
      </span>
    </Node>
  );
}

function ClientCard({ client, open }: { client: ClientNode; open: Open }) {
  const people = client.seats.filter((s) => s.user).length;
  return (
    <article className="dark rounded-3xl border border-white/10 bg-ink-900 p-3 text-white shadow-lift">
      <Node
        label={`${client.clientName}, client options`}
        className="p-2.5 hover:bg-white/8"
        menu={
          <>
            <MenuItem onSelect={() => open({ kind: "add-seat", client })}>
              <UserPlus aria-hidden /> Add employee
            </MenuItem>
            <MenuItem onSelect={() => open({ kind: "add-member", client })}>
              <Plus aria-hidden /> Add client login
            </MenuItem>
            {client.members[0] ? (
              <MenuItem
                onSelect={() => {
                  const m = client.members[0];
                  if (m) open({ kind: "reset-password", user: { id: m.userId, name: m.name } });
                }}
              >
                <KeyRound aria-hidden /> Update password
              </MenuItem>
            ) : null}
            <MenuItem onSelect={() => open({ kind: "edit-client", client })}>
              <Pencil aria-hidden /> Edit name, project, contract
            </MenuItem>
            <MenuSeparator />
            <MenuItem tone="danger" onSelect={() => open({ kind: "end-client", client })}>
              <Power aria-hidden /> Terminate client
            </MenuItem>
            <MenuItem tone="danger" onSelect={() => open({ kind: "delete-client", client })}>
              <Trash2 aria-hidden /> Delete client
            </MenuItem>
          </>
        }
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand text-white">
          <Building2 className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-display text-[17px] font-semibold tracking-tight">
            {client.clientName}
          </span>
          <span className="block truncate text-[13px] text-white/70">{client.projectName}</span>
        </span>
      </Node>
      <p className="flex items-center justify-between gap-3 px-2.5 pt-2 text-[13px] text-white/60">
        {plural(people, "employee")}, {plural(client.openTasks, "open task")}
        <Badge tone="outline" className="border-white/25 text-white">
          {CONTRACT_LABEL[client.contractType]}
        </Badge>
      </p>
      <div className="mt-2 border-t border-white/10 px-2.5 pt-2">
        {client.members.map((m) => (
          <MemberLine key={m.id} member={m} open={open} />
        ))}
      </div>
      <Button asChild variant="glass" className="mt-3 w-full">
        <Link href={`/portal/w/${client.id}`}>
          <Eye aria-hidden /> Open base
        </Link>
      </Button>
    </article>
  );
}

function SeatCard({ seat, client, open }: { seat: SeatNode; client: ClientNode; open: Open }) {
  const { user } = seat;
  return (
    <Node
      label={user ? `${seat.code}, ${user.name}` : `${seat.code}, open place`}
      className={cn(
        "min-h-16 border bg-surface px-4 py-2.5 shadow-soft hover:border-input hover:shadow-lift",
        user ? "border-border" : "border-dashed border-input",
      )}
      menu={
        <>
          <MenuItem asChild>
            <Link href={`/portal/w/${client.id}/tasks?seat=${seat.id}`}>
              <Eye aria-hidden /> View work
            </Link>
          </MenuItem>
          <MenuItem onSelect={() => open({ kind: "edit-seat", seat })}>
            <Pencil aria-hidden /> Update employee code
          </MenuItem>
          <MenuItem onSelect={() => open({ kind: "fill-seat", seat })}>
            <RefreshCw aria-hidden /> {user ? "Replace, keep the code" : "Assign employee"}
          </MenuItem>
          {user ? (
            <>
              <MenuItem onSelect={() => open({ kind: "reset-password", user })}>
                <KeyRound aria-hidden /> Update password
              </MenuItem>
              <MenuItem onSelect={() => open({ kind: "move-seat", seat, client })}>
                <ArrowLeftRight aria-hidden /> Shift to another client
              </MenuItem>
              <MenuItem asChild>
                <Link href={`/portal/admin/employees/${user.id}`}>
                  <CircleUserRound aria-hidden /> Employee profile
                </Link>
              </MenuItem>
              <MenuSeparator />
              <MenuItem tone="danger" onSelect={() => open({ kind: "vacate-seat", seat, client })}>
                <UserMinus aria-hidden /> Remove from client
              </MenuItem>
              <MenuItem tone="danger" onSelect={() => open({ kind: "terminate-seat", seat })}>
                <UserX aria-hidden /> Terminate
              </MenuItem>
            </>
          ) : (
            <>
              <MenuSeparator />
              <MenuItem tone="danger" onSelect={() => open({ kind: "delete-seat", seat })}>
                <Trash2 aria-hidden /> Delete this place
              </MenuItem>
            </>
          )}
        </>
      }
    >
      {user ? (
        <Avatar name={user.name} className="size-9" />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted">
          <UserPlus className="size-4" aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display text-[15px] font-semibold tracking-tight">{seat.code}</span>
          <span className="truncate text-sm text-muted">{user ? user.name : "Open place"}</span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted">
          {[seat.title, CONTRACT_LABEL[seat.contractType]].filter(Boolean).join(", ")}
        </span>
      </span>
      <span className="hidden shrink-0 text-right text-xs text-muted sm:block">
        <span className="tabular block">
          {seat.todo} to do, {seat.active} active, {seat.done} done
        </span>
        {user ? (
          <span className="mt-1 inline-block">
            {user.isActive ? (
              <Badge tone={seat.report === "today" ? "success" : "neutral"}>
                {seat.report === "today" ? "Report sent" : "No report today"}
              </Badge>
            ) : (
              <Badge tone="danger">Login off</Badge>
            )}
          </span>
        ) : null}
      </span>
    </Node>
  );
}

/** The line from the client to one of its people. */
function Branch({ first, last, children }: { first: boolean; last: boolean; children: ReactNode }) {
  const line = "absolute bg-brand/40";
  return (
    <li className="relative py-1.5 pl-9 lg:pl-14">
      <span
        aria-hidden
        className={cn(
          line,
          "left-0 w-0.5",
          first ? "top-0 lg:top-1/2" : "top-0",
          last ? "bottom-1/2" : "bottom-0",
          first && last && "lg:hidden",
        )}
      />
      <span aria-hidden className={cn(line, "top-1/2 left-0 h-0.5 w-9 -translate-y-px lg:w-14")} />
      <span
        aria-hidden
        className="absolute top-1/2 left-8 size-2 -translate-y-1/2 rounded-full bg-brand lg:left-13"
      />
      {children}
    </li>
  );
}

function ClientTree({ client, open }: { client: ClientNode; open: Open }) {
  return (
    <section
      aria-label={client.clientName}
      className="grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:items-center lg:gap-x-12"
    >
      <ClientCard client={client} open={open} />
      <ul className="relative ml-6 pt-3 lg:ml-0 lg:pt-0">
        <span
          aria-hidden
          className="absolute top-1/2 -left-12 hidden h-0.5 w-12 -translate-y-px bg-brand/40 lg:block"
        />
        {client.seats.map((seat, i) => (
          <Branch key={seat.id} first={i === 0} last={false}>
            <SeatCard seat={seat} client={client} open={open} />
          </Branch>
        ))}
        <Branch first={!client.seats.length} last>
          <button
            onClick={() => open({ kind: "add-seat", client })}
            className="flex h-11 w-full items-center gap-2 rounded-2xl border border-dashed border-input px-4 text-sm font-medium text-muted transition-colors hover:border-muted hover:bg-surface hover:text-foreground"
          >
            <Plus className="size-4" aria-hidden /> Add employee
          </button>
        </Branch>
      </ul>
    </section>
  );
}

function PastClient({ client, open }: { client: ClientNode; open: Open }) {
  const { run, pending } = useAction(endWorkspaceAction, { success: "Client reactivated." });
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{client.clientName}</span>
        <span className="block truncate text-xs text-muted">{client.projectName}</span>
      </span>
      <Button asChild variant="ghost" size="sm">
        <Link href={`/portal/w/${client.id}`}>View history</Link>
      </Button>
      <Button
        variant="outline"
        size="sm"
        loading={pending}
        onClick={() => void run({ id: client.id, ended: false })}
      >
        Reactivate
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="text-danger"
        onClick={() => open({ kind: "delete-client", client })}
      >
        <Trash2 aria-hidden /> Delete
      </Button>
    </li>
  );
}

/* ── The whole map ────────────────────────────────────────────────────────── */

export function ClientMap({ data }: { data: ClientMapData }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [q, setQ] = useState("");
  const active = data.clients.filter((c) => !c.ended);
  const past = data.clients.filter((c) => c.ended);
  const needle = q.trim().toLowerCase();
  const shown = active.filter(
    (c) =>
      !needle ||
      [c.clientName, c.projectName, ...c.seats.flatMap((s) => [s.code, s.user?.name ?? ""])].some((t) =>
        t.toLowerCase().includes(needle),
      ),
  );
  const people = active.reduce((n, c) => n + c.seats.filter((s) => s.user).length, 0);

  return (
    <>
      <PageHeader
        title="Clients"
        description={`${plural(active.length, "client")}, ${plural(people, "employee")} at work. Click anyone to manage them.`}
        actions={
          <>
            {active.length > 1 ? (
              <span className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
                  aria-hidden
                />
                <Input
                  type="search"
                  aria-label="Find a client, employee or code"
                  placeholder="Client, employee or code"
                  className="w-64 pl-9"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </span>
            ) : null}
            <Button variant="brand" onClick={() => setTarget({ kind: "add-client" })}>
              <Plus aria-hidden /> Add client
            </Button>
          </>
        }
      />

      {shown.length ? (
        <div className="space-y-10">
          {shown.map((c) => (
            <ClientTree key={c.id} client={c} open={setTarget} />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Building2}
            title={active.length ? "Nothing matches" : "Add your first client"}
            description={
              active.length
                ? "Try another name or code."
                : "You get their login details straight away, then attach employees to them."
            }
          />
        </Card>
      )}

      {data.bench.length ? (
        <section aria-labelledby="bench" className="mt-12">
          <h2 id="bench" className="text-[15px] font-semibold tracking-tight">
            Without a client
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.bench.map((p) => (
              <li key={p.id}>
                <Node
                  label={`${p.name}, without a client`}
                  className="border border-border bg-surface px-4 py-3 hover:border-input hover:shadow-soft"
                  menu={
                    <>
                      {active.map((client) => (
                        <MenuItem
                          key={client.id}
                          onSelect={() => setTarget({ kind: "add-seat", client, person: p })}
                        >
                          <UserPlus aria-hidden />
                          <span className="truncate">Attach to {client.clientName}</span>
                        </MenuItem>
                      ))}
                      <MenuItem onSelect={() => setTarget({ kind: "reset-password", user: p })}>
                        <KeyRound aria-hidden /> Update password
                      </MenuItem>
                      <MenuItem asChild>
                        <Link href={`/portal/admin/employees/${p.id}`}>
                          <CircleUserRound aria-hidden /> Employee profile
                        </Link>
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem tone="danger" onSelect={() => setTarget({ kind: "terminate-user", user: p })}>
                        <UserX aria-hidden /> Terminate
                      </MenuItem>
                    </>
                  }
                >
                  <Avatar name={p.name} className="size-9" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted">{p.designation ?? p.email}</span>
                  </span>
                </Node>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {past.length ? (
        <section aria-labelledby="past" className="mt-12">
          <h2 id="past" className="text-[15px] font-semibold tracking-tight">
            Past clients
          </h2>
          <Card className="mt-3">
            <ul className="divide-y divide-border">
              {past.map((c) => (
                <PastClient key={c.id} client={c} open={setTarget} />
              ))}
            </ul>
          </Card>
        </section>
      ) : null}

      <ClientDialogs target={target} clients={active} bench={data.bench} onClose={() => setTarget(null)} />
    </>
  );
}

import {
  Building2,
  FileText,
  Inbox,
  KanbanSquare,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
  count?: "leads" | "messages";
  exact?: boolean;
};
export type NavSection = { title: string; items: NavItem[] };

const ADMIN: NavSection[] = [
  {
    title: "Management",
    items: [
      { href: "/portal", label: "Clients", icon: Building2, permission: "workspaces.manage", exact: true },
      { href: "/portal/admin/employees", label: "Employees", icon: Users, permission: "users.manage" },
      { href: "/portal/admin/leads", label: "Leads", icon: Inbox, permission: "leads.view", count: "leads" },
    ],
  },
  {
    title: "Company",
    items: [
      { href: "/portal/admin/settings", label: "Settings", icon: Settings, permission: "settings.manage" },
      { href: "/portal/admin/audit", label: "Audit log", icon: ScrollText, permission: "audit.view" },
    ],
  },
];

/** For in-house managers only. Attendance and leave are moving to a separate project, so nothing links to them. */
const IN_HOUSE: NavSection = {
  title: "Team",
  items: [
    { href: "/portal/tasks", label: "Team tasks", icon: KanbanSquare },
    { href: "/portal/admin/tasks", label: "Workload", icon: ListChecks, permission: "tasks.assign" },
    { href: "/portal/admin/reports", label: "Team reports", icon: FileText, permission: "reports.viewAll" },
  ],
};

const workspaceNav = (id: string): NavSection => ({
  title: "Project",
  items: [
    { href: `/portal/w/${id}`, label: "Overview", icon: LayoutDashboard, exact: true },
    { href: `/portal/w/${id}/tasks`, label: "Tasks", icon: KanbanSquare },
    { href: `/portal/w/${id}/messages`, label: "Messages", icon: MessagesSquare, count: "messages" },
    { href: `/portal/w/${id}/reports`, label: "Daily reports", icon: FileText },
  ],
});

export function navFor(permissions: ReadonlySet<string>, workspaceId: string | null): NavSection[] {
  const manager = permissions.has("tasks.create") && !permissions.has("workspaces.manage");
  return [...(workspaceId ? [workspaceNav(workspaceId)] : []), ...ADMIN, ...(manager ? [IN_HOUSE] : [])]
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || permissions.has(i.permission)) }))
    .filter((s) => s.items.length);
}

export const isActivePath = (pathname: string, item: Pick<NavItem, "href" | "exact">) =>
  item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

"use client";

import { usePathname } from "next/navigation";
import { LinkTabs } from "@/components/ui/tabs";

const TABS = [
  ["", "Overview"],
  ["/tasks", "Tasks"],
  ["/messages", "Messages"],
  ["/reports", "Daily reports"],
] as const;

export function WorkspaceTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/portal/w/${id}`;
  return (
    <LinkTabs
      label="Project"
      className="mb-6"
      items={TABS.map(([path, label]) => ({ href: base + path, label, active: pathname === base + path }))}
    />
  );
}

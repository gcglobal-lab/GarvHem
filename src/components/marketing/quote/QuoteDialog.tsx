"use client";

import type { ComponentProps } from "react";
import { Dialog } from "@/components/ui/dialog";
import { LeadForm } from "./LeadForm";

type Props = ComponentProps<typeof LeadForm> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
};

export function QuoteDialog({ open, onOpenChange, title, description, ...form }: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title ?? "Get a free consultation"}
      description={description ?? "Tell us what you need. We reply within 24 hours."}
      size={form.mode === "simple" ? "md" : "lg"}
    >
      <LeadForm {...form} />
    </Dialog>
  );
}

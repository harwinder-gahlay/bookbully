"use client";

import type { ComponentProps } from "react";
import { ButtonLink } from "@/components/ui/button";
import { track } from "@/lib/analytics/events";

export function JoinLink({ placement, ...props }: Omit<ComponentProps<typeof ButtonLink>, "href"> & { placement: "header" | "hero" | "closing" }) {
  return <ButtonLink href="/register" {...props} onClick={() => track("join_cta_click", { placement })} />;
}

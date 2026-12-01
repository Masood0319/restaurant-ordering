"use client";

import { relativeTime } from "@/lib/utils";

export function TimeAgo({ value }) {
  return <span suppressHydrationWarning>{relativeTime(value)}</span>;
}

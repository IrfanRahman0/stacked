"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { localDate } from "@/dates";

/** Only the browser knows what day it is for this person. */
export function OpenToday() {
  const router = useRouter();
  useEffect(() => router.replace(`/?date=${localDate()}`), [router]);
  return <p className="loading">Loading…</p>;
}

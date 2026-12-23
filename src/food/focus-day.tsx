"use client";

import { useEffect } from "react";

/** After adding a food, starts keyboard and screen reader users at the day. */
export function FocusDay() {
  useEffect(() => {
    if (location.hash === "#day") document.getElementById("day")?.focus();
  }, []);
  return null;
}

"use client";

import { useSyncExternalStore } from "react";

const holidayEnd = Date.parse("2027-01-02T00:00:00+08:00");

function subscribe(onChange: () => void) {
  const interval = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(interval);
}

function getSnapshot() {
  return Date.now() < holidayEnd;
}

function getServerSnapshot() {
  return true;
}

export function DaetHolidayHoursNotice({ className = "" }: { className?: string }) {
  const isActive = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (!isActive) return null;

  return (
    <div
      className={`rounded-sm border border-[#B99559] bg-[#FBF8F2] px-3 py-2 text-xs leading-5 text-[#481827] ${className}`}
    >
      <p className="font-bold">Daet holiday hours</p>
      <p>December 24, 2026: Closes at 5:00 PM.</p>
      <p>December 25 and 31, 2026, and January 1, 2027: Closed.</p>
    </div>
  );
}

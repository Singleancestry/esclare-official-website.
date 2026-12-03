export type BranchCode = "naga" | "daet";

function regularHours(openMonday: boolean, opens: number, closes: number) {
  function displayTime(minutes: number) {
    const hour = Math.floor(minutes / 60);
    return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
  }

  const window = { opens, closes };
  return {
    schedule: `${openMonday ? "Monday-Sunday" : "Tuesday-Sunday"}, ${displayTime(opens)}-${displayTime(closes)}`,
    operatingHours: {
      0: window,
      1: openMonday ? window : null,
      2: window,
      3: window,
      4: window,
      5: window,
      6: window,
    },
  };
}

export type ClinicBranch = {
  code: BranchCode;
  name: string;
  address: string;
  phone: string;
  phoneHref: string;
  facebook: string;
  messenger: string;
  maps: string;
  schedule: string;
  timezone: "Asia/Manila";
  operatingHours: Readonly<Record<number, { opens: number; closes: number } | null>>;
  lastClient?: string;
  doctorSchedule: string;
  unavailableTreatments: ReadonlyArray<string>;
};

export const clinicBranches: ReadonlyArray<ClinicBranch> = [
  {
    code: "naga",
    name: "ESCLARE Naga",
    address: "Elias Angeles Street corner Paz Street, Naga City, Philippines",
    phone: "+63 920 735 1379",
    phoneHref: "+639207351379",
    facebook: "https://www.facebook.com/EsclareLaserCenter/",
    messenger: "https://m.me/625552207599338",
    maps: "https://maps.app.goo.gl/HQZQLvRmMoRpFbzD8",
    ...regularHours(true, 10 * 60, 19 * 60),
    timezone: "Asia/Manila",
    lastClient: "Last client at 6:30 PM",
    doctorSchedule:
      "Doctor-required services: Saturday, 1:00 PM-5:00 PM; may extend only for confirmed bookings and doctor availability.",
    unavailableTreatments: [],
  },
  {
    code: "daet",
    name: "ESCLARE Daet",
    address: "J. Lukban Street, Daet, Camarines Norte, Philippines",
    phone: "0939 142 1928",
    phoneHref: "+639391421928",
    facebook: "https://www.facebook.com/esclaredaet/",
    messenger: "https://m.me/110985556908419",
    maps: "https://maps.app.goo.gl/EVxutbyww67M5dvJ7",
    ...regularHours(false, 9 * 60 + 30, 18 * 60),
    timezone: "Asia/Manila",
    doctorSchedule:
      "Doctor-required services are available only by request after staff confirms the doctor schedule; a requested slot is not automatically confirmed.",
    unavailableTreatments: ["Fractional Laser and Scar Care"],
  },
];

export const bookingRules = {
  requiredPersonalInformation: ["fullName"],
  confirmationMethods: ["Facebook", "Phone call", "SMS"],
  depositRequired: false,
  changeNoticeHours: 2,
  lateArrivalPolicy: "Late arrivals are accommodated based on availability.",
  noShowPolicy: "Clients who miss an appointment may book again without restriction.",
} as const;

export function getBranch(code: BranchCode) {
  return clinicBranches.find((branch) => branch.code === code)!;
}

export function isTreatmentAvailable(branchCode: BranchCode, treatmentName: string) {
  return !getBranch(branchCode).unavailableTreatments.includes(treatmentName);
}

export function isBranchOpen(branch: ClinicBranch, date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: branch.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const weekday = parts.find((part) => part.type === "weekday")?.value;
  const dayIndex = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(weekday ?? "");
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? -1);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? -1);
  const hours = branch.operatingHours[dayIndex];

  if (!hours || hour < 0 || minute < 0) return false;
  const currentMinutes = hour * 60 + minute;
  return currentMinutes >= hours.opens && currentMinutes < hours.closes;
}

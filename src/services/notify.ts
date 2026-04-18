import { LocalNotifications } from "@capacitor/local-notifications";

let idCounter = 9000;

function nextId() {
  idCounter = (idCounter + 1) % 50000;
  return idCounter + 10000;
}

export async function ensureNotifyPermission(): Promise<boolean> {
  const res = await LocalNotifications.requestPermissions();
  return res.display === "granted";
}

export async function sendLocalAlert(title: string, body: string): Promise<void> {
  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: nextId(),
          title,
          body,
          schedule: { at: new Date(Date.now() + 800) },
        },
      ],
    });
  } catch {
    /* web / denied */
  }
}

export type ThrottleBucket = { last: number };

export function shouldThrottle(
  bucket: ThrottleBucket,
  minIntervalMs: number
): boolean {
  const now = Date.now();
  if (now - bucket.last < minIntervalMs) return true;
  bucket.last = now;
  return false;
}

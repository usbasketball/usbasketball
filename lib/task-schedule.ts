import { createHmac } from "node:crypto";
import { unstable_cache } from "next/cache";
import { z } from "zod";

export const TASK_SCHEDULE_TAG = "task-schedule";

const assignee = z.object({
  short_name: z.string(),
  team: z.string().nullable(),
  // HMAC of the member's email, see `memberRef`; not sent by older servers.
  member_ref: z.string().nullable().optional(),
});

export type Assignee = z.infer<typeof assignee>;

// Workload the duty counts (×2 for a double duty); not sent by older servers.
const weight = z.number().optional();

const hallSlot = z.object({
  date: z.string(),
  start_time: z.string(),
  weight,
  assignee,
});

export type HallSlot = z.infer<typeof hallSlot>;

// Allow-list mirror of GET /public/v1/task-schedule (usbasketball/us).
const schema = z.object({
  season: z.string(),
  half: z.number(),
  fetched_at: z.string().nullable(),
  matches: z.array(
    z.object({
      date: z.string(),
      start_time: z.string(),
      home_team: z.string(),
      away_team: z.string(),
      field: z.string().nullable(),
      // NBB appoints the referees; not sent by older servers.
      federation_referees: z.boolean().optional(),
      tasks: z.array(
        z.object({ task_type: z.string(), weight, assignee }),
      ),
    }),
  ),
  hall_slots: z.array(hallSlot),
});

export type TaskSchedule = z.infer<typeof schema>;

/** Same hash as the us server, so the shared cached payload can mark "my duties". Null without the secret. */
export function memberRef(email: string): string | null {
  const secret = process.env.TASK_SCHEDULE_REF_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret)
    .update(`member-ref:${email.trim().toLowerCase()}`)
    .digest("hex");
}

/** Unset-safe like `payloadEnabled`: without the env vars the PDF is shown. */
export function taskScheduleEnabled(): boolean {
  return Boolean(
    process.env.TASK_SCHEDULE_API_URL &&
    process.env.AUTH0_DOMAIN &&
    process.env.AUTH0_AUDIENCE &&
    process.env.AUTH0_CLIENT_ID &&
    process.env.AUTH0_CLIENT_SECRET,
  );
}

let token: { value: string; expiresAt: number } | null = null;

async function getToken(): Promise<string> {
  if (token && token.expiresAt > Date.now()) return token.value;
  const res = await fetch(`https://${process.env.AUTH0_DOMAIN}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: process.env.AUTH0_CLIENT_ID,
      client_secret: process.env.AUTH0_CLIENT_SECRET,
      audience: process.env.AUTH0_AUDIENCE,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Auth0 token request failed: ${res.status}`);
  const body = z
    .object({ access_token: z.string(), expires_in: z.number() })
    .parse(await res.json());
  // Refresh a minute early.
  token = {
    value: body.access_token,
    expiresAt: Date.now() + (body.expires_in - 60) * 1000,
  };
  return token.value;
}

async function fetchSchedule(): Promise<TaskSchedule> {
  const res = await fetch(process.env.TASK_SCHEDULE_API_URL!, {
    headers: { authorization: `Bearer ${await getToken()}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Task schedule request failed: ${res.status}`);
  return schema.parse(await res.json());
}

const cached = unstable_cache(fetchSchedule, ["task-schedule"], {
  tags: [TASK_SCHEDULE_TAG],
  revalidate: 300,
});

// shortcut: last-good value lives per server instance, upgrade to a shared store if outages matter.
let lastGood: TaskSchedule | null = null;

/** Errors throw inside the cached function so Next never stores them. */
export async function getTaskSchedule(): Promise<TaskSchedule | null> {
  if (!taskScheduleEnabled()) return null;
  try {
    return (lastGood = await cached());
  } catch (error) {
    console.error("Failed to read the task schedule", error);
    return lastGood;
  }
}

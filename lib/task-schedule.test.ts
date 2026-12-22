import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({
  unstable_cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

const ENV = {
  TASK_SCHEDULE_API_URL: "https://api.test/public/v1/task-schedule",
  AUTH0_DOMAIN: "t.eu.auth0.com",
  AUTH0_AUDIENCE: "aud",
  AUTH0_CLIENT_ID: "id",
  AUTH0_CLIENT_SECRET: "secret",
};
const valid = {
  season: "2026-2027",
  half: 2,
  fetched_at: null,
  matches: [],
  hall_slots: [
    {
      date: "2027-01-09",
      start_time: "13:00",
      assignee: { short_name: "Alex V", team: null },
    },
  ],
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

beforeEach(() => {
  vi.resetModules();
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(process.env, ENV);
});
afterEach(() => {
  for (const k of Object.keys(ENV)) delete process.env[k];
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getTaskSchedule", () => {
  it("is null when unconfigured", async () => {
    delete process.env.TASK_SCHEDULE_API_URL;
    const { getTaskSchedule } = await import("./task-schedule");
    expect(await getTaskSchedule()).toBeNull();
  });

  it("parses a valid payload and reuses the token", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes("/oauth/token")
        ? json({ access_token: "tok", expires_in: 3600 })
        : json(valid),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { getTaskSchedule } = await import("./task-schedule");
    expect(await getTaskSchedule()).toEqual(valid);
    await getTaskSchedule();
    const tokenCalls = fetchMock.mock.calls.filter(([u]) =>
      u.includes("/oauth/token"),
    );
    expect(tokenCalls).toHaveLength(1);
  });

  it("is null on an invalid payload or non-2xx", async () => {
    const respond = vi.fn();
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("/oauth/token")
        ? json({ access_token: "t", expires_in: 3600 })
        : respond(),
    );
    const { getTaskSchedule } = await import("./task-schedule");
    respond.mockReturnValueOnce(json({ season: "x" }));
    expect(await getTaskSchedule()).toBeNull();
    respond.mockReturnValueOnce(json({}, 500));
    expect(await getTaskSchedule()).toBeNull();
  });

  it("keeps the last good value when a later call fails", async () => {
    const respond = vi.fn();
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("/oauth/token")
        ? json({ access_token: "t", expires_in: 3600 })
        : respond(),
    );
    const { getTaskSchedule } = await import("./task-schedule");
    respond.mockReturnValueOnce(json(valid));
    await getTaskSchedule();
    respond.mockReturnValueOnce(json({}, 503));
    expect(await getTaskSchedule()).toEqual(valid);
  });
});

describe("memberRef", () => {
  it("is null without the secret", async () => {
    const { memberRef } = await import("./task-schedule");
    expect(memberRef("a@b.nl")).toBeNull();
  });

  it("hashes the normalized email under its own prefix", async () => {
    process.env.TASK_SCHEDULE_REF_SECRET = "s";
    const { memberRef } = await import("./task-schedule");
    const { createHmac } = await import("node:crypto");
    const want = createHmac("sha256", "s")
      .update("member-ref:a@b.nl")
      .digest("hex");
    expect(memberRef("  A@B.nl ")).toBe(want);
    delete process.env.TASK_SCHEDULE_REF_SECRET;
  });
});

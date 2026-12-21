import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TaskAssignment } from "./TaskAssignment";

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const render = async (props: Parameters<typeof TaskAssignment>[0]) =>
  renderToStaticMarkup(await TaskAssignment(props));

const sam = { short_name: "Sam", team: "Heren 2", member_ref: "abc" };

describe("TaskAssignment", () => {
  it("shows name and team", async () => {
    const html = await render({ assignee: sam, user_ref: null });
    expect(html).toContain("Sam");
    expect(html).toContain("Heren 2");
  });

  it("omits the team when there is none", async () => {
    const html = await render({
      assignee: { short_name: "Alex", team: null },
      user_ref: null,
    });
    expect(html).not.toContain("·");
  });

  it("shows ×N only for a weight above 1", async () => {
    expect(
      await render({ assignee: sam, weight: 2, user_ref: null }),
    ).toContain("×2");
    expect(
      await render({ assignee: sam, weight: 1, user_ref: null }),
    ).not.toContain("×");
    expect(await render({ assignee: sam, user_ref: null })).not.toContain("×");
  });

  it("labels the member's own duty for screen readers only", async () => {
    expect(await render({ assignee: sam, user_ref: "abc" })).toContain("mine");
    expect(await render({ assignee: sam, user_ref: "other" })).not.toContain(
      "mine",
    );
    expect(await render({ assignee: sam, user_ref: null })).not.toContain(
      "mine",
    );
  });
});

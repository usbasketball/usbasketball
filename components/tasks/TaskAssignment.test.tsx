import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TaskAssignment } from "./TaskAssignment";

const render = (props: Parameters<typeof TaskAssignment>[0]) =>
  renderToStaticMarkup(<TaskAssignment {...props} />);

const sam = { short_name: "Sam", team: "Heren 2", member_ref: "abc" };

describe("TaskAssignment", () => {
  it("shows name and team", () => {
    const html = render({ assignee: sam });
    expect(html).toContain("Sam");
    expect(html).toContain("Heren 2");
  });

  it("omits the team when there is none", () => {
    const html = render({
      assignee: { short_name: "Alex", team: null },
    });
    expect(html).not.toContain("·");
  });

  it("shows ×2 with a tooltip only for a double duty", () => {
    const html = render({ assignee: sam, weight: 2, doubleDutyHint: "Twice" });
    expect(html).toContain("×2");
    expect(html).toContain('title="Twice"');
    expect(render({ assignee: sam, weight: 1 })).not.toContain("×");
    expect(render({ assignee: sam, weight: 3 })).not.toContain("×");
    expect(render({ assignee: sam })).not.toContain("×");
  });

  it("emphasises the part of the name that matches the search", () => {
    const html = render({ assignee: sam, match: "a" });
    expect(html).toContain("<mark");
    expect(html).toContain(">a</mark>");
    expect(render({ assignee: sam, match: "zz" })).not.toContain("<mark");
  });
});

import { flag } from "flags/next";
import { vercelAdapter } from "@flags-sdk/vercel";

// Off by default: /tasks shows the PDF. Remove with the PDF after one season.
export const tasksTable = flag<boolean>({
  key: "tasks-table",
  adapter: vercelAdapter(),
  defaultValue: false,
});

import { flag } from "flags/next";
import { vercelAdapter } from "@flags-sdk/vercel";

// Off by default: /tasks shows the PDF. Remove with the PDF after one season.
export const tasksTable = flag<boolean>({
  key: "tasks-table",
  adapter: vercelAdapter(),
  defaultValue: false,
});

// Off by default: hides the "Download PDF" button on the /tasks table.
export const tasksPdfDownload = flag<boolean>({
  key: "tasks-pdf-download",
  adapter: vercelAdapter(),
  defaultValue: false,
});

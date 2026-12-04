import type { GlobalConfig } from "payload";
import { TASKS_PDF_TAG } from "@/lib/cms-tags";
import { hiddenUnlessCan, requirePermission, writeAccess } from "../access";
import { CMS_PERMISSIONS } from "../permissions";
import { revalidateTags } from "../revalidate";

export const TasksPdf: GlobalConfig = {
  slug: "tasks-pdf",
  label: "Task schedule PDF",
  admin: { hidden: hiddenUnlessCan(CMS_PERMISSIONS.tasks), group: "Private" },
  access: {
    read: requirePermission(CMS_PERMISSIONS.tasks),
    update: writeAccess(CMS_PERMISSIONS.tasks).update,
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateTags(TASKS_PDF_TAG);
        return doc;
      },
    ],
  },
  fields: [{ name: "file", type: "upload", relationTo: "media", required: true }],
};

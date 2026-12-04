import type { CollectionConfig } from "payload";
import { ALV_NOTES_TAG } from "@/lib/cms-tags";
import { hiddenUnlessCan, requirePermission, writeAccess } from "../access";
import { CMS_PERMISSIONS } from "../permissions";
import { revalidateTags } from "../revalidate";

export const MeetingNotes: CollectionConfig = {
  slug: "meeting-notes",
  admin: { useAsTitle: "title", hidden: hiddenUnlessCan(CMS_PERMISSIONS.alv), group: "Private" },
  access: {
    read: requirePermission(CMS_PERMISSIONS.alv),
    ...writeAccess(CMS_PERMISSIONS.alv),
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateTags(ALV_NOTES_TAG);
        return doc;
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateTags(ALV_NOTES_TAG);
        return doc;
      },
    ],
  },
  fields: [
    { name: "year", type: "number", required: true },
    { name: "title", type: "text" },
    { name: "document", type: "upload", relationTo: "media", required: true },
  ],
};

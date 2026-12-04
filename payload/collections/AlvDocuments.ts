import type { CollectionConfig } from "payload";
import { ALV_DOCUMENTS_TAG } from "@/lib/cms-tags";
import { hiddenUnlessCan, requirePermission, writeAccess } from "../access";
import { CMS_PERMISSIONS } from "../permissions";
import { revalidateTags } from "../revalidate";

export const AlvDocuments: CollectionConfig = {
  slug: "alv-documents",
  labels: { singular: "ALV documents", plural: "ALV documents" },
  admin: { useAsTitle: "year", hidden: hiddenUnlessCan(CMS_PERMISSIONS.alv), group: "Private" },
  access: {
    read: requirePermission(CMS_PERMISSIONS.alv),
    ...writeAccess(CMS_PERMISSIONS.alv),
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateTags(ALV_DOCUMENTS_TAG);
        return doc;
      },
    ],
    afterDelete: [
      ({ doc }) => {
        revalidateTags(ALV_DOCUMENTS_TAG);
        return doc;
      },
    ],
  },
  fields: [
    { name: "year", type: "number", required: true, unique: true },
    {
      name: "documents",
      type: "array",
      fields: [
        { name: "title", type: "text" },
        { name: "file", type: "upload", relationTo: "media", required: true },
      ],
    },
  ],
};

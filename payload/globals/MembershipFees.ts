import type { GlobalConfig } from "payload";
import { MEMBERSHIP_FEES_TAG } from "@/lib/cms-tags";
import { hiddenUnlessCan, requirePermission, writeAccess } from "../access";
import { CMS_PERMISSIONS } from "../permissions";
import { revalidateTags } from "../revalidate";

export const MembershipFees: GlobalConfig = {
  slug: "membership-fees",
  label: "Membership fees",
  admin: { hidden: hiddenUnlessCan(CMS_PERMISSIONS.fees), group: "Public" },
  access: {
    read: requirePermission(CMS_PERMISSIONS.fees),
    update: writeAccess(CMS_PERMISSIONS.fees).update,
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        revalidateTags(MEMBERSHIP_FEES_TAG);
        return doc;
      },
    ],
  },
  fields: [
    {
      name: "competition",
      label: "Competition member (per season, in euros)",
      type: "array",
      labels: { singular: "Fee", plural: "Fees" },
      fields: [
        { name: "trainsPerWeek", type: "number", required: true, admin: { description: "E.g. 2, 1.5 or 1" } },
        { name: "amount", type: "number", required: true },
      ],
    },
    { name: "recreationalAmount", label: "Recreational member (per season, in euros)", type: "number", required: true },
    { name: "studentDiscountPercent", label: "Student discount (%)", type: "number", required: true },
    {
      name: "cancellationFee",
      label: "Cancellation fee after 1 May (in euros)",
      type: "number",
      required: true,
    },
  ],
};

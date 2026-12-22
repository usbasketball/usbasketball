import { MEMBERSHIP_FEES_TAG } from "@/lib/cms-tags";
import { cmsRead } from "@/lib/payload";

export { MEMBERSHIP_FEES_TAG };

export type MembershipFees = {
  competition: { trainsPerWeek: number; amount: number }[];
  recreationalAmount: number;
  studentDiscountPercent: number;
  cancellationFee: number;
};

/** Returns null when the CMS is unconfigured, unreachable or has no saved fees. */
export const getMembershipFees = cmsRead<MembershipFees | null>(
  "membership-fees",
  MEMBERSHIP_FEES_TAG,
  async (payload) => {
    const doc = await payload.findGlobal({ slug: "membership-fees", depth: 0 });
    const { recreationalAmount, studentDiscountPercent, cancellationFee } = doc;
    if (
      recreationalAmount == null ||
      studentDiscountPercent == null ||
      cancellationFee == null
    ) {
      return null;
    }
    return {
      competition: (doc.competition ?? []).sort(
        (a, b) => b.trainsPerWeek - a.trainsPerWeek,
      ),
      recreationalAmount,
      studentDiscountPercent,
      cancellationFee,
    };
  },
  null,
);

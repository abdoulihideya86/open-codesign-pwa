import type { Skill } from "./types";
import { registerSkill } from "./registry";

const pricingSkill: Skill = {
  id: "pricing",
  name: "Pricing Page",
  nameAr: "صفحة تسعير",
  description: "Pricing page with tiers, toggle, and feature comparison",
  descriptionAr: "صفحة تسعير مع مستويات ومفتاح تبديل ومقارنة الميزات",
  icon: "💰",
  keywords: ["pricing", "plans", "tiers", "subscription", "تسعير", "باقات", "اشتراك"],
  systemPromptAdditions: `When creating a pricing page:
1. **Header** — Title and subtitle about pricing
2. **Toggle** — Monthly/Yearly billing switch with savings badge
3. **Pricing tiers** — 3 columns: Free/Starter, Pro (highlighted), Enterprise
4. Each tier: Price, feature list with checkmarks, CTA button
5. **Feature comparison table** — Detailed feature breakdown
6. **FAQ section** — Common pricing questions
7. **CTA** — "Contact sales" or similar

The Pro tier should be visually prominent (highlighted border, "Most Popular" badge). Use checkmarks and X marks for features.`,
  defaultParameters: {
    tiers: 3,
    billingToggle: true,
    faqSection: true,
    colorScheme: "trust",
  },
};

registerSkill(pricingSkill);
export { pricingSkill };

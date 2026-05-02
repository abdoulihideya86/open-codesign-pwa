import type { Skill } from "./types";
import { registerSkill } from "./registry";

const landingPageSkill: Skill = {
  id: "landing-page",
  name: "Landing Page",
  nameAr: "صفحة هبوط",
  description: "SaaS or product landing page with hero, features, testimonials, and CTA",
  descriptionAr: "صفحة هبوط لمنتج أو خدمة مع قسم بطل وميزات وشهادات وزر إجراء",
  icon: "🏠",
  keywords: ["landing", "homepage", "hero", "saas", "product page", "startup", "صفحة هبوط", "موقع"],
  systemPromptAdditions: `When creating a landing page, include these sections:
1. **Hero section** — Compelling headline, subheadline, CTA button, and a visual (illustration or screenshot)
2. **Features grid** — 3-6 feature cards with icons, titles, and descriptions
3. **Social proof** — Testimonials or logos of companies
4. **How it works** — 3-step process section
5. **Pricing teaser** — Brief pricing section or link
6. **CTA section** — Final call-to-action before footer
7. **Footer** — Links, social media, copyright

Use a bold, confident design with strong visual hierarchy. The hero should take up most of the viewport.`,
  defaultParameters: {
    sections: ["hero", "features", "testimonials", "cta", "footer"],
    heroStyle: "centered",
    colorScheme: "warm",
  },
};

registerSkill(landingPageSkill);
export { landingPageSkill };

import type { Skill } from "./types";
import { registerSkill } from "./registry";

const editorialSkill: Skill = {
  id: "editorial",
  name: "Editorial Typography",
  nameAr: "طباعة تحريرية",
  description: "Editorial/magazine style with bold typography and grid layouts",
  descriptionAr: "نمط تحريري/مجلة مع طباعة جريئة وتخطيطات شبكية",
  icon: "📰",
  keywords: ["editorial", "magazine", "newspaper", "typography", "تحريري", "مجلة", "صحيفة", "طباعة"],
  systemPromptAdditions: `When creating an editorial/magazine design:
1. **Bold headlines** — Large, impactful typography with tight tracking
2. **Grid layouts** — Asymmetric, magazine-style grids
3. **Drop caps** — Decorative first letters for articles
4. **Pull quotes** — Large, styled blockquotes
5. **Multi-column** — Text in 2-3 columns where appropriate
6. **Serif + Sans-serif** — Mix serif for headlines, sans-serif for body

Use Google Fonts with strong personality (e.g., Playfair Display, Merriweather, or similar). White space is your friend — let the typography breathe.`,
  defaultParameters: {
    fontPair: "serif-sans",
    columnCount: 2,
    colorScheme: "editorial",
  },
};

registerSkill(editorialSkill);
export { editorialSkill };

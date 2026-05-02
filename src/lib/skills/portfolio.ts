import type { Skill } from "./types";
import { registerSkill } from "./registry";

const portfolioSkill: Skill = {
  id: "portfolio",
  name: "Portfolio",
  nameAr: "معرض أعمال",
  description: "Creative portfolio with project grid, about, and contact",
  descriptionAr: "معرض أعمال إبداعي مع شبكة مشاريع ونبذة وتواصل",
  icon: "🎨",
  keywords: ["portfolio", "showcase", "creative", "projects", "معرض", "أعمال", "مشاريع"],
  systemPromptAdditions: `When creating a portfolio page:
1. **Hero** — Name, title, brief intro, CTA buttons
2. **Project grid** — Masonry or grid layout with project thumbnails
3. **About section** — Photo, bio, skills, experience
4. **Services** — What you offer (3-4 cards)
5. **Testimonials** — Client quotes
6. **Contact** — Form or contact details

Use a creative, personality-driven design. The portfolio grid should be visually striking with hover effects revealing project details.`,
  defaultParameters: {
    layout: "masonry",
    heroStyle: "minimal",
    colorScheme: "creative",
  },
};

registerSkill(portfolioSkill);
export { portfolioSkill };

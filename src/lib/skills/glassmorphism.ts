import type { Skill } from "./types";
import { registerSkill } from "./registry";

const glassmorphismSkill: Skill = {
  id: "glassmorphism",
  name: "Glassmorphism",
  nameAr: "تأثير الزجاج",
  description: "Glassmorphism style with frosted glass effects",
  descriptionAr: "نمط تأثير الزجاج مع تأثيرات زجاج مصنفر",
  icon: "✨",
  keywords: ["glass", "glassmorphism", "frosted", "blur", "transparent", "زجاج", "شفافية", "ضبابي"],
  systemPromptAdditions: `When applying glassmorphism style:
1. **Background** — Colorful gradient or image background
2. **Glass cards** — Semi-transparent backgrounds with backdrop-filter: blur()
3. **Borders** — Subtle white/light borders with low opacity
4. **Shadows** — Soft, diffused shadows
5. **Layered elements** — Overlapping glass panels at different depths

Key CSS properties:
- background: rgba(255, 255, 255, 0.1-0.2)
- backdrop-filter: blur(10-20px)
- border: 1px solid rgba(255, 255, 255, 0.2)
- box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1)

Ensure text remains readable over the glass effect. Use gradient backgrounds to make the blur effect visible.`,
  defaultParameters: {
    blurAmount: 16,
    opacity: 0.15,
    colorScheme: "gradient",
  },
};

registerSkill(glassmorphismSkill);
export { glassmorphismSkill };

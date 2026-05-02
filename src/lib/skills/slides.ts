import type { Skill } from "./types";
import { registerSkill } from "./registry";

const slidesSkill: Skill = {
  id: "slides",
  name: "Presentation",
  nameAr: "عرض تقديمي",
  description: "Slide deck with navigation and transitions",
  descriptionAr: "شرائح عرض تقديمي مع تنقل وانتقالات",
  icon: "📽️",
  keywords: ["slides", "presentation", "deck", "pitch", "شرائح", "عرض تقديمي", "بيتش"],
  systemPromptAdditions: `When creating a presentation/slide deck:
1. **Slide container** — 16:9 aspect ratio, centered on page
2. **Navigation** — Arrow keys, click, or on-screen buttons
3. **Slide types** — Title slide, content slide, image slide, data slide, closing slide
4. **Transitions** — Smooth slide transitions (CSS transforms)
5. **Progress indicator** — Slide number / total
6. **Speaker notes** — Optional notes panel

Each slide should have a clear focal point. Use large text, minimal content per slide, and strong visual hierarchy. Include at least 6-8 slides with diverse layouts.`,
  defaultParameters: {
    aspectRatio: "16:9",
    slideCount: 8,
    transitionStyle: "fade",
    colorScheme: "presentation",
  },
};

registerSkill(slidesSkill);
export { slidesSkill };

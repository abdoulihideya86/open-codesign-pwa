import type { Skill } from "./types";
import { registerSkill } from "./registry";

const mobileAppSkill: Skill = {
  id: "mobile-app",
  name: "Mobile App",
  nameAr: "تطبيق محمول",
  description: "Mobile app mockup with bottom navigation, cards, and search",
  descriptionAr: "نموذج تطبيق محمول مع تنقل سفلي وبطاقات وبحث",
  icon: "📱",
  keywords: ["mobile", "app", "ios", "android", "phone", "تطبيق", "محمول", "جوال"],
  systemPromptAdditions: `When creating a mobile app mockup:
1. Set a mobile viewport width (375px) centered on the page
2. **Status bar** — Time, signal, battery
3. **Header** — App name, back button, action icons
4. **Content area** — Cards, lists, or feed items
5. **Bottom navigation** — 4-5 tabs with icons and labels
6. Use touch-friendly sizing (min 44px tap targets)
7. Add a phone frame/border around the content for presentation

Design for mobile-first. Use rounded corners, card-based layouts, and smooth scrolling.`,
  defaultParameters: {
    viewport: "mobile",
    bottomNav: true,
    cardStyle: "rounded",
    colorScheme: "vibrant",
  },
};

registerSkill(mobileAppSkill);
export { mobileAppSkill };

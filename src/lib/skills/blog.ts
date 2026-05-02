import type { Skill } from "./types";
import { registerSkill } from "./registry";

const blogSkill: Skill = {
  id: "blog",
  name: "Blog Article",
  nameAr: "مقال مدونة",
  description: "Blog article page with hero, typography, author bio, and related posts",
  descriptionAr: "صفحة مقال مدونة مع صورة رئيسية وطباعة وسيرة كاتب ومقالات ذات صلة",
  icon: "📝",
  keywords: ["blog", "article", "post", "story", "مدونة", "مقال", "كتابة"],
  systemPromptAdditions: `When creating a blog article page:
1. **Hero** — Featured image, category tag, title, author info, date
2. **Article body** — Rich typography with headings, paragraphs, blockquotes, lists
3. **Inline elements** — Images, code blocks, pull quotes
4. **Author bio** — Avatar, name, bio, social links
5. **Related posts** — 3 article cards
6. **Share buttons** — Twitter, Facebook, LinkedIn

Focus on readability. Use a comfortable reading width (max 680px for body text), generous line height, and a serif or clean sans-serif font.`,
  defaultParameters: {
    heroStyle: "full-width",
    sidebarStyle: "none",
    colorScheme: "editorial",
  },
};

registerSkill(blogSkill);
export { blogSkill };

import type { Skill } from "./types";
import { registerSkill } from "./registry";

const ecommerceSkill: Skill = {
  id: "ecommerce",
  name: "E-Commerce",
  nameAr: "متجر إلكتروني",
  description: "Product catalog with cards, filters, and cart",
  descriptionAr: "كتالوج منتجات مع بطاقات وفلترات وسلة تسوق",
  icon: "🛒",
  keywords: ["ecommerce", "shop", "store", "product", "catalog", "cart", "متجر", "تسوق", "منتجات"],
  systemPromptAdditions: `When creating an e-commerce page:
1. **Header** — Logo, search bar, cart icon with count, user menu
2. **Category navigation** — Category pills or dropdown
3. **Filters sidebar** — Price range, categories, ratings, colors
4. **Product grid** — Product cards with image, name, price, rating, add-to-cart
5. **Product cards** — Hover effect showing quick view, wishlist icon
6. **Pagination** — Page numbers or load more button

Use a clean, conversion-optimized design. Product images should be prominent. Price and CTA should be clear.`,
  defaultParameters: {
    layout: "grid-sidebar",
    productsPerRow: 4,
    showFilters: true,
    colorScheme: "commerce",
  },
};

registerSkill(ecommerceSkill);
export { ecommerceSkill };

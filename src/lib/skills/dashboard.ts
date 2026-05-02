import type { Skill } from "./types";
import { registerSkill } from "./registry";

const dashboardSkill: Skill = {
  id: "dashboard",
  name: "Dashboard",
  nameAr: "لوحة تحكم",
  description: "Admin dashboard with sidebar, stats, charts, and activity feed",
  descriptionAr: "لوحة تحكم إدارية مع شريط جانبي وإحصائيات ورسوم بيانية",
  icon: "📊",
  keywords: ["dashboard", "admin", "analytics", "panel", "stats", "charts", "لوحة تحكم", "إحصائيات"],
  systemPromptAdditions: `When creating a dashboard, include these sections:
1. **Sidebar navigation** — Logo, nav items (Dashboard, Analytics, Users, Settings), user profile at bottom
2. **Top bar** — Search, notifications bell, user avatar
3. **Stat cards** — 4 key metrics with trend indicators (up/down arrows, percentages)
4. **Chart section** — At least one chart (line chart or bar chart) showing data over time
5. **Activity feed** — Recent actions or events
6. **Quick actions** — Buttons for common tasks

Use Chart.js or inline SVG for charts. The sidebar should be collapsible. Use a clean, data-dense layout.`,
  defaultParameters: {
    sections: ["sidebar", "stats", "chart", "activity", "quick-actions"],
    chartType: "line",
    colorScheme: "professional",
  },
};

registerSkill(dashboardSkill);
export { dashboardSkill };

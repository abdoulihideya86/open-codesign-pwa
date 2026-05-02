import type { Skill } from "./types";
import { registerSkill } from "./registry";

const loginSkill: Skill = {
  id: "login",
  name: "Login / Register",
  nameAr: "تسجيل دخول",
  description: "Clean login/register forms with social login buttons",
  descriptionAr: "نماذج تسجيل دخول/تسجيل نظيفة مع أزرار تسجيل الدخول الاجتماعي",
  icon: "🔐",
  keywords: ["login", "register", "signin", "signup", "auth", "form", "تسجيل", "دخول", "حساب"],
  systemPromptAdditions: `When creating a login/register page:
1. **Split layout** — Left: branding/illustration, Right: form
2. **Form fields** — Email, password, confirm password (register), remember me
3. **Social login** — Google, GitHub, Apple buttons
4. **Toggle** — Switch between login and register
5. **Forgot password** — Link to reset
6. **Validation** — Visual feedback for field states

Use a clean, trust-building design. The form should feel secure and straightforward. Add subtle animations for state changes.`,
  defaultParameters: {
    layout: "split",
    socialLogins: ["google", "github"],
    showRegister: true,
    colorScheme: "clean",
  },
};

registerSkill(loginSkill);
export { loginSkill };

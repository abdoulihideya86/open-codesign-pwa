import type { Skill } from "./types";
import { registerSkill } from "./registry";

const chatUiSkill: Skill = {
  id: "chat-ui",
  name: "Chat Interface",
  nameAr: "واجهة محادثة",
  description: "Chat interface with message bubbles, input, and online indicators",
  descriptionAr: "واجهة محادثة مع فقاعات رسائل ومدخلات ومؤشرات الاتصال",
  icon: "💬",
  keywords: ["chat", "messenger", "messaging", "conversation", "محادثة", "رسائل", "دردشة"],
  systemPromptAdditions: `When creating a chat interface:
1. **Sidebar** — Contact list with avatars, names, last messages, online indicators
2. **Chat header** — Contact name, status, action icons (call, video, info)
3. **Message area** — Chat bubbles with timestamps, read receipts
4. **Input area** — Text input, emoji button, attachment button, send button
5. Differentiate sent vs received messages with alignment and colors
6. Add typing indicator animation

Use a conversational, friendly design. Messages should flow naturally with proper spacing.`,
  defaultParameters: {
    layout: "sidebar-chat",
    showTypingIndicator: true,
    showReadReceipts: true,
    colorScheme: "friendly",
  },
};

registerSkill(chatUiSkill);
export { chatUiSkill };

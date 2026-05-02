# Open CoDesign PWA - Worklog

## Project: AI Design Tool PWA
**Date**: 2026-05-02
**Status**: Complete ✅

## Summary
Built a full-featured AI Design Tool as a Progressive Web App (PWA) inspired by the Open CoDesign project. The app allows users to generate professional web designs using AI, with a chat interface, live preview, and full PWA capabilities for Android installation.

## Architecture

### Database (Prisma + SQLite)
- **Design** model: id, name, htmlContent, prompt, thumbnail, isStarred, timestamps
- **ChatMessage** model: id, designId, role, content, timestamps (cascade delete on design)
- **AppConfig** model: id, apiKey, model, theme, language, provider

### API Routes
1. `POST /api/generate` - AI design generation using z-ai-web-dev-sdk with a professional system prompt
2. `GET/POST /api/designs` - List/Create designs
3. `GET/PUT/DELETE /api/designs/[id]` - CRUD for individual designs
4. `GET /api/designs/[id]/messages` - Get chat messages for a design
5. `POST /api/validate-key` - Validate API key via ZAI SDK
6. `GET/PUT /api/config` - App configuration (theme, language, model, API key)

### Frontend Components
1. **HubView** - Design grid with search, star/favorite, starter templates
2. **WorkspaceView** - Split layout with chat sidebar + preview (desktop), stacked with overlay chat (mobile)
3. **ChatPanel** - AI chat messages with loading/generating states
4. **PreviewPane** - Sandboxed iframe with viewport switching (Desktop/Tablet/Mobile)
5. **PromptInput** - Auto-resizing textarea with submit handling
6. **SettingsView** - API key config, model selection, theme toggle, language, PWA install
7. **MobileNav** - Bottom navigation bar for mobile (3 tabs: Designs, Create, Settings)
8. **DesignCard** - Design thumbnail card with iframe preview, star, rename, delete
9. **ViewportSwitcher** - Desktop/Tablet/Mobile toggle for preview

### State Management (Zustand)
- `design-store.ts` - Central store for all app state (views, designs, chat, generation, config)
- `api.ts` - Client-side API functions for all endpoints

### PWA Features
- `manifest.json` with Arabic metadata, RTL direction, standalone display
- Service worker (`sw.js`) for offline caching with cache-first strategy
- App icons generated via `z-ai-generate` CLI (192x192 and 512x512)
- Install prompt handling via `beforeinstallprompt` event
- Apple Web App meta tags for iOS support
- Safe area padding for notched phones

### Design System
- Primary/Accent: `#c96442` (warm terracotta/copper - matching original Open CoDesign)
- Dark theme by default with CSS custom properties
- RTL layout for Arabic interface
- Mobile-first responsive design with glassmorphism effects
- Custom scrollbar styling

### AI Generation System Prompt
- Instructs AI to generate complete, self-contained HTML pages
- Supports Tailwind CSS CDN, Google Fonts, Chart.js via cdnjs
- Requires CSS custom properties on :root for design tokens
- Enforces real content (no lorem ipsum), semantic HTML, accessibility
- Mobile-first responsive design, modern aesthetic
- Multiple design skills: landing pages, dashboards, mobile mockups, pricing, chat, blog, etc.

## End-to-End Testing Results
- ✅ All API endpoints verified working
- ✅ Database CRUD operations verified
- ✅ AI generation produces 18,000+ character HTML files with Tailwind CSS
- ✅ Chat messages properly saved to database
- ✅ PWA manifest and service worker loading correctly
- ✅ PWA icons accessible
- ✅ RTL layout rendering correctly
- ✅ Dark theme applied by default
- ✅ Mobile bottom navigation visible
- ✅ Desktop top navigation visible
- ✅ Design card iframe thumbnails working
- ✅ Preview pane viewport switching working
- ✅ Export HTML download working
- ✅ Theme toggle persisting to database

## Files Created

### Database
- `prisma/schema.prisma` - Updated with Design, ChatMessage, AppConfig models

### PWA Assets
- `public/manifest.json` - PWA manifest
- `public/sw.js` - Service worker
- `public/icons/icon-192.png` - PWA icon (AI-generated)
- `public/icons/icon-512.png` - PWA icon (AI-generated)

### Libraries
- `src/lib/design-store.ts` - Zustand store
- `src/lib/api.ts` - Client API functions

### API Routes
- `src/app/api/generate/route.ts` - AI generation endpoint
- `src/app/api/designs/route.ts` - Designs list/create
- `src/app/api/designs/[id]/route.ts` - Single design CRUD
- `src/app/api/designs/[id]/messages/route.ts` - Chat messages
- `src/app/api/validate-key/route.ts` - API key validation
- `src/app/api/config/route.ts` - App configuration

### Components
- `src/components/hub/hub-view.tsx` - Hub view
- `src/components/workspace/workspace-view.tsx` - Workspace view
- `src/components/workspace/chat-panel.tsx` - Chat panel
- `src/components/workspace/preview-pane.tsx` - Preview pane
- `src/components/workspace/prompt-input.tsx` - Prompt input
- `src/components/workspace/viewport-switcher.tsx` - Viewport switcher
- `src/components/settings/settings-view.tsx` - Settings view
- `src/components/design-card.tsx` - Design card
- `src/components/mobile-nav.tsx` - Mobile navigation

### Modified Files
- `src/app/page.tsx` - Main app page with navigation and view switching
- `src/app/layout.tsx` - Root layout with PWA meta tags
- `src/app/globals.css` - Custom theme with #c96442 accent and dark mode variables

# Agent Loop, Streaming, and Multi-Provider Architecture

## Task ID: major-refactor
## Agent: Main Developer

## Summary of Changes

### 1. Prisma Schema Updates
- Updated `Design` model to include `viewport` field
- Updated `ChatMessage` model to include `toolName`, `toolCallId`, `metadata` fields for tool call tracking
- Added `Snapshot` model for design snapshots
- Added `Provider` model for multi-provider support
- Removed `apiKey` and `provider` from `AppConfig` (moved to Provider model)
- Ran `prisma db push` successfully

### 2. Provider System (/src/lib/providers/)
- `types.ts` — ProviderConfig, ProviderInstance, WireApi, ModelInfo interfaces
- `registry.ts` — Provider registry (register, get, list, find)
- `anthropic.ts` — Anthropic/Claude provider config
- `openai.ts` — OpenAI/GPT provider config
- `google.ts` — Google/Gemini provider config
- `ollama.ts` — Ollama local provider config
- `openrouter.ts` — OpenRouter provider config
- `index.ts` — Exports and initialization

### 3. Agent Loop + Tools (/src/lib/agent/)
- `virtual-fs.ts` — In-memory virtual filesystem with change tracking
- `agent-loop.ts` — Main agent loop with SSE streaming, tool calling, and iterative execution
- `tools/types.ts` — ToolDefinition, ToolContext, ToolResult, AgentEvent types
- `tools/text-editor.ts` — File create/update/read/delete/list operations
- `tools/tweak-schema.ts` — Declare tweakable design parameters
- `tools/generate-image.ts` — Generate placeholder SVG images
- `tools/read-design-system.ts` — Read design tokens from HTML
- `tools/set-todos.ts` — Set agent task list
- `tools/done.ts` — Signal generation completion
- `tools/index.ts` — Exports all tools

### 4. Skills System (/src/lib/skills/)
- `types.ts` — Skill interface
- `registry.ts` — Skill registry with keyword matching
- 12 skills: landing-page, dashboard, mobile-app, pricing, chat-ui, blog, ecommerce, portfolio, login, slides, glassmorphism, editorial

### 5. Streaming API Endpoint
- `/src/app/api/generate-stream/route.ts` — SSE streaming endpoint
  - Uses ReadableStream for SSE
  - Streams events: thinking, tool_call_start, tool_call_result, text_delta, html_update, tweak_schema, todos, done, error
  - Supports AbortController for cancellation
  - Saves results to database on completion

### 6. Provider API Routes
- `GET /api/providers` — List all providers (built-in + custom)
- `POST /api/providers` — Add custom provider
- `PUT /api/providers/[id]` — Update provider
- `DELETE /api/providers/[id]` — Delete provider
- `POST /api/providers/[id]/test` — Test provider connection
- `GET /api/providers/[id]/models` — List available models

### 7. Frontend Updates
- Updated `design-store.ts` with streaming events, generation steps, tweak schema, abort controller
- Updated `api.ts` with streaming generation function, provider API functions
- Updated `chat-panel.tsx` with tool call cards, thinking indicators, todo display, markdown rendering
- Updated `preview-pane.tsx` with zoom controls, live indicator, refresh, loading skeleton
- Updated `prompt-input.tsx` with cancel button during generation
- Updated `workspace-view.tsx` with streaming consumption, progress bar, cancel support
- Updated `settings-view.tsx` with provider management UI

## Testing Results
- Config API: ✅ Working (returns correct schema without apiKey/provider)
- Designs API: ✅ Working (returns designs with viewport field)
- Providers API: ✅ Working (returns built-in + custom providers)
- Streaming API: ✅ Working (SSE events flowing correctly)
- Frontend: ✅ Page loads and renders correctly

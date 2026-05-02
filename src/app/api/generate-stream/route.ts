import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { runAgentLoop } from "@/lib/agent/agent-loop";
import type { AgentEvent } from "@/lib/agent/tools/types";

export const maxDuration = 120; // Allow up to 120 seconds

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, designId, model } = body;

    if (!prompt || typeof prompt !== "string") {
      return new Response(
        JSON.stringify({ error: "Prompt is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Get config for model preference
    const config = await db.appConfig.findUnique({ where: { id: "default" } });
    const resolvedModel = model || config?.model || "default";

    // Build previous messages context if designId is provided
    let previousMessages: Array<{ role: string; content: string }> = [];
    if (designId) {
      const dbMessages = await db.chatMessage.findMany({
        where: { designId },
        orderBy: { createdAt: "asc" },
        take: 10,
      });
      previousMessages = dbMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
    }

    // Create abort controller for cancellation
    const abortController = new AbortController();

    // Create a TransformStream for SSE
    const encoder = new TextEncoder();
    let buffer = "";

    const stream = new ReadableStream({
      start(controller) {
        // Send events to the client
        const emit = (event: AgentEvent) => {
          try {
            const data = JSON.stringify(event);
            controller.enqueue(encoder.encode(`data: ${data}\n\n`));
          } catch {
            // Stream might be closed
          }
        };

        // Run the agent loop
        runAgentLoop({
          prompt,
          designId: designId || "temp",
          model: resolvedModel,
          previousMessages,
          abortSignal: abortController.signal,
          onEvent: async (event: AgentEvent) => {
            emit(event);

            // Handle special events
            if (event.type === "done" && designId) {
              // Save the final HTML and messages to the database
              try {
                // Save user message
                await db.chatMessage.create({
                  data: { designId, role: "user", content: prompt },
                });

                // Save assistant message
                await db.chatMessage.create({
                  data: { designId, role: "assistant", content: event.html },
                });

                // Update design HTML
                await db.design.update({
                  where: { id: designId },
                  data: {
                    htmlContent: event.html,
                    updatedAt: new Date(),
                  },
                });
              } catch (dbError) {
                console.error("Failed to save to database:", dbError);
              }
            }

            if (event.type === "tool_call_start" && designId) {
              // Save tool call info
              try {
                await db.chatMessage.create({
                  data: {
                    designId,
                    role: "tool",
                    content: event.toolName,
                    toolName: event.toolName,
                    metadata: JSON.stringify(event.args),
                  },
                });
              } catch {
                // Non-critical
              }
            }

            if (event.type === "error") {
              // Close the stream on error
              try {
                controller.close();
              } catch {
                // Already closed
              }
            }

            if (event.type === "done") {
              try {
                controller.close();
              } catch {
                // Already closed
              }
            }
          },
        }).catch((error) => {
          console.error("Agent loop error:", error);
          const errorEvent: AgentEvent = {
            type: "error",
            message: error instanceof Error ? error.message : "Agent loop failed",
          };
          emit(errorEvent);
          try {
            controller.close();
          } catch {
            // Already closed
          }
        });
      },

      cancel() {
        abortController.abort();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Stream endpoint error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "حدث خطأ أثناء التوليد",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}

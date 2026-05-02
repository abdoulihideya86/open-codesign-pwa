import { NextRequest, NextResponse } from "next/server";
import { db } from '@/lib/db';
import "@/lib/providers"; // Initialize provider registry
import { listProviders as listBuiltInProviders } from "@/lib/providers/registry";

// GET /api/providers - List all providers (built-in + custom)
export async function GET() {
  try {
    // Get built-in providers from registry
    const builtIn = listBuiltInProviders().map((p) => ({
      id: p.id,
      name: p.name,
      provider: p.provider,
      wire: p.wire,
      baseUrl: p.baseUrl,
      defaultModel: p.defaultModel,
      isBuiltIn: true,
      description: p.description,
    }));

    // Get custom providers from database
    const custom = await db.provider.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Mask API keys
    const maskedCustom = custom.map((p) => ({
      ...p,
      apiKey: p.apiKey
        ? `${p.apiKey.slice(0, 4)}...${p.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!p.apiKey,
    }));

    return NextResponse.json({ builtIn, custom: maskedCustom });
  } catch (error) {
    console.error("Error fetching providers:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء جلب مزودي الخدمة" },
      { status: 500 }
    );
  }
}

// POST /api/providers - Add a custom provider
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, provider, apiKey, baseUrl, defaultModel, wire, httpHeaders, queryParams } = body;

    if (!name || !provider || !defaultModel) {
      return NextResponse.json(
        { error: "الاسم والمزود والنموذج الافتراضي مطلوبون" },
        { status: 400 }
      );
    }

    const newProvider = await db.provider.create({
      data: {
        name,
        provider,
        apiKey: apiKey || null,
        baseUrl: baseUrl || null,
        defaultModel,
        wire: wire || "openai",
        httpHeaders: httpHeaders ? JSON.stringify(httpHeaders) : null,
        queryParams: queryParams ? JSON.stringify(queryParams) : null,
        isBuiltIn: false,
        isActive: false,
      },
    });

    const safe = {
      ...newProvider,
      apiKey: newProvider.apiKey
        ? `${newProvider.apiKey.slice(0, 4)}...${newProvider.apiKey.slice(-4)}`
        : null,
      hasApiKey: !!newProvider.apiKey,
    };

    return NextResponse.json(safe, { status: 201 });
  } catch (error) {
    console.error("Error creating provider:", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء المزود" },
      { status: 500 }
    );
  }
}

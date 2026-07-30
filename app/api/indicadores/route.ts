import { NextResponse } from "next/server";
import { indicatorSources, parseIndicatorHtml } from "@/lib/indicators/previred";

export const dynamic = "force-dynamic";

export async function GET() {
  const source = indicatorSources[0];

  try {
    const response = await fetch(source.url, {
      cache: "no-store",
      headers: {
        "user-agent": "RemuneracionesChile/0.1"
      }
    });

    if (!response.ok) {
      return NextResponse.json({
        ok: false,
        sourceName: source.name,
        sourceUrl: source.url,
        checkedAt: new Date().toISOString(),
        parameters: {},
        notes: [`La fuente respondio con estado ${response.status}. Ingresa los parametros manualmente.`]
      }, { status: 502 });
    }

    const html = await response.text();
    return NextResponse.json(parseIndicatorHtml(html, source.url));
  } catch (error) {
    return NextResponse.json({
      ok: false,
      sourceName: source.name,
      sourceUrl: source.url,
      checkedAt: new Date().toISOString(),
      parameters: {},
      notes: [
        "No se pudo conectar con la fuente online.",
        error instanceof Error ? error.message : "Error desconocido."
      ]
    }, { status: 502 });
  }
}

import { NextRequest, NextResponse } from "next/server";

const SV_SIZE = "800x600";
const FOV = 60;
const PROMPT = `You are an expert window counter for a property assessment company.

CRITICAL RULES:
1. ONLY count windows on the PRIMARY BUILDING at the CENTER of this image. This is a specific property we are assessing.
2. DO NOT count windows on any neighboring buildings, houses across the street, or buildings in the background.
3. DO NOT count car windows, reflections, skylights, or glass doors.
4. DO NOT count anything in the sky, trees, or sidewalk.
5. Count individual window PANES — if a double-hung window has 2 panes, count 2. If a picture window is one large pane, count 1.
6. If you cannot clearly identify the primary building, set count to 0 and confidence to "low".

The primary building is the one closest to the camera, directly ahead, at the center of the frame.

Return ONLY valid JSON (no markdown, no code fences):
{"count": <number>, "confidence": "high"|"medium"|"low", "windows": [{"x": <center_x 0-1>, "y": <center_y 0-1>, "width": <width 0-1>, "height": <height 0-1>}], "notes": "<what building you see and what you counted>"}`;

async function getSmartHeadings(lat: number, lng: number, key: string): Promise<number[]> {
  const metaUrl = `https://maps.googleapis.com/maps/api/streetview/metadata?location=${lat},${lng}&key=${key}`;
  const res = await fetch(metaUrl);
  const meta = await res.json();

  if (meta.status === "OK" && meta.location) {
    const cameraLat = meta.location.lat;
    const cameraLng = meta.location.lng;

    // Calculate bearing from camera to building
    const dLng = (lng - cameraLng) * Math.PI / 180;
    const lat1 = cameraLat * Math.PI / 180;
    const lat2 = lat * Math.PI / 180;
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;

    return [bearing - 35, bearing, bearing + 35];
  }

  // Fallback: just face forward
  return [0];
}

async function fetchStreetViewImage(lat: number, lng: number, heading: number, key: string): Promise<string | null> {
  const url = `https://maps.googleapis.com/maps/api/streetview?size=${SV_SIZE}&location=${lat},${lng}&heading=${heading}&pitch=10&fov=${FOV}&key=${key}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  return buf.toString("base64");
}

async function analyzeWithGemini(base64: string, geminiKey: string) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`;
  const body = {
    contents: [{
      parts: [
        { text: PROMPT },
        { inlineData: { mimeType: "image/jpeg", data: base64 } },
      ],
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  let text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  // Strip markdown fences
  text = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
  try {
    return JSON.parse(text);
  } catch {
    return { count: 0, confidence: "low", windows: [], notes: "Failed to parse AI response" };
  }
}

export async function POST(req: NextRequest) {
  const { lat, lng } = await req.json();
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY!;
  const geminiKey = process.env.GEMINI_API_KEY!;

  const headings = await getSmartHeadings(lat, lng, mapsKey);

  const perAngle = await Promise.all(
    headings.map(async (heading) => {
      const imageBase64 = await fetchStreetViewImage(lat, lng, heading, mapsKey);
      if (!imageBase64) return null;
      const analysis = await analyzeWithGemini(imageBase64, geminiKey);
      return {
        heading,
        imageBase64,
        count: analysis.count ?? 0,
        confidence: analysis.confidence ?? "low",
        windows: analysis.windows ?? [],
        notes: analysis.notes ?? "",
      };
    })
  );

  const results = perAngle.filter(Boolean) as NonNullable<(typeof perAngle)[number]>[];

  // Take the MAX count from any single angle (all views show the same face)
  const bestView = results.reduce((best, r) => (r.count > best.count ? r : best), results[0]);
  const totalEstimate = bestView?.count ?? 0;

  return NextResponse.json({
    results,
    totalEstimate,
    note: "This is the visible front-face window count. The actual total for all sides of the building may be higher.",
  });
}

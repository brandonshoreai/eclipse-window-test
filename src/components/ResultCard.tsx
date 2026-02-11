"use client";
import type { ViewResult } from "@/app/page";

const HEADING_LABELS: Record<number, string> = {
  0: "North", 90: "East", 180: "South", 270: "West",
};

export default function ResultCard({ result }: { result: ViewResult }) {
  return (
    <div className="bg-white rounded-card shadow-md border border-gray-100 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <span className="font-semibold">{HEADING_LABELS[result.heading] ?? `${result.heading}°`} View</span>
        <span className="text-sm text-gray-500">
          {result.count} windows · {result.confidence} confidence
        </span>
      </div>
      <div className="relative" style={{ aspectRatio: "800/600" }}>
        <img
          src={`data:image/jpeg;base64,${result.imageBase64}`}
          alt={`Street view ${result.heading}°`}
          className="w-full h-full object-cover"
        />
        {result.windows.map((w, i) => (
          <div
            key={i}
            className="absolute border-2 border-accent flex items-start justify-start"
            style={{
              left: `${(w.x - w.width / 2) * 100}%`,
              top: `${(w.y - w.height / 2) * 100}%`,
              width: `${w.width * 100}%`,
              height: `${w.height * 100}%`,
              backgroundColor: "rgba(255, 59, 48, 0.15)",
            }}
          >
            <span className="text-[9px] font-bold text-white bg-accent px-1 rounded-br leading-tight">
              {i + 1}
            </span>
          </div>
        ))}
      </div>
      {result.notes && (
        <p className="px-5 py-3 text-sm text-gray-500">{result.notes}</p>
      )}
    </div>
  );
}

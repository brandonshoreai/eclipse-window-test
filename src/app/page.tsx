"use client";
import { useState } from "react";
import AddressSearch from "@/components/AddressSearch";
import ResultCard from "@/components/ResultCard";
import Summary from "@/components/Summary";

export interface WindowBox {
  x: number; y: number; width: number; height: number;
}

export interface ViewResult {
  heading: number;
  imageBase64: string;
  count: number;
  confidence: string;
  windows: WindowBox[];
  notes: string;
}

export default function Home() {
  const [results, setResults] = useState<ViewResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [address, setAddress] = useState("");

  const handleSelect = async (addr: string, lat: number, lng: number) => {
    setAddress(addr);
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch("/api/count-windows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr, lat, lng }),
      });
      const data = await res.json();
      if (data.results) setResults(data.results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const totalWindows = results.reduce((s, r) => s + r.count, 0);

  return (
    <main className="max-w-4xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold tracking-tight mb-3">Eclipse</h1>
        <p className="text-lg text-gray-500">AI-powered window counting for any building</p>
      </div>

      <AddressSearch onSelect={handleSelect} />

      {loading && (
        <div className="flex flex-col items-center mt-16 gap-4">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-accent rounded-full animate-spin" />
          <p className="text-gray-500">Analyzing street views…</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <>
          <Summary address={address} totalWindows={totalWindows} views={results.length} />
          <div className="grid gap-6 mt-8">
            {results.map((r, i) => (
              <ResultCard key={i} result={r} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

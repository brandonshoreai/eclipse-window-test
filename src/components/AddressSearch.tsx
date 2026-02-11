"use client";
import { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  onSelect: (address: string, lat: number, lng: number) => void;
}

declare global {
  interface Window {
    google: typeof google;
    initGoogleMaps: () => void;
  }
}

export default function AddressSearch({ onSelect }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const [loaded, setLoaded] = useState(false);

  const initAutocomplete = useCallback(() => {
    if (!inputRef.current || !window.google) return;
    const ac = new window.google.maps.places.Autocomplete(inputRef.current, {
      types: ["address"],
    });
    ac.addListener("place_changed", () => {
      const place = ac.getPlace();
      if (place.geometry?.location) {
        onSelect(
          place.formatted_address ?? inputRef.current!.value,
          place.geometry.location.lat(),
          place.geometry.location.lng()
        );
      }
    });
    autocompleteRef.current = ac;
  }, [onSelect]);

  useEffect(() => {
    if (window.google) {
      setLoaded(true);
      initAutocomplete();
      return;
    }
    fetch("/api/maps-key")
      .then((r) => r.json())
      .then(({ key }) => {
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?key=${key}&libraries=places&callback=initGoogleMaps`;
        script.async = true;
        window.initGoogleMaps = () => {
          setLoaded(true);
          initAutocomplete();
        };
        document.head.appendChild(script);
      });
  }, [initAutocomplete]);

  useEffect(() => {
    if (loaded) initAutocomplete();
  }, [loaded, initAutocomplete]);

  return (
    <div className="max-w-xl mx-auto">
      <input
        ref={inputRef}
        type="text"
        placeholder="Enter a building address…"
        className="w-full px-6 py-4 text-lg rounded-card border border-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-all"
      />
    </div>
  );
}

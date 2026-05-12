"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { geoAlbersUsa, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { Locate, Loader2, MapPin } from "lucide-react";
import { clipLocation } from "@/lib/bri";
import type { BriExample } from "@/lib/types";

const TOPO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";
const W = 460;
const H = 270;
const US_WIDTH_MILES = 2680;

// Approximate centroid (lat/lng) for each mock state.
const STATE_COORDS: Record<string, { lat: number; lng: number }> = {
  Texas: { lat: 31.05, lng: -99.0 },
  California: { lat: 36.7, lng: -119.4 },
  Florida: { lat: 27.7, lng: -81.5 },
  Illinois: { lat: 40.0, lng: -89.0 },
  "New York": { lat: 42.9, lng: -75.5 },
  Ohio: { lat: 40.4, lng: -82.7 },
  Georgia: { lat: 32.6, lng: -83.4 },
  Arizona: { lat: 34.0, lng: -111.5 },
  Washington: { lat: 47.5, lng: -120.7 },
  Colorado: { lat: 39.0, lng: -105.5 },
  Massachusetts: { lat: 42.2, lng: -71.5 },
  Pennsylvania: { lat: 41.2, lng: -77.2 },
};

const projection = geoAlbersUsa()
  .scale(580)
  .translate([W / 2, H / 2 + 4]);
const pathGen = geoPath(projection);
const milesToPx = (miles: number) => miles * (W / US_WIDTH_MILES);

function haversineMiles(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 3958.8;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

interface UserLocation {
  city: string;
  region: string;
  region_code: string;
  latitude: number;
  longitude: number;
}

type StateFeature = Feature<Geometry, { name?: string }>;

export function LocationMap({ clips }: { clips: BriExample[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedStatesKey = searchParams.getAll("state").join("|");
  const selectedStates = useMemo(
    () => new Set(selectedStatesKey ? selectedStatesKey.split("|") : []),
    [selectedStatesKey],
  );

  const [states, setStates] = useState<StateFeature[]>([]);
  const [user, setUser] = useState<UserLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [radius, setRadius] = useState(600);

  function toggleState(state: string) {
    const existing = searchParams.getAll("state");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("state");
    const next = existing.includes(state)
      ? existing.filter((s) => s !== state)
      : [...existing, state];
    next.forEach((s) => params.append("state", s));
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/", { scroll: false });
    // Scroll the library section into view so the filtered results are obvious.
    setTimeout(() => {
      document
        .getElementById("library")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  useEffect(() => {
    let cancelled = false;
    fetch(TOPO_URL)
      .then((r) => r.json())
      .then((topo: Topology) => {
        if (cancelled) return;
        const fc = feature(
          topo,
          topo.objects.states as GeometryCollection<{ name?: string }>,
        ) as unknown as FeatureCollection<Geometry, { name?: string }>;
        setStates(fc.features);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load map");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stateCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of clips) {
      const s = clipLocation(c).state;
      m.set(s, (m.get(s) ?? 0) + 1);
    }
    return m;
  }, [clips]);

  const userPos = useMemo(() => {
    if (!user) return null;
    return projection([user.longitude, user.latitude]) ?? null;
  }, [user]);

  function getLocation() {
    setLoadingUser(true);
    setError(null);
    fetch("https://ipapi.co/json/")
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then((d: UserLocation & { error?: boolean; reason?: string }) => {
        if (d.error || typeof d.latitude !== "number")
          throw new Error(d.reason || "no location");
        setUser(d);
      })
      .catch(() => setError("Could not detect your location"))
      .finally(() => setLoadingUser(false));
  }

  // Auto-detect on mount so the user doesn't have to click anything.
  useEffect(() => {
    getLocation();
  }, []);

  const radiusPx = milesToPx(radius);
  const nearbyCount = user
    ? Array.from(stateCounts.entries()).reduce((acc, [state, count]) => {
        const coords = STATE_COORDS[state];
        if (!coords) return acc;
        return haversineMiles(
          { lat: user.latitude, lng: user.longitude },
          coords,
        ) <= radius
          ? acc + count
          : acc;
      }, 0)
    : 0;

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-bri-ink">
          <MapPin className="h-4 w-4 text-bri-blue" />
          Clips across the country
        </h3>
        {!user ? (
          <button
            type="button"
            onClick={getLocation}
            disabled={loadingUser}
            className="inline-flex items-center gap-1 rounded-md bg-bri-blue px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-bri-blue/90 disabled:opacity-60"
          >
            {loadingUser ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Locate className="h-3 w-3" />
            )}
            Find near me
          </button>
        ) : (
          <span className="text-[11px] text-bri-muted">
            You are in{" "}
            <span className="font-semibold text-bri-ink">
              {user.city}, {user.region_code}
            </span>
          </span>
        )}
      </div>

      <div className="relative flex-1 overflow-visible">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          overflow="visible"
          role="img"
          aria-label="US map of clips by state"
        >
          <defs>
            <radialGradient id="userPulse" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1c3360" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#1c3360" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g>
            {states.map((f, i) => {
              const stateName = f.properties?.name ?? "";
              const hasClips = stateCounts.has(stateName);
              return (
                <path
                  key={i}
                  d={pathGen(f) ?? ""}
                  fill={hasClips ? "#E3ECF6" : "#F1F5F9"}
                  stroke="#CBD5E1"
                  strokeWidth={0.5}
                />
              );
            })}
          </g>

          {userPos && (
            <g>
              <circle
                cx={userPos[0]}
                cy={userPos[1]}
                r={radiusPx}
                fill="url(#userPulse)"
                stroke="#1c3360"
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
              <circle
                cx={userPos[0]}
                cy={userPos[1]}
                r={5}
                fill="#1c3360"
                stroke="white"
                strokeWidth={1.5}
              />
            </g>
          )}

          {Array.from(stateCounts.entries()).map(([state, count]) => {
            const coords = STATE_COORDS[state];
            if (!coords) return null;
            const pos = projection([coords.lng, coords.lat]);
            if (!pos) return null;
            const selected = selectedStates.has(state);
            const inside = user
              ? haversineMiles(
                  { lat: user.latitude, lng: user.longitude },
                  coords,
                ) <= radius
              : true;
            const fill = selected
              ? "#1c3360"
              : inside
                ? "#ff8300"
                : "#94a3b8";
            const r = selected ? 9 : 8;
            return (
              <g
                key={state}
                role="button"
                tabIndex={0}
                onClick={() => toggleState(state)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleState(state);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <title>{`${state}: ${count} clip${count === 1 ? "" : "s"} — click to filter`}</title>
                {selected && (
                  <circle
                    cx={pos[0]}
                    cy={pos[1]}
                    r={14}
                    fill="#1c3360"
                    fillOpacity={0.15}
                  />
                )}
                <circle
                  cx={pos[0]}
                  cy={pos[1] + 1.5}
                  r={r - 1}
                  fill="rgba(0,0,0,0.18)"
                />
                <circle
                  cx={pos[0]}
                  cy={pos[1]}
                  r={r}
                  fill={fill}
                  stroke={selected ? "#ff8300" : "white"}
                  strokeWidth={selected ? 2 : 1.5}
                  className="transition-all"
                />
                <text
                  x={pos[0]}
                  y={pos[1] + 0.5}
                  fontSize={9}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="white"
                  pointerEvents="none"
                >
                  {count}
                </text>
              </g>
            );
          })}
        </svg>

        {states.length === 0 && !error && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-bri-muted" />
          </div>
        )}
        {error && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-[11px] text-bri-vice">
            {error}
          </div>
        )}
      </div>

      {user ? (
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-bri-muted">Radius</span>
            <input
              type="range"
              min={100}
              max={2500}
              step={50}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="flex-1 accent-bri-blue"
              aria-label="Search radius in miles"
            />
            <span className="w-16 text-right font-semibold tabular-nums text-bri-ink">
              {radius} mi
            </span>
          </div>
          <div className="text-[11px] text-bri-muted">
            <span className="font-semibold text-bri-ink">{nearbyCount}</span>{" "}
            clip{nearbyCount === 1 ? "" : "s"} within {radius} mi of {user.city}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-[11px] leading-snug text-bri-muted">
          Tap <span className="font-semibold text-bri-ink">Find near me</span>{" "}
          to draw a radius around your location and see which clips are
          nearest.
        </p>
      )}
    </div>
  );
}

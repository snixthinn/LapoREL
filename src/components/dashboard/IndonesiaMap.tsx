"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { GeoJSON as LeafletGeoJSON, LatLngBounds, Map as LeafletMap } from "leaflet";
import { IconMinus, IconPlus, IconReset } from "@/components/ui/Icons";
import { IntensityBadge } from "@/components/ui/Badges";
import { titleCase } from "@/lib/format";
import { binFor, colorFor, type MapBin, type ProvinceStat } from "./types";

type Props = {
  provinces: ProvinceStat[];
  bins: MapBin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

function escapeHtml(input: string) {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function IndonesiaMap({ provinces, bins, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LeafletGeoJSON | null>(null);
  const boundsRef = useRef<LatLngBounds | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const latest = useRef({ provinces, bins, selectedId, onSelect });
  latest.current = { provinces, bins, selectedId, onSelect };

  const restyle = () => {
    const { provinces, bins, selectedId } = latest.current;
    layerRef.current?.eachLayer((l) => {
      const layer = l as unknown as {
        feature: { properties: { code: string } };
        setStyle: (s: object) => void;
        bringToFront: () => void;
      };
      const id = layer.feature.properties.code;
      const count = provinces.find((p) => p.id === id)?.count ?? 0;
      const isSelected = id === selectedId;
      layer.setStyle({
        fillColor: colorFor(count, bins),
        fillOpacity: 1,
        color: isSelected ? "#081226" : count === 0 ? "#94A3B8" : "#1E293B",
        weight: isSelected ? 3.2 : count === 0 ? 0.9 : 1.25,
      });
      if (isSelected) layer.bringToFront();
    });
  };

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    (async () => {
      const L = (await import("leaflet")).default;
      const res = await fetch("/geo/provinces.geojson");
      const geo = await res.json();
      if (cancelled || !containerRef.current || mapRef.current) return;

      const map = L.map(containerRef.current, {
        zoomSnap: 0.25,
        minZoom: 3,
        maxZoom: 8,
        zoomControl: false,
        attributionControl: false,
        maxBounds: [[-15, 92], [9, 146]],
      });
      L.control.attribution({ prefix: false }).addAttribution("Batas provinsi: BIG/Dukcapil").addTo(map);

      const layer = L.geoJSON(geo, {
        onEachFeature: (feature, l) => {
          const id = feature.properties.code as string;
          const pathLayer = l as unknown as { setStyle: (s: object) => void; bringToFront: () => void };
          l.bindTooltip("", { sticky: true, direction: "top", offset: [0, -8] });
          l.on("click", () => latest.current.onSelect(id));
          l.on("mouseover", () => {
            setHoveredId(id);
            const p = latest.current.provinces.find((x) => x.id === id);
            const count = p?.count ?? 0;
            const bin = binFor(count, latest.current.bins);
            const name = escapeHtml(titleCase(p?.name ?? id));
            const cat = escapeHtml(`${bin.category} (${bin.label})`);
            l.setTooltipContent(
              `<div class="map-tip"><strong>${name}</strong><span>${count.toLocaleString("id-ID")} laporan terverifikasi</span><span class="map-tip-cat"><i style="background:${bin.color}"></i>${cat}</span></div>`
            );
            l.openTooltip();
            pathLayer.setStyle({ weight: 2.6, color: "#081226" });
            pathLayer.bringToFront();
          });
          l.on("mouseout", () => {
            setHoveredId((cur) => (cur === id ? null : cur));
            const count = latest.current.provinces.find((x) => x.id === id)?.count ?? 0;
            const selected = latest.current.selectedId === id;
            pathLayer.setStyle({
              color: selected ? "#081226" : count === 0 ? "#94A3B8" : "#1E293B",
              weight: selected ? 3.2 : count === 0 ? 0.9 : 1.25,
            });
          });
        },
      }).addTo(map);

      const bounds = layer.getBounds();
      map.fitBounds(bounds, { padding: [10, 10] });
      mapRef.current = map;
      layerRef.current = layer;
      boundsRef.current = bounds;
      restyle();

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        observer = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
          if (boundsRef.current) {
            map.fitBounds(boundsRef.current, { padding: [10, 10], animate: false });
          }
        });
        observer.observe(containerRef.current);
      }
    })();
    return () => {
      cancelled = true;
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
      boundsRef.current = null;
    };
  }, []);

  useEffect(restyle, [provinces, bins, selectedId]);

  function resetView() {
    if (mapRef.current && boundsRef.current) {
      mapRef.current.fitBounds(boundsRef.current, { padding: [10, 10] });
    }
  }

  const focusId = hoveredId ?? selectedId;
  const focusProvince = focusId
    ? provinces.find((p) => p.id === focusId)
    : provinces.find((p) => p.count > 0) ?? null;
  const focusBin = focusProvince ? binFor(focusProvince.count, bins) : null;

  return (
    <div className="map-wrap">
      <div
        ref={containerRef}
        className="map-box"
        role="img"
        aria-label="Peta sebaran laporan terverifikasi per provinsi. Gunakan daftar provinsi atau Tabel data untuk navigasi keyboard."
      />
      {focusProvince && focusBin && (
        <div className="map-callout" aria-live="polite">
          <span className="map-callout-label">
            {hoveredId ? "Sorotan Peta" : selectedId ? "Provinsi Terpilih" : "Aktivitas Tertinggi"}
          </span>
          <strong className="map-callout-name">{titleCase(focusProvince.name)}</strong>
          <div className="map-callout-cat">
            <span className="swatch" style={{ background: focusBin.color }} aria-hidden="true" />
            <span>
              {focusBin.category} ({focusBin.label})
            </span>
          </div>
          <div className="map-callout-meta">
            <span className="num">{focusProvince.count.toLocaleString("id-ID")} laporan terverifikasi</span>
            {focusProvince.dominantIntensity && <IntensityBadge intensity={focusProvince.dominantIntensity} />}
          </div>
        </div>
      )}
      <div className="map-controls" role="group" aria-label="Kontrol tampilan peta">
        <button
          type="button"
          className="map-ctrl-btn"
          aria-label="Perbesar peta"
          title="Perbesar peta"
          onClick={() => mapRef.current?.zoomIn()}
        >
          <IconPlus />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          aria-label="Perkecil peta"
          title="Perkecil peta"
          onClick={() => mapRef.current?.zoomOut()}
        >
          <IconMinus />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          aria-label="Atur ulang posisi peta"
          title="Atur ulang posisi peta"
          onClick={resetView}
        >
          <IconReset />
        </button>
      </div>
    </div>
  );
}

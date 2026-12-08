"use client";

import { useState } from "react";
import Image from "next/image";
import { Monitor } from "lucide-react";
import { GalleryItem } from "@/lib/data/boilerplate-details";

export function ImageGallery({ items }: { items: GalleryItem[] }) {
  const [active, setActive] = useState(0);
  const current = items[active];

  return (
    <div className="flex flex-col gap-space-sm bg-surface-container-low p-space-sm rounded-xl border border-outline-variant/20">
      {/* Aperçu principal */}
      <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-surface-container group shadow-xl border border-outline-variant/20">
        <Image
          src={current.src}
          alt={current.alt}
          fill
          priority
          className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          sizes="(max-width: 1024px) 100vw, 800px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/90 via-transparent to-transparent flex items-end p-space-md pointer-events-none">
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex items-center gap-space-sm">
              <span className="w-2 h-2 rounded-full bg-[#FFD700] animate-pulse" />
              <span className="font-label-md text-label-md text-on-surface font-medium">
                {current.caption}
              </span>
            </div>
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded bg-surface-container-highest/80 backdrop-blur-md text-on-surface text-label-sm font-code">
              <Monitor size={14} />
              1440x900
            </div>
          </div>
        </div>
      </div>

      {/* Vignettes */}
      <div className="grid grid-cols-3 gap-space-sm">
        {items.map((item, i) => {
          const isActive = i === active;
          return (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={`Afficher : ${item.thumbLabel}`}
              aria-pressed={isActive}
              className={`group relative aspect-[16/10] rounded-lg overflow-hidden transition-all text-left ${
                isActive ? "ring-2 ring-[#FFD700] ring-offset-1 ring-offset-surface-container-low" : ""
              }`}
              type="button"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                sizes="200px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/80 via-transparent to-transparent flex items-end p-2">
                <span className="font-label-sm text-label-sm text-on-surface drop-shadow-md">
                  {item.thumbLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

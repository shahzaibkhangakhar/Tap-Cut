"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { getService, type Service } from "@/config/salon";
import { shades } from "@/config/shades";
import { duration, price } from "@/lib/time";
import { ShadePicker } from "./shade-picker";

const StudioScene = dynamic(() => import("./three/studio-scene"), { ssr: false });

const lengths = [
  { id: "short", name: "Jaw", value: 0.42 },
  { id: "medium", name: "Shoulder", value: 0.68 },
  { id: "long", name: "Long", value: 1 },
];
const textures = [
  { id: "straight", name: "Straight", wave: 0.015, freq: 1.4 },
  { id: "wavy", name: "Wavy", wave: 0.11, freq: 3.1 },
  { id: "curly", name: "Curly", wave: 0.15, freq: 5 },
];

export function Studio() {
  const [length, setLength] = useState(lengths[2]);
  const [texture, setTexture] = useState(textures[1]);
  const [shade, setShade] = useState(shades[0]);

  const cut = getService(texture.id === "curly" ? "cut-curly" : length.id === "short" ? "cut-short" : "cut-long");
  const colour = getService("colour-full");

  return (
    <section id="studio" className="on-ink bg-ink text-paper">
      <div className="wrap grid gap-x-16 md:grid-cols-2">
        <div className="relative h-[28rem] md:order-2 md:h-[46rem]" aria-hidden="true">
          <StudioScene look={{ length: length.value, wave: texture.wave, freq: texture.freq, shade }} />
        </div>
        <div className="self-center pb-16 md:py-24">
          <h2 className="text-[clamp(2.25rem,4.4vw,4rem)]">Try a look before you sit down</h2>
          <p className="mt-5 max-w-md text-lg text-mist">
            Set the length, texture and shade. We will match it to the right appointment.
          </p>
          <div className="mt-9 grid gap-6">
            <Options label="Length" items={lengths} value={length} onChange={setLength} />
            <Options label="Texture" items={textures} value={texture} onChange={setTexture} />
            <div>
              <p className="mb-1 font-medium">Shade: {shade.name}</p>
              <div className="-ml-1.5"><ShadePicker value={shade} onChange={setShade} label="Shade" /></div>
            </div>
          </div>
          <ul className="mt-9 max-w-md border-t border-paper/25" aria-live="polite">
            {cut && <Match service={cut} reason="For the shape" />}
            {colour && <Match service={colour} reason="For the shade" />}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Options<T extends { id: string; name: string }>(props: {
  label: string; items: T[]; value: T; onChange: (item: T) => void;
}) {
  return (
    <div role="group" aria-label={props.label}>
      <p className="mb-2 font-medium">{props.label}</p>
      <div className="flex flex-wrap gap-2">
        {props.items.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === props.value.id}
            onClick={() => props.onChange(item)}
            className="min-h-11 rounded-md border border-paper/45 px-4 transition-colors hover:border-paper aria-pressed:border-paper aria-pressed:bg-paper aria-pressed:text-ink"
          >
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Match({ service, reason }: { service: Service; reason: string }) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-paper/25 py-4">
      <div>
        <p className="text-mist">{reason}</p>
        <p className="font-display text-xl font-semibold">{service.name}</p>
        <p className="text-mist">{duration(service.minutes)}, {service.from && "from "}{price(service.price)}</p>
      </div>
      <Link href={`/book?service=${service.id}`} className="link py-2 font-semibold" aria-label={`Book ${service.name}`}>Book</Link>
    </li>
  );
}

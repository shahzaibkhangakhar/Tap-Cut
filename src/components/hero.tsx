"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { shades } from "@/config/shades";
import { ShadePicker } from "./shade-picker";

const HeroScene = dynamic(() => import("./three/hero-scene"), { ssr: false });

export function Hero() {
  const [shade, setShade] = useState(shades[0]);
  return (
    <section className="relative h-[calc(100svh-4rem)] min-h-[38rem] overflow-hidden bg-mist">
      <div aria-hidden="true"><HeroScene shade={shade} /></div>
      <div className="wrap pointer-events-none relative flex h-full flex-col justify-end pb-8 md:pb-14">
        <h1 className="max-w-[8.5em] text-[clamp(2.75rem,6.4vw,6.25rem)]">Good hair starts with a tap.</h1>
        <p className="mt-5 max-w-[25rem] text-lg">
          Choose a service, a stylist and a time. No account, no phone call.
        </p>
        <div className="pointer-events-auto mt-7 flex w-fit flex-wrap items-center gap-3">
          <Link href="/book" className="button">Book a visit</Link>
          <Link href="#prices" className="button button-quiet">See prices</Link>
        </div>
        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 md:mt-10">
          <p className="font-medium">Tap the hair to cut it. Change its colour:</p>
          <ShadePicker value={shade} onChange={setShade} label="Hair colour" />
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect } from "react";
import { MetaPixelEvent } from "@/components/MetaPixel";

/**
 * Meta Pixel "Lead" for a first waitlist signup. Rendered by the thank-you
 * pages when the form sent the visitor there with ?new=1; like every pixel
 * event it is only sent with marketing consent. The marker is then taken
 * out of the address bar, so reloading or sharing the page doesn't count
 * the signup again.
 */
export default function WaitlistLeadPixel({ source }: { source: string }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("new")) return;
    url.searchParams.delete("new");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  return <MetaPixelEvent event="Lead" params={{ content_name: source }} />;
}

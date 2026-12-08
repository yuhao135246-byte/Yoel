"use client";

import { useEffect, useRef, useState } from "react";

export function SiteIntro() {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"hidden" | "playing" | "fading">("hidden");
  const visible = phase !== "hidden";

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("playing");
    }
  }, []);

  useEffect(() => {
    if (!visible) return;

    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const retryPlayback = () => {
      void video.current?.play().catch(() => {});
    };
    document.addEventListener("WeixinJSBridgeReady", retryPlayback);
    const timeout = window.setTimeout(() => setPhase("fading"), 12_000);
    return () => {
      document.removeEventListener("WeixinJSBridgeReady", retryPlayback);
      window.clearTimeout(timeout);
      document.body.style.overflow = overflow;
    };
  }, [visible]);

  useEffect(() => {
    if (phase !== "fading") return;
    const timeout = window.setTimeout(() => setPhase("hidden"), 300);
    return () => window.clearTimeout(timeout);
  }, [phase]);

  if (!visible) return null;

  const finish = () => setPhase("fading");

  return (
    <div
      className={`fixed inset-0 z-[999999] grid place-items-center bg-black transition-opacity duration-300 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <video
        ref={video}
        src="/assets/Cover-intro.mp4"
        className="h-full w-full object-contain"
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-hidden="true"
        onEnded={finish}
        onError={finish}
      />
      <button
        type="button"
        onClick={finish}
        className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] min-h-11 border border-white/50 bg-black/50 px-4 text-sm text-white"
      >
        跳过
      </button>
    </div>
  );
}

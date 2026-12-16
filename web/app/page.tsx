"use client";

import { HeroSection } from "@/components/landing/hero-section";
import { StatsStrip } from "@/components/landing/stats-strip";
import { ArcadeFloor } from "@/components/landing/arcade-floor";
import { HowItWorks } from "@/components/landing/how-it-works";
import { FairnessSection } from "@/components/landing/fairness-section";
import { LiveFloor } from "@/components/landing/live-floor";
import { ThesisSection } from "@/components/landing/thesis-section";
import { BuildersSection } from "@/components/landing/builders-section";
import { useLobby } from "@/components/landing/use-lobby";

export default function HomePage() {
  const lobby = useLobby();

  return (
    <>
      <HeroSection />
      <StatsStrip lobby={lobby} />
      <ArcadeFloor lobby={lobby} />
      <HowItWorks />
      <FairnessSection />
      <LiveFloor lobby={lobby} />
      <ThesisSection />
      <BuildersSection />
    </>
  );
}

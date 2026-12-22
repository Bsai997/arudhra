"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "./prize-wheel.css";

const demoEnabled = process.env.NODE_ENV === "development";
const motionQuery = "(prefers-reduced-motion: reduce)";
const topSpeed = .54; // Degrees per millisecond.
const accelerationTime = 850;
const brakingTime = 1800;

type WheelMotion = { angle: number; time: number; reduced: boolean; brakingFrom?: number };

function positionAt(motion: WheelMotion, now: number) {
  const elapsed = Math.max(0, now - motion.time);
  if (motion.reduced) return { angle: motion.angle, speed: 0 };
  if (motion.brakingFrom !== undefined) {
    const t = Math.min(elapsed, brakingTime);
    return {
      angle: motion.angle + motion.brakingFrom * t * (1 - t / (2 * brakingTime)),
      speed: motion.brakingFrom * (1 - t / brakingTime),
    };
  }
  const accelerating = Math.min(elapsed, accelerationTime);
  return {
    angle: motion.angle + topSpeed * (accelerating ** 2 / (2 * accelerationTime) + elapsed - accelerating),
    speed: topSpeed * accelerating / accelerationTime,
  };
}

export function PrizeWheel() {
  const wheelRef = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);
  const motion = useRef<WheelMotion | null>(null);
  const angle = useRef(0);
  const [phase, setPhase] = useState<"idle" | "spinning" | "stopping">("idle");

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    function freezeForReducedMotion() {
      if (!preference.matches || !motion.current) return;
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      motion.current = null;
      setPhase("idle");
    }
    preference.addEventListener("change", freezeForReducedMotion);
    return () => {
      preference.removeEventListener("change", freezeForReducedMotion);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      motion.current = null;
    };
  }, []);

  function tick(now: number) {
    frame.current = null;
    const active = motion.current;
    const wheel = wheelRef.current;
    if (!active || !wheel) return;

    const position = positionAt(active, now);
    angle.current = position.angle % 360;
    wheel.style.transform = `rotate(${angle.current}deg)`;
    if (active.brakingFrom !== undefined && position.speed === 0) {
      motion.current = null;
      setPhase("idle");
      return;
    }
    frame.current = requestAnimationFrame(tick);
  }

  function start() {
    if (!demoEnabled || motion.current) return;
    const reduced = window.matchMedia(motionQuery).matches;
    motion.current = { angle: angle.current, time: performance.now(), reduced };
    setPhase("spinning");
    if (!reduced) frame.current = requestAnimationFrame(tick);
  }

  function stop() {
    const active = motion.current;
    if (!demoEnabled || !active || active.brakingFrom !== undefined) return;
    if (active.reduced) {
      motion.current = null;
      setPhase("idle");
      return;
    }

    const time = performance.now();
    const current = positionAt(active, time);
    motion.current = { angle: current.angle, time, reduced: false, brakingFrom: current.speed };
    setPhase("stopping");
  }

  return (
    <section className="rewards-panel mt-6" aria-label="Arudra prize wheel">
      <div className="rewards-art">
        <div className="rewards-wheel-stage">
          <div className="rewards-wheel-disc">
            <div ref={wheelRef} className="rewards-wheel-rotor">
              <Image src="/promotions/prize-wheel.png" alt="Arudra prize wheel" width={768} height={768} sizes="(max-width: 432px) calc(100vw - 32px), 400px" />
            </div>
          </div>
          <Image src="/promotions/wheel-pointer.png" alt="" width={768} height={768} sizes="60px" className="rewards-pointer" />
        </div>
        <Image src="/promotions/wheel-stand.png" alt="" width={2172} height={724} sizes="320px" className="rewards-stand" />
      </div>
      <div className="rewards-controls">
        <button type="button" className="rewards-button rewards-start" onClick={start}
          disabled={!demoEnabled || phase !== "idle"} aria-describedby="rewards-availability">Start</button>
        <button type="button" className="rewards-button rewards-stop" onClick={stop}
          disabled={!demoEnabled || phase !== "spinning"} aria-describedby="rewards-availability">Stop</button>
      </div>
      <p id="rewards-availability" className="rewards-availability">
        {demoEnabled ? "Demo only. No rewards are issued." : "Wheel controls are unavailable."}
      </p>
      <span role="status" className="sr-only">
        {phase === "spinning" ? "Wheel started." : phase === "stopping" ? "Wheel slowing down." : "Wheel stationary."}
      </span>
    </section>
  );
}

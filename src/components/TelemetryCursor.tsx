"use client";

import { useEffect, useRef } from "react";

import { gsap, MQ } from "@/lib/gsap";
import { damp, pad } from "@/lib/math";

const IDLE_SIZE = 30;
const HOVER_SIZE = 46;
const SNAP_PADDING = 7;
const INTERACTIVE = "a, button, [role='button'], [data-cursor], [data-magnetic], input, label, summary";

/**
 * Custom telemetry cursor (fine pointers only):
 *   • amber dot locked 1:1 to the pointer
 *   • four reticle brackets that trail the pointer, widen over interactive
 *     elements and SNAP onto the bounds of `[data-magnetic]` targets
 *   • live X/Y coordinate readout + contextual label from `data-cursor`
 *
 * Everything moves with `transform` writes from a single gsap.ticker callback —
 * no React state, no layout.
 */
export default function TelemetryCursor() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !window.matchMedia(MQ.fine).matches) return;

    const dot = el.querySelector<HTMLElement>(".tc-dot");
    const corners = {
      tl: el.querySelector<HTMLElement>(".tc-tl"),
      tr: el.querySelector<HTMLElement>(".tc-tr"),
      bl: el.querySelector<HTMLElement>(".tc-bl"),
      br: el.querySelector<HTMLElement>(".tc-br"),
    };
    const readout = el.querySelector<HTMLElement>(".tc-readout");
    const xy = el.querySelector<HTMLElement>(".tc-xy");
    const label = el.querySelector<HTMLElement>(".tc-label");
    if (!dot || !corners.tl || !corners.tr || !corners.bl || !corners.br || !readout || !xy || !label) return;

    const { tl, tr, bl, br } = corners;
    const html = document.documentElement;
    html.classList.add("has-telemetry-cursor");

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const reticle = { x: pointer.x, y: pointer.y, w: IDLE_SIZE, h: IDLE_SIZE };
    let hovered: HTMLElement | null = null;
    let snapped: HTMLElement | null = null;
    let pressed = false;
    let lastText = "";

    const setHover = (target: HTMLElement | null) => {
      if (target === hovered) return;
      hovered = target;
      snapped = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      const text = target?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? "";
      label.textContent = text ? `▸ ${text}` : "";
      el.classList.toggle("has-label", Boolean(text));
      el.classList.toggle("is-active", Boolean(target));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      el.classList.add("is-visible");
    };
    const onOver = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(INTERACTIVE) : null;
      setHover(target);
    };
    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };
    const onLeave = () => el.classList.remove("is-visible");

    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 1 / 20);

      let tx = pointer.x;
      let ty = pointer.y;
      let tw = hovered ? HOVER_SIZE : IDLE_SIZE;
      let th = tw;

      if (snapped) {
        if (!snapped.isConnected) {
          setHover(null);
        } else {
          const rect = snapped.getBoundingClientRect();
          tx = rect.left + rect.width / 2;
          ty = rect.top + rect.height / 2;
          tw = rect.width + SNAP_PADDING * 2;
          th = rect.height + SNAP_PADDING * 2;
        }
      }
      if (pressed) {
        tw -= 8;
        th -= 8;
      }

      const follow = snapped ? 16 : 22;
      reticle.x = damp(reticle.x, tx, follow, dt);
      reticle.y = damp(reticle.y, ty, follow, dt);
      reticle.w = damp(reticle.w, tw, 14, dt);
      reticle.h = damp(reticle.h, th, 14, dt);

      const left = reticle.x - reticle.w / 2;
      const right = reticle.x + reticle.w / 2;
      const top = reticle.y - reticle.h / 2;
      const bottom = reticle.y + reticle.h / 2;

      dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      tl.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      tr.style.transform = `translate3d(${right.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      bl.style.transform = `translate3d(${left.toFixed(1)}px, ${bottom.toFixed(1)}px, 0)`;
      br.style.transform = `translate3d(${right.toFixed(1)}px, ${bottom.toFixed(1)}px, 0)`;

      // Keep the readout inside the viewport.
      const flipX = pointer.x > window.innerWidth - 150;
      const flipY = pointer.y > window.innerHeight - 60;
      readout.style.transform = `translate3d(${pointer.x + (flipX ? -112 : 20)}px, ${pointer.y + (flipY ? -44 : 22)}px, 0)`;

      const text = `X ${pad(pointer.x, 4)}  Y ${pad(pointer.y, 4)}`;
      if (text !== lastText) {
        xy.textContent = text;
        lastText = text;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    html.addEventListener("pointerleave", onLeave);
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      html.removeEventListener("pointerleave", onLeave);
      gsap.ticker.remove(tick);
      html.classList.remove("has-telemetry-cursor");
    };
  }, []);

  return (
    <div ref={root} className="tcursor" aria-hidden="true">
      <span className="tc-corner tc-tl" />
      <span className="tc-corner tc-tr" />
      <span className="tc-corner tc-bl" />
      <span className="tc-corner tc-br" />
      <span className="tc-dot" />
      <span className="tc-readout">
        <span className="tc-xy">X 0000 Y 0000</span>
        <span className="tc-label" />
      </span>
    </div>
  );
}

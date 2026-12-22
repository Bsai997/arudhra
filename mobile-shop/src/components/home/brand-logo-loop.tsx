import { useEffect, useRef, useState, type PointerEvent } from "react";
import "./brand-logo-loop.css";

type Logo = { id: number; name: string; src?: string | null };

type RowProps = {
  logos: Logo[];
  direction: 1 | -1;
  selected: number | null;
  onSelect: (id: number) => void;
};

const speed = 45;
const wrap = (value: number, width: number) => ((value % width) + width) % width;

function LogoRow({ logos, direction, selected, onSelect }: RowProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const sequence = useRef<HTMLDivElement>(null);
  const distance = useRef(0);
  const width = useRef(0);
  const hovering = useRef(false);
  const keyboard = useRef(false);
  const gesture = useRef<{ id: number; x: number; y: number; start: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  const reduced = useRef(false);
  const synchronize = useRef<() => void>(() => {});
  const [copies, setCopies] = useState(1);
  const [broken, setBroken] = useState<Set<number>>(() => new Set());

  function paint() {
    if (track.current && width.current) {
      track.current.style.transform = `translate3d(${-wrap(distance.current, width.current)}px, 0, 0)`;
    }
  }

  useEffect(() => {
    const row = viewport.current;
    const first = sequence.current;
    if (!row || !first) return;
    let visible = false;
    let frame = 0;
    let previous = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function update(time: number) {
      frame = 0;
      if (previous) {
        distance.current += direction * speed * Math.min(time - previous, 40) / 1000;
        paint();
      }
      previous = time;
      frame = requestAnimationFrame(update);
    }

    function sync() {
      const moving = visible && !document.hidden && !reduced.current
        && !hovering.current && !keyboard.current && !gesture.current && width.current > 0;
      if (moving) {
        if (!frame) frame = requestAnimationFrame(update);
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        previous = 0;
      }
    }

    function measure() {
      const measured = first!.getBoundingClientRect().width;
      if (!measured) return;
      if (width.current && measured !== width.current) {
        distance.current = wrap(distance.current, width.current) * measured / width.current;
      }
      width.current = measured;
      setCopies(Math.ceil(row!.clientWidth / measured) + 1);
      paint();
      sync();
    }

    function updateMotion() {
      reduced.current = motion.matches;
      sync();
    }

    synchronize.current = sync;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(row);
    const size = new ResizeObserver(measure);
    size.observe(row);
    size.observe(first);
    motion.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", sync);
    updateMotion();
    measure();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      motion.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", sync);
      synchronize.current = () => {};
    };
  }, [direction]);

  function start(event: PointerEvent<HTMLDivElement>) {
    if (reduced.current || keyboard.current || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: distance.current, dragging: false };
    synchronize.current();
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.dragging) {
      if (Math.abs(dy) > 7 && Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null;
        synchronize.current();
        return;
      }
      if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(dy)) return;
      drag.dragging = true;
      suppressClick.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = "";
    }
    distance.current = drag.start - dx;
    paint();
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    delete event.currentTarget.dataset.dragging;
    synchronize.current();
  }

  return (
    <div ref={viewport} className="brand-loop-row"
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onLostPointerCapture={end}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          hovering.current = true;
          synchronize.current();
        }
      }}
      onPointerLeave={(event) => {
        hovering.current = false;
        if (gesture.current && !gesture.current.dragging) end(event);
        synchronize.current();
      }}
      onFocusCapture={(event) => {
        if (!event.target.matches(":focus-visible")) return;
        keyboard.current = true;
        event.currentTarget.dataset.keyboard = "";
        event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
        synchronize.current();
      }}
      onBlurCapture={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        keyboard.current = false;
        delete event.currentTarget.dataset.keyboard;
        if (!reduced.current) event.currentTarget.scrollLeft = 0;
        synchronize.current();
      }}
      onClick={(event) => {
        if (suppressClick.current && event.detail !== 0) {
          suppressClick.current = false;
          return;
        }
        const tile = (event.target as HTMLElement).closest<HTMLElement>("[data-brand-id]");
        if (tile) onSelect(Number(tile.dataset.brandId));
      }}
    >
      <div ref={track} className="brand-loop-track">
        {Array.from({ length: copies + 1 }, (_, index) => (
          <div key={index} ref={index === 0 ? sequence : undefined} className="brand-loop-sequence"
            data-copy={index || undefined} aria-hidden={index ? true : undefined}>
            {logos.map((logo) => {
              const Tile = index ? "span" : "button";
              return (
                <Tile key={logo.id} className="brand-loop-tile" data-brand-id={logo.id}
                  {...(index ? {} : { type: "button" as const, "aria-label": logo.name, "aria-pressed": selected === logo.id })}>
                  {logo.src && !broken.has(logo.id) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo.src} alt="" draggable={false}
                      onError={() => setBroken((current) => current.has(logo.id) ? current : new Set(current).add(logo.id))} />
                  ) : <span>{logo.name}</span>}
                </Tile>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function BrandLogoLoop({ logos, selected, onSelect }: Omit<RowProps, "direction">) {
  const rows = [logos.filter((_, i) => i % 2 === 0), logos.filter((_, i) => i % 2 === 1)];
  return (
    <div className="brand-logo-loop">
      {rows.map((row, i) => row.length > 0 && (
        <LogoRow key={i} logos={row} direction={i === 0 ? 1 : -1} selected={selected} onSelect={onSelect} />
      ))}
    </div>
  );
}

import { AirVent, Cat, Dog, Leaf, Moon, PawPrint, Snowflake, Wind } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The plant finder's answers, drawn.
 *
 * Each option of each question has a small picture of what it means — where
 * the light falls, which days get watered, how tall against a person — so an
 * answer can be picked by looking. They are drawn here as SVG, not
 * photographed: eighteen of them weigh a few kilobytes together, are sharp at
 * the size of a tile and at the size of a thumb, and take their colours from
 * the same tokens as everything around them.
 *
 * All of them are decoration. The option's own label says the same thing in
 * words, so every scene is hidden from assistive technology.
 *
 * `QuizScene` is the only export: give it a question id and an option value.
 * A pair it has no drawing for renders nothing, and the tile is then just its
 * label.
 */

const VIEW = "0 0 160 120";

// Tailwind reads these as literals; keep them whole.
const fill = {
  leaf: "fill-[var(--shop-green)]",
  leafSoft: "fill-[var(--color-leaf-500)]",
  pot: "fill-[var(--color-clay-500)]",
  potRim: "fill-[var(--color-clay-600)]",
  floor: "fill-[var(--color-clay-100)]",
  sun: "fill-[var(--shop-butter)]",
  mist: "fill-[var(--color-leaf-200)]",
  ink: "fill-[var(--shop-forest)]",
  water: "fill-[oklch(0.66_0.1_235)]",
  paper: "fill-[var(--color-ink-50)]",
};
const stroke = {
  ink: "stroke-[var(--shop-forest)]",
  leaf: "stroke-[var(--shop-green)]",
  mist: "stroke-[var(--color-leaf-300)]",
  sun: "stroke-[var(--shop-butter)]",
};

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox={VIEW}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
      className={cn("absolute inset-0 size-full", className)}
    >
      {children}
    </svg>
  );
}

/**
 * A plant in a pot, standing on `y`, `h` tall in all. More leaves make a
 * fuller plant; they are placed up the stem, left and right in turn.
 */
function Plant({ x, y, h, leaves = 5 }: { x: number; y: number; h: number; leaves?: number }) {
  const potH = Math.min(22, Math.max(7, h * 0.26));
  const top = potH * 0.62;
  const foot = potH * 0.44;
  const stem = h - potH;
  const size = Math.min(15, Math.max(4.5, stem * 0.3));
  const blades = Array.from({ length: leaves }, (_, i) => {
    const up = stem * (0.3 + (0.62 * i) / Math.max(1, leaves - 1));
    const side = i % 2 ? 1 : -1;
    const shrink = 1 - (i / leaves) * 0.35;
    return { cy: y - potH - up, side, rx: size * shrink, ry: size * 0.46 * shrink, soft: i % 3 === 1 };
  });
  return (
    <g>
      <g className="q-sway">
        <path
          d={`M${x},${y - potH} V${y - h + size * 0.5}`}
          className={stroke.leaf}
          strokeWidth={Math.max(1.2, size * 0.13)}
          strokeLinecap="round"
          fill="none"
        />
        {blades.map((b, i) => (
          <ellipse
            key={i}
            cx={x + b.side * b.rx * 0.82}
            cy={b.cy}
            rx={b.rx}
            ry={b.ry}
            transform={`rotate(${b.side * -32} ${x} ${b.cy})`}
            className={b.soft ? fill.leafSoft : fill.leaf}
          />
        ))}
        <ellipse cx={x} cy={y - h + size * 0.5} rx={size * 0.42} ry={size * 0.8} className={fill.leaf} />
      </g>
      <path
        d={`M${x - top},${y - potH} H${x + top} L${x + foot},${y} H${x - foot} Z`}
        className={fill.pot}
      />
      <rect
        x={x - top - 1.2}
        y={y - potH - 1.6}
        width={top * 2 + 2.4}
        height={Math.max(2.4, potH * 0.2)}
        rx={1}
        className={fill.potRim}
      />
    </g>
  );
}

// ------------------------------------------------------------------- light

/** A room with a window: how much of its light reaches the plant. */
function LightScene({ level }: { level: string }) {
  if (level === "direct-sun") {
    return (
      <Frame>
        <rect width="160" height="120" className="fill-[oklch(0.95_0.05_95)]" />
        <g className="q-spin" style={{ transformOrigin: "122px 30px" }}>
          {Array.from({ length: 10 }, (_, i) => (
            <path
              key={i}
              d="M122,4 V11"
              transform={`rotate(${i * 36} 122 30)`}
              className={stroke.sun}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          ))}
        </g>
        <circle cx="122" cy="30" r="13" className={fill.sun} />
        <path d="M0,120 L0,98 H160 V120 Z" className={fill.floor} />
        {/* The balcony rail. */}
        <path
          d="M0,72 H160 M12,72 V98 M36,72 V98 M124,72 V98 M148,72 V98"
          className={stroke.ink}
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.5"
          fill="none"
        />
        <path d="M122,30 L96,104 H44 Z" className={fill.sun} opacity="0.35" />
        <Plant x={72} y={104} h={66} leaves={7} />
      </Frame>
    );
  }

  const set = {
    low: { sky: fill.mist, beam: 0, shade: 0.3, window: [10, 26, 22, 34], plant: 124 },
    medium: { sky: "fill-[oklch(0.94_0.05_95)]", beam: 0.16, shade: 0, window: [14, 18, 44, 52], plant: 116 },
    "bright-indirect": { sky: fill.sun, beam: 0.62, shade: 0, window: [14, 18, 44, 52], plant: 130 },
  }[level];
  if (!set) return null;
  const [wx, wy, ww, wh] = set.window;

  return (
    <Frame>
      <rect y="94" width="160" height="26" className={fill.floor} />
      {set.beam > 0 ? (
        <path
          d={`M${wx},${wy + wh} H${wx + ww} L${wx + ww + 56},120 H${wx + 22} Z`}
          className={fill.sun}
          opacity={set.beam}
        />
      ) : null}
      <rect x={wx} y={wy} width={ww} height={wh} rx="2" className={set.sky} />
      <path
        d={`M${wx},${wy} h${ww} v${wh} h${-ww} Z M${wx + ww / 2},${wy} v${wh} M${wx},${wy + wh / 2} h${ww}`}
        className={stroke.ink}
        strokeWidth="2"
        strokeLinejoin="round"
        fill="none"
      />
      <Plant x={set.plant} y={104} h={52} leaves={5} />
      {set.shade > 0 ? (
        <rect width="160" height="120" className={fill.ink} opacity={set.shade} />
      ) : null}
    </Frame>
  );
}

// ------------------------------------------------------------------- water

const DROP = "M0,-5.2 C2.8,-1.4 4.2,0.6 4.2,2.6 A4.2,4.2 0 1 1 -4.2,2.6 C-4.2,0.6 -2.8,-1.4 0,-5.2 Z";

/** Two weeks, a square a day, and a drop on each day that gets watered. */
function WaterScene({ habit }: { habit: string }) {
  const days = { rarely: [9], weekly: [1, 8], often: [0, 2, 4, 6, 8, 10, 12] }[habit];
  if (!days) return null;
  return (
    <Frame>
      {Array.from({ length: 14 }, (_, i) => {
        const x = 26 + (i % 7) * 18;
        const y = 46 + Math.floor(i / 7) * 26;
        const wet = days.indexOf(i);
        return (
          <g key={i}>
            <rect
              x={x - 7.5}
              y={y - 9}
              width="15"
              height="20"
              rx="4"
              className={wet >= 0 ? fill.paper : fill.mist}
              opacity={wet >= 0 ? 1 : 0.7}
            />
            {wet >= 0 ? (
              <path
                d={DROP}
                transform={`translate(${x} ${y + 1.5})`}
                className={cn(fill.water, "q-drop")}
                style={{ animationDelay: `${wet * 0.09}s` }}
              />
            ) : null}
          </g>
        );
      })}
    </Frame>
  );
}

// -------------------------------------------------------------- experience

/** The plant you would have by now: a seedling, something growing, a full one. */
function ExperienceScene({ level }: { level: string }) {
  const set = {
    never: { h: 34, leaves: 2 },
    some: { h: 58, leaves: 5 },
    confident: { h: 84, leaves: 9 },
  }[level];
  if (!set) return null;
  return (
    <Frame>
      <rect y="100" width="160" height="20" className={fill.floor} />
      <Plant x={80} y={106} h={set.h} leaves={set.leaves} />
    </Frame>
  );
}

// -------------------------------------------------------------------- size

/** The plant beside a person: two centimetres to the unit, feet on one floor. */
function SizeScene({ size }: { size: string }) {
  const floor = 108;
  const person = 85; // 170 cm
  const set = {
    desk: { h: 21, onDesk: true },
    floor: { h: 56, onDesk: false },
    statement: { h: 96, onDesk: false },
  }[size];
  if (!set) return null;
  const desk = 37; // 74 cm
  const base = set.onDesk ? floor - desk : floor;
  const top = base - set.h;

  return (
    <Frame>
      <rect y={floor} width="160" height="12" className={fill.floor} />
      {/* Someone to measure against. */}
      <g className={fill.mist}>
        <circle cx="40" cy={floor - person + 7} r="7" />
        <path
          d={`M29,${floor} V${floor - person + 26} a11,11 0 0 1 22,0 V${floor} Z`}
        />
      </g>
      {set.onDesk ? (
        <path
          d={`M84,${base} H138 M90,${base} V${floor} M132,${base} V${floor}`}
          className={stroke.ink}
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.55"
          fill="none"
        />
      ) : null}
      {/* How high it comes. */}
      <path
        d={`M26,${top} H150`}
        className={stroke.ink}
        strokeWidth="1"
        strokeDasharray="2 3"
        opacity="0.45"
      />
      <Plant x={111} y={base} h={set.h} leaves={set.h > 80 ? 9 : set.h > 40 ? 6 : 3} />
    </Frame>
  );
}

// ------------------------------------------------------ pets and air-con

/** Two questions that are a thing or its absence: an icon says it. */
function IconScene({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 flex items-center justify-center gap-[6%] text-[var(--shop-green)]"
    >
      {children}
    </span>
  );
}

const big = "h-[46%] w-auto";
const small = "h-[26%] w-auto";

function PetScene({ pets }: { pets: string }) {
  if (pets === "yes") {
    return (
      <IconScene>
        <Cat className={cn(big, "q-bob")} strokeWidth={1.5} />
        <Dog className={cn(big, "q-bob")} strokeWidth={1.5} style={{ animationDelay: "0.18s" }} />
      </IconScene>
    );
  }
  if (pets === "no") {
    return (
      <IconScene>
        <span className="relative flex h-[46%] items-center justify-center">
          <PawPrint className="h-full w-auto opacity-55" strokeWidth={1.5} />
          <span className="absolute h-[3px] w-[135%] -rotate-45 rounded-full bg-[var(--color-clay-500)]" />
        </span>
      </IconScene>
    );
  }
  return null;
}

function AirconScene({ aircon }: { aircon: string }) {
  if (aircon === "yes") {
    return (
      <IconScene>
        <AirVent className={big} strokeWidth={1.5} />
        <Snowflake className={cn(small, "q-turn text-[oklch(0.62_0.1_235)]")} strokeWidth={1.75} />
      </IconScene>
    );
  }
  if (aircon === "sometimes") {
    return (
      <IconScene>
        <Moon className={big} strokeWidth={1.5} />
        <Snowflake className={cn(small, "q-turn text-[oklch(0.62_0.1_235)]")} strokeWidth={1.75} />
      </IconScene>
    );
  }
  if (aircon === "no") {
    return (
      <IconScene>
        <Wind className={cn(big, "q-drift")} strokeWidth={1.5} />
        <Leaf className={cn(small, "q-bob")} strokeWidth={1.75} />
      </IconScene>
    );
  }
  return null;
}

/** The picture for one option of one question. */
export function QuizScene({ id, value }: { id: string; value: string }) {
  switch (id) {
    case "light":
      return <LightScene level={value} />;
    case "watering":
      return <WaterScene habit={value} />;
    case "pets":
      return <PetScene pets={value} />;
    case "experience":
      return <ExperienceScene level={value} />;
    case "size":
      return <SizeScene size={value} />;
    case "aircon":
      return <AirconScene aircon={value} />;
    default:
      return null;
  }
}

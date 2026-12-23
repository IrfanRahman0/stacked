import type { ReactNode } from "react";
import { type Day, Dot, Frame, Layers, outline, times } from "./frame";

type Band = { y: number; h: number; seed: number };

/** Splits a thick layer into even slices, about `size` high each. */
const split = (h: number, size: number) => {
  const count = Math.max(1, Math.round(h / size));
  return { count, one: h / count };
};
const fixed = (value: number) => Number(value.toFixed(1));

/* ---------- Burger ---------- */

/** Spread by fixed steps that never line up, so it looks scattered but never changes. */
const Specks = (props: {
  count: number;
  x: number;
  width: number;
  y: number;
  h: number;
  r: number;
  fill: string;
  seed: number;
}) =>
  times(props.count, (j) => (
    <Dot
      key={j}
      x={fixed(props.x + props.width * ((j * 0.618 + props.seed * 0.37) % 1))}
      y={fixed(
        props.y +
          props.h * (0.25 + 0.5 * ((j * 0.414 + props.seed * 0.23) % 1)),
      )}
      r={props.r}
      fill={props.fill}
    />
  ));

function Patty({ y, h, seed }: Band) {
  const { count, one } = split(h, 24);
  return times(count, (j) => {
    const top = y + j * one;
    const corner = Math.min(13, one / 2);
    return (
      <g key={j}>
        <rect
          x="46"
          y={fixed(top)}
          width="308"
          height={fixed(one)}
          rx={corner}
          fill="#5c2f20"
          {...outline}
        />
        <rect
          x="48"
          y={fixed(top + 1)}
          width="304"
          height={fixed(one * 0.68)}
          rx={Math.min(corner, one * 0.34)}
          fill="var(--patty)"
        />
        {one > 9 && (
          <>
            <Specks
              count={16}
              x={64}
              width={272}
              y={top}
              h={one * 0.8}
              r={2.2}
              fill="#5c2f20"
              seed={seed + j}
            />
            <Specks
              count={9}
              x={70}
              width={260}
              y={top}
              h={one * 0.6}
              r={1.8}
              fill="#a8694c"
              seed={seed + j + 2}
            />
          </>
        )}
      </g>
    );
  });
}

function Cheese({ y, h }: Band) {
  const edge = fixed(y + h * 0.7);
  const drip = (by: number) => fixed(y + h + by);
  return (
    <>
      <path
        d={`M42 ${y}H358V${edge}H306Q286 ${edge} 280 ${drip(9)}Q274 ${drip(18)} 266 ${drip(8)}Q258 ${edge} 240 ${edge}H158Q144 ${edge} 138 ${drip(5)}Q132 ${drip(12)} 125 ${drip(4)}Q118 ${edge} 104 ${edge}H42Z`}
        fill="var(--cheese)"
        {...outline}
      />
      <path
        d={`M50 ${y + 2.5}H350`}
        stroke="#ffe391"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  );
}

const Wavy = (props: {
  x: number;
  y: number;
  w: number;
  h: number;
  waves: number;
  fill: string;
}) => {
  const { x, y, w, h, waves, fill } = props;
  const wave = `q${fixed(-w / waves / 2)} ${fixed(h * 0.75)} ${-w / waves} 0`;
  return (
    <path
      d={`M${x} ${fixed(y)}H${x + w}V${fixed(y + h * 0.55)}${wave.repeat(waves)}Z`}
      fill={fill}
      {...outline}
    />
  );
};
const Lettuce = ({ y, h }: Band) => (
  <>
    <Wavy x={32} y={y} w={336} h={h + 7} waves={8} fill="#5f9433" />
    <Wavy x={36} y={y - 1} w={328} h={h + 1} waves={11} fill="var(--leaf)" />
    <path
      d={`M60 ${fixed(y + h * 0.35)}H340`}
      stroke="#b5dc7d"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="26 14"
    />
  </>
);
const Tomato = ({ y, h }: Band) =>
  [48, 150, 252].map((x) => (
    <g key={x}>
      <rect
        x={x}
        y={y}
        width="100"
        height={h}
        rx={Math.min(7, h / 2)}
        fill="#c93b27"
        {...outline}
      />
      <rect
        x={x + 5}
        y={fixed(y + h * 0.25)}
        width="90"
        height={fixed(h * 0.5)}
        rx={h * 0.25}
        fill="#f2785f"
      />
      {[22, 42, 62, 80].map((seed) => (
        <ellipse
          key={seed}
          cx={x + seed}
          cy={fixed(y + h / 2)}
          rx="3"
          ry={Math.min(2, h * 0.18)}
          fill="#ffd9a0"
        />
      ))}
    </g>
  ));
const Onion = ({ y, h }: Band) =>
  [54, 128, 202, 276].map((x) => (
    <g key={x}>
      <rect
        x={x}
        y={y}
        width="70"
        height={h}
        rx={Math.min(6, h / 2)}
        fill="#8f4a86"
        {...outline}
      />
      <rect
        x={x + 4}
        y={fixed(y + h * 0.22)}
        width="62"
        height={fixed(h * 0.56)}
        rx={h * 0.28}
        fill="#f0dcea"
      />
    </g>
  ));

const sesame = [
  [104, 46, -24],
  [132, 30, -16],
  [160, 46, -8],
  [186, 24, -4],
  [212, 42, 6],
  [238, 24, 10],
  [264, 42, 16],
  [292, 33, 24],
  [312, 52, 28],
  [78, 56, -30],
];

export const Burger = (day: Day) => (
  <Frame
    day={day}
    name="A burger"
    top="M40 64Q40 4 200 4T360 64Q360 74 350 74H50Q40 74 40 64Z"
    topFill="#c9853b"
    finish={
      <>
        <path
          d="M42 60Q44 5 200 5T358 60Q356 66 346 66H54Q44 66 42 60Z"
          fill="var(--bun)"
        />
        <path
          d="M74 34Q104 15 168 12"
          fill="none"
          stroke="#f3c98d"
          strokeWidth="7"
          strokeLinecap="round"
        />
        {sesame.map(([x, y, angle]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(${angle})`}>
            <ellipse cy="1.6" rx="7" ry="3.8" fill="#b87430" />
            <ellipse rx="7" ry="3.8" fill="var(--cream)" />
          </g>
        ))}
      </>
    }
    behind={
      <>
        <path
          d="M40 266H360V276Q360 296 336 296H64Q40 296 40 276Z"
          fill="#c9853b"
        />
        <path
          d="M40 266H360V274Q360 286 338 286H62Q40 286 40 274Z"
          fill="var(--bun)"
        />
        <path
          d="M44 269H356"
          stroke="#f6d9a6"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </>
    }
  >
    <Layers
      day={day}
      draw={({ kind, y, height }, seed) => {
        const Part =
          kind === "protein"
            ? Patty
            : kind === "fat"
              ? Cheese
              : [Lettuce, Tomato, Onion][seed % 3];
        return <Part y={y} h={height} seed={seed} />;
      }}
    />
  </Frame>
);

/* ---------- Round layers, seen slightly from above ---------- */

const cakeWidth = 128;
const side = (y: number, h: number, top = cakeWidth, under = top) =>
  `M${fixed(200 - top)} ${fixed(y)}A${fixed(top)} 15 0 0 0 ${fixed(200 + top)} ${fixed(y)}L${fixed(200 + under)} ${fixed(y + h)}A${fixed(under)} 15 0 0 1 ${fixed(200 - under)} ${fixed(y + h)}Z`;
const Lid = (props: {
  y: number;
  w?: number;
  fill: string;
  lined?: boolean;
}) => (
  <ellipse
    cx="200"
    cy={fixed(props.y)}
    rx={fixed(props.w ?? cakeWidth)}
    ry="15"
    fill={props.fill}
    {...(props.lined && outline)}
  />
);
/** How low the front edge hangs at this x. */
const frontEdge = (y: number, x: number, w = cakeWidth) =>
  y + 15 * Math.sqrt(Math.max(0, 1 - ((x - 200) / w) ** 2));

/* ---------- Parfait ---------- */

/** The glass gets narrower toward the bottom. */
const glassWidth = (y: number) => 106 - (34 * (y - 66)) / 196;

type Fruit = { x: number; y: number; r: number };
const Blueberry = ({ x, y, r }: Fruit) => (
  <>
    <Dot x={x} y={y} r={fixed(r)} fill="#4a559e" />
    <Dot
      x={fixed(x - r * 0.3)}
      y={fixed(y - r * 0.3)}
      r={fixed(r * 0.35)}
      fill="#8d97d6"
    />
    <Dot
      x={fixed(x + r * 0.2)}
      y={fixed(y + r * 0.15)}
      r={fixed(r * 0.25)}
      fill="#2d3566"
    />
  </>
);
const berryShape = "M0 1Q-1.3-.1-.75-.8Q0-1.3 .75-.8Q1.3-.1 0 1Z";
const Strawberry = ({ x, y, r }: Fruit) => (
  <g transform={`translate(${x} ${y}) scale(${fixed(r)})`}>
    <path d={berryShape} fill="var(--tomato)" />
    <path d="M0 .5Q-.6-.1-.3-.55Q0-.8 .3-.55Q.6-.1 0 .5Z" fill="#ffc2b3" />
  </g>
);

/** Rows of small things that follow the curve of the glass. */
function Rows(props: {
  y: number;
  h: number;
  size: number;
  each: (item: Fruit, number: number) => ReactNode;
}) {
  const { y, h, size, each } = props;
  const { count, one } = split(h, size);
  return times(count, (row) => {
    const middle = y + (row + 0.5) * one;
    const reach = glassWidth(middle) - 6;
    const across = Math.round((reach * 2) / (size * 0.95));
    return times(across, (j) => {
      const x =
        200 - reach + (2 * reach * (j + (row % 2 ? 0.75 : 0.4))) / across;
      const item = {
        x: fixed(x),
        y: fixed(frontEdge(middle, x, glassWidth(middle))),
        r: Math.min(size * 0.55, one * 0.55),
      };
      return <g key={`${row} ${j}`}>{each(item, j + row * 3)}</g>;
    });
  });
}

const GlassLayer = (
  props: Band & { fill: string; top: string; children: ReactNode },
) => (
  <>
    <path
      d={side(
        props.y,
        props.h,
        glassWidth(props.y),
        glassWidth(props.y + props.h),
      )}
      fill={props.fill}
      {...outline}
    />
    <Lid y={props.y} w={glassWidth(props.y)} fill={props.top} />
    {props.children}
  </>
);
const Yogurt = (band: Band) => (
  <GlassLayer {...band} fill="var(--cream)" top="#fffaf0">
    {times(Math.floor(band.h / 13), (j) => {
      const y = band.y + 9 + j * 13;
      const w = glassWidth(y);
      return (
        <path
          key={j}
          d={`M${fixed(208 - w)} ${fixed(y + 3)}Q${fixed(200 - w * 0.4)} ${fixed(y + 20)} 200 ${fixed(y + 13)}T${fixed(192 + w)} ${fixed(y + 5)}`}
          fill="none"
          stroke={j % 2 ? "#fffaf0" : "#ecd9b0"}
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    })}
  </GlassLayer>
);
const oats = ["var(--bun)", "#f3c98d", "#c9853b", "#f6d9a6", "#7a4520"];
const Granola = (band: Band) => (
  <GlassLayer {...band} fill="#a8662c" top="#c9853b">
    <Rows
      y={band.y}
      h={band.h}
      size={13}
      each={({ x, y, r }, n) => (
        <ellipse
          cx={x}
          cy={y}
          rx={fixed(r * 1.25)}
          ry={fixed(r)}
          transform={`rotate(${((n * 47) % 60) - 30} ${x} ${y})`}
          fill={oats[n % 5]}
        />
      )}
    />
  </GlassLayer>
);
const FruitLayer = (band: Band) => (
  <GlassLayer
    {...band}
    fill={band.seed % 2 ? "#c93b27" : "#5b3f86"}
    top={band.seed % 2 ? "var(--tomato)" : "#7a5aa8"}
  >
    <Rows
      y={band.y}
      h={band.h}
      size={17}
      each={(item, n) =>
        (n + band.seed) % 3 ? <Blueberry {...item} /> : <Strawberry {...item} />
      }
    />
  </GlassLayer>
);

/** Yogurt, granola and fruit in a tall glass. */
export const Parfait = (day: Day) => (
  <Frame
    day={day}
    name="A parfait"
    inside="M80-70H320L306 66L272 262A72 15 0 0 1 128 262L94 66Z"
    top="M100 66Q88 42 118 38Q122 16 152 20Q168-2 200-2T248 20Q278 16 282 38Q312 42 300 66A100 14 0 0 1 100 66Z"
    topFill="#fffaf0"
    finish={
      <>
        <path
          d="M112 56Q150 72 200 58T290 48M128 36Q165 50 205 36T272 28M160 18Q190 28 238 14"
          fill="none"
          stroke="#ecd9b0"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M204-1Q209-7 219-6"
          fill="none"
          stroke="#5f9433"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Dot x={201} y={10} r={13} fill="#c93b27" />
        <Dot x={196} y={5} r={4} fill="#ff9c8a" />
        <Blueberry x={142} y={34} r={9} />
        <Strawberry x={262} y={34} r={11} />
        <path d="M160 22Q150 4 132 4Q134 22 160 22Z" fill="var(--leaf)" />
      </>
    }
    behind={
      <path d={side(66, 196, 106, 72)} fill="var(--track)" fillOpacity=".6" />
    }
    front={
      <>
        <path
          d="M94 66L128 262A72 15 0 0 0 272 262L306 66"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M112 84L134 214"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M200 278V292" stroke="var(--ink)" strokeWidth="14" />
        <ellipse cx="200" cy="294" rx="62" ry="6" fill="var(--ink)" />
      </>
    }
  >
    <Layers
      day={day}
      draw={({ kind, y, height }, seed) => {
        const Part = { protein: Yogurt, fat: Granola, carb: FruitLayer }[kind];
        return <Part y={y} h={height} seed={seed} />;
      }}
    />
  </Frame>
);

/* ---------- Cake ---------- */

function Sponge(props: Band & { fill: string; top: string; crumb: string }) {
  const { count, one } = split(props.h, 26);
  const crumbs = one > 9 ? 22 : 11;
  // From the bottom up, so each slice covers the one below it.
  return times(count, (n) => {
    const j = count - 1 - n;
    const y = props.y + j * one;
    return (
      <g key={j}>
        <path d={side(y, one)} fill={props.fill} {...outline} />
        {times(crumbs, (q) => {
          const x = 82 + 236 * ((q * 0.618 + props.seed * 0.3 + j * 0.2) % 1);
          const drop = one * (0.25 + 0.5 * ((q * 0.414) % 1));
          return (
            <Dot
              key={q}
              x={fixed(x)}
              y={fixed(frontEdge(y, x) + drop)}
              r={1.9}
              fill={props.crumb}
            />
          );
        })}
        <Lid y={y} fill={props.top} lined />
        {j > 0 && (
          <>
            <path d={side(y - 2, 4, cakeWidth + 2)} fill="var(--cream)" />
            <Lid y={y - 2} w={cakeWidth + 2} fill="var(--cream)" />
          </>
        )}
      </g>
    );
  });
}
const Beads = (props: { y: number; r: number; fill: string; count: number }) =>
  times(props.count, (j) => {
    const x = 200 - cakeWidth + (2 * cakeWidth * j) / (props.count - 1);
    return (
      <Dot
        key={j}
        x={fixed(x)}
        y={fixed(frontEdge(props.y, x))}
        r={fixed(props.r)}
        fill={props.fill}
      />
    );
  });
const CreamLayer = ({ y, h }: Band) => (
  <>
    <path d={side(y, h, cakeWidth + 3)} fill="var(--cream)" {...outline} />
    <Beads
      y={y + h * 0.62}
      r={Math.min(8, h * 0.45 + 2)}
      fill="#fffaf0"
      count={19}
    />
    <Lid y={y} w={cakeWidth + 3} fill="#fffaf0" />
  </>
);
const Jam = ({ y, h }: Band) => (
  <>
    <path d={side(y, h)} fill="#c93b27" {...outline} />
    <Beads
      y={y + h * 0.55}
      r={Math.min(7, h * 0.4 + 2)}
      fill="var(--tomato)"
      count={15}
    />
    <Beads y={y + h * 0.4} r={1.6} fill="#ffc9b8" count={15} />
    <Lid y={y} fill="#e5533d" />
  </>
);
const Chocolate = (band: Band) => (
  <Sponge {...band} fill="var(--patty)" top="#94573f" crumb="#5c2f20" />
);
const Vanilla = (band: Band) => (
  <Sponge {...band} fill="var(--bun)" top="#f3c98d" crumb="#c9853b" />
);

const candles = [
  [160, "var(--tomato)"],
  [200, "var(--leaf)"],
  [240, "var(--berry)"],
] as const;
const cakeBerries = [
  [92, 50],
  [122, 58],
  [278, 58],
  [308, 50],
];

/** Chocolate, cream, jam and sponge. */
export const Cake = (day: Day) => (
  <Frame
    day={day}
    name="A layer cake"
    top="M66 54A134 17 0 0 1 334 54V82Q326 98 317 84Q305 122 290 92Q276 112 262 94Q247 134 231 97Q216 116 200 98Q184 128 168 97Q152 114 138 94Q123 126 110 91Q96 108 83 84Q74 98 66 82Z"
    topFill="var(--cream)"
    finish={
      <>
        <ellipse cx="200" cy="54" rx="133" ry="16" fill="#fffaf0" />
        {candles.map(([x, fill]) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="-4" y="14" width="8" height="38" rx="2" fill={fill} />
            <path d="M-4 26L4 20M-4 38L4 32" stroke="#fff" strokeWidth="2.5" />
            <path d="M0 12Q-7 4 0-8Q7 4 0 12Z" fill="var(--cheese)" />
            <path d="M0 11Q-3 6 0 1Q3 6 0 11Z" fill="var(--cream)" />
          </g>
        ))}
        {cakeBerries.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path
              d="M0 6Q-15-6-9-14Q0-20 9-14Q15-6 0 6Z"
              fill="var(--tomato)"
            />
            <path d="M-9-14L0-21L9-14L0-11Z" fill="var(--leaf)" />
            <Dot x={-5} y={-7} r={1.2} fill="#ffd9a0" />
            <Dot x={4} y={-8} r={1.2} fill="#ffd9a0" />
            <Dot x={0} y={-1} r={1.2} fill="#ffd9a0" />
          </g>
        ))}
      </>
    }
    behind={
      <>
        <path d="M172 272H228L250 298H150Z" fill="var(--ink)" />
        <ellipse cx="200" cy="268" rx="168" ry="19" fill="var(--ink)" />
        <ellipse cx="200" cy="264" rx="156" ry="15" fill="var(--track)" />
      </>
    }
  >
    <Layers
      day={day}
      draw={({ kind, y, height }, seed) => {
        const Part = {
          protein: Chocolate,
          fat: CreamLayer,
          carb: seed % 2 ? Jam : Vanilla,
        }[kind];
        return <Part y={y} h={height} seed={seed} />;
      }}
    />
  </Frame>
);

/* ---------- Pancakes ---------- */

const batters = {
  protein: {
    edge: "#5c2f20",
    rim: "#94573f",
    face: "var(--patty)",
    spot: "#6b3826",
  },
  fat: { edge: "#c9853b", rim: "#fbe3a8", face: "#eebb62", spot: "#dfa048" },
  carb: { edge: "#b8742f", rim: "#f3cf8b", face: "#dc9c4c", spot: "#c9853b" },
};
const spots = [
  [130, -3, 13, 2.6],
  [172, 5, 17, 3],
  [226, -5, 15, 2.6],
  [262, 3, 14, 2.8],
  [196, -6, 8, 1.8],
];

/** About one pancake per 200 calories. Butter and syrup are the reward. */
export const Pancakes = (day: Day) => (
  <Frame
    day={day}
    name="A pancake stack"
    top="M88 74A112 13 0 0 1 312 74V92Q306 112 297 93Q286 88 277 96V128Q268 141 259 128V101Q240 95 227 102V113Q218 124 209 113V102Q185 97 168 102V141Q159 154 150 141V100Q136 92 127 98V117Q118 128 109 117V94Q98 88 88 92Z"
    topFill="#8a4a1c"
    finish={
      <>
        <ellipse cx="200" cy="74" rx="106" ry="9" fill="#a8622a" />
        <path
          d="M118 72Q150 66 176 66M113 100V114M155 108V138M264 104V126"
          fill="none"
          stroke="#dba063"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M166 52L206 42L238 52L198 64Z" fill="#fff3b8" />
        <path d="M166 52L198 64V80L166 68Z" fill="#f5cf58" />
        <path d="M198 64L238 52V68L198 80Z" fill="#ffe27a" />
      </>
    }
    behind={
      <>
        <ellipse cx="200" cy="272" rx="186" ry="22" fill="var(--ink)" />
        <ellipse cx="200" cy="268" rx="170" ry="17" fill="var(--track)" />
      </>
    }
  >
    <Layers
      day={day}
      draw={({ kind, y, height, calories }, seed) => {
        const { edge, rim, face, spot } = batters[kind];
        // Never thinner than 4, or a huge day would be hundreds of pancakes.
        const count = Math.max(
          1,
          Math.min(Math.round(calories / 200), Math.floor(height / 4)),
        );
        const one = height / count;
        return times(count, (j) => {
          const top = y + height - (j + 1) * one;
          const w = 134 - ((seed * 5 + j * 3) % 3) * 4;
          return (
            <g key={j} transform={`translate(${(((seed + j) % 3) - 1) * 5} 0)`}>
              <path d={side(top, one, w)} fill={edge} {...outline} />
              <path d={side(top + one * 0.3, one * 0.38, w - 1)} fill={rim} />
              {kind === "carb" &&
                [108, 152, 196, 238, 286].map((x, q) => (
                  <Dot
                    key={x}
                    x={x + ((seed * 7) % 15)}
                    y={fixed(frontEdge(top + one * (q % 2 ? 0.4 : 0.6), x, w))}
                    r={fixed(Math.min(4.5, one * 0.3))}
                    fill="#4a559e"
                  />
                ))}
              <Lid y={top} w={w} fill={rim} />
              <ellipse
                cx="200"
                cy={fixed(top)}
                rx={w - 7}
                ry="12.5"
                fill={face}
              />
              {spots.map(([x, down, rx, ry]) => (
                <ellipse
                  key={x}
                  cx={x}
                  cy={fixed(top + down)}
                  rx={rx}
                  ry={ry}
                  fill={spot}
                />
              ))}
            </g>
          );
        });
      }}
    />
  </Frame>
);

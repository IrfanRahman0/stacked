import { type Day, Dot, Frame, outline, Pieces, times, waiting } from "./frame";
import { caloriesOf } from "./math";

const slice = "M0 0L-52.8-127.5A138 138 0 0 1 52.8-127.5Z";
const sliceAngles = [157.5, 202.5, 112.5, 247.5, 67.5, 292.5, 22.5, 337.5];
const pizzaToppings = {
  protein: (
    <>
      <Dot x={-20} y={-94} r={12} fill="var(--patty)" />
      <Dot x={17} y={-88} r={12} fill="var(--patty)" />
      <Dot x={-3} y={-58} r={11} fill="var(--patty)" />
    </>
  ),
  fat: (
    <>
      <Dot x={-22} y={-96} r={12} fill="var(--cream)" />
      <Dot x={14} y={-96} r={16} fill="var(--cream)" />
      <Dot x={-2} y={-62} r={13} fill="var(--cream)" />
    </>
  ),
  carb: (
    <>
      <Dot x={-20} y={-96} r={11} fill="var(--tomato)" />
      <path
        d="M4-84Q18-112 34-100Q28-78 4-84ZM-12-54Q-2-74 12-64Q8-46-12-54Z"
        fill="var(--leaf)"
      />
    </>
  ),
};

/** Eight slices, from the bottom of the pan to the top. */
export const Pizza = (day: Day) => (
  <Frame
    day={day}
    name="A pizza"
    behind={<Dot x={200} y={146} r={146} fill="var(--track)" />}
    finish={
      <path
        d="M200 146Q160 142 166 108Q202 108 200 146Q238 138 238 174Q204 182 200 146Z"
        fill="var(--leaf)"
        stroke="var(--edge)"
        strokeWidth="2"
      />
    }
  >
    <Pieces
      day={day}
      count={8}
      at={(i) => `translate(200 146) rotate(${sliceAngles[i]})`}
      empty={<path d={slice} {...waiting} />}
      draw={(kind) => (
        <>
          <path
            d={slice}
            fill="var(--bun)"
            stroke="var(--edge)"
            strokeWidth="3"
          />
          <path d="M0-8L-45-110A119 119 0 0 1 45-110Z" fill="var(--cheese)" />
          {pizzaToppings[kind]}
        </>
      )}
    />
  </Frame>
);

/** Row and place in the row, for ten scoops piled up on the cone. */
const scoops = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 0],
  [1, 1],
  [1, 2],
  [2, 0],
  [2, 1],
  [3, 0],
];
const flavors = {
  protein: "var(--patty)",
  fat: "var(--cream)",
  carb: "var(--scoop)",
};

export const IceCream = (day: Day) => (
  <Frame
    day={day}
    name="An ice cream cone"
    top="M200-16a11 11 0 1 0 0 22a11 11 0 1 0 0-22Z"
    topFill="var(--tomato)"
    front={
      <>
        <path
          d="M78 182H322L220 290Q200 306 180 290Z"
          fill="var(--bun)"
          stroke="var(--edge)"
          strokeWidth="2"
        />
        <path
          d="M130 184L228 281M190 184L255 251M250 184L284 220M270 184L172 281M210 184L145 251M150 184L116 220"
          stroke="var(--edge)"
          strokeOpacity=".35"
          strokeWidth="3"
        />
      </>
    }
  >
    <Pieces
      day={day}
      count={10}
      at={(i) => {
        const [row, place] = scoops[i];
        return `translate(${116 + row * 28 + place * 56} ${174 - row * 46})`;
      }}
      empty={<circle r="33" {...waiting} />}
      draw={(kind) => (
        <>
          <circle
            r="35"
            fill={flavors[kind]}
            stroke="var(--edge)"
            strokeWidth="2"
          />
          <path
            d="M-21-10A24 24 0 0 1-6-23"
            fill="none"
            stroke="#fff"
            strokeOpacity=".55"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      )}
    />
  </Frame>
);

const SushiRoll = ({
  filling,
  corner,
}: {
  filling: string;
  corner: number;
}) => (
  <>
    <circle r="31" fill="#1f2b25" />
    <circle r="25" fill="var(--cream)" />
    <rect x="-11" y="-11" width="22" height="22" rx={corner} fill={filling} />
  </>
);
const sushi = {
  protein: (
    <>
      <rect x="-28" y="-4" width="56" height="27" rx="11" fill="var(--cream)" />
      <rect
        x="-34"
        y="-22"
        width="68"
        height="28"
        rx="13"
        fill="var(--tomato)"
      />
      <path
        d="M-18-20L-24 3M-3-20L-9 3M12-20L6 3M26-18L21 2"
        stroke="var(--cream)"
        strokeOpacity=".7"
        strokeWidth="3"
      />
    </>
  ),
  fat: <SushiRoll filling="var(--cheese)" corner={4} />,
  carb: <SushiRoll filling="var(--leaf)" corner={11} />,
};

/** Twelve pieces on a board. */
export const Sushi = (day: Day) => (
  <Frame
    day={day}
    name="A sushi board"
    top="M40 18L364 8V14L40 26ZM40 4L364-2V4L40 12Z"
    topFill="var(--bun)"
    behind={
      <>
        <rect
          x="26"
          y="34"
          width="348"
          height="240"
          rx="16"
          fill="var(--track)"
        />
        <path
          d="M70 274H120V294H70ZM280 274H330V294H280Z"
          fill="var(--track)"
        />
      </>
    }
  >
    <Pieces
      day={day}
      count={12}
      at={(i) =>
        `translate(${77 + (i % 4) * 82} ${234 - Math.floor(i / 4) * 78})`
      }
      empty={<circle r="28" {...waiting} />}
      draw={(kind) => sushi[kind]}
    />
  </Frame>
);

/** The cob gets narrower toward the top. */
const kernelWidth = (i: number) =>
  (160 * (1 - 0.5 * (Math.floor(i / 6) / 13) ** 3)) / 6;
const kernelPlace = (i: number) =>
  `translate(${(200 + ((i % 6) - 2.5) * kernelWidth(i)).toFixed(1)} ${(272 - Math.floor(i / 6) * 18.6).toFixed(1)})`;
const Kernel = ({ index, fill }: { index: number; fill: string }) => {
  const width = kernelWidth(index) - 1.6;
  return (
    <rect
      x={(-width / 2).toFixed(1)}
      y="-8.6"
      width={width.toFixed(1)}
      height="17.2"
      rx="7"
      fill={fill}
    />
  );
};
const kernels = {
  protein: "var(--patty)",
  fat: "var(--cream)",
  carb: "var(--cheese)",
};

/** Fourteen rows of six kernels. */
export const Corn = (day: Day) => (
  <Frame
    day={day}
    name="A corn cob"
    top="M168-6H232V14H168Z"
    topFill="#ffe27a"
    behind={times(84, (i) => (
      <g key={i} transform={kernelPlace(i)}>
        <Kernel index={i} fill="var(--track)" />
      </g>
    ))}
    front={
      <path
        d="M200 300C96 292 70 214 92 118C122 172 150 244 200 300ZM200 300C304 292 330 214 308 118C278 172 250 244 200 300Z"
        fill="var(--leaf)"
        stroke="var(--edge)"
        strokeWidth="2"
      />
    }
  >
    <Pieces
      day={day}
      count={84}
      at={kernelPlace}
      draw={(kind, i) => <Kernel index={i} fill={kernels[kind]} />}
    />
  </Frame>
);

const cup = "M92 62L116 284Q118 296 130 296H270Q282 296 284 284L308 62";
const pearls = {
  protein: "var(--patty)",
  fat: "var(--cheese)",
  carb: "var(--berry)",
};

/** The tea level is exact; the pearls show where it came from. */
export const Boba = (day: Day) => {
  const height = Math.min(1, caloriesOf(day.entries) / day.goal) * 226;
  return (
    <Frame
      day={day}
      name="A cup of boba tea"
      inside={`${cup}Z`}
      top="M84 60Q84 20 200 20T316 60Z"
      topFill="var(--cream)"
      finish={
        <path d="M208 34L224-14" stroke="var(--tomato)" strokeWidth="15" />
      }
      front={
        <path
          d={cup}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      }
    >
      <rect
        className="tea"
        x="80"
        y={(296 - height).toFixed(1)}
        width="240"
        height={height.toFixed(1)}
        fill="var(--tea)"
      />
      <Pieces
        day={day}
        count={22}
        at={(i) => {
          // Rows of six and five, so the pearls sit in each other's gaps.
          const row = Math.floor(i / 11);
          const place = i % 11;
          const upper = place > 5;
          const x = upper ? 146 + (place - 6) * 27 : 132.5 + place * 27;
          return `translate(${x} ${281 - row * 46 - (upper ? 23 : 0)})`;
        }}
        draw={(kind) => <circle r="12.5" fill={pearls[kind]} />}
      />
    </Frame>
  );
};

const leafShape =
  "M-30 6Q-34-10-20-14Q-16-28-2-24Q12-32 20-18Q34-14 30 2Q34 16 18 18Q8 28-6 21Q-24 24-30 6Z";
const veins = (stroke: string) => ({
  fill: "none",
  stroke,
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
});
const vegetables = [
  <>
    <path d={leafShape} fill="var(--leaf)" {...outline} />
    <path
      d="M-22 8Q0 0 22-8M-6 4L-10-12M6-1L4-16M2 2L10 13"
      {...veins("#5f9433")}
    />
  </>,
  <>
    <circle r="21" fill="#c93b27" {...outline} />
    <circle r="16.5" fill="#f2785f" />
    {[0, 120, 240].map((angle) => (
      <g key={angle} transform={`rotate(${angle})`}>
        <path d="M0-3Q-9-8-6-13Q0-17 6-13Q9-8 0-3Z" fill="#c93b27" />
        <circle cy="-10" r="1.8" fill="#ffd9a0" />
      </g>
    ))}
  </>,
  <>
    <path d={leafShape} fill="#5f9433" {...outline} />
    <path d="M-22 8Q0 0 22-8M-6 4L-10-12M6-1L4-16" {...veins("var(--leaf)")} />
  </>,
  <>
    <circle r="21" fill="#4b7f35" {...outline} />
    <circle r="17.5" fill="#d8edb0" />
    {[0, 60, 120, 180, 240, 300].map((angle) => (
      <ellipse
        key={angle}
        transform={`rotate(${angle})`}
        cy="-9"
        rx="1.8"
        ry="3.6"
        fill="#9cc46a"
      />
    ))}
  </>,
];
const saladProtein = (
  <>
    <rect
      x="-27"
      y="-15"
      width="54"
      height="30"
      rx="12"
      fill="#c9853b"
      {...outline}
    />
    <rect x="-25" y="-14" width="50" height="22" rx="10" fill="#e9b872" />
    <path
      d="M-16-11L-10 7M-3-12L3 8M10-12L16 7"
      stroke="#8a4a1c"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </>
);
const saladCheese = (
  <>
    <path
      d="M-17-9L2-19L19-9V12L0 22L-17 12Z"
      fill="var(--cheese)"
      {...outline}
    />
    <path d="M-17-9L2-19L19-9L0 1Z" fill="#ffe391" />
    <path d="M0 1L19-9V12L0 22Z" fill="#dda321" />
  </>
);
/** How many pieces fit in each row of the bowl, and how far they reach. */
const bowlRows = [
  [5, 90],
  [7, 128],
  [8, 150],
  [8, 160],
  [8, 164],
];
const tilts = [-14, 18, -32, 8, 26];
function bowlPlace(index: number) {
  let row = 0;
  let place = index;
  while (place >= bowlRows[row][0]) place -= bowlRows[row++][0];
  const [count, reach] = bowlRows[row];
  const x = 200 - reach + (2 * reach * place) / (count - 1);
  const y = 242 - row * 37 + (place % 2 ? 4 : -4);
  return `translate(${x.toFixed(1)} ${y}) rotate(${tilts[(place * 3 + row) % 5]})`;
}
const bowlSide = "C384 190 320 266 262 266H138C80 266 16 190 16 76";

/** A clear bowl that fills to the rim. */
export const Salad = (day: Day) => (
  <Frame
    day={day}
    name="A salad bowl"
    inside={`M16-60H384V76${bowlSide}Z`}
    top="M112 72Q114 38 154 38T196 72ZM204 72Q206 38 246 38T288 72Z"
    topFill="#fffaf0"
    finish={[154, 246].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="58" rx="19" ry="12" fill="#e79a22" />
        <ellipse cx={x} cy="57" rx="16" ry="9.5" fill="var(--cheese)" />
        <path
          d={`M${x - 9} 54Q${x - 4} 50 ${x + 3} 50`}
          fill="none"
          stroke="#ffe391"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    ))}
    behind={
      <path d={`M384 76${bowlSide}Z`} fill="var(--track)" fillOpacity=".6" />
    }
    front={
      <>
        <path
          d={`M384 76${bowlSide}Z`}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M36 104Q48 176 92 222"
          fill="none"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M140 268H260L272 294H128Z" fill="var(--ink)" />
      </>
    }
  >
    <Pieces
      day={day}
      count={36}
      at={bowlPlace}
      draw={(kind, i) =>
        kind === "protein"
          ? saladProtein
          : kind === "fat"
            ? saladCheese
            : vegetables[(i * 5 + (i >> 2)) % 4]
      }
    />
  </Frame>
);

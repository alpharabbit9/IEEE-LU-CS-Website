import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

type Point = readonly [x: number, y: number];
interface Graph {
  nodes: readonly Point[];
  /** Index pairs into `nodes`. */
  edges: readonly (readonly [number, number])[];
}

/**
 * The technical motif HOME-02 asks for, one drawing per kind of page: a mesh (the chapter), two
 * clusters joined by a bridge (partners), one point reaching many (contact), circles of people around
 * shared centres (members), a tree (the committee and those before it), steps to a top (achievements), a seal
 * with a tick (certificates), a route
 * with stops on the way (events), and a denser mesh that fills the Home hero.
 */
const GRAPHS = {
  mesh: {
    nodes: [
      [60, 210],
      [170, 90],
      [190, 300],
      [310, 190],
      [400, 60],
      [430, 320],
      [530, 180],
      [620, 340],
      [660, 80],
      [740, 220],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
      [3, 6],
      [2, 5],
      [5, 6],
      [4, 6],
      [5, 7],
      [6, 7],
      [6, 8],
      [4, 8],
      [8, 9],
      [7, 9],
      [6, 9],
    ],
  },
  bridge: {
    nodes: [
      [50, 120],
      [110, 280],
      [200, 190],
      [150, 60],
      [330, 200],
      [500, 200],
      [620, 90],
      [640, 310],
      [740, 190],
      [740, 40],
    ],
    edges: [
      [0, 3],
      [0, 2],
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [4, 5],
      [5, 6],
      [5, 7],
      [6, 8],
      [7, 8],
      [6, 9],
      [8, 9],
    ],
  },
  signal: {
    nodes: [
      [130, 200],
      [330, 60],
      [360, 150],
      [360, 250],
      [330, 340],
      [560, 40],
      [600, 130],
      [610, 210],
      [590, 290],
      [550, 370],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 5],
      [1, 6],
      [2, 6],
      [2, 7],
      [3, 7],
      [3, 8],
      [4, 8],
      [4, 9],
    ],
  },
  circles: {
    nodes: [
      [250, 190],
      [250, 60],
      [370, 130],
      [350, 290],
      [180, 310],
      [120, 170],
      [600, 210],
      [600, 90],
      [710, 150],
      [720, 290],
      [580, 340],
      [480, 260],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [1, 2],
      [3, 4],
      [4, 5],
      [5, 1],
      [2, 7],
      [3, 11],
      [6, 7],
      [6, 8],
      [6, 9],
      [6, 10],
      [6, 11],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
    ],
  },
  podium: {
    nodes: [
      [140, 350],
      [140, 230],
      [300, 230],
      [300, 110],
      [460, 110],
      [460, 270],
      [620, 270],
      [620, 350],
      [380, 40],
      [220, 160],
      [540, 200],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [0, 7],
      [3, 8],
      [4, 8],
      [1, 9],
      [2, 9],
      [5, 10],
      [6, 10],
      [2, 5],
    ],
  },
  tree: {
    nodes: [
      [420, 50],
      [230, 160],
      [420, 160],
      [610, 160],
      [130, 280],
      [270, 280],
      [420, 280],
      [560, 280],
      [700, 280],
      [340, 370],
      [500, 370],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [1, 5],
      [2, 6],
      [3, 7],
      [3, 8],
      [6, 9],
      [6, 10],
    ],
  },
  route: {
    nodes: [
      [40, 330],
      [150, 250],
      [230, 330],
      [300, 180],
      [410, 240],
      [470, 110],
      [580, 170],
      [660, 60],
      [750, 120],
      [330, 60],
      [540, 310],
      [700, 280],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 4],
      [3, 4],
      [3, 9],
      [4, 5],
      [9, 5],
      [5, 6],
      [4, 10],
      [10, 6],
      [6, 7],
      [6, 11],
      [7, 8],
      [11, 8],
    ],
  },
  seal: {
    nodes: [
      [705, 200],
      [683, 282],
      [622, 343],
      [540, 365],
      [458, 343],
      [397, 282],
      [375, 200],
      [397, 118],
      [457, 57],
      [540, 35],
      [622, 57],
      [683, 117],
      [465, 205],
      [520, 265],
      [630, 140],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 0],
      [12, 13],
      [13, 14],
    ],
  },
  // Lines of text, one after the other.
  pages: {
    nodes: [
      [330, 70],
      [480, 70],
      [640, 70],
      [730, 70],
      [330, 150],
      [560, 150],
      [680, 150],
      [330, 230],
      [430, 230],
      [620, 230],
      [740, 230],
      [330, 310],
      [520, 310],
      [600, 310],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 12],
      [12, 13],
    ],
  },
  // A circuit: straight tracks between parts.
  circuit: {
    nodes: [
      [250, 100],
      [400, 100],
      [400, 200],
      [540, 200],
      [540, 80],
      [700, 80],
      [250, 300],
      [400, 300],
      [540, 320],
      [700, 320],
      [700, 200],
      [760, 200],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [6, 7],
      [7, 2],
      [3, 8],
      [8, 9],
      [9, 10],
      [3, 10],
      [10, 11],
      [5, 10],
    ],
  },
  // Papers that cite the ones before them.
  citations: {
    nodes: [
      [700, 60],
      [560, 90],
      [640, 180],
      [470, 200],
      [740, 230],
      [560, 280],
      [380, 110],
      [360, 300],
      [680, 340],
      [260, 210],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
      [2, 4],
      [2, 5],
      [1, 6],
      [3, 6],
      [3, 7],
      [5, 7],
      [4, 8],
      [5, 8],
      [6, 9],
      [7, 9],
    ],
  },
  // Picture frames of different sizes.
  frames: {
    nodes: [
      [300, 70],
      [470, 70],
      [470, 190],
      [300, 190],
      [510, 40],
      [740, 40],
      [740, 230],
      [510, 230],
      [360, 230],
      [470, 230],
      [470, 350],
      [360, 350],
      [510, 270],
      [660, 270],
      [660, 360],
      [510, 360],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 8],
      [12, 13],
      [13, 14],
      [14, 15],
      [15, 12],
    ],
  },
  // One line through time with branches.
  timeline: {
    nodes: [
      [180, 200],
      [290, 200],
      [400, 200],
      [510, 200],
      [620, 200],
      [740, 200],
      [290, 100],
      [400, 310],
      [510, 80],
      [620, 320],
      [680, 100],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [1, 6],
      [2, 7],
      [3, 8],
      [4, 9],
      [4, 10],
    ],
  },
  home: {
    nodes: [
      [30, 330],
      [90, 180],
      [150, 60],
      [200, 280],
      [260, 150],
      [330, 370],
      [360, 40],
      [400, 230],
      [470, 120],
      [500, 330],
      [570, 30],
      [590, 210],
      [650, 370],
      [680, 110],
      [730, 270],
      [780, 40],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 4],
      [3, 5],
      [2, 6],
      [4, 6],
      [4, 7],
      [5, 7],
      [6, 8],
      [7, 8],
      [5, 9],
      [7, 9],
      [8, 10],
      [8, 11],
      [9, 11],
      [9, 12],
      [10, 13],
      [11, 13],
      [11, 14],
      [12, 14],
      [13, 14],
      [13, 15],
      [10, 15],
    ],
  },
} as const satisfies Record<string, Graph>;

export type MotifName = keyof typeof GRAPHS;

const step = (index: number) => ({ '--motif-index': index }) as CSSProperties;

/** Decorative line drawing for `PageHero`; it draws itself once and drifts with the scroll. */
export function NetworkMotif({
  name,
  still = false,
}: {
  name: MotifName;
  /**
   * Shown finished instead of drawing itself. For drawings behind another one, in cards or below the
   * screen: lines are drawn on the main thread, and nobody would see these being drawn.
   */
  still?: boolean;
}) {
  const { nodes, edges }: Graph = GRAPHS[name];
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 400"
      preserveAspectRatio="xMaxYMid slice"
      fill="none"
      className={cn('size-full', !still && 'network-motif')}
    >
      {edges.map(([from, to], index) => (
        <line
          key={`${from}-${to}`}
          data-edge
          pathLength={1}
          x1={nodes[from][0]}
          y1={nodes[from][1]}
          x2={nodes[to][0]}
          y2={nodes[to][1]}
          strokeWidth={1.5}
          className="stroke-border-strong"
          style={step(index)}
        />
      ))}
      {nodes.map(([x, y], index) => (
        <circle
          key={index}
          data-node
          cx={x}
          cy={y}
          r={index % 3 === 0 ? 9 : 5}
          className={index % 3 === 0 ? 'fill-primary-500' : 'fill-border'}
          style={step(index)}
        />
      ))}
    </svg>
  );
}

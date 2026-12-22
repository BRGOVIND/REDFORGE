/**
 * Model marks.
 *
 * These are simplified, original glyphs that read as each model's identity —
 * not the official brand files, which are not redistributed here. Each is a
 * single <svg> with `currentColor` on every stroke/fill, so the forge can
 * drive it from dull to bright with CSS and nothing else.
 *
 * To use the real logos instead: drop the official SVG in, strip its own
 * width/height, set `fill="currentColor"`, and keep the 0 0 24 24 viewBox.
 * Nothing else in the section needs to change.
 */
import type { ReactNode } from 'react';

export type Model = { id: string; name: string; tint: string; mark: ReactNode };

export const MODELS: Model[] = [
  {
    id: 'llama',
    name: 'Llama',
    tint: '#9bb7ff',
    mark: (
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 9Q3 5 5 2q3 1 4 5a8 8 0 0 1 6 0q1-4 4-5 2 3-1 7l1 3q0 3-2 4l-.5 3q-1 3-4.5 3t-4.5-3L7 16q-2-1-2-4Z" />
        <path d="M8.5 12h.1m6.8 0h.1m-5 4 1.5 1 1.5-1m-1.5 1v1" />
      </g>
    ),
  },
  {
    id: 'mistral',
    name: 'Mistral',
    tint: '#ffb44d',
    mark: (
      <path fill="currentColor" d="M2 4h4v3h4v4h4V7h4V4h4v16h-5v-6h-3v3h-4v-3H7v6H2Z" />
    ),
  },
  {
    id: 'qwen',
    name: 'Qwen',
    tint: '#a98bff',
    mark: (
      // A hexagonal knot: two interlocking chevrons inside a ring.
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 2.6 20.3 7.3v9.4L12 21.4 3.7 16.7V7.3Z" />
        <path d="M8.3 9.1h7.4L12 15.4Z" />
      </g>
    ),
  },
  {
    id: 'gemma',
    name: 'Gemma',
    tint: '#6fd4c4',
    mark: (
      // A cut gem: crown facets over a pavilion.
      <g fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M6.2 4.4h11.6l3.4 5-9.2 10.4L2.8 9.4Z" />
        <path d="M2.8 9.4h18.4M9 4.4 7.3 9.4l4.7 10.4M15 4.4l1.7 5L12 19.8" />
      </g>
    ),
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    tint: '#5fa8ff',
    mark: (
      <path fill="currentColor" fillRule="evenodd" d="M1 11c3-3 7-3 10-1l4 3c2 .8 3-.3 3-2-2-1-3-3-3-5 2 .2 3.8 1 4.5 2.5C20 7 21 6 23 5.5c0 3-1 5-3 6-1 7-8 10-14 6-2-1-4-4-5-6Zm4.5.7a1 1 0 1 0 2 0 1 1 0 1 0-2 0Z" />
    ),
  },
];

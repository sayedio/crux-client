import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * Tailwind Merge needs to know our custom type-scale and radius names, otherwise `text-input`
 * is read as a text color and silently deletes `text-canvas`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display',
            'census',
            'title-1',
            'title-2',
            'title-3',
            'body-lg',
            'body',
            'input',
            'label',
            'caption',
          ],
        },
      ],
      rounded: [{ rounded: ['control', 'panel', 'overlay'] }],
      shadow: [{ shadow: ['float'] }],
    },
  },
});

/** Merge class names, letting later Tailwind utilities win. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

import * as Dialog from '@radix-ui/react-dialog';
import { forwardRef, useRef, type ComponentProps, type ElementRef } from 'react';
import { useScreenPortal } from './screen-portal';

export * from '@radix-ui/react-dialog';
export function Portal({ container, ...props }: ComponentProps<typeof Dialog.Portal>) {
  const screen = useScreenPortal();
  return <Dialog.Portal {...props} container={container ?? screen} />;
}

/** Retained modal bodies use a separate React portal. Follow the owning control's
 * ARIA references so its portaled menu is not mistaken for a backdrop click. */
function ownsPopup(root: HTMLElement | null, target: EventTarget | null) {
  if (!root || !(target instanceof Node)) return false;
  const pending = [root];
  const visited = new Set<HTMLElement>();
  while (pending.length) {
    const container = pending.pop()!;
    if (visited.has(container)) continue;
    visited.add(container);
    if (container.contains(target)) return true;
    for (const control of container.querySelectorAll('[aria-controls], [aria-owns]')) {
      if (control.getAttribute('aria-expanded') === 'false') continue;
      const ids = `${control.getAttribute('aria-controls') ?? ''} ${control.getAttribute('aria-owns') ?? ''}`;
      for (const id of ids.split(/\s+/).filter(Boolean)) {
        const popup = root.ownerDocument.getElementById(id);
        if (popup && !visited.has(popup)) pending.push(popup);
      }
    }
  }
  return false;
}

export const Content = forwardRef<ElementRef<typeof Dialog.Content>, ComponentProps<typeof Dialog.Content>>(
  function Content({ onPointerDownOutside, ...props }, forwardedRef) {
    const content = useRef<HTMLDivElement | null>(null);
    return (
      <Dialog.Content
        {...props}
        ref={(node) => {
          content.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        onPointerDownOutside={(event) => {
          if (ownsPopup(content.current, event.detail.originalEvent.target)) event.preventDefault();
          onPointerDownOutside?.(event);
        }}
      />
    );
  },
);

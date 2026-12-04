import * as Dialog from '@radix-ui/react-dialog';
import { forwardRef, useEffect, useRef, type ComponentProps, type ElementRef } from 'react';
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

function hasExpandedPopup(root: HTMLElement | null, target: EventTarget | null) {
  if (!root || !(target instanceof Node)) return false;
  for (const control of root.querySelectorAll(
    '[aria-expanded="true"][aria-controls], [aria-expanded="true"][aria-owns]',
  )) {
    if (control.contains(target)) return true;
    const ids = `${control.getAttribute('aria-controls') ?? ''} ${control.getAttribute('aria-owns') ?? ''}`;
    if (ids.split(/\s+/).some((id) => id && root.ownerDocument.getElementById(id)?.contains(target)))
      return true;
  }
  // Ant's date inputs have no expanded/controls attributes. Their popup is
  // mounted in this dialog, so check only the focused picker in this scope.
  const element = target instanceof Element ? target : target.parentElement;
  const picker = element?.closest('.ant-picker, .ant-picker-dropdown');
  if (picker && root.contains(picker)) {
    return Boolean(root.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)'));
  }
  return false;
}

export const Content = forwardRef<ElementRef<typeof Dialog.Content>, ComponentProps<typeof Dialog.Content>>(
  function Content({ onPointerDownOutside, onEscapeKeyDown, ...props }, forwardedRef) {
    const content = useRef<HTMLDivElement | null>(null);
    const ownedPresses = useRef(new WeakSet<Event>());
    useEffect(() => {
      const document = content.current?.ownerDocument;
      if (!document) return;
      // Radix defers outside dismissal until click. Capture ownership before a
      // retained form's portaled control closes and removes its ARIA reference.
      const rememberPress = (event: Event) => {
        if (ownsPopup(content.current, event.target)) ownedPresses.current.add(event);
      };
      document.addEventListener('pointerdown', rememberPress, true);
      return () => document.removeEventListener('pointerdown', rememberPress, true);
    }, []);
    return (
      <Dialog.Content
        {...props}
        ref={(node) => {
          content.current = node;
          if (typeof forwardedRef === 'function') forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        onPointerDownOutside={(event) => {
          if (
            ownedPresses.current.has(event.detail.originalEvent) ||
            ownsPopup(content.current, event.detail.originalEvent.target)
          )
            event.preventDefault();
          onPointerDownOutside?.(event);
        }}
        onEscapeKeyDown={(event) => {
          // Radix sees Escape in capture phase, before Ant closes its popup.
          // Let the active control handle this press without dismissing the form.
          if (hasExpandedPopup(content.current, event.target)) event.preventDefault();
          onEscapeKeyDown?.(event);
        }}
      />
    );
  },
);

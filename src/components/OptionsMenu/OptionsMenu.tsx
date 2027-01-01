"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./OptionsMenu.module.css";

export type MenuOption = {
  label: string;
  onSelect?: () => void;
  children?: MenuOption[];
};

export default function OptionsMenu({
  options,
  label = "Options",
  className
}: {
  options: MenuOption[];
  label?: string;
  className?: string;
}){
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState<number[]>([]);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const items = path.reduce<MenuOption[]>((list, index) => list[index]?.children ?? [], options);

  useEffect(() => {
    if (!open) return;

    function placeMenu(){
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(180, window.innerWidth - 16);
      const height = panel.current?.offsetHeight ?? 0;
      setPosition({
        left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
        top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - height - 8))
      });
    }
    function onPointerDown(event: PointerEvent){
      if (!trigger.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node))
        setOpen(false);
    }

    function onFocusIn(event: FocusEvent){
      if (!trigger.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node))
        setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent){
      if (event.key === "Escape"){
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }

    placeMenu();
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, path]);

  useEffect(() => {
    if (open)
      panel.current?.querySelector("button")?.focus();
  }, [open, path]);

  function close(){
    setOpen(false);
    trigger.current?.focus();
  }

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>){
    const buttons = Array.from(panel.current?.querySelectorAll("button") ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);

    let next: number | undefined;
    if (event.key === "ArrowDown") next = (index + 1) % buttons.length;
    if (event.key === "ArrowUp") next = (index - 1 + buttons.length) % buttons.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = buttons.length - 1;

    if (event.key === "ArrowRight"){
      const optionIndex = index - (path.length ? 1 : 0);
      if (items[optionIndex]?.children?.length){
        event.preventDefault();
        setPath([...path, optionIndex]);
      }
    }
    if (event.key === "ArrowLeft" && path.length){
      event.preventDefault();
      setPath(path.slice(0, -1));
    }

    if (next !== undefined){
      event.preventDefault();
      buttons[next]?.focus();
    }
  }

  return (
    <div className={className} data-open={open}>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { setPath([]); setOpen(!open); }}
      >⋮</button>
      {open && createPortal(
        <div ref={panel} role="menu" aria-label={label} className={styles.panel}
          style={position} onKeyDown={handleMenuKeyDown}>
          {path.length > 0 &&
            <button type="button" role="menuitem" onClick={() => setPath(path.slice(0, -1))}>‹ Back</button>}
          {items.map((option, index) =>
            <button type="button" role="menuitem" key={option.label}
              aria-haspopup={option.children?.length ? "menu" : undefined}
              onClick={() => {
                if (option.children?.length)
                  setPath([...path, index]);
                else {
                  close();
                  option.onSelect?.();
                }
              }}>
              <span>{option.label}</span>{!!option.children?.length && <span aria-hidden="true">›</span>}
            </button>
          )}
        </div>, document.body
      )}
    </div>
  );
}

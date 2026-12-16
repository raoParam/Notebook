'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FocusStyles } from './focus-styles';

export interface DropdownItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
}

export interface DropdownProps {
  trigger: React.ReactNode | ((props: { isOpen: boolean; toggle: () => void }) => React.ReactNode);
  items: DropdownItem[];
  isOpen?: boolean;
  onClose?: () => void;
  align?: 'left' | 'right';
  minWidth?: string | number;
  className?: string;
  style?: React.CSSProperties;
}

export function Dropdown({
  trigger,
  items,
  isOpen: controlledIsOpen,
  onClose,
  align = 'left',
  minWidth = 180,
  className = '',
  style,
}: DropdownProps) {
  const isControlled = controlledIsOpen !== undefined;
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;
  const [isRendered, setIsRendered] = useState(isOpen);

  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const frame = requestAnimationFrame(() => setIsRendered(true));
      return () => cancelAnimationFrame(frame);
    }
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setIsRendered(false), prefersReduced ? 0 : 140);
    return () => clearTimeout(timer);
  }, [isOpen]);

  const toggle = () => {
    if (isControlled) {
      if (isOpen) {
        onClose?.();
      }
    } else {
      if (!isOpen) setIsRendered(true);
      setInternalIsOpen(!isOpen);
      setHighlightedIndex(-1);
    }
  };

  const closeDropdown = useCallback(() => {
    if (isControlled) {
      onClose?.();
    } else {
      setInternalIsOpen(false);
    }
    setHighlightedIndex(-1);
  }, [isControlled, onClose]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        closeDropdown();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isOpen, closeDropdown]);

  // Keyboard navigation
  const selectableItems = items.filter((item) => !item.divider && !item.disabled);

  const focusTrigger = () => triggerRef.current?.querySelector('button')?.focus();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      focusTrigger();
      closeDropdown();
      return;
    }

    const menuItems = menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    if (!menuItems?.length) return;
    const focusedIndex = Array.from(menuItems).indexOf(event.target as HTMLButtonElement);
    const lastIndex = menuItems.length - 1;
    let nextIndex: number;

    switch (event.key) {
      case 'ArrowDown':
        nextIndex = focusedIndex === lastIndex ? 0 : focusedIndex + 1;
        break;
      case 'ArrowUp':
        nextIndex = focusedIndex <= 0 ? lastIndex : focusedIndex - 1;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = lastIndex;
        break;
      default:
        return;
    }

    event.preventDefault();
    setHighlightedIndex(nextIndex);
    menuItems[nextIndex].focus();
  };

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        if (isOpen && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          closeDropdown();
        }
      }}
      style={{
        position: 'relative',
        display: 'inline-block',
        ...style,
      }}
      className={className}
    >
      <FocusStyles />
      <div
        ref={triggerRef}
        onClick={typeof trigger === 'function' ? undefined : toggle}
        aria-haspopup={typeof trigger === 'function' ? undefined : 'menu'}
        aria-expanded={typeof trigger === 'function' ? undefined : isOpen}
        style={{ display: 'inline-block' }}
      >
        {typeof trigger === 'function' ? trigger({ isOpen, toggle }) : trigger}
      </div>

      {(isOpen || isRendered) && (
        <div
          ref={menuRef}
          role="menu"
          aria-orientation="vertical"
          aria-hidden={!isOpen}
          inert={!isOpen}
          className={`nb-dropdown-menu${isOpen ? '' : ' nb-dropdown-menu-closing'}`}
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            [align === 'right' ? 'right' : 'left']: 0,
            zIndex: 150,
            minWidth: typeof minWidth === 'number' ? `${minWidth}px` : minWidth,
            maxWidth: 'calc(100vw - 24px)',
            background: 'var(--bg-paper)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-control)',
            boxShadow: 'var(--shadow)',
            padding: '4px',
            transformOrigin: align === 'right' ? 'top right' : 'top left',
            pointerEvents: isOpen ? 'auto' : 'none',
          }}
        >
          {items.map((item, index) => {
            if (item.divider) {
              return (
                <div
                  key={`divider-${index}`}
                  role="separator"
                  style={{
                    height: 1,
                    background: 'var(--border)',
                    margin: '4px 2px',
                  }}
                />
              );
            }

            const selectableIndex = selectableItems.indexOf(item);
            const isHighlighted = selectableIndex === highlightedIndex;

            return (
              <button
                key={item.id}
                role="menuitem"
                type="button"
                className="nb-dropdown-item"
                tabIndex={-1}
                disabled={item.disabled}
                aria-disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) return;
                  focusTrigger();
                  closeDropdown();
                  item.onClick?.();
                }}
                onMouseEnter={() => {
                  if (!item.disabled) setHighlightedIndex(selectableIndex);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '7px 10px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: isHighlighted ? 'var(--hover)' : 'transparent',
                  color: item.disabled
                    ? 'var(--ink-muted)'
                    : item.danger
                    ? 'var(--danger)'
                    : 'var(--ink)',
                  fontSize: 'var(--font-size-sm, 13px)',
                  fontFamily: 'var(--font)',
                  fontWeight: 500,
                  cursor: item.disabled ? 'not-allowed' : 'pointer',
                  textAlign: 'left',
                  userSelect: 'none',
                  outline: 'none',
                  transition: 'background-color 0.12s ease, color 0.12s ease',
                }}
              >
                {item.icon && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: item.danger ? 'var(--danger)' : 'var(--ink-soft)',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </span>
                )}
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

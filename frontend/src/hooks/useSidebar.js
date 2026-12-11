import { useState, useEffect, useCallback, useRef } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { getStorageItem, setStorageItem } from '../utils/storage';

const { defaultWidth, minWidth, maxWidth, mobileBreakpoint, storageKey } = APP_CONFIG.sidebar;

function clampWidth(value) {
  return Math.min(maxWidth, Math.max(minWidth, value));
}

export function useSidebar() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= mobileBreakpoint);
  const [isDesktopOpen, setIsDesktopOpen] = useState(true);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [width, setWidth] = useState(() => {
    const saved = Number(getStorageItem(storageKey, defaultWidth));
    return Number.isFinite(saved) ? clampWidth(saved) : defaultWidth;
  });
  const [isResizing, setIsResizing] = useState(false);
  const widthRef = useRef(width);

  useEffect(() => {
    widthRef.current = width;
  }, [width]);

  useEffect(() => {
    function handleResize() {
      const mobile = window.innerWidth <= mobileBreakpoint;
      setIsMobile(mobile);
      if (!mobile) {
        setIsMobileOpen(false);
      }
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen((prev) => !prev);
    } else {
      setIsDesktopOpen((prev) => !prev);
    }
  }, [isMobile]);

  const closeMobileSidebar = useCallback(() => {
    if (isMobile) {
      setIsMobileOpen(false);
    }
  }, [isMobile]);

  const startResizing = useCallback(
    (event) => {
      if (isMobile) return;
      event.preventDefault();
      setIsResizing(true);

      function handleMouseMove(moveEvent) {
        const nextWidth = clampWidth(moveEvent.clientX);
        setWidth(nextWidth);
      }

      function handleMouseUp() {
        setIsResizing(false);
        setStorageItem(storageKey, widthRef.current);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      }

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [isMobile]
  );

  return {
    isMobile,
    isOpen: isMobile ? isMobileOpen : isDesktopOpen,
    width,
    isResizing,
    toggleSidebar,
    closeMobileSidebar,
    startResizing,
  };
}
import { useState, useEffect, useCallback, useRef } from 'react';
import { useSwipeable } from 'react-swipeable';

interface TouchGesture {
  direction: 'left' | 'right' | 'up' | 'down';
  distance: number;
  velocity: number;
  duration: number;
}

interface MobileNavigationState {
  isMobile: boolean;
  isTablet: boolean;
  sidebarOpen: boolean;
  activeView: string;
  gestureEnabled: boolean;
  touchStart: { x: number; y: number; time: number } | null;
  lastGesture: TouchGesture | null;
}

interface MobileNavigationOptions {
  enableSwipeGestures?: boolean;
  swipeThreshold?: number;
  sidebarSwipeThreshold?: number;
  hapticFeedback?: boolean;
  animationDuration?: number;
}

export const useMobileNavigation = (options: MobileNavigationOptions = {}) => {
  const {
    enableSwipeGestures = true,
    swipeThreshold = 50,
    sidebarSwipeThreshold = 100,
    hapticFeedback = true,
    animationDuration = 300
  } = options;

  const [state, setState] = useState<MobileNavigationState>({
    isMobile: false,
    isTablet: false,
    sidebarOpen: false,
    activeView: 'main',
    gestureEnabled: enableSwipeGestures,
    touchStart: null,
    lastGesture: null
  });

  const touchRef = useRef<HTMLDivElement>(null);

  // Detect device type
  const detectDevice = useCallback(() => {
    const width = window.innerWidth;
    const isMobile = width <= 768;
    const isTablet = width > 768 && width <= 1024;

    setState(prev => ({
      ...prev,
      isMobile,
      isTablet
    }));
  }, []);

  // Handle haptic feedback
  const triggerHapticFeedback = useCallback((pattern: 'light' | 'medium' | 'heavy' = 'light') => {
    if (!hapticFeedback || !navigator.vibrate) return;

    const patterns = {
      light: [10],
      medium: [20],
      heavy: [30, 10, 30]
    };

    navigator.vibrate(patterns[pattern]);
  }, [hapticFeedback]);

  // Handle sidebar toggle with animation
  const toggleSidebar = useCallback((force?: boolean) => {
    setState(prev => ({
      ...prev,
      sidebarOpen: force !== undefined ? force : !prev.sidebarOpen
    }));

    if (hapticFeedback) {
      triggerHapticFeedback('light');
    }
  }, [hapticFeedback, triggerHapticFeedback]);

  // Handle view navigation
  const navigateToView = useCallback((view: string) => {
    setState(prev => ({
      ...prev,
      activeView: view,
      sidebarOpen: false // Close sidebar on navigation
    }));

    if (hapticFeedback) {
      triggerHapticFeedback('light');
    }
  }, [hapticFeedback, triggerHapticFeedback]);

  // Touch event handlers
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!state.gestureEnabled) return;

    const touch = e.touches[0];
    setState(prev => ({
      ...prev,
      touchStart: {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      }
    }));
  }, [state.gestureEnabled]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!state.touchStart || !state.gestureEnabled) return;

    const touch = e.changedTouches[0];
    const endTime = Date.now();
    const duration = endTime - state.touchStart.time;

    const deltaX = touch.clientX - state.touchStart.x;
    const deltaY = touch.clientY - state.touchStart.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    const velocity = distance / duration;

    let direction: 'left' | 'right' | 'up' | 'down' = 'right';

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      direction = deltaX > 0 ? 'right' : 'left';
    } else {
      direction = deltaY > 0 ? 'down' : 'up';
    }

    const gesture: TouchGesture = {
      direction,
      distance,
      velocity,
      duration
    };

    setState(prev => ({
      ...prev,
      touchStart: null,
      lastGesture: gesture
    }));

    // Handle swipe gestures
    if (distance > swipeThreshold) {
      handleSwipeGesture(gesture);
    }
  }, [state.touchStart, state.gestureEnabled, swipeThreshold]);

  const handleSwipeGesture = useCallback((gesture: TouchGesture) => {
    const { direction, distance } = gesture;

    // Sidebar swipe gestures
    if (distance > sidebarSwipeThreshold) {
      if (direction === 'right' && !state.sidebarOpen) {
        // Swipe right to open sidebar
        toggleSidebar(true);
      } else if (direction === 'left' && state.sidebarOpen) {
        // Swipe left to close sidebar
        toggleSidebar(false);
      }
    }

    // View navigation gestures
    if (direction === 'left' && distance > swipeThreshold) {
      // Swipe left for next view (if applicable)
      triggerHapticFeedback('light');
    } else if (direction === 'right' && distance > swipeThreshold) {
      // Swipe right for previous view (if applicable)
      triggerHapticFeedback('light');
    }
  }, [state.sidebarOpen, sidebarSwipeThreshold, swipeThreshold, toggleSidebar, triggerHapticFeedback]);

  // Swipe handlers for specific components
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (state.gestureEnabled) {
        handleSwipeGesture({ direction: 'left', distance: 100, velocity: 1, duration: 200 });
      }
    },
    onSwipedRight: () => {
      if (state.gestureEnabled) {
        handleSwipeGesture({ direction: 'right', distance: 100, velocity: 1, duration: 200 });
      }
    },
    onSwipedUp: () => {
      if (state.gestureEnabled) {
        handleSwipeGesture({ direction: 'up', distance: 100, velocity: 1, duration: 200 });
      }
    },
    onSwipedDown: () => {
      if (state.gestureEnabled) {
        handleSwipeGesture({ direction: 'down', distance: 100, velocity: 1, duration: 200 });
      }
    },
    trackMouse: true, // Enable mouse swipe for desktop testing
    preventScrollOnSwipe: true
  });

  // Keyboard navigation
  const handleKeyboardNavigation = useCallback((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault();
          toggleSidebar();
          break;
        case 'escape':
          if (state.sidebarOpen) {
            toggleSidebar(false);
          }
          break;
      }
    }
  }, [state.sidebarOpen, toggleSidebar]);

  // Initialize
  useEffect(() => {
    detectDevice();

    const handleResize = () => detectDevice();
    window.addEventListener('resize', handleResize);

    // Touch event listeners
    const element = touchRef.current;
    if (element && state.gestureEnabled) {
      element.addEventListener('touchstart', handleTouchStart, { passive: true });
      element.addEventListener('touchend', handleTouchEnd, { passive: true });
    }

    // Keyboard event listeners
    window.addEventListener('keydown', handleKeyboardNavigation);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyboardNavigation);

      if (element) {
        element.removeEventListener('touchstart', handleTouchStart);
        element.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [detectDevice, handleTouchStart, handleTouchEnd, handleKeyboardNavigation, state.gestureEnabled]);

  return {
    ...state,
    toggleSidebar,
    navigateToView,
    swipeHandlers,
    touchRef,
    triggerHapticFeedback,
    // Computed properties
    isSmallScreen: state.isMobile || state.isTablet,
    sidebarClasses: state.sidebarOpen ? 'translate-x-0' : '-translate-x-full',
    overlayClasses: state.sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
  };
};

// Specialized hook for table mobile interactions
export const useMobileTable = (tableId: string) => {
  const { isMobile, swipeHandlers } = useMobileNavigation();

  const [tableState, setTableState] = useState({
    selectedRows: [] as string[],
    expandedRows: [] as string[],
    lastTappedRow: null as string | null
  });

  const handleRowTap = useCallback((rowId: string, e: React.TouchEvent | React.MouseEvent) => {
    if (isMobile) {
      // Handle long press vs tap
      const isLongPress = e.type === 'contextmenu' ||
        (e as React.TouchEvent).touches?.length === 1;

      if (isLongPress) {
        // Long press for multi-select
        setTableState(prev => ({
          ...prev,
          selectedRows: prev.selectedRows.includes(rowId)
            ? prev.selectedRows.filter(id => id !== rowId)
            : [...prev.selectedRows, rowId]
        }));
      } else {
        // Single tap for expand/collapse
        setTableState(prev => ({
          ...prev,
          expandedRows: prev.expandedRows.includes(rowId)
            ? prev.expandedRows.filter(id => id !== rowId)
            : [...prev.expandedRows, rowId],
          lastTappedRow: rowId
        }));
      }
    }
  }, [isMobile]);

  const handleRowSwipe = useCallback((rowId: string, direction: 'left' | 'right') => {
    if (direction === 'left') {
      // Swipe left for actions menu
      setTableState(prev => ({
        ...prev,
        expandedRows: [...prev.expandedRows, rowId]
      }));
    } else {
      // Swipe right for quick actions
      // Implementation depends on specific use case
    }
  }, []);

  return {
    tableState,
    setTableState,
    handleRowTap,
    handleRowSwipe,
    swipeHandlers,
    isMobile
  };
};

// Specialized hook for form mobile interactions
export const useMobileForm = (formId: string) => {
  const { isMobile, triggerHapticFeedback } = useMobileNavigation();

  const [formState, setFormState] = useState({
    focusedField: null as string | null,
    keyboardVisible: false,
    scrollPosition: 0
  });

  const handleFieldFocus = useCallback((fieldName: string) => {
    setFormState(prev => ({
      ...prev,
      focusedField: fieldName
    }));

    if (isMobile) {
      triggerHapticFeedback('light');
    }
  }, [isMobile, triggerHapticFeedback]);

  const handleFieldBlur = useCallback(() => {
    setFormState(prev => ({
      ...prev,
      focusedField: null
    }));
  }, []);

  const handleKeyboardVisibility = useCallback((visible: boolean) => {
    setFormState(prev => ({
      ...prev,
      keyboardVisible: visible
    }));
  }, []);

  return {
    formState,
    handleFieldFocus,
    handleFieldBlur,
    handleKeyboardVisibility,
    isMobile
  };
};

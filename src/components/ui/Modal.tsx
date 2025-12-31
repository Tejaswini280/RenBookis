import React, { useEffect, useRef, useId, useState } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md'
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }

    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  // Touch/swipe handling for mobile
  useEffect(() => {
    if (!isOpen || !dialogRef.current) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        setStartY(e.touches[0].clientY);
        setIsDragging(true);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging || e.touches.length !== 1) return;
      setCurrentY(e.touches[0].clientY);
    };

    const handleTouchEnd = () => {
      if (!isDragging) return;

      const deltaY = currentY - startY;
      // If swiped down more than 100px from top, close modal
      if (deltaY > 100 && startY < 100) {
        onClose();
      }

      setIsDragging(false);
      setStartY(0);
      setCurrentY(0);
    };

    const element = dialogRef.current;
    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isOpen, isDragging, startY, currentY, onClose]);

  useEffect(() => {
    if (isOpen && dialogRef.current) {
      const focusable = dialogRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (focusable || dialogRef.current).focus();
    }
  }, [isOpen]);

  // Handle focus restoration when modal closes
  useEffect(() => {
    if (!isOpen) {
      const previouslyFocused = document.activeElement as HTMLElement;
      if (previouslyFocused && previouslyFocused !== document.body) {
        previouslyFocused.focus();
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined}>
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal */}
        <div
          className={clsx(
            'relative bg-white dark:bg-slate-800 [data-theme="RedAIssa"]:dark:bg-black rounded-xl shadow-xl w-full transform transition-all max-h-[90vh] flex flex-col',
            {
              'max-w-sm': size === 'sm',
              'max-w-md': size === 'md',
              'max-w-lg': size === 'lg',
              'max-w-4xl': size === 'xl',
            }
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={title ? `${titleId}-description` : undefined}
          ref={dialogRef}
          tabIndex={-1}
          style={{
            transform: isDragging ? `translateY(${Math.max(0, currentY - startY)}px)` : 'translateY(0px)',
            transition: isDragging ? 'none' : 'transform 0.3s ease-out'
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'Tab' && dialogRef.current) {
              const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
              )).filter(el => !el.hasAttribute('disabled'));
              if (focusable.length === 0) return;
              const first = focusable[0];
              const last = focusable[focusable.length - 1];
              if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
              } else if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
              }
            }
          }}
        >
          {/* Mobile drag indicator */}
          <div className="flex justify-center py-2 lg:hidden">
            <div className="w-12 h-1 bg-gray-300 dark:bg-slate-600 rounded-full"></div>
          </div>

          {/* Header */}
          {title && (
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-slate-700 flex-shrink-0">
              <h2 id={titleId} className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 [data-theme='RedAIssa']:hover:text-[#E50914] [data-theme='RedAIssa']:dark:hover:text-[#E50914] transition-colors p-2 hover:bg-gray-100 dark:hover:bg-slate-700 [data-theme='RedAIssa']:hover:bg-[rgba(229,9,20,0.05)] [data-theme='RedAIssa']:dark:hover:bg-[rgba(229,9,20,0.1)] rounded-lg"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}

          {/* Content - Scrollable */}
          <div
            className={clsx('flex-1 overflow-y-auto', { 'p-4 sm:p-6': title, 'p-4 sm:p-6 pt-4': !title })}
            id={title ? `${titleId}-description` : undefined}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
import { useCallback, useEffect, useState } from 'react';

interface Position {
  x: number;
  y: number;
}

interface UseDraggableOptions {
  initialPosition: Position;
  maxWidth: number;
  maxHeight: number;
}

export function useDraggable({
  initialPosition,
  maxWidth,
  maxHeight,
}: UseDraggableOptions) {
  const [position, setPosition] = useState<Position>(initialPosition);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragMove = useCallback(
    (e: MouseEvent) => {
      if (isDragging) {
        setPosition((prev) => ({
          x: Math.max(0, Math.min(prev.x + e.movementX, window.innerWidth - maxWidth)),
          y: Math.max(0, Math.min(prev.y + e.movementY, window.innerHeight - maxHeight)),
        }));
      }
    },
    [isDragging, maxWidth, maxHeight],
  );

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleDragMove);
      document.addEventListener('mouseup', handleDragEnd);
      return () => {
        document.removeEventListener('mousemove', handleDragMove);
        document.removeEventListener('mouseup', handleDragEnd);
      };
    }
  }, [isDragging, handleDragMove, handleDragEnd]);

  return {
    position,
    isDragging,
    handleDragStart,
  };
}

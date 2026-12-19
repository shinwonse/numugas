export type HeaderMode = 'top' | 'pinned' | 'hidden';

// 한 프레임의 속도 대신 마지막으로 방향을 바꾼 지점부터의 이동 거리를 본다.
export function trackHeader(initialY: number) {
  let mode: HeaderMode = initialY > 16 ? 'pinned' : 'top';
  let pivot = initialY;

  return (y: number): HeaderMode => {
    if (y <= 16) {
      mode = 'top';
      pivot = y;
    } else if (mode === 'hidden') {
      pivot = Math.max(pivot, y);
      if (pivot - y >= 10) {
        mode = 'pinned';
        pivot = y;
      }
    } else {
      pivot = Math.min(pivot, y);
      if (y >= 112 && y - pivot >= 32) {
        mode = 'hidden';
        pivot = y;
      }
    }
    return mode;
  };
}

export type HeaderMode = 'top' | 'pinned' | 'hidden' | 'end';

// 한 프레임의 속도 대신 마지막으로 방향을 바꾼 지점부터의 이동 거리를 본다.
export function trackHeader(initialY: number) {
  let mode: HeaderMode = initialY > 16 ? 'pinned' : 'top';
  let pivot = initialY;

  return (scrollY: number, maxY = Infinity): HeaderMode => {
    // iOS에서 페이지 끝을 당겼다가 놓는 동작은 방향 전환에서 제외한다.
    const y = Math.max(0, Math.min(scrollY, maxY));
    if (y <= 16) {
      mode = 'top';
      pivot = y;
    } else if (mode === 'hidden' || mode === 'end') {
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
    // 끝에 닿으면 하단 메뉴만 복귀한다. 살짝 되튈 때도 그대로 유지한다.
    if (mode === 'hidden' || mode === 'end') {
      const atEnd = maxY - y <= (mode === 'end' ? 10 : 1);
      mode = atEnd ? 'end' : 'hidden';
    }
    return mode;
  };
}

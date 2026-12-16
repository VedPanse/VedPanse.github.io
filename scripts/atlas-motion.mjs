export const clamp = (value) => Math.max(0, Math.min(1, value));

// The chapter nearest the reading line owns the shared drawing. A chapter's
// progress runs from the reading line reaching its top to reaching its bottom.
export function chapterState(rects, viewportHeight) {
  if (!rects.length) return null;
  const readingLine = viewportHeight * 0.46;
  let index = 0;
  let distance = Infinity;
  rects.forEach((rect, i) => {
    const candidate = Math.abs(rect.top + rect.height / 2 - readingLine);
    if (candidate < distance) {
      distance = candidate;
      index = i;
    }
  });
  const rect = rects[index];
  return {
    index,
    progress: clamp((readingLine - rect.top) / Math.max(1, rect.height)),
  };
}

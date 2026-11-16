export interface CompactNameFit {
  baseFontSize: number;
  fontSize: number;
  availableWidth: number;
  widestWordWidth: number;
  ellipsized: boolean;
}

/** Fit actual unbroken word boxes, preserving the caller's font size as the ceiling. */
export function fitCompactName(element: HTMLElement, authoredFontSize = ''): CompactNameFit {
  const view = element.ownerDocument.defaultView;
  if (authoredFontSize) element.style.fontSize = authoredFontSize;
  else element.style.removeProperty('font-size');
  const css = view?.getComputedStyle(element);
  const baseFontSize = Math.max(10, Number.parseFloat(css?.fontSize ?? '') || 10);
  const availableWidth = Math.max(0, element.clientWidth
    - (Number.parseFloat(css?.paddingLeft ?? '') || 0) - (Number.parseFloat(css?.paddingRight ?? '') || 0));
  const words = [...element.querySelectorAll<HTMLElement>('[data-compact-word]')];
  // scrollWidth is in local CSS pixels even when a board/card is transformed.
  // Range widths are viewport bounds and would mix rotated/scaled coordinates.
  const widest = () => Math.max(0, ...words.map(word => word.scrollWidth));
  const measureAt = (size: number) => { element.style.fontSize = `${size}px`; return widest(); };
  let fontSize = baseFontSize;
  if (Number.parseFloat(css?.fontSize ?? '') < 10) element.style.fontSize = '10px';
  let widestWordWidth = widest();
  if (availableWidth > 0 && widestWordWidth > availableWidth) {
    if (baseFontSize > 10) {
      let low = 10, high = baseFontSize;
      widestWordWidth = measureAt(low);
      if (widestWordWidth <= availableWidth) {
        for (let step = 0; step < 12 && high - low > 0.05; step++) {
          const middle = (low + high) / 2;
          if (measureAt(middle) <= availableWidth) low = middle;
          else high = middle;
        }
      }
      fontSize = Math.floor(low * 100) / 100;
      widestWordWidth = measureAt(fontSize);
    }
  }
  return {baseFontSize, fontSize, availableWidth, widestWordWidth,
    ellipsized: availableWidth > 0 && widestWordWidth > availableWidth};
}

import type { Page } from "@playwright/test";

export interface Measured {
  /** Text or label, for messages. */
  name: string;
  /** Best of border and fill against the worst surface around the control. */
  edge: number;
  border: number;
  fill: number;
  /** The focus ring's outer band against the worst surface around it. */
  ring: number;
  /** The most visible band of the ring against that surface. */
  bestBand: number;
  /** The ring's bands against each other; 1 when there is only one. */
  bands: number;
}

/**
 * Measures what is really on the page. Colours are read from the browser, with
 * see-through ones mixed with what is under them. Surfaces are taken just
 * outside each control, so one that floats over a card is measured on that
 * card. Where a control sits on the page itself, the background's circles and
 * hills count too, and the worst one is reported.
 */
export async function measureControls(
  page: Page,
  selector: string,
): Promise<Measured[]> {
  // Browsers show focus rings only once the keyboard has been used.
  await page.keyboard.press("Shift");
  return page.evaluate((query) => {
    type Rgba = [number, number, number, number];
    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true })!;

    function read(colour: string): Rgba {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = colour;
      context.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    }
    const over = (top: Rgba, under: Rgba): Rgba => [
      top[0] * top[3] + under[0] * (1 - top[3]),
      top[1] * top[3] + under[1] * (1 - top[3]),
      top[2] * top[3] + under[2] * (1 - top[3]),
      1,
    ];
    function luminance([r, g, b]: Rgba) {
      const [lr, lg, lb] = [r, g, b].map((value) => {
        const part = value / 255;
        return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
    }
    function contrast(a: Rgba, b: Rgba) {
      const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    }

    const root = getComputedStyle(document.documentElement);
    const scene = ["--canvas", "--scene-near", "--scene-far"].map((token) =>
      read(root.getPropertyValue(token)),
    );

    /** Every colour that can be under a point beside the control. */
    function surfacesAt(x: number, y: number, control: Element): Rgba[] {
      const layers: Rgba[] = [];
      for (const element of document.elementsFromPoint(x, y)) {
        if (control.contains(element)) {
          continue;
        }
        if (element === document.body || element === document.documentElement) {
          break;
        }
        const colour = read(getComputedStyle(element).backgroundColor);
        if (colour[3] > 0) {
          layers.push(colour);
        }
        if (colour[3] === 1) {
          break;
        }
      }
      const solid = layers.at(-1)?.[3] === 1;
      const bases = solid ? [layers.pop()!] : scene;
      return bases.map((base) =>
        layers.reduceRight((under, top) => over(top, under), base),
      );
    }

    function surfacesAround(control: Element, distance: number): Rgba[] {
      const box = control.getBoundingClientRect();
      return [0.25, 0.5, 0.75]
        .flatMap((part) => [
          [box.left + box.width * part, box.top - distance],
          [box.left + box.width * part, box.bottom + distance],
          [box.left - distance, box.top + box.height * part],
          [box.right + distance, box.top + box.height * part],
        ])
        .filter(
          ([x, y]) =>
            x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight,
        )
        .flatMap(([x, y]) => surfacesAt(x, y, control));
    }

    const results = [];
    for (const element of document.querySelectorAll<HTMLElement>(query)) {
      if (!element.checkVisibility() || element.closest("[aria-hidden=true]")) {
        continue;
      }
      element.scrollIntoView({ block: "center", behavior: "instant" });
      element.focus({ preventScroll: true });
      // A hidden radio button shows its focus on the label beside it.
      const target =
        element.matches("input[type=radio]") && element.nextElementSibling
          ? element.nextElementSibling
          : element;
      const style = getComputedStyle(target);
      const rings = [
        ...style.boxShadow.matchAll(
          /((?:rgba?|color|oklab|oklch|lab|lch)\([^)]*\)) 0px 0px 0px (\d+)px( inset)?/g,
        ),
      ]
        .map(([, colour, size, inset]) => ({
          colour: read(colour),
          size: Number(size),
          inset: Boolean(inset),
        }))
        .filter(({ colour, size }) => colour[3] > 0 && size > 0)
        .sort((a, b) => b.size - a.size);
      const inset = rings.some((ring) => ring.inset);
      const near = surfacesAround(target, 1);
      const own = read(style.backgroundColor);
      const beyond = inset
        ? near.map((surface) => over(own, surface))
        : surfacesAround(target, (rings[0]?.size ?? 0) + 1);
      const worst = (measure: (surface: Rgba) => number, on: Rgba[]) =>
        Math.min(...on.map(measure));

      const hasBorder = parseFloat(style.borderTopWidth) > 0;
      const border = (surface: Rgba) =>
        hasBorder
          ? contrast(
              over(read(style.borderTopColor), over(own, surface)),
              surface,
            )
          : 1;
      const fill = (surface: Rgba) => contrast(over(own, surface), surface);

      results.push({
        name: (
          element.getAttribute("aria-label") ??
          target.textContent ??
          ""
        ).trim(),
        edge: worst((on) => Math.max(border(on), fill(on)), near),
        border: worst(border, near),
        fill: worst(fill, near),
        ring: rings[0]
          ? worst((on) => contrast(rings[0].colour, on), beyond)
          : 0,
        bestBand: worst(
          (on) => Math.max(0, ...rings.map((r) => contrast(r.colour, on))),
          beyond,
        ),
        bands:
          rings.length > 1 ? contrast(rings[0].colour, rings[1].colour) : 1,
      });
    }
    return results;
  }, selector);
}

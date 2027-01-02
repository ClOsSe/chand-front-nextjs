import type { Chart } from "klinecharts";
import { useEffect } from "react";

type Position = Pick<MouseEvent, "clientX" | "clientY">;

const eventNames = [
  "touchstart",
  "touchmove",
  "touchend",
  "touchcancel",
  "mouseenter",
  "mousemove",
  "mouseleave",
  "mousedown",
  "mouseup",
  "contextmenu",
  "wheel",
];

/**
 * The chart reads the pointer as if it was upright. While it is rotated by 90 degrees,
 * the position of every event is turned back before the chart receives it.
 */
export function useRotatedPointer(chart: Chart | null, isRotated: boolean) {
  useEffect(() => {
    if (!chart || !isRotated) {
      return;
    }

    const turnBack = (event: Event) => {
      const box = chart.getDom()?.getBoundingClientRect();

      // In landscape the chart is upright, even when the user chose to rotate it.
      if (!box || window.matchMedia("(orientation: landscape)").matches) {
        return;
      }

      const getPosition = ({ clientX, clientY }: Position) => {
        const x = box.left + clientY - box.top;
        const y = box.top + box.right - clientX;

        return { clientX: x, clientY: y, pageX: x, pageY: y };
      };
      const getTouches = (touches: TouchList) =>
        Array.from(touches, (touch) => ({
          identifier: touch.identifier,
          ...getPosition(touch),
        }));

      const changes =
        "touches" in event
          ? {
              touches: getTouches((event as TouchEvent).touches),
              changedTouches: getTouches((event as TouchEvent).changedTouches),
            }
          : getPosition(event as MouseEvent);

      for (const [name, value] of Object.entries(changes)) {
        Object.defineProperty(event, name, { value });
      }
    };

    for (const name of eventNames) {
      window.addEventListener(name, turnBack, true);
    }

    return () => {
      for (const name of eventNames) {
        window.removeEventListener(name, turnBack, true);
      }
    };
  }, [chart, isRotated]);
}

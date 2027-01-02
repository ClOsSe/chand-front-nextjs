import { useEffect, useEffectEvent, useState } from "react";

/** Also hides the browser's own bars, where that is possible (not on an iPhone). */
export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleChange = useEffectEvent(() => {
    if (!document.fullscreenElement) {
      // The browser can leave by itself, for example on Escape.
      setIsFullscreen(false);
    } else if (!isFullscreen) {
      // The user has already left while the browser was still entering.
      leaveBrowserFullscreen();
    }
  });

  useEffect(() => {
    document.addEventListener("fullscreenchange", handleChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleChange);
      leaveBrowserFullscreen();
    };
  }, []);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);

    if (isFullscreen) {
      leaveBrowserFullscreen();
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  };

  return { isFullscreen, toggleFullscreen };
}

function leaveBrowserFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
}

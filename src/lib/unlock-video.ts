/**
 * Make a <video> seekable on mobile.
 *
 * iOS Safari will not decode or repaint a <video> that has never been
 * played: setting `currentTime` silently does nothing and the element
 * stays frozen on its poster. Every scroll-scrubbed video needs the
 * decoder unlocked first, with a play() immediately followed by pause().
 *
 * A muted, playsInline video is normally allowed to autoplay, so the
 * first attempt usually succeeds invisibly. When the browser refuses
 * (Low Power Mode, stricter settings) the promise rejects and we retry
 * on the first real user gesture, which is always permitted.
 *
 * Returns a cleanup function — call it from the effect's teardown.
 */
export function unlockVideo(video: HTMLVideoElement): () => void {
  const gestures = ["touchstart", "pointerdown", "click"] as const;
  let unlocked = false;

  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => video.pause()).catch(() => {
        // refused — wait for a genuine gesture instead
        unlocked = false;
      });
    } else {
      video.pause();
    }
  };

  const onGesture = () => {
    unlock();
    gestures.forEach((g) => window.removeEventListener(g, onGesture));
  };

  unlock();
  gestures.forEach((g) => window.addEventListener(g, onGesture, { passive: true }));

  return () => gestures.forEach((g) => window.removeEventListener(g, onGesture));
}

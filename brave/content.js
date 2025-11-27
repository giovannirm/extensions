"use strict";

(function () {
  if (window.__ytDupOnEndInjected) return;
  window.__ytDupOnEndInjected = true;

  const DUP_DELAY_AFTER_END_MS = 300;
  const DUP_DELAY_AFTER_AD_END_MS = 500;

  let videoEl = null;
  let adWasShowing = false;
  let endedHandledForThisPlayback = false;

  const isAdShowing = () => document.body?.classList?.contains("ad-showing");

  const onPlaybackStart = () => {
    endedHandledForThisPlayback = false;
  };

  const onEnded = () => {
    if (isAdShowing()) return;
    if (endedHandledForThisPlayback) return;
    endedHandledForThisPlayback = true;

    setTimeout(() => {
      chrome.runtime.sendMessage({ type: "DUPLICATE_NOW" });
    }, DUP_DELAY_AFTER_END_MS);
  };

  const onAdTransition = (nowShowing) => {
    if (adWasShowing && !nowShowing) {
      setTimeout(() => {
        chrome.runtime.sendMessage({ type: "DUPLICATE_NOW" });
      }, DUP_DELAY_AFTER_AD_END_MS);
    }
    adWasShowing = nowShowing;
  };

  const adObserver = new MutationObserver(() => {
    onAdTransition(isAdShowing());
  });
  adObserver.observe(document.documentElement || document.body, {
    attributes: true,
    attributeFilter: ["class"],
    subtree: false
  });
  adWasShowing = isAdShowing();

  function hookVideo() {
    const v = document.querySelector("video.html5-main-video");
    if (!v || v === videoEl) return;

    if (videoEl) {
      videoEl.removeEventListener("ended", onEnded);
      videoEl.removeEventListener("play", onPlaybackStart);
      videoEl.removeEventListener("playing", onPlaybackStart);
    }

    videoEl = v;
    endedHandledForThisPlayback = false;

    videoEl.addEventListener("ended", onEnded, { passive: true });
    videoEl.addEventListener("play", onPlaybackStart, { passive: true });
    videoEl.addEventListener("playing", onPlaybackStart, { passive: true });
  }

  const videoObserver = new MutationObserver(() => hookVideo());
  videoObserver.observe(document.body, { childList: true, subtree: true });

  hookVideo();

  const intervalId = setInterval(hookVideo, 2000);

  window.addEventListener("beforeunload", () => {
    clearInterval(intervalId);
    adObserver.disconnect();
    videoObserver.disconnect();
    if (videoEl) {
      videoEl.removeEventListener("ended", onEnded);
      videoEl.removeEventListener("play", onPlaybackStart);
      videoEl.removeEventListener("playing", onPlaybackStart);
    }
  });
})();

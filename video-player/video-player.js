"use strict";

/* =====================================================
   PREMIUM BIRTHDAY VIDEO PLAYER
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const video = document.querySelector("#birthdayVideo");
  const wrapper = document.querySelector(".birthday-video-wrapper");

  const playButton = document.querySelector("#videoPlayButton");
  const pauseButton = document.querySelector("#videoPauseButton");
  const stopButton = document.querySelector("#videoStopButton");
  const progress = document.querySelector("#videoProgress");
  const currentTimeDisplay = document.querySelector("#videoCurrentTime");
  const durationDisplay = document.querySelector("#videoDuration");
  const volumeSlider = document.querySelector("#videoVolume");
  const muteButton = document.querySelector("#videoMuteButton");
  const fullscreenButton = document.querySelector("#videoFullscreenButton");

  const birthdaySong = document.querySelector("#birthdaySong");
  const secondSong = document.querySelector("#secondBirthdaySong");

  if (!video || !wrapper) return;

  let savedMusicTime = 0;
  let musicWasPlaying = false;
  let fadeFrame = null;
  let originalMusicVolume = 1;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  function updateProgress() {
    if (!Number.isFinite(video.duration)) return;

    const percentage = video.duration
      ? (video.currentTime / video.duration) * 100
      : 0;

    if (progress) {
      progress.value = percentage;
    }

    if (currentTimeDisplay) {
      currentTimeDisplay.textContent = formatTime(video.currentTime);
    }

    if (durationDisplay) {
      durationDisplay.textContent = formatTime(video.duration);
    }
  }

  function stopFade() {
    if (fadeFrame !== null) {
      cancelAnimationFrame(fadeFrame);
      fadeFrame = null;
    }
  }

  function fadeOutMusic() {
  if (!birthdaySong) return;

  if (birthdaySong.paused) return;

  if (fadeFrame !== null) return;

  savedMusicTime = birthdaySong.currentTime;
  musicWasPlaying = true;
  originalMusicVolume = birthdaySong.volume;

    const startVolume = birthdaySong.volume;
    const startTime = performance.now();
    const fadeDuration = 1000;

    function fade(timestamp) {
      const elapsed = timestamp - startTime;
      const progressValue = Math.min(elapsed / fadeDuration, 1);

      birthdaySong.volume = Math.max(
        0,
        startVolume * (1 - progressValue)
      );

      if (progressValue < 1) {
        fadeFrame = requestAnimationFrame(fade);
} else {
  savedMusicTime = birthdaySong.currentTime;
  birthdaySong.pause();
  birthdaySong.volume = originalMusicVolume;
  fadeFrame = null;
}
    }

    fadeFrame = requestAnimationFrame(fade);
  }

  function restoreFirstMusic() {
    stopFade();

    if (!birthdaySong || !musicWasPlaying) return;

    if (secondSong) {
      secondSong.pause();
      secondSong.currentTime = 0;
    }

    birthdaySong.currentTime = savedMusicTime;
    birthdaySong.volume = originalMusicVolume;

    birthdaySong.play().catch((error) => {
      console.warn("Birthday music could not resume.", error);
    });
  }

async function playVideo() {
  try {
    if (secondSong) {
      secondSong.pause();
      secondSong.currentTime = 0;
    }

    // Fade first BGM only when it is currently playing
    fadeOutMusic();

    await video.play();

  } catch (error) {
    restoreFirstMusic();
    console.warn("Video could not start.", error);
  }
}

  function pauseVideo() {
  video.pause();

  // Save the exact first BGM position before pausing
  if (birthdaySong && !birthdaySong.paused) {
    savedMusicTime = birthdaySong.currentTime;
  }

  // Stop any ongoing music fade
  stopFade();

  // Stop both background music tracks
  if (birthdaySong) {
    birthdaySong.pause();
    birthdaySong.volume = originalMusicVolume;
  }

  if (secondSong) {
    secondSong.pause();
  }
}

  function stopVideo() {
  video.pause();
  video.currentTime = 0;

  stopFade();

  if (secondSong) {
    secondSong.pause();
    secondSong.currentTime = 0;
  }

  updateProgress();

  restoreFirstMusic();
}

  function updateMuteButton() {
    if (!muteButton) return;

    muteButton.textContent = video.muted ? "Unmute" : "Mute";
    muteButton.setAttribute("aria-pressed", String(video.muted));
  }

  async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      if (video.requestFullscreen) {
        await video.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      }
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.warn("Fullscreen is unavailable.", error);
  }
}

  playButton?.addEventListener("click", playVideo);
  pauseButton?.addEventListener("click", pauseVideo);
  stopButton?.addEventListener("click", stopVideo);

  progress?.addEventListener("input", () => {
    if (!Number.isFinite(video.duration)) return;

    video.currentTime =
      (Number(progress.value) / 100) * video.duration;
  });

  volumeSlider?.addEventListener("input", () => {
    video.volume = Number(volumeSlider.value);
    video.muted = video.volume === 0;
    updateMuteButton();
  });

  muteButton?.addEventListener("click", () => {
    video.muted = !video.muted;
    updateMuteButton();
  });

  fullscreenButton?.addEventListener("click", toggleFullscreen);

  video.addEventListener("loadedmetadata", updateProgress);
  video.addEventListener("timeupdate", updateProgress);
  video.addEventListener("durationchange", updateProgress);

video.addEventListener("ended", async () => {
  // Stop first BGM completely
  stopFade();

  if (birthdaySong) {
    birthdaySong.pause();
    birthdaySong.volume = originalMusicVolume;
  }

  musicWasPlaying = false;

  // Start second BGM only after natural video completion
  if (secondSong) {
    secondSong.currentTime = 0;

    try {
      await secondSong.play();
    } catch (error) {
      console.warn("Second music could not start.", error);
    }
  }
});

  video.addEventListener("error", () => {
    console.warn("Video could not load. Check the video source.");
  });

  updateProgress();
  updateMuteButton();
});

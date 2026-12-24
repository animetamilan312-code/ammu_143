
"use strict";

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

  const speedSelect = document.querySelector("#videoSpeed");
  const pipButton = document.querySelector("#videoPipButton");
  const fullscreenButton = document.querySelector("#videoFullscreenButton");

  const birthdaySong = document.querySelector("#birthdaySong");
  const secondSong = document.querySelector("#secondBirthdaySong");

  if (!video || !wrapper) {
    console.warn("Video player elements not found.");
    return;
  }

  let savedMusic = null;
  let videoSessionStarted = false;
  let lastVolume = 1;
  let isSeeking = false;

  /* TIME FORMAT */

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  }

  /* TIMELINE */

  function updateProgress() {
    if (currentTimeDisplay) {
      currentTimeDisplay.textContent = formatTime(video.currentTime);
    }

    if (durationDisplay) {
      durationDisplay.textContent = formatTime(video.duration);
    }

    if (progress && !isSeeking) {
      progress.value =
        Number.isFinite(video.duration) && video.duration > 0
          ? (video.currentTime / video.duration) * 100
          : 0;
    }
  }

  /* BACKGROUND MUSIC */

  function pauseAllMusic() {
    [birthdaySong, secondSong].forEach(track => {
      if (track && !track.paused) {
        track.pause();
      }
    });
  }

  function saveAndPauseMusic() {
    savedMusic = null;

    const playingTrack = [birthdaySong, secondSong].find(
      track => track && !track.paused && !track.ended
    );

    if (playingTrack) {
      savedMusic = {
        track: playingTrack,
        currentTime: playingTrack.currentTime,
        volume: playingTrack.volume,
        muted: playingTrack.muted
      };
    }

    pauseAllMusic();
  }

  async function playSecondSong() {
    pauseAllMusic();

    savedMusic = null;
    videoSessionStarted = false;

    if (!secondSong) {
      console.warn("Second birthday song element not found.");
      return;
    }

    try {
      secondSong.currentTime = 0;
      secondSong.muted = false;
      await secondSong.play();
    } catch (error) {
      console.warn(
        "Second song could not start automatically. Browser interaction may be required.",
        error
      );
    }
  }

  async function restoreSavedSong() {
    const music = savedMusic;

    savedMusic = null;
    videoSessionStarted = false;

    pauseAllMusic();

    if (!music || !music.track) return;

    try {
      music.track.currentTime = music.currentTime;
      music.track.volume = music.volume;
      music.track.muted = music.muted;
      await music.track.play();
    } catch (error) {
      console.warn("Previous song could not resume.", error);
    }
  }

  /* VIDEO PLAYBACK */

  async function playVideo() {
    if (!video.paused) return;

    if (!videoSessionStarted) {
      saveAndPauseMusic();
      videoSessionStarted = true;
    }

    try {
      await video.play();
    } catch (error) {
      console.warn("Video playback failed.", error);
      await restoreSavedSong();
    }
  }

  function pauseVideo() {
    video.pause();
  }

  async function stopVideo() {
    video.pause();

    try {
      video.currentTime = 0;
    } catch (error) {
      console.warn("Could not reset video position.", error);
    }

    updateProgress();

    // Stop button also moves to Song 2.
    if (videoSessionStarted) {
      await playSecondSong();
    }
  }

  /* MUTE */

  function updateMuteButton() {
    if (!muteButton) return;

    const muted = video.muted || video.volume === 0;

    muteButton.innerHTML = muted ? "×" : "♫";
    muteButton.setAttribute("aria-pressed", String(muted));
    muteButton.setAttribute(
      "aria-label",
      muted ? "Unmute video" : "Mute video"
    );
    muteButton.title = muted ? "Unmute" : "Mute";
  }

  function toggleMute() {
    if (video.muted || video.volume === 0) {
      video.muted = false;

      if (video.volume === 0) {
        video.volume = lastVolume || 1;
      }
    } else {
      lastVolume = video.volume;
      video.muted = true;
    }

    if (volumeSlider) {
      volumeSlider.value = video.muted ? 0 : video.volume;
    }

    updateMuteButton();
  }

  /* NATIVE VIDEO FULLSCREEN */

  async function toggleFullscreen() {
    try {
      if (
        document.fullscreenElement === video ||
        document.webkitFullscreenElement === video
      ) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }

        return;
      }

      // Enable native video controls only in fullscreen.
      video.controls = true;

      if (video.requestFullscreen) {
        await video.requestFullscreen();
      } else if (video.webkitEnterFullscreen) {
        video.webkitEnterFullscreen();
      } else {
        video.controls = false;
        console.warn("Native video fullscreen is not supported.");
      }
    } catch (error) {
      video.controls = false;
      console.warn("Fullscreen could not be opened.", error);
    }
  }

  function updateFullscreenButton() {
    if (!fullscreenButton) return;

    const active =
      document.fullscreenElement === video ||
      document.webkitFullscreenElement === video ||
      Boolean(video.webkitDisplayingFullscreen);

    if (!active) {
      video.controls = false;
    }

    fullscreenButton.setAttribute(
      "aria-label",
      active ? "Exit fullscreen" : "Enter fullscreen"
    );

    fullscreenButton.title = active ? "Exit fullscreen" : "Fullscreen";
  }

  /* PICTURE IN PICTURE */

  async function togglePictureInPicture() {
    try {
      if (!document.pictureInPictureEnabled) {
        console.warn("Picture-in-Picture is not supported.");
        return;
      }

      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (video.readyState >= 1) {
        await video.requestPictureInPicture();
      }
    } catch (error) {
      console.warn("Picture-in-Picture could not be opened.", error);
    }
  }

  function updatePipButton() {
    if (!pipButton) return;

    const active = document.pictureInPictureElement === video;

    pipButton.setAttribute(
      "aria-label",
      active ? "Exit Picture in Picture" : "Picture in Picture"
    );

    pipButton.title = active
      ? "Exit Picture in Picture"
      : "Picture in Picture";
  }

  /* PLAYBACK SPEED */

  function updatePlaybackSpeed() {
    if (!speedSelect) return;

    const speed = Number(speedSelect.value);

    if (Number.isFinite(speed) && speed > 0) {
      video.playbackRate = speed;
    }
  }

  /* BUTTON EVENTS */

  playButton?.addEventListener("click", playVideo);
  pauseButton?.addEventListener("click", pauseVideo);
  stopButton?.addEventListener("click", stopVideo);

  muteButton?.addEventListener("click", toggleMute);
  fullscreenButton?.addEventListener("click", toggleFullscreen);
  pipButton?.addEventListener("click", togglePictureInPicture);

  speedSelect?.addEventListener("change", updatePlaybackSpeed);

  /* SEEK */

  progress?.addEventListener("input", () => {
    isSeeking = true;

    if (Number.isFinite(video.duration) && video.duration > 0) {
      const previewTime =
        (Number(progress.value) / 100) * video.duration;

      if (currentTimeDisplay) {
        currentTimeDisplay.textContent = formatTime(previewTime);
      }
    }
  });

  progress?.addEventListener("change", () => {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      video.currentTime =
        (Number(progress.value) / 100) * video.duration;
    }

    isSeeking = false;
    updateProgress();
  });

  /* VOLUME */

  volumeSlider?.addEventListener("input", () => {
    const volume = Math.max(0, Math.min(1, Number(volumeSlider.value)));

    video.volume = volume;
    video.muted = volume === 0;

    if (volume > 0) {
      lastVolume = volume;
    }

    updateMuteButton();
  });

  /* VIDEO EVENTS */

  video.addEventListener("loadedmetadata", updateProgress);
  video.addEventListener("durationchange", updateProgress);
  video.addEventListener("timeupdate", updateProgress);
  video.addEventListener("seeked", updateProgress);
  video.addEventListener("volumechange", updateMuteButton);

  // Video completed: always play Song 2.
  video.addEventListener("ended", () => {
    updateProgress();
    playSecondSong();
  });

  video.addEventListener("error", () => {
    console.warn("Video could not load. Check the video URL.");

    if (videoSessionStarted) {
      restoreSavedSong();
    }
  });

  document.addEventListener("fullscreenchange", updateFullscreenButton);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

  video.addEventListener("webkitendfullscreen", updateFullscreenButton);

  document.addEventListener("enterpictureinpicture", updatePipButton);
  document.addEventListener("leavepictureinpicture", updatePipButton);

  /* KEYBOARD SHORTCUTS */

  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    const target = event.target;

    if (
      target instanceof HTMLElement &&
      (
        target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)
      )
    ) {
      return;
    }

    const playerVisible =
      wrapper.getClientRects().length > 0 &&
      !wrapper.closest(".scene:not(.active)");

    if (!playerVisible) return;

    switch (event.key.toLowerCase()) {
      case " ":
      case "k":
        event.preventDefault();
        video.paused ? playVideo() : pauseVideo();
        break;

      case "arrowright":
        event.preventDefault();

        if (Number.isFinite(video.duration)) {
          video.currentTime = Math.min(
            video.duration,
            video.currentTime + 5
          );
        }
        break;

      case "arrowleft":
        event.preventDefault();

        video.currentTime = Math.max(0, video.currentTime - 5);
        break;

      case "m":
        toggleMute();
        break;

      case "f":
        toggleFullscreen();
        break;
    }
  });

  /* INITIAL SETTINGS */

  video.volume = 1;
  video.playbackRate = 1;
  video.controls = false;

  updateProgress();
  updateMuteButton();
  updateFullscreenButton();
  updatePipButton();
});

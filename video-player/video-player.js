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

  const birthdaySong = document.querySelector("#birthdaySong");
  const secondSong = document.querySelector("#secondBirthdaySong");

  if (!video || !wrapper) {
    console.warn("Video player elements not found.");
    return;
  }

  let savedMusicTime = 0;
  let musicWasPlaying = false;
  let originalMusicVolume = 1;
  let videoSessionStarted = false;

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

  /* UPDATE PROGRESS */

  function updateProgress() {

    if (currentTimeDisplay) {
      currentTimeDisplay.textContent = formatTime(video.currentTime);
    }

    if (durationDisplay) {
      durationDisplay.textContent = formatTime(video.duration);
    }

    if (progress) {
      progress.value =
        Number.isFinite(video.duration) && video.duration > 0
          ? (video.currentTime / video.duration) * 100
          : 0;
    }
  }

  /* SAVE FIRST MUSIC POSITION */

  function saveFirstMusic() {

    if (!birthdaySong) return;

    if (!birthdaySong.paused) {
      savedMusicTime = birthdaySong.currentTime;
      originalMusicVolume = birthdaySong.volume;
      musicWasPlaying = true;
    }
  }

  /* STOP BOTH BACKGROUND SONGS */

  function stopBackgroundMusic() {

    saveFirstMusic();

    if (birthdaySong) {
      birthdaySong.pause();
      birthdaySong.volume = originalMusicVolume;
    }

    if (secondSong) {
      secondSong.pause();
    }
  }

  /* RESTORE FIRST SONG */

  async function restoreFirstMusic() {

    if (!birthdaySong || !musicWasPlaying) return;

    if (secondSong) {
      secondSong.pause();
      secondSong.currentTime = 0;
    }

    birthdaySong.currentTime = savedMusicTime;
    birthdaySong.volume = originalMusicVolume;

    musicWasPlaying = false;
    videoSessionStarted = false;

    try {
      await birthdaySong.play();
    } catch (error) {
      console.warn("First background music could not resume.", error);
    }
  }

  /* PLAY VIDEO */

  async function playVideo() {

    if (!video.paused) return;

    try {

      if (!videoSessionStarted) {
        saveFirstMusic();
        videoSessionStarted = true;
      }

      if (secondSong) {
        secondSong.pause();
        secondSong.currentTime = 0;
      }

      if (birthdaySong) {
        birthdaySong.pause();
      }

      await video.play();

    } catch (error) {

      console.warn("Video playback failed.", error);

      await restoreFirstMusic();
    }
  }

  /* PAUSE VIDEO */

  function pauseVideo() {

    video.pause();

    stopBackgroundMusic();
  }

  /* STOP VIDEO */

  async function stopVideo() {

    video.pause();
    video.currentTime = 0;

    if (secondSong) {
      secondSong.pause();
      secondSong.currentTime = 0;
    }

    updateProgress();

    await restoreFirstMusic();
  }

  /* UPDATE MUTE BUTTON */

  function updateMuteButton() {

    if (!muteButton) return;

    muteButton.textContent = video.muted ? "Unmute" : "Mute";

    muteButton.setAttribute(
      "aria-pressed",
      String(video.muted)
    );
  }

  /* PLAY / PAUSE / STOP BUTTONS */

  playButton?.addEventListener("click", playVideo);

  pauseButton?.addEventListener("click", pauseVideo);

  stopButton?.addEventListener("click", stopVideo);

  /* VIDEO PROGRESS CONTROL */

  progress?.addEventListener("input", () => {

    if (!Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }

    video.currentTime =
      (Number(progress.value) / 100) * video.duration;

    updateProgress();
  });

  /* VOLUME CONTROL */

  volumeSlider?.addEventListener("input", () => {

    video.volume = Number(volumeSlider.value);
    video.muted = video.volume === 0;

    updateMuteButton();
  });

  /* MUTE / UNMUTE */

  muteButton?.addEventListener("click", () => {

    video.muted = !video.muted;

    updateMuteButton();
  });

  /* VIDEO EVENTS */

  video.addEventListener("loadedmetadata", updateProgress);
  video.addEventListener("durationchange", updateProgress);
  video.addEventListener("timeupdate", updateProgress);

  /* VIDEO NATURALLY COMPLETED */

  video.addEventListener("ended", async () => {

    if (birthdaySong) {
      birthdaySong.pause();
      birthdaySong.volume = originalMusicVolume;
    }

    musicWasPlaying = false;
    videoSessionStarted = false;

    if (secondSong) {

      secondSong.currentTime = 0;

      try {
        await secondSong.play();
      } catch (error) {
        console.warn("Second background music could not start.", error);
      }
    }
  });

  /* VIDEO ERROR */

  video.addEventListener("error", () => {

    console.warn(
      "Video could not load. Check the video URL, format and network."
    );

    restoreFirstMusic();
  });

  /* INITIALIZE */

  updateProgress();
  updateMuteButton();

});

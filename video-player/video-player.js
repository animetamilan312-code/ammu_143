
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const video = document.querySelector("#birthdayVideo");
const voiceNote = document.querySelector("#birthdayVoiceNote");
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
let voiceSavedMusic = null;
let voiceNoteSessionStarted = false;
let isStoppingVoiceNote = false;

let videoSessionStarted = false;
let isSeeking = false;
let isStopping = false;
let lastVolume = 1;
const programmaticMusicPauses = new WeakSet();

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

  function getPlayingMusic() {
    return [birthdaySong, secondSong].find(
      track => track && !track.paused && !track.ended
    ) || null;
  }

function pauseAllMusic() {
  [birthdaySong, secondSong].forEach(track => {
    if (track && !track.paused) {
      programmaticMusicPauses.add(track);
      track.pause();
    }
  });
}

  function saveAndPauseMusic() {
  const playingTrack = getPlayingMusic();

  if (playingTrack) {
    savedMusic = {
      track: playingTrack,
      currentTime: playingTrack.currentTime,
      volume: playingTrack.volume,
      muted: playingTrack.muted,
      userPaused: false
    };
  } else {
    savedMusic = null;
  }

  pauseAllMusic();
}

[birthdaySong, secondSong].forEach(track => {
  if (!track) return;

  track.addEventListener("pause", () => {
    if (programmaticMusicPauses.has(track)) {
      programmaticMusicPauses.delete(track);
      return;
    }

    if (
      videoSessionStarted &&
      video.paused &&
      savedMusic &&
      savedMusic.track === track
    ) {
      savedMusic.userPaused = true;
    }
  });

  track.addEventListener("play", () => {
    if (
      videoSessionStarted &&
      video.paused &&
      savedMusic &&
      savedMusic.track === track
    ) {
      savedMusic.userPaused = false;
    }
  });
});

  /* VOICE NOTE MUSIC COORDINATION */

  function saveAndPauseVoiceNoteMusic() {
  if (voiceNoteSessionStarted) return;

  voiceSavedMusic = null;

  const playingTrack = getPlayingMusic();

    if (playingTrack) {
      voiceSavedMusic = {
        track: playingTrack,
        currentTime: playingTrack.currentTime,
        volume: playingTrack.volume,
        muted: playingTrack.muted,
        userPaused: false
      };
    }

    pauseAllMusic();
    voiceNoteSessionStarted = true;
  }

  async function restoreVoiceNoteMusic() {
    if (!voiceNoteSessionStarted) return;

    const music = voiceSavedMusic;

    voiceNoteSessionStarted = false;
    voiceSavedMusic = null;

    if (!music || !music.track || music.userPaused) return;

    pauseAllMusic();

    try {
      music.track.currentTime = music.currentTime;
      music.track.volume = music.volume;
      music.track.muted = music.muted;

      await music.track.play();
    } catch (error) {
      console.warn("Background music could not resume after voice note.", error);
    }
  }

  function updateSavedMusicPosition() {
    if (!savedMusic || !savedMusic.track) return;

    const playingTrack = getPlayingMusic();

    if (playingTrack === savedMusic.track) {
      savedMusic.currentTime = playingTrack.currentTime;
      savedMusic.volume = playingTrack.volume;
      savedMusic.muted = playingTrack.muted;
    }
  }

  async function resumeSavedMusic() {
if (
  !savedMusic ||
  !savedMusic.track ||
  savedMusic.userPaused
) return;

    const music = savedMusic;

    pauseAllMusic();

    try {
      music.track.currentTime = music.currentTime;
      music.track.volume = music.volume;
      music.track.muted = music.muted;

      await music.track.play();
    } catch (error) {
      console.warn("Background music could not resume.", error);
    }
  }

  async function finishVideoMusic() {
    const music = savedMusic;

    videoSessionStarted = false;
    savedMusic = null;

    pauseAllMusic();

if (!music || !music.track || music.userPaused) {
  return;
}

    // Song 1 switches to Song 2 only after the video fully ends.
    if (music.track === birthdaySong) {
      if (!secondSong) {
        console.warn("Second birthday song element not found.");
        return;
      }

      try {
        // Preserve Song 2's existing position.
        await secondSong.play();
      } catch (error) {
        console.warn("Second song could not start automatically.", error);
      }

      return;
    }

    // If Song 2 was already active, resume Song 2.
    if (music.track === secondSong) {
      try {
        secondSong.currentTime = music.currentTime;
        secondSong.volume = music.volume;
        secondSong.muted = music.muted;

        await secondSong.play();
      } catch (error) {
        console.warn("Second song could not resume.", error);
      }
    }
  }

  async function restoreSavedMusic() {
    const music = savedMusic;

    videoSessionStarted = false;
    savedMusic = null;

    pauseAllMusic();

if (!music || !music.track || music.userPaused) return;

    try {
      music.track.currentTime = music.currentTime;
      music.track.volume = music.volume;
      music.track.muted = music.muted;

      await music.track.play();
    } catch (error) {
      console.warn("Previous song could not resume.", error);
    }
  }

  /* VOICE NOTE EVENTS */

  if (voiceNote) {
    voiceNote.addEventListener("play", () => {
     if (videoSessionStarted) {
  updateSavedMusicPosition();

  voiceSavedMusic = savedMusic;
  voiceNoteSessionStarted = true;
  savedMusic = null;
  videoSessionStarted = false;

        isStopping = true;
        video.pause();
        isStopping = false;
      } else {
        saveAndPauseVoiceNoteMusic();
      }

      pauseAllMusic();
    });

    voiceNote.addEventListener("pause", () => {
      if (isStoppingVoiceNote) {
        isStoppingVoiceNote = false;
        return;
      }

      if (voiceNote.ended) return;

      restoreVoiceNoteMusic();
    });

    voiceNote.addEventListener("ended", () => {
      restoreVoiceNoteMusic();
    });

    window.addEventListener("birthday:stop-voice-note", async () => {
      if (!voiceNote.paused) {
        isStoppingVoiceNote = true;
        voiceNote.pause();
      }

      try {
        voiceNote.currentTime = 0;
      } catch (error) {
        console.warn("Could not reset voice note.", error);
      }

      await restoreVoiceNoteMusic();
    });
  }

  /* VIDEO PLAYBACK */

  async function playVideo() {
    if (!video.paused) return;

    try {
      await video.play();
    } catch (error) {
      console.warn("Video playback failed.", error);

      if (videoSessionStarted) {
        await restoreSavedMusic();
      }
    }
  }

  function pauseVideo() {
    video.pause();
  }

    async function stopVideo() {
    // Stop voice note first.
    if (voiceNote && !voiceNote.paused) {
      isStoppingVoiceNote = true;
      voiceNote.pause();

      try {
        voiceNote.currentTime = 0;
      } catch (error) {
        console.warn("Could not reset voice note.", error);
      }

      await restoreVoiceNoteMusic();
    }

    if (videoSessionStarted) {
      updateSavedMusicPosition();
    }

    isStopping = true;

    video.pause();

    try {
      video.currentTime = 0;
    } catch (error) {
      console.warn("Could not reset video position.", error);
    }

    updateProgress();

    if (videoSessionStarted) {
      await restoreSavedMusic();
    }

    isStopping = false;
  }

  // Allow the main Restart button to stop the video.
  window.addEventListener("birthday:stop-video", () => {
    stopVideo();
  });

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

  /* FULLSCREEN */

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

  video.addEventListener("play", () => {
    if (voiceNote && !voiceNote.paused) {
      isStoppingVoiceNote = true;
      voiceNote.pause();

      try {
        voiceNote.currentTime = 0;
      } catch (error) {
        console.warn("Could not reset voice note.", error);
      }

      // Transfer the original music session to the video.
      savedMusic = voiceSavedMusic;
      voiceSavedMusic = null;
      voiceNoteSessionStarted = false;

      videoSessionStarted = true;
      pauseAllMusic();
      return;
    }

    if (!videoSessionStarted) {
      videoSessionStarted = true;
      saveAndPauseMusic();
    } else {
      updateSavedMusicPosition();
      pauseAllMusic();
    }
  });

  video.addEventListener("pause", () => {
    if (isStopping || video.ended || !videoSessionStarted) {
      return;
    }

    resumeSavedMusic();
  });

  video.addEventListener("ended", () => {
    updateProgress();
    finishVideoMusic();
  });

  video.addEventListener("error", () => {
    console.warn("Video could not load. Check the video URL.");

    if (videoSessionStarted) {
      restoreSavedMusic();
    }
  });

  video.addEventListener("loadedmetadata", updateProgress);
  video.addEventListener("durationchange", updateProgress);
  video.addEventListener("timeupdate", updateProgress);
  video.addEventListener("seeked", updateProgress);
  video.addEventListener("volumechange", updateMuteButton);

  document.addEventListener("fullscreenchange", updateFullscreenButton);
  document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

  video.addEventListener("webkitendfullscreen", updateFullscreenButton);

  video.addEventListener("enterpictureinpicture", updatePipButton);
video.addEventListener("leavepictureinpicture", updatePipButton);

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

// --- DOM elements ---
const uploadBox = document.getElementById('uploadBox');
const audioFileInput = document.getElementById('audioFile');
const progressContainer = document.getElementById('progressContainer');
const progressBar = document.getElementById('progressBar');
const loadingSpinner = document.getElementById('loadingSpinner');
const loadingPhrases = document.getElementById('loadingPhrases');
const playerSection = document.getElementById('playerSection');
const trackName = document.getElementById('trackName');
const visualizer = document.getElementById('visualizer');
const currentTimeDisplay = document.getElementById('currentTime');
const totalTimeDisplay = document.getElementById('totalTime');
const seekSlider = document.getElementById('seekSlider');
const playPauseBtn = document.getElementById('playPauseBtn');
const replayBtn = document.getElementById('replayBtn');
const vocalsVolume = document.getElementById('vocalsVolume');
const instrumentalVolume = document.getElementById('instrumentalVolume');
const vocalsValue = document.getElementById('vocalsValue');
const instrumentalValue = document.getElementById('instrumentalValue');
const downloadVocals = document.getElementById('downloadVocals');
const downloadInstrumental = document.getElementById('downloadInstrumental');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');

let audioContext;
let vocalsSource;
let instrumentalSource;
let vocalsGain;
let instrumentalGain;
let analyser;
let audioData;
let visualizationRequest;
let isPlaying = false;
let currentSessionId = null;
let startTime = 0;
let pausedTime = 0;
let audioDuration = 0;
let statusCheckInterval;

// --- Loading phrases ---
const loadingMessages = [
  "Your audio is being uploaded...",
  "Analyzing audio frequencies...",
  "Separating vocals from instruments...",
  "Applying advanced audio processing...",
  "Finalizing your tracks...",
  "Almost there! Preparing your download..."
];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', init);

function init() {
  uploadBox.addEventListener('dragover', handleDragOver);
  uploadBox.addEventListener('dragleave', handleDragLeave);
  uploadBox.addEventListener('drop', handleDrop);
  uploadBox.addEventListener('click', () => audioFileInput.click());
  audioFileInput.addEventListener('change', handleFileSelect);

  playPauseBtn.addEventListener('click', togglePlayPause);
  replayBtn.addEventListener('click', restartPlayback);
  seekSlider.addEventListener('input', seekAudio);
  seekSlider.addEventListener('change', seekAudio);
  vocalsVolume.addEventListener('input', updateVolumes);
  instrumentalVolume.addEventListener('input', updateVolumes);

  window.addEventListener('resize', handleResize);
  handleResize();
}

// --- Drag & drop ---
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  uploadBox.classList.add('drag-over');
}
function handleDragLeave(e) {
  e.preventDefault();
  e.stopPropagation();
  uploadBox.classList.remove('drag-over');
}
function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  uploadBox.classList.remove('drag-over');
  const files = e.dataTransfer.files;
  if (files.length && files[0].type.startsWith('audio/')) {
    processFile(files[0]);
  } else {
    showError('Please drop a valid audio file');
  }
}

// --- File select ---
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file && file.type.startsWith('audio/')) {
    processFile(file);
  } else {
    showError('Please select a valid audio file');
  }
}

function processFile(file) {
  hideError();
  uploadBox.style.display = 'none';
  progressContainer.style.display = 'block';
  progressBar.style.width = '0%';
  trackName.textContent = file.name;

  let messageIndex = 0;
  loadingPhrases.textContent = loadingMessages[messageIndex];
  const messageInterval = setInterval(() => {
    messageIndex = (messageIndex + 1) % loadingMessages.length;
    loadingPhrases.textContent = loadingMessages[messageIndex];
  }, 2800);

  const formData = new FormData();
  formData.append('audio_file', file); // Important: Key must be 'audio_file'

  const xhr = new XMLHttpRequest();
  xhr.open('POST', '/separate', true);

  xhr.upload.addEventListener('progress', function(e) {
    if (e.lengthComputable) {
      const percentComplete = (e.loaded / e.total) * 100;
      updateProgress(percentComplete);
    }
  });
  xhr.addEventListener('load', function() {
    clearInterval(messageInterval);
    if (xhr.status === 200) {
      const response = JSON.parse(xhr.responseText);
      currentSessionId = response.session_id;
      checkSeparationStatus();
    } else {
      handleSeparationError(xhr.responseText);
    }
  });
  xhr.addEventListener('error', function() {
    clearInterval(messageInterval);
    handleSeparationError('Network error occurred');
  });
  xhr.send(formData);
}

// --- Server polling for status ---
function checkSeparationStatus() {
  if (!currentSessionId) return;
  statusCheckInterval = setInterval(() => {
    fetch(`/status/${currentSessionId}`)
      .then(response => response.json())
      .then(data => {
        if (data.status === 'completed') {
          clearInterval(statusCheckInterval);
          handleSeparationSuccess(data);
        } else if (data.status === 'error') {
          clearInterval(statusCheckInterval);
          handleSeparationError(data.error);
        }
      })
      .catch(error => {
        clearInterval(statusCheckInterval);
        handleSeparationError('Error checking status: ' + error.message);
      });
  }, 1800);
}

function updateProgress(percent) {
  progressBar.style.width = `${percent}%`;
}

// --- On success ---
function handleSeparationSuccess(response) {
  updateProgress(100);
  loadingPhrases.textContent = "Separation successful! Preparing your player...";
  setTimeout(() => {
    progressContainer.style.display = 'none';
    playerSection.style.display = 'block';
    downloadVocals.href = response.download_vocals_url;
    downloadInstrumental.href = response.download_instrumental_url;
    initAudio(response.vocals_url, response.instrumental_url);
  }, 900);
}

// --- On error ---
function handleSeparationError(errorText) {
  let error = 'An unknown error occurred';
  try {
    const errorResponse = JSON.parse(errorText);
    error = errorResponse.error || error;
  } catch (e) {
    error = errorText;
  }
  showError(error);
  resetUI();
}

function showError(message) {
  errorMessage.textContent = message;
  errorContainer.style.display = 'block';
}
function hideError() {
  errorContainer.style.display = 'none';
}
function resetUI() {
  uploadBox.style.display = 'block';
  progressContainer.style.display = 'none';
  playerSection.style.display = 'none';
  if (audioContext) {
    if (isPlaying) {
      stopAudio();
    }
    if (audioContext.state !== 'closed') {
      audioContext.close();
    }
    audioContext = null;
  }
}

/* AUDIO PLAYER LOGIC */
function initAudio(vocalsUrl, instrumentalUrl) {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  vocalsGain = audioContext.createGain();
  instrumentalGain = audioContext.createGain();
  analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.8;
  audioData = new Uint8Array(analyser.frequencyBinCount);

  vocalsGain.connect(analyser);
  instrumentalGain.connect(analyser);
  analyser.connect(audioContext.destination);

  updateVolumes();

  Promise.all([
    loadAudio(vocalsUrl, true),
    loadAudio(instrumentalUrl, false)
  ]).then(([vocalsBuffer, instrumentalBuffer]) => {
    playPauseBtn.disabled = false;
    replayBtn.disabled = false;
    seekSlider.disabled = false;
    audioDuration = Math.max(vocalsBuffer.duration, instrumentalBuffer.duration);
    seekSlider.max = audioDuration;
    totalTimeDisplay.textContent = formatTime(audioDuration);
  }).catch(error => {
    console.error('Error loading audio:', error);
    showError('Failed to load audio: ' + error.message);
  });

  visualize();
}

function loadAudio(url, isVocals) {
  return new Promise((resolve, reject) => {
    fetch(url)
      .then(response => response.arrayBuffer())
      .then(data => audioContext.decodeAudioData(data))
      .then(buffer => { resolve(buffer); })
      .catch(error => reject(error));
  });
}

function createAudioSource(buffer, isVocals) {
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.loop = false;
  if (isVocals) {
    source.connect(vocalsGain);
  } else {
    source.connect(instrumentalGain);
  }
  return source;
}

function togglePlayPause() {
  if (!audioContext) return;
  if (isPlaying) {
    pauseAudio();
  } else {
    playAudio();
  }
}

function playAudio() {
  if (!audioContext) return;
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  const currentTime = audioContext.currentTime;
  const seekTime = parseFloat(seekSlider.value);

  if (!isPlaying) {
    Promise.all([
      loadAudio(`/play/${currentSessionId}/vocals`, true),
      loadAudio(`/play/${currentSessionId}/instrumental`, false)
    ]).then(([vocalsBuffer, instrumentalBuffer]) => {
      vocalsSource = createAudioSource(vocalsBuffer, true);
      instrumentalSource = createAudioSource(instrumentalBuffer, false);
      vocalsSource.onended = handleAudioEnded;
      instrumentalSource.onended = handleAudioEnded;
      const startOffset = Math.max(0, seekTime);
      vocalsSource.start(0, startOffset);
      instrumentalSource.start(0, startOffset);
      startTime = currentTime - startOffset;
      isPlaying = true;
      playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
      requestAnimationFrame(updateSeekPosition);
    }).catch(error => {
      showError('Failed to play audio: ' + error.message);
    });
  }
}

function pauseAudio() {
  if (!isPlaying) return;
  vocalsSource.stop();
  instrumentalSource.stop();
  pausedTime = audioContext.currentTime - startTime;
  seekSlider.value = pausedTime;
  currentTimeDisplay.textContent = formatTime(pausedTime);
  isPlaying = false;
  playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
}

function stopAudio() {
  if (isPlaying) {
    vocalsSource.stop();
    instrumentalSource.stop();
  }
  isPlaying = false;
  playPauseBtn.innerHTML = '<i class="fas fa-play"></i>';
  seekSlider.value = 0;
  currentTimeDisplay.textContent = '0:00';
  pausedTime = 0;
}

function restartPlayback() {
  if (isPlaying) {
    pauseAudio();
  }
  seekSlider.value = 0;
  currentTimeDisplay.textContent = '0:00';
  pausedTime = 0;
  playAudio();
}

function seekAudio() {
  if (!audioContext) return;
  const seekTime = parseFloat(seekSlider.value);
  currentTimeDisplay.textContent = formatTime(seekTime);
  if (isPlaying) {
    pauseAudio();
    playAudio();
  } else {
    pausedTime = seekTime;
  }
}

function updateSeekPosition() {
  if (!isPlaying) return;
  const currentTime = audioContext.currentTime;
  const elapsed = currentTime - startTime;
  if (elapsed <= audioDuration) {
    seekSlider.value = elapsed;
    currentTimeDisplay.textContent = formatTime(elapsed);
    requestAnimationFrame(updateSeekPosition);
  } else {
    stopAudio();
  }
}

function updateVolumes() {
  if (!vocalsGain || !instrumentalGain) return;
  vocalsGain.gain.value = vocalsVolume.value / 10;
  instrumentalGain.gain.value = instrumentalVolume.value / 10;
  vocalsValue.textContent = vocalsVolume.value;
  instrumentalValue.textContent = instrumentalVolume.value;
}

function visualize() {
  if (!analyser) {
    requestAnimationFrame(visualize);
    return;
  }
  if (!canvasCtx) {
    canvasCtx = visualizer.getContext('2d');
  }
  analyser.getByteFrequencyData(audioData);
  const canvasCtx = visualizer.getContext('2d');
  canvasCtx.clearRect(0, 0, visualizer.width, visualizer.height);
  canvasCtx.fillStyle = 'rgba(10, 10, 10, 0.15)';
  canvasCtx.fillRect(0, 0, visualizer.width, visualizer.height);

  const barWidth = (visualizer.width / audioData.length) * 1.8;
  let barHeight, x = 0;
  for (let i = 0; i < audioData.length; i++) {
    barHeight = (audioData[i] / 255) * visualizer.height;
    const gradient = canvasCtx.createLinearGradient(0, visualizer.height - barHeight, 0, visualizer.height);
    gradient.addColorStop(0, '#ff073a');
    gradient.addColorStop(0.5, '#ff2a6d');
    gradient.addColorStop(1, '#ff073a');
    canvasCtx.fillStyle = gradient;
    canvasCtx.fillRect(x, visualizer.height - barHeight, barWidth, barHeight);
    x += barWidth + 1;
  }
  requestAnimationFrame(visualize);
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

function handleResize() {
  visualizer.width = visualizer.offsetWidth;
  visualizer.height = visualizer.offsetHeight;
}
function handleAudioEnded() {
  // If both sources ended, stopAudio
  stopAudio();
}

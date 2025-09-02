// Global variables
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

// DOM elements
const uploadBox = document.getElementById('uploadBox');
const audioFileInput = document.getElementById('audioFile');
const progressContainer = document.getElementById('progressContainer');
const progressBar = document.getElementById('progressBar');
const loadingContainer = document.getElementById('loadingContainer');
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

// Set up canvas context
const canvasCtx = visualizer.getContext('2d');
visualizer.width = visualizer.offsetWidth;
visualizer.height = visualizer.offsetHeight;

// Loading phrases for user engagement
const loadingMessages = [
    "Your audio is being uploaded...",
    "Analyzing audio frequencies...",
    "Separating vocals from instruments...",
    "Applying advanced audio processing...",
    "Finalizing your tracks...",
    "Almost there! Preparing your download..."
];

// Event listeners
document.addEventListener('DOMContentLoaded', init);

function init() {
    // File upload handling
    uploadBox.addEventListener('dragover', handleDragOver);
    uploadBox.addEventListener('dragleave', handleDragLeave);
    uploadBox.addEventListener('drop', handleDrop);
    audioFileInput.addEventListener('change', handleFileSelect);
    
    // Player controls
    playPauseBtn.addEventListener('click', togglePlayPause);
    replayBtn.addEventListener('click', restartPlayback);
    seekSlider.addEventListener('input', seekAudio);
    seekSlider.addEventListener('change', seekAudio);
    vocalsVolume.addEventListener('input', updateVolumes);
    instrumentalVolume.addEventListener('input', updateVolumes);
    
    // Window resize handling
    window.addEventListener('resize', handleResize);
}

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
    
    // Show processing UI
    uploadBox.style.display = 'none';
    progressContainer.style.display = 'block';
    trackName.textContent = file.name;
    
    // Start showing loading messages
    let messageIndex = 0;
    const messageInterval = setInterval(() => {
        loadingPhrases.textContent = loadingMessages[messageIndex];
        messageIndex = (messageIndex + 1) % loadingMessages.length;
    }, 3000);
    
    // Create FormData and send to server
    const formData = new FormData();
    formData.append('audio_file', file);
    
    // Create XMLHttpRequest to track progress
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/separate', true);
    
    // Track upload progress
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
            handleSeparationSuccess(response);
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

function updateProgress(percent) {
    progressBar.style.width = `${percent}%`;
}

function handleSeparationSuccess(response) {
    updateProgress(100);
    loadingPhrases.textContent = "Separation successful! Preparing your player...";
    
    // Hide progress, show player
    setTimeout(() => {
        progressContainer.style.display = 'none';
        playerSection.style.display = 'block';
        
        // Set up download links
        downloadVocals.href = response.vocals_url;
        downloadInstrumental.href = response.instrumental_url;
        
        // Initialize audio
        initAudio(response.vocals_url, response.instrumental_url);
    }, 1000);
}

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

function initAudio(vocalsUrl, instrumentalUrl) {
    // Initialize Web Audio API
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create gain nodes for volume control
    vocalsGain = audioContext.createGain();
    instrumentalGain = audioContext.createGain();
    
    // Create analyser for visualization
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    audioData = new Uint8Array(analyser.frequencyBinCount);
    
    // Connect nodes: sources -> gains -> analyser -> destination
    vocalsGain.connect(analyser);
    instrumentalGain.connect(analyser);
    analyser.connect(audioContext.destination);
    
    // Set initial volumes
    updateVolumes();
    
    // Load both tracks
    Promise.all([
        loadAudio(vocalsUrl, true),
        loadAudio(instrumentalUrl, false)
    ]).then(([vocalsBuffer, instrumentalBuffer]) => {
        // Enable controls once both tracks are loaded
        playPauseBtn.disabled = false;
        replayBtn.disabled = false;
        seekSlider.disabled = false;
        
        // Set max value for seek slider and total time
        audioDuration = Math.max(vocalsBuffer.duration, instrumentalBuffer.duration);
        seekSlider.max = audioDuration;
        totalTimeDisplay.textContent = formatTime(audioDuration);
    }).catch(error => {
        console.error('Error loading audio:', error);
        showError('Failed to load audio: ' + error.message);
    });
    
    // Start visualization
    visualize();
}

function loadAudio(url, isVocals) {
    return new Promise((resolve, reject) => {
        // Fetch and decode audio data
        fetch(url)
            .then(response => response.arrayBuffer())
            .then(data => audioContext.decodeAudioData(data))
            .then(buffer => {
                resolve(buffer);
            })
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
    
    // Resume audio context if it was suspended
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    const currentTime = audioContext.currentTime;
    const seekTime = parseFloat(seekSlider.value);
    
    if (!isPlaying) {
        // Load and start both audio sources
        Promise.all([
            loadAudio(`/separated/${currentSessionId}/vocals.wav`, true),
            loadAudio(`/separated/${currentSessionId}/no_vocals.wav`, false)
        ]).then(([vocalsBuffer, instrumentalBuffer]) => {
            // Create new sources
            vocalsSource = createAudioSource(vocalsBuffer, true);
            instrumentalSource = createAudioSource(instrumentalBuffer, false);
            
            // Set up onended events
            vocalsSource.onended = handleAudioEnded;
            instrumentalSource.onended = handleAudioEnded;
            
            // Start playback from current position
            const startOffset = Math.max(0, seekTime);
            vocalsSource.start(0, startOffset);
            instrumentalSource.start(0, startOffset);
            
            // Record start time
            startTime = currentTime - startOffset;
            isPlaying = true;
            playPauseBtn.innerHTML = '<i class="fas fa-pause"></i>';
            
            // Start updating seek position
            requestAnimationFrame(updateSeekPosition);
        }).catch(error => {
            console.error('Error loading audio for playback:', error);
            showError('Failed to play audio: ' + error.message);
        });
    }
}

function handleAudioEnded() {
    if (isPlaying) {
        // Check if both tracks have ended
        if ((!vocalsSource || vocalsSource.playbackState === vocalsSource.FINISHED_STATE) &&
            (!instrumentalSource || instrumentalSource.playbackState === instrumentalSource.FINISHED_STATE)) {
            stopAudio();
        }
    }
}

function pauseAudio() {
    if (!isPlaying) return;
    
    // Stop current sources
    vocalsSource.stop();
    instrumentalSource.stop();
    
    // Store the current playback position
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
        // If playing, restart playback from new position
        pauseAudio();
        playAudio();
    } else {
        // If paused, just update the display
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
        // Reached end
        stopAudio();
    }
}

function updateVolumes() {
    if (!vocalsGain || !instrumentalGain) return;
    
    // Update gain values (0-10 to 0-1)
    vocalsGain.gain.value = vocalsVolume.value / 10;
    instrumentalGain.gain.value = instrumentalVolume.value / 10;
    
    // Update value displays
    vocalsValue.textContent = vocalsVolume.value;
    instrumentalValue.textContent = instrumentalVolume.value;
}

function visualize() {
    if (!analyser) {
        requestAnimationFrame(visualize);
        return;
    }
    
    // Get frequency data
    analyser.getByteFrequencyData(audioData);
    
    // Clear canvas
    canvasCtx.fillStyle = 'rgba(10, 10, 10, 0.2)';
    canvasCtx.fillRect(0, 0, visualizer.width, visualizer.height);
    
    // Draw waveform based on frequency data
    const barWidth = (visualizer.width / audioData.length) * 2.5;
    let barHeight;
    let x = 0;
    
    for (let i = 0; i < audioData.length; i++) {
        barHeight = (audioData[i] / 255) * visualizer.height;
        
        // Create gradient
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
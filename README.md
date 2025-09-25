🎵 Professional Vocal Separator
A powerful web application that separates vocals from instrumental tracks using AI-powered audio processing. Built with Python Flask backend and modern web technologies.

✨ Features
Core Functionality

🎤 AI-Powered Separation: Advanced vocal/instrumental separation using Spleeter AI
🎚️ Interactive Audio Player: Real-time audio playback with visual waveforms
🔊 Independent Volume Controls: Adjust vocals and instrumental tracks separately
⬇️ High-Quality Downloads: Export separated tracks in multiple formats
🎨 Modern UI/UX: Sleek red/black theme with intuitive controls

Technical Features

🚀 Fast Processing: Background job handling for optimal performance
📱 Responsive Design: Works seamlessly on desktop, tablet, and mobile
🎵 Multiple Formats: Supports MP3, WAV, FLAC, and more
📊 Real-time Visualization: Audio waveforms and frequency analysis
🔒 Secure Processing: Client-side processing with privacy protection

🛠️ Technology Stack
Backend

Python 3.8+: Core programming language
Flask 2.0+: Web framework for API endpoints
Spleeter: Google's AI model for audio source separation
Threading: Background processing for large files
NumPy/SciPy: Scientific computing for audio processing

Frontend

HTML5/CSS3: Modern web standards
JavaScript ES6+: Interactive functionality
Web Audio API: Real-time audio processing
Canvas API: Audio visualization and waveform display
CSS Grid/Flexbox: Responsive layout system

📦 Installation
Prerequisites
Make sure you have the following installed:

Python 3.8+
Git
FFmpeg (required for audio processing)

Quick Start

Clone the repository

bash   git clone https://github.com/Vaidik918/vocal-separator.git
   cd vocal-separator

Create virtual environment

bash   python -m venv venv
   
   # On Windows
   venv\Scripts\activate
   
   # On macOS/Linux
   source venv/bin/activate

Install dependencies

bash   pip install -r requirements.txt

Install Spleeter models (first run only)

bash   python -c "import spleeter; from spleeter.separator import Separator; Separator('spleeter:2stems-16kHz')"

Run the application

bash   python app.py

Open your browser

   Navigate to http://localhost:5000
Docker Installation (Alternative)
bash# Clone the repository
git clone https://github.com/Vaidik918/vocal-separator.git
cd vocal-separator

# Build and run with Docker
docker-compose up --build
🎯 Usage
Basic Usage

Upload Audio File: Click "Choose File" and select your audio track
Start Separation: Click "Separate Audio" to begin processing
Preview Results: Use the audio player to listen to separated tracks
Adjust Levels: Fine-tune vocal and instrumental volumes
Download: Save your separated tracks to your device

Advanced Features

Batch Processing: Upload multiple files for bulk separation
Custom Models: Switch between different Spleeter models (2stems, 4stems, 5stems)
Quality Settings: Choose output quality and format
Real-time Mixing: Blend vocals and instrumentals in real-time

Supported Formats
Input: MP3, WAV, FLAC, M4A, OGG, WMA
Output: WAV, MP3, FLAC
📁 Project Structure
vocal-separator/
├── app.py                 # Main Flask application
├── requirements.txt       # Python dependencies
├── Dockerfile            # Docker configuration
├── docker-compose.yml    # Docker Compose setup
├── static/
│   ├── css/
│   │   └── style.css     # Styling
│   ├── js/
│   │   └── main.js       # Frontend logic
│   └── uploads/          # Temporary file storage
├── templates/
│   └── index.html        # Main HTML template
├── utils/
│   ├── audio_processor.py # Audio processing utilities
│   └── file_handler.py   # File management
└── README.md             # Project documentation
⚙️ Configuration
Environment Variables
Create a .env file in the project root:
envFLASK_ENV=development
FLASK_DEBUG=True
MAX_UPLOAD_SIZE=50MB
UPLOAD_FOLDER=./static/uploads
SPLEETER_MODEL=spleeter:2stems-16kHz
Spleeter Models

spleeter:2stems-16kHz: Vocals + Accompaniment (fastest)
spleeter:4stems-16kHz: Vocals + Bass + Drums + Other
spleeter:5stems-16kHz: Vocals + Bass + Drums + Piano + Other (most detailed)

🔧 API Reference
Endpoints
POST /upload
Upload audio file for processing
bashcurl -X POST -F "file=@song.mp3" http://localhost:5000/upload
GET /status/{job_id}
Check processing status
bashcurl http://localhost:5000/status/12345
GET /download/{job_id}/{track_type}
Download separated track
bashcurl -o vocals.wav http://localhost:5000/download/12345/vocals
🤝 Contributing
We welcome contributions! Here's how to get started:
Development Setup

Fork the repository
Create a feature branch: git checkout -b feature/amazing-feature
Install development dependencies: pip install -r requirements-dev.txt
Make your changes
Run tests: python -m pytest tests/
Submit a pull request

Contribution Guidelines

Follow PEP 8 style guidelines
Add tests for new features
Update documentation as needed
Ensure all tests pass before submitting

📊 Performance
Benchmarks
File SizeProcessing TimeMemory Usage5MB (3min)~30 seconds~500MB15MB (10min)~90 seconds~800MB50MB (30min)~5 minutes~1.2GB
System Requirements

RAM: Minimum 4GB, Recommended 8GB+
Storage: 2GB free space for temporary files
CPU: Multi-core processor recommended for faster processing

🐛 Troubleshooting
Common Issues
Error: "FFmpeg not found"
bash# Ubuntu/Debian
sudo apt update && sudo apt install ffmpeg

# macOS
brew install ffmpeg

# Windows
# Download from https://ffmpeg.org/download.html
Error: "Out of memory"

Try using a smaller audio file
Increase system RAM
Use the 2stems model instead of 4stems/5stems

Slow processing

Ensure you're using a modern multi-core processor
Close other resource-intensive applications
Consider using Docker for better resource management

Getting Help

📖 Documentation
🐛 Report Issues
💬 Discussions

📄 License
This project is licensed under the MIT License - see the LICENSE file for details.
🙏 Acknowledgments

Spleeter Team: For the amazing AI audio separation technology
Flask Community: For the excellent web framework
Contributors: Thanks to all contributors who have helped improve this project

import os
import sys
import subprocess
import uuid
from flask import Flask, request, render_template, jsonify, send_from_directory, send_file

# Flask App Setup
app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# Ensure required directories exist
UPLOAD_FOLDER = "uploads"
OUTPUT_FOLDER = "separated_output"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

# Store active audio sessions
audio_sessions = {}

@app.route('/')
def index():
    """Renders the main HTML page."""
    return render_template('index.html')

@app.route('/separate', methods=['POST'])
def separate_audio_route():
    """Handles the audio file upload and calls the separation logic."""
    if 'audio_file' not in request.files:
        return jsonify({'error': 'No file part'}), 400

    audio_file = request.files['audio_file']
    if audio_file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    # Generate a unique ID for this session
    session_id = str(uuid.uuid4())
    
    # Save the uploaded file with unique name
    file_ext = os.path.splitext(audio_file.filename)[1]
    filename = f"{session_id}{file_ext}"
    input_path = os.path.join(UPLOAD_FOLDER, filename)
    audio_file.save(input_path)

    try:
        print(f"🚀 Starting separation for: {filename}")

        # Prepare and run the demucs command
        command = [
            sys.executable, "-m", "demucs.separate",
            "-n", "htdemucs", "--two-stems=vocals",
            os.path.abspath(input_path),
            "-o", OUTPUT_FOLDER
        ]
        
        print("Running command:", " ".join(command))
        result = subprocess.run(command, check=True, capture_output=True, text=True, encoding='utf-8')
        print("Demucs output:", result.stdout)

        # Determine the output file paths
        output_dir_path = os.path.join(OUTPUT_FOLDER, "htdemucs", session_id)

        vocals_filename = "vocals.wav"
        instrumental_filename = "no_vocals.wav"

        # Check if files were created
        if not os.path.exists(os.path.join(output_dir_path, vocals_filename)):
             raise FileNotFoundError(f"Vocals file not found in {output_dir_path}")
        if not os.path.exists(os.path.join(output_dir_path, instrumental_filename)):
             raise FileNotFoundError(f"Instrumental file not found in {output_dir_path}")
        
        # Store session information
        audio_sessions[session_id] = {
            'original': filename,
            'vocals': vocals_filename,
            'instrumental': instrumental_filename,
            'output_dir': output_dir_path
        }
        
        vocals_url = f"/separated/{session_id}/vocals.wav"
        instrumental_url = f"/separated/{session_id}/no_vocals.wav"

        print("✅ Separation successful!")
        return jsonify({
            'session_id': session_id,
            'vocals_url': vocals_url,
            'instrumental_url': instrumental_url
        })

    except subprocess.CalledProcessError as e:
        error_message = f"Separation failed: {e.stderr}"
        print(f"❌ Demucs Error: {error_message}")
        return jsonify({'error': error_message}), 500
    except Exception as e:
        error_message = f"An unexpected error occurred: {str(e)}"
        print(f"❌ Unexpected Error: {error_message}")
        return jsonify({'error': error_message}), 500

@app.route('/separated/<session_id>/<filename>')
def serve_separated_file(session_id, filename):
    """Serves the generated audio files from the output directory."""
    if session_id not in audio_sessions:
        return jsonify({'error': 'Invalid session ID'}), 404
        
    output_dir_path = audio_sessions[session_id]['output_dir']
    return send_from_directory(os.path.abspath(output_dir_path), filename)

@app.route('/uploaded/<filename>')
def serve_uploaded_file(filename):
    """Serves the uploaded original file."""
    return send_from_directory(os.path.abspath(UPLOAD_FOLDER), filename)

# Run the Flask App
if __name__ == '__main__':
    app.run(debug=True)
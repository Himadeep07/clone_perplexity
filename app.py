import os
import traceback
import time
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load environment variables from .env explicitly
env_path = os.path.join(os.path.dirname(__file__), '.env')
load_dotenv(env_path)

app = Flask(__name__)
# Allow ALL origins and methods for CORS
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# Configure upload folder
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 200 * 1024 * 1024  # 200MB max

@app.errorhandler(413)
def too_large(e):
    return jsonify({"error": "File is too large. Maximum size is 200MB."}), 413

# Initialize the Gemini Client
try:
    api_key = os.environ.get("GEMINI_API_KEY")
    client = genai.Client(api_key=api_key)
    print("Gemini client initialized successfully.")
except Exception as e:
    print(f"Error initializing client: {e}")
    client = None

# In-memory stores
pdf_context_store = {}
conversation_history = []

@app.route('/api/upload', methods=['POST', 'OPTIONS'])
def upload_pdf():
    """Handle PDF file upload natively using Gemini Vision API."""
    if request.method == 'OPTIONS':
        return '', 200

    print("\n=== UPLOAD REQUEST RECEIVED ===")
    
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files['file']
    print(f"  Filename: {file.filename}")

    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400

    if not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "Only PDF files are supported"}), 400

    safe_name = file.filename.replace(" ", "_").replace("'", "_")
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], safe_name)

    try:
        file.save(file_path)
    except Exception as e:
        print(f"  ERROR saving file locally: {e}")
        return jsonify({"error": "Failed to save file locally for processing"}), 500

    try:
        print(f"  Uploading {safe_name} strictly to Gemini Native File System...")
        # Uploading file directly to Gemini so it handles scanned images natively
        uploaded_file = client.files.upload(
            path=file_path,
            config={'display_name': safe_name}
        )
        print(f"  SUCCESS! Gemini File ID: {uploaded_file.name}")
        
        pdf_context_store[file.filename] = {
            'gemini_file': uploaded_file
        }
    except Exception as e:
        print(f"  Error uploading natively to Gemini: {e}")
        traceback.print_exc()
        return jsonify({"error": f"Failed to upload to Gemini Native API. Check API Key or Network permissions."}), 500
    finally:
        # We can safely delete local file since Gemini has it on their server 
        if os.path.exists(file_path):
            os.remove(file_path)

    return jsonify({
        "message": f"Successfully uploaded '{file.filename}' to Gemini.",
        "filename": file.filename,
        "char_count": 0,
        "preview": "PDF uploaded directly to Gemini to bypass local OCR. Gemini will extract text visually."
    }), 200

@app.route('/api/chat', methods=['POST'])
def chat():
    if not client:
        return jsonify({"error": "Gemini client failed to initialize. Check API key."}), 500

    data = request.get_json()
    if not data or 'prompt' not in data:
        return jsonify({"error": "No prompt provided"}), 400

    prompt = data['prompt']
    use_rag = data.get('use_rag', False)
    filename = data.get('filename', None)
    history = data.get('history', [])

    try:
        system_parts = "You are a helpful AI assistant called Perplexity. Be concise but thorough."
        
        # Build contents dynamically instead of raw dictionaries
        formatted_contents = []
        
        for msg in history:
            formatted_contents.append(
                types.Content(
                    role=msg['role'],
                    parts=[types.Part.from_text(text=msg['text'])]
                )
            )
            
        # The current user message
        user_parts = []
        if use_rag and filename and filename in pdf_context_store:
            # Safely embed the Gemini File using from_uri
            gemini_file = pdf_context_store[filename]['gemini_file']
            file_part = types.Part.from_uri(
                file_uri=gemini_file.uri,
                mime_type="application/pdf"
            )
            user_parts.append(file_part)
            
            system_parts = (
                "You are Perplexity. The user has attached a PDF document for you to reference. "
                "The PDF might contain scanned images, read the visuals carefully. "
                "Answer the user's question specifically based on the document attached in the prompt."
            )
            
        user_parts.append(types.Part.from_text(text=prompt))
        
        formatted_contents.append(
            types.Content(
                role='user',
                parts=user_parts
            )
        )

        print("  Generating content via Gemini API...")
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=formatted_contents,
            config=types.GenerateContentConfig(
                system_instruction=system_parts
            )
        )

        return jsonify({"response": response.text}), 200

    except Exception as e:
        print(f"Error generating content: {e}")
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@app.route('/api/clear', methods=['POST'])
def clear_history():
    return jsonify({"message": "Conversation cleared"}), 200

@app.route('/api/documents', methods=['GET'])
def list_documents():
    docs = [{"filename": k, "char_count": 0} for k in pdf_context_store.keys()]
    return jsonify({"documents": docs}), 200

@app.route('/api/documents/<filename>', methods=['DELETE'])
def delete_document(filename):
    if filename in pdf_context_store:
        try:
            target_file = pdf_context_store[filename]['gemini_file']
            client.files.delete(name=target_file.name)
        except Exception:
            pass
        del pdf_context_store[filename]
        return jsonify({"message": f"Deleted '{filename}'"}), 200
    return jsonify({"error": "Document not found"}), 404

if __name__ == '__main__':
    print("\n=== Flask server starting ===")
    print("PDF Native Vision pipeline enabled.")
    app.run(debug=True, host='0.0.0.0', port=5000)

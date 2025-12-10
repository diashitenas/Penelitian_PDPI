import time
import requests
import json
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
import threading
import uuid

# Configuration
API_URL = "http://192.168.1.21:8000"
app = Flask(__name__)
app.secret_key = 'your-secret-key-here'
CORS(app)

# Store chat sessions
chat_sessions = {}

class ChatSession:
    def __init__(self):
        self.history = []
        self.generating = False
        self.current_response = ""
        
    def reset(self, system_prompt):
        """Reset chat history"""
        payload = {}
        if system_prompt:
            payload["system_prompt"] = system_prompt
        try:
            response = requests.post(f"{API_URL}/api/reset", json=payload)
            response.raise_for_status()
            self.history = []
            return True, "Chat reset successfully"
        except Exception as e:
            return False, str(e)
    
    def add_message(self, role, content):
        """Add message to history"""
        self.history.append({"role": role, "content": content})
    
    def get_last_message(self):
        """Get last message"""
        return self.history[-1] if self.history else None


def stream_generate_to_api(session_id, message, temperature, repetition_penalty, top_p, top_k):
    """Background thread to generate response from API"""
    session = chat_sessions[session_id]
    session.generating = True
    session.current_response = ""
    
    payload = {
        "prompt": message,
        "temperature": temperature,
        "repetition_penalty": repetition_penalty,
        "top-p": top_p,
        "top-k": top_k
    }
    
    try:
        response = requests.post(f"{API_URL}/api/generate", json=payload, timeout=(3.05, None))
        response.raise_for_status()
    except Exception as e:
        session.add_message("assistant", f"Error: {str(e)}")
        session.generating = False
        return
    
    time.sleep(0.1)
    
    while True:
        time.sleep(0.01)
        try:
            response = requests.get(f"{API_URL}/api/generate_provider")
            data = response.json()
            chunk = data.get("response", "")
            done = data.get("done", False)
            
            if chunk.strip():
                session.current_response += chunk
            
            if done:
                break
        except Exception as e:
            print(f"Error getting response: {e}")
            break
    
    session.add_message("assistant", session.current_response)
    session.generating = False


@app.route('/')
def index():
    """Serve main page"""
    return render_template('index.html')


@app.route('/api/reset', methods=['POST'])
def api_reset():
    """Reset chat"""
    data = request.json
    session_id = data.get('session_id')
    system_prompt = data.get('system_prompt', '')
    
    if session_id not in chat_sessions:
        chat_sessions[session_id] = ChatSession()
    
    success, message = chat_sessions[session_id].reset(system_prompt)
    return jsonify({
        'success': success,
        'message': message,
        'history': chat_sessions[session_id].history
    })


@app.route('/api/send', methods=['POST'])
def api_send():
    """Send message and start generation"""
    data = request.json
    session_id = data.get('session_id')
    message = data.get('message', '')
    temperature = data.get('temperature', 0.7)
    repetition_penalty = data.get('repetition_penalty', 1.0)
    top_p = data.get('top_p', 0.9)
    top_k = data.get('top_k', 40)
    
    if session_id not in chat_sessions:
        chat_sessions[session_id] = ChatSession()
    
    session = chat_sessions[session_id]
    
    # Add user message
    session.add_message("user", message)
    
    # Start generation in background thread
    thread = threading.Thread(
        target=stream_generate_to_api,
        args=(session_id, message, temperature, repetition_penalty, top_p, top_k)
    )
    thread.daemon = True
    thread.start()
    
    return jsonify({
        'success': True,
        'history': session.history,
        'generating': True
    })


@app.route('/api/get-response/<session_id>', methods=['GET'])
def api_get_response(session_id):
    """Get current response from generation"""
    if session_id not in chat_sessions:
        return jsonify({'error': 'Session not found'}), 404
    
    session = chat_sessions[session_id]
    
    response_data = {
        'response': session.current_response,
        'generating': session.generating,
        'history': session.history
    }
    
    return jsonify(response_data)


@app.route('/api/stop', methods=['POST'])
def api_stop():
    """Stop generation"""
    data = request.json
    session_id = data.get('session_id')
    
    if session_id in chat_sessions:
        try:
            requests.get(f"{API_URL}/api/stop")
            return jsonify({'success': True})
        except Exception as e:
            return jsonify({'success': False, 'error': str(e)})
    
    return jsonify({'success': False, 'error': 'Session not found'})


@app.route('/api/new-session', methods=['GET'])
def api_new_session():
    """Create new chat session"""
    session_id = str(uuid.uuid4())
    chat_sessions[session_id] = ChatSession()
    return jsonify({'session_id': session_id})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)

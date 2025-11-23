from flask import Flask, render_template, request, jsonify
import json
import os
from datetime import datetime
import requests

app = Flask(__name__)

# Configuration for VM1
CONFIG = {
    'port': 8080,
    'host': '0.0.0.0',
    'message_file': 'messages.json',
    'peer_server': '34.69.142.165:8080'  # VM2's EXTERNAL IP:8080
}

def load_messages():
    """Load messages from JSON file"""
    if os.path.exists(CONFIG['message_file']):
        try:
            with open(CONFIG['message_file'], 'r') as f:
                return json.load(f)
        except:
            return []
    return []

def save_messages(messages):
    """Save messages to JSON file"""
    with open(CONFIG['message_file'], 'w') as f:
        json.dump(messages, f)

def sync_with_peer(message_data):
    """Sync new message with peer server"""
    if CONFIG['peer_server']:
        try:
            sync_url = f"http://{CONFIG['peer_server']}/sync"
            response = requests.post(sync_url, json=message_data, timeout=5)
            print(f"✓ Message synced with {CONFIG['peer_server']}")
        except Exception as e:
            print(f"✗ Failed to sync with peer: {e}")

@app.route('/')
def index():
    """Serve the chat interface"""
    return render_template('index.html')

@app.route('/send', methods=['POST'])
def send_message():
    """Handle sending new messages"""
    data = request.json
    username = data.get('username', 'User')
    message = data.get('message', '')
    
    if not message.strip():
        return jsonify({'status': 'error', 'message': 'Message cannot be empty'})
    
    # Create message object
    messages = load_messages()
    message_data = {
        'id': len(messages) + 1,
        'username': username,
        'message': message.strip(),
        'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'source': 'local'
    }
    
    # Save message locally
    messages.append(message_data)
    save_messages(messages)
    print(f"💬 Message saved: {username}: {message}")
    
    # Sync with peer server
    sync_with_peer(message_data)
    
    return jsonify({'status': 'success', 'message': 'Message sent'})

@app.route('/messages')
def get_messages():
    """Retrieve all messages"""
    messages = load_messages()
    return jsonify(messages)

@app.route('/sync', methods=['POST'])
def sync_message():
    """Endpoint for peer server to sync messages"""
    try:
        message_data = request.json
        message_data['source'] = 'remote'
        
        # Save to local storage
        messages = load_messages()
        
        # Check if message already exists to avoid duplicates
        if not any(msg.get('id') == message_data.get('id') for msg in messages):
            messages.append(message_data)
            save_messages(messages)
            print(f"📨 Message received from peer: {message_data['username']}: {message_data['message']}")
        
        return jsonify({'status': 'success'})
    except Exception as e:
        print(f"Error in sync: {e}")
        return jsonify({'status': 'error', 'message': str(e)})

@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'server': 'VM1', 'peer': CONFIG['peer_server']})

@app.route('/test-peer')
def test_peer():
    """Test connection to peer"""
    try:
        response = requests.get(f"http://{CONFIG['peer_server']}/health", timeout=5)
        return jsonify({
            'status': 'success', 
            'peer_status': response.json(),
            'peer_response_time': response.elapsed.total_seconds()
        })
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})

if __name__ == '__main__':
    # Initialize messages file if it doesn't exist
    if not os.path.exists(CONFIG['message_file']):
        save_messages([])
    
    print("=" * 60)
    print("🚀 VM1 Chat Application Server Starting...")
    print("=" * 60)
    print(f"📍 Local: http://localhost:{CONFIG['port']}")
    print(f"🌐 Public: http://YOUR_VM1_IP:{CONFIG['port']}")
    print(f"🔗 Peer: {CONFIG['peer_server']}")
    print("=" * 60)
    print("Press Ctrl+C to stop the server")
    print("=" * 60)
    
    app.run(host=CONFIG['host'], port=CONFIG['port'], debug=True)

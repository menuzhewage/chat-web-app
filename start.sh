#!/bin/bash

# Chat Application Startup Script
cd ~/chat-app

# Activate virtual environment
source chat-env/bin/activate

# Start the chat server
echo "Starting Chat Server..."
python server.py

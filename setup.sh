#!/bin/bash

echo "Setting up Chat Application..."

# Update system
sudo apt update
sudo apt upgrade -y

# Install Python and pip
sudo apt install -y python3 python3-pip python3-venv

# Create virtual environment
python3 -m venv chat-env
source chat-env/bin/activate

# Install dependencies
pip install flask requests

# Create app directory structure
mkdir -p ~/chat-app
mkdir -p ~/chat-app/templates
mkdir -p ~/chat-app/static

echo "Setup complete! Now add your server.py, templates, and static files."

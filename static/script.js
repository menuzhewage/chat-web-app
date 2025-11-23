class ChatApp {
    constructor() {
        this.messageInput = document.getElementById('messageInput');
        this.chatMessages = document.getElementById('chatMessages');
        this.usernameInput = document.getElementById('username');
        this.statusElement = document.getElementById('status');
        
        this.messageCount = 0;
        this.setupEventListeners();
        this.loadMessages();
        this.startPolling();
    }

    setupEventListeners() {
        // Send message on Enter key
        this.messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.sendMessage();
            }
        });

        // Update status when username changes
        this.usernameInput.addEventListener('input', () => {
            this.updateStatus('Username updated');
        });

        // Auto-focus input
        this.messageInput.focus();
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        const username = this.usernameInput.value.trim() || 'User';

        if (!message) {
            this.messageInput.focus();
            return;
        }

        // Clear input immediately for better UX
        this.messageInput.value = '';
        this.updateStatus('Sending message...');

        try {
            const response = await fetch('/send', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: username,
                    message: message
                })
            });

            const result = await response.json();

            if (result.status === 'success') {
                this.updateStatus('Message sent ✓');
            } else {
                this.updateStatus('Error sending message');
                // Restore message if failed
                this.messageInput.value = message;
            }
        } catch (error) {
            console.error('Error sending message:', error);
            this.updateStatus('Connection error - retrying...');
            // Restore message if failed
            this.messageInput.value = message;
        }
        
        this.messageInput.focus();
    }

    async loadMessages() {
        try {
            const response = await fetch('/messages');
            const messages = await response.json();
            
            if (messages.length !== this.messageCount) {
                this.displayMessages(messages);
                this.messageCount = messages.length;
                this.updateStatus('Messages updated');
            }
        } catch (error) {
            console.error('Error loading messages:', error);
            this.updateStatus('Error loading messages');
        }
    }

    displayMessages(messages) {
        // Clear only if we have new messages
        if (messages.length > this.messageCount) {
            // Remove system message if we have real messages
            if (messages.length > 0) {
                const systemMsg = this.chatMessages.querySelector('.system-message');
                if (systemMsg) {
                    systemMsg.remove();
                }
            }
            
            this.chatMessages.innerHTML = '';
            
            messages.forEach(msg => {
                const messageElement = document.createElement('div');
                messageElement.className = `message ${msg.source}`;
                
                messageElement.innerHTML = `
                    <div class="message-header">
                        ${msg.username}
                    </div>
                    <div class="message-content">
                        ${this.escapeHtml(msg.message)}
                    </div>
                    <div class="message-time">
                        ${msg.timestamp}
                    </div>
                `;
                
                this.chatMessages.appendChild(messageElement);
            });
            
            // Scroll to bottom
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }
    }

    startPolling() {
        // Poll for new messages every 1.5 seconds
        setInterval(() => {
            this.loadMessages();
        }, 1500);
    }

    updateStatus(message) {
        this.statusElement.textContent = message;
        
        // Clear status after 3 seconds
        setTimeout(() => {
            if (this.statusElement.textContent === message) {
                this.statusElement.textContent = '✅ Connected';
            }
        }, 3000);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
}

// Initialize chat app when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.chatApp = new ChatApp();
});

// Global function for send button
function sendMessage() {
    if (window.chatApp) {
        window.chatApp.sendMessage();
    }
}

// Handle page visibility changes
document.addEventListener('visibilitychange', function() {
    if (!document.hidden && window.chatApp) {
        window.chatApp.loadMessages();
    }
});

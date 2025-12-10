// Global variables
let sessionId = null;
let isGenerating = false;
let pollInterval = null;

// DOM Elements
const chatbox = document.getElementById('chatbox');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const stopBtn = document.getElementById('stopBtn');
const resetBtn = document.getElementById('resetBtn');
const systemPrompt = document.getElementById('systemPrompt');
const sessionIdEl = document.getElementById('sessionId');
const copySessionBtn = document.getElementById('copySessionBtn');

// Sliders
const temperatureSlider = document.getElementById('temperature');
const repPenaltySlider = document.getElementById('repPenalty');
const topPSlider = document.getElementById('topP');
const topKSlider = document.getElementById('topK');

// Initialize
document.addEventListener('DOMContentLoaded', initializePage);

function initializePage() {
    // Create new session
    fetch('/api/new-session')
        .then(res => res.json())
        .then(data => {
            sessionId = data.session_id;
            sessionIdEl.textContent = sessionId.substring(0, 20) + '...';
        })
        .catch(err => console.error('Failed to create session:', err));

    // Event listeners
    sendBtn.addEventListener('click', sendMessage);
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !isGenerating) {
            sendMessage();
        }
    });

    stopBtn.addEventListener('click', stopGeneration);
    resetBtn.addEventListener('click', resetChat);
    copySessionBtn.addEventListener('click', copySessionId);

    // Update slider values
    temperatureSlider.addEventListener('input', (e) => {
        document.getElementById('tempValue').textContent = e.target.value;
    });
    repPenaltySlider.addEventListener('input', (e) => {
        document.getElementById('repValue').textContent = e.target.value;
    });
    topPSlider.addEventListener('input', (e) => {
        document.getElementById('tpValue').textContent = e.target.value;
    });
    topKSlider.addEventListener('input', (e) => {
        document.getElementById('tkValue').textContent = e.target.value;
    });
}

function addChatMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role}`;
    const p = document.createElement('p');
    p.textContent = content;
    messageDiv.appendChild(p);
    chatbox.appendChild(messageDiv);
    chatbox.scrollTop = chatbox.scrollHeight;
    return messageDiv;
}

function updateLastMessage(content) {
    const messages = chatbox.querySelectorAll('.chat-message');
    if (messages.length > 0) {
        const lastMessage = messages[messages.length - 1];
        const p = lastMessage.querySelector('p');
        p.textContent = content;
    }
    chatbox.scrollTop = chatbox.scrollHeight;
}

function sendMessage() {
    const message = userInput.value.trim();
    if (!message || isGenerating) return;

    // Clear input
    userInput.value = '';

    // Add user message
    addChatMessage('user', message);

    // Add empty assistant message
    const assistantMsg = addChatMessage('assistant', '');
    assistantMsg.classList.add('generating');

    // Send to server
    fetch('/api/send', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: sessionId,
            message: message,
            temperature: parseFloat(temperatureSlider.value),
            repetition_penalty: parseFloat(repPenaltySlider.value),
            top_p: parseFloat(topPSlider.value),
            top_k: parseInt(topKSlider.value)
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            isGenerating = true;
            sendBtn.disabled = true;
            stopBtn.disabled = false;
            
            // Start polling for response
            pollResponse();
        } else {
            updateLastMessage(`Error: ${data.error || 'Unknown error'}`);
            assistantMsg.classList.remove('generating');
            assistantMsg.classList.add('error');
        }
    })
    .catch(err => {
        updateLastMessage(`Error: ${err.message}`);
        assistantMsg.classList.remove('generating');
        assistantMsg.classList.add('error');
    });
}

function pollResponse() {
    if (!isGenerating) return;

    fetch(`/api/get-response/${sessionId}`)
        .then(res => res.json())
        .then(data => {
            updateLastMessage(data.response || '');

            if (data.generating) {
                // Continue polling
                setTimeout(pollResponse, 100);
            } else {
                // Generation complete
                const assistantMsg = chatbox.querySelector('.chat-message.assistant:last-child');
                if (assistantMsg) {
                    assistantMsg.classList.remove('generating');
                }
                isGenerating = false;
                sendBtn.disabled = false;
                stopBtn.disabled = true;
            }
        })
        .catch(err => {
            console.error('Poll error:', err);
            setTimeout(pollResponse, 1000);
        });
}

function stopGeneration() {
    fetch('/api/stop', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: sessionId
        })
    })
    .then(() => {
        isGenerating = false;
        sendBtn.disabled = false;
        stopBtn.disabled = true;
        const assistantMsg = chatbox.querySelector('.chat-message.assistant.generating');
        if (assistantMsg) {
            assistantMsg.classList.remove('generating');
        }
    })
    .catch(err => console.error('Stop error:', err));
}

function resetChat() {
    const confirmed = confirm('Are you sure you want to reset the chat?');
    if (!confirmed) return;

    fetch('/api/reset', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            session_id: sessionId,
            system_prompt: systemPrompt.value
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            // Clear chat
            chatbox.innerHTML = '';
            addChatMessage('welcome', 'Chat reset! Start fresh conversation.');
            userInput.value = '';
            isGenerating = false;
            sendBtn.disabled = false;
            stopBtn.disabled = true;
        } else {
            alert(`Reset failed: ${data.message}`);
        }
    })
    .catch(err => {
        alert(`Reset error: ${err.message}`);
    });
}

function copySessionId() {
    const fullSessionId = sessionId;
    navigator.clipboard.writeText(fullSessionId)
        .then(() => {
            const originalText = copySessionBtn.textContent;
            copySessionBtn.textContent = '✅ Copied!';
            setTimeout(() => {
                copySessionBtn.textContent = originalText;
            }, 2000);
        })
        .catch(err => alert('Failed to copy: ' + err));
}

document.addEventListener("DOMContentLoaded", () => {
    const searchInput = document.getElementById("search-input");
    const submitBtn = document.getElementById("submit-btn");
    const suggestionItems = document.querySelectorAll(".suggestion-item");
    const testPills = document.querySelectorAll(".suggestion-pill");
    
    const chatContainer = document.getElementById("chat-container");
    const centerWrapper = document.querySelector(".center-wrapper");

    // File upload elements
    const uploadBtn = document.getElementById("upload-btn");
    const fileInput = document.getElementById("pdf-file-input");
    const fileStatus = document.getElementById("file-status");
    const fileStatusName = document.getElementById("file-status-name");
    const fileStatusBadge = document.getElementById("file-status-badge");
    const fileRemoveBtn = document.getElementById("file-remove-btn");
    const searchBox = document.querySelector(".search-box");

    // State
    let uploadedFilename = null;
    let conversationHistory = []; // Stores {role: "user"|"model", text: "..."}

    const API_BASE = "http://127.0.0.1:5000";

    // --- UTILITIES ---

    function autoResizeInput() {
        searchInput.style.height = "auto";
        searchInput.style.height = (searchInput.scrollHeight) + "px";
        
        if (searchInput.value.trim().length > 0) {
            submitBtn.classList.remove("disabled");
            submitBtn.classList.add("active");
            submitBtn.style.backgroundColor = "var(--btn-primary)";
            submitBtn.style.color = "var(--btn-primary-text)";
        } else {
            submitBtn.classList.add("disabled");
            submitBtn.classList.remove("active");
            submitBtn.style.backgroundColor = "var(--bg-input)";
            submitBtn.style.color = "var(--text-secondary)";
        }
    }

    function formatMessageText(text) {
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }

    function appendUserMessage(text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message user-message';
        msgDiv.textContent = text;
        chatContainer.appendChild(msgDiv);
        scrollToBottom();
    }

    function appendBotMessageSkeleton() {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message bot-message';
        
        const header = document.createElement('div');
        header.className = 'bot-message-header';
        header.innerHTML = '<i class="ph-fill ph-asterisk"></i> Answer';
        
        const content = document.createElement('div');
        content.className = 'bot-message-content thinking';
        content.innerHTML = '<i class="ph ph-spinner"></i> Generating...';

        msgDiv.appendChild(header);
        msgDiv.appendChild(content);
        chatContainer.appendChild(msgDiv);
        scrollToBottom();
        
        return content;
    }

    function scrollToBottom() {
        window.scrollTo({
            top: document.body.scrollHeight,
            behavior: 'smooth'
        });
    }

    // --- FILE UPLOAD LOGIC ---

    function showFileStatus(name, badge, badgeClass) {
        fileStatus.style.display = "flex";
        fileStatusName.textContent = name;
        fileStatusBadge.textContent = badge;
        fileStatusBadge.className = "file-status-badge " + (badgeClass || "");
    }

    function hideFileStatus() {
        fileStatus.style.display = "none";
        uploadedFilename = null;
        uploadBtn.classList.remove("has-file");
    }

    async function uploadFile(file) {
        if (!file || !file.name.toLowerCase().endsWith('.pdf')) {
            alert("Please select a PDF file.");
            return;
        }

        showFileStatus(file.name, "Uploading...", "uploading");

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch(`${API_BASE}/api/upload`, {
                method: "POST",
                body: formData
            });

            // Try to parse JSON response
            let data;
            try {
                data = await res.json();
            } catch (e) {
                data = { error: `Server returned status ${res.status}` };
            }

            if (res.ok) {
                uploadedFilename = data.filename;
                showFileStatus(data.filename, "Ready for RAG", "");
                uploadBtn.classList.add("has-file");
            } else {
                showFileStatus(file.name, data.error || "Upload failed", "error");
            }
        } catch (err) {
            showFileStatus(file.name, "Cannot connect to server", "error");
        }
    }

    uploadBtn.addEventListener("click", () => {
        fileInput.click();
    });

    fileInput.addEventListener("change", () => {
        if (fileInput.files.length > 0) {
            uploadFile(fileInput.files[0]);
        }
    });

    fileRemoveBtn.addEventListener("click", async () => {
        if (uploadedFilename) {
            try {
                await fetch(`${API_BASE}/api/documents/${encodeURIComponent(uploadedFilename)}`, {
                    method: "DELETE"
                });
            } catch (e) { /* ignore */ }
        }
        hideFileStatus();
        fileInput.value = "";
    });

    searchBox.addEventListener("dragover", (e) => {
        e.preventDefault();
        searchBox.classList.add("drag-over");
    });

    searchBox.addEventListener("dragleave", () => {
        searchBox.classList.remove("drag-over");
    });

    searchBox.addEventListener("drop", (e) => {
        e.preventDefault();
        searchBox.classList.remove("drag-over");
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            uploadFile(files[0]);
        }
    });

    // --- MAIN CHAT LOGIC (WITH MEMORY) ---

    async function handleSend() {
        const promptText = searchInput.value.trim();
        if (!promptText) return;

        // Visual Updates
        centerWrapper.classList.add('layout-chat-active');
        chatContainer.style.display = 'flex';
        
        // Clear input
        searchInput.value = '';
        autoResizeInput();

        // Add user message to UI
        appendUserMessage(promptText);
        const botContentNode = appendBotMessageSkeleton();

        // Build request payload with conversation history
        const payload = {
            prompt: promptText,
            history: conversationHistory  // Send full history
        };

        if (uploadedFilename) {
            payload.use_rag = true;
            payload.filename = uploadedFilename;
        }

        try {
            const response = await fetch(`${API_BASE}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            botContentNode.classList.remove('thinking');
            if (response.ok) {
                botContentNode.innerHTML = formatMessageText(data.response);

                // Save this exchange to conversation history
                conversationHistory.push({ role: "user", text: promptText });
                conversationHistory.push({ role: "model", text: data.response });
            } else {
                botContentNode.innerHTML = `<strong>Error:</strong> ${data.error || 'Failed to fetch'}`;
            }
        } catch (error) {
            botContentNode.classList.remove('thinking');
            botContentNode.innerHTML = `<strong>Network Error:</strong> Cannot connect to backend server. Make sure Flask is running on port 5000.`;
        }
        
        scrollToBottom();
    }

    // --- EVENT LISTENERS ---

    searchInput.addEventListener("input", autoResizeInput);

    searchInput.addEventListener("keydown", (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    submitBtn.addEventListener("click", () => {
        if (!submitBtn.classList.contains("disabled")) {
            handleSend();
        }
    });

    suggestionItems.forEach(item => {
        item.addEventListener("click", () => {
            searchInput.value = item.textContent.trim();
            autoResizeInput();
            handleSend();
        });
    });

    testPills.forEach(pill => {
        pill.addEventListener("click", function() {
            testPills.forEach(p => {
                p.classList.remove("active");
                p.style.border = "1px solid transparent";
                p.style.backgroundColor = "transparent";
            });
            this.classList.add("active");
            this.style.border = "1px solid var(--border-color)";
            this.style.backgroundColor = "var(--bg-surface)";
        });

        pill.addEventListener("mouseenter", function() {
            if (!this.classList.contains("active")) {
                this.style.backgroundColor = "var(--bg-surface)";
            }
        });
        pill.addEventListener("mouseleave", function() {
            if (!this.classList.contains("active")) {
                this.style.backgroundColor = "transparent";
            }
        });
    });

});

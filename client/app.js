document.addEventListener('DOMContentLoaded', () => {
    // ----------------------
    // 1. Khai báo Elements
    // ----------------------
    const authScreen = document.getElementById('auth-screen');
    const authForm = document.getElementById('auth-form');
    const apiKeyInput = document.getElementById('api-key-input');
    const apiUrlInput = document.getElementById('api-url-input');
    const authError = document.getElementById('auth-error');
    
    const mainApp = document.getElementById('main-app');
    const logoutBtn = document.getElementById('logout-btn');
    const statusIndicator = document.getElementById('status-indicator');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Settings area
    const voiceSelect = document.getElementById('voice-select');
    const dropZone = document.getElementById('drop-zone');
    const audioUpload = document.getElementById('audio-upload');
    const fileInfo = document.getElementById('file-info');
    const fileNameDisplay = document.getElementById('file-name-display');
    
    // Core Engine
    const textInput = document.getElementById('text-input');
    const charCount = document.getElementById('char-count');
    const generateBtn = document.getElementById('generate-btn');
    const processingOverlay = document.getElementById('processing-overlay');
    
    // Outcomes
    const resultBox = document.getElementById('result-box');
    const audioPlayer = document.getElementById('audio-player');
    const downloadBtn = document.getElementById('download-btn');

    // Môi trường
    let currentMode = 'preset'; // mode: 'preset' or 'clone'
    let cloneRefFile = null;

    // ----------------------
    // 2. Logic Auth System
    // ----------------------
    // Restore states
    const savedKey = localStorage.getItem('viTTS_apiKey');
    const savedUrl = localStorage.getItem('viTTS_apiUrl');
    if (savedKey) apiKeyInput.value = savedKey;
    if (savedUrl) apiUrlInput.value = savedUrl;

    authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const key = apiKeyInput.value.trim();
        let url = apiUrlInput.value.trim().replace(/\/$/, ""); // Bỏ dấu / cuối
        
        // Tự động thêm http:// nếu người dùng quên (vd: gõ mỗi IP)
        if (!url.startsWith('http')) {
            url = 'http://' + url;
        }
        
        if (!key || !url) return;

        showAuthError(false); // reset
        const submitBtn = authForm.querySelector('button');
        const orgBtnHtml = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Xử lý...';
        submitBtn.disabled = true;

        try {
            // Test connection Server, fetch voices
            const res = await fetch(`${url}/v1/voices`, {
                method: 'GET',
                headers: { 'x-api-key': key }
            });
            
            if (!res.ok) {
                if(res.status === 401) throw new Error("Sai Secret API Key!");
                throw new Error(`Connection Error: ${res.status}`);
            }
            
            const data = await res.json();
            
            // Render Voice Select
            if (data.voices && data.voices.length > 0) {
                voiceSelect.innerHTML = data.voices.map(v => `<option value="${v.id}">${v.name}</option>`).join('');
            }

            // Save Credentials
            localStorage.setItem('viTTS_apiKey', key);
            localStorage.setItem('viTTS_apiUrl', url);

            // Chuyển Intro
            statusIndicator.textContent = "Sys: Online - " + new URL(url).hostname;
            
            authScreen.style.opacity = '0';
            setTimeout(() => {
                authScreen.classList.add('hidden');
                mainApp.classList.remove('hidden');
                // trigger draw
                requestAnimationFrame(() => {
                    mainApp.style.opacity = '1';
                });
            }, 300);

        } catch (err) {
            showAuthError(true, err.message === 'Failed to fetch' ? "Không thể kết nối đến host này!" : err.message);
        } finally {
            submitBtn.innerHTML = orgBtnHtml;
            submitBtn.disabled = false;
        }
    });

    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('viTTS_apiKey');
        mainApp.style.opacity = '0';
        setTimeout(() => {
            mainApp.classList.add('hidden');
            authScreen.classList.remove('hidden');
            requestAnimationFrame(() => {
                authScreen.style.opacity = '1';
                apiKeyInput.value = '';
                apiKeyInput.focus();
            });
        }, 500);
    });

    function showAuthError(show, message="") {
        if(show){
            authError.querySelector('span').textContent = message;
            authError.classList.remove('hidden');
            authError.classList.add('flex');
        } else {
            authError.classList.add('hidden');
            authError.classList.remove('flex');
        }
    }

    // ----------------------
    // 3. UI Tab Logic
    // ----------------------
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active style current
            tabBtns.forEach(b => {
                b.classList.remove('active', 'text-white', 'bg-indigo-500/20', 'border-indigo-500/30', 'shadow-sm');
                b.classList.add('text-gray-400');
            });
            
            // Thêm active
            btn.classList.remove('text-gray-400');
            btn.classList.add('active', 'text-white', 'bg-indigo-500/20', 'border-indigo-500/30', 'shadow-sm');
            
            const mode = btn.dataset.tab;
            currentMode = mode;
            
            tabContents.forEach(content => {
                content.classList.add('hidden');
                content.classList.remove('animate-fade-in');
            });
            const tg = document.getElementById(`tab-${mode}`);
            tg.classList.remove('hidden');
            requestAnimationFrame(() => tg.classList.add('animate-fade-in'));
        });
    });

    // ----------------------
    // 4. Input Text Logic
    // ----------------------
    textInput.addEventListener('input', () => {
        const len = textInput.value.length;
        charCount.textContent = len;
        if(len > 1500) {
            charCount.classList.add('text-red-400');
            charCount.classList.remove('text-gray-300');
        } else {
            charCount.classList.remove('text-red-400');
            charCount.classList.add('text-gray-300');
        }
    });

    // ----------------------
    // 5. Drag & Drop File Layout
    // ----------------------
    dropZone.addEventListener('click', () => audioUpload.click());
    audioUpload.addEventListener('change', handleFileSelected);
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
        dropZone.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }, false);
    });

    ['dragenter', 'dragover'].forEach(ev => {
        dropZone.addEventListener(ev, () => {
            dropZone.classList.add('border-indigo-400', 'bg-indigo-900/40');
        }, false);
    });

    ['dragleave', 'drop'].forEach(ev => {
        dropZone.addEventListener(ev, () => {
            dropZone.classList.remove('border-indigo-400', 'bg-indigo-900/40');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        if (e.dataTransfer.files.length) {
            audioUpload.files = e.dataTransfer.files;
            handleFileSelected();
        }
    });

    function handleFileSelected() {
        if (audioUpload.files && audioUpload.files[0]) {
            cloneRefFile = audioUpload.files[0];
            fileNameDisplay.textContent = cloneRefFile.name;
            fileInfo.classList.remove('hidden');
            fileInfo.classList.add('animate-fade-in');
        }
    }

    // ----------------------
    // 6. API Engine execution
    // ----------------------
    generateBtn.addEventListener('click', async () => {
        const textToGen = textInput.value.trim();
        if (!textToGen) return alert("Vui lòng nhập kịch bản (văn bản) trước khi gọi server!");
        if (currentMode === 'clone' && !cloneRefFile) {
            return alert("Vui lòng chọn file mẫu ghi âm (.wav, .mp3 khoảng 3s) để clone giọng!");
        }

        const url = localStorage.getItem('viTTS_apiUrl');
        const key = localStorage.getItem('viTTS_apiKey');

        // Bật Loading
        generateBtn.disabled = true;
        processingOverlay.classList.remove('hidden');
        processingOverlay.classList.add('flex');
        requestAnimationFrame(() => processingOverlay.style.opacity = '1');
        
        // Ẩn Result Box cũ
        resultBox.style.opacity = '0';
        resultBox.style.transform = 'translateY(16px)';
        setTimeout(() => resultBox.classList.add('hidden'), 700);

        try {
            // Building request
            const formData = new FormData();
            formData.append('text', textToGen);

            let endpoint = '';
            
            if (currentMode === 'preset') {
                endpoint = `${url}/v1/tts/preset`;
                formData.append('voice_id', voiceSelect.value);
            } else {
                endpoint = `${url}/v1/tts/clone`;
                formData.append('ref_audio', cloneRefFile);
            }

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'x-api-key': key },
                body: formData
            });

            if (!response.ok) {
                const textErr = await response.text();
                throw new Error(`Engine Error: ${response.status} - ${textErr}`);
            }

            const blob = await response.blob(); // WAV Blob
            const audioUrl = URL.createObjectURL(blob);
            
            // Xử lý Audio UI
            audioPlayer.src = audioUrl;
            downloadBtn.href = audioUrl;
            
            const filePrefix = currentMode === 'clone' ? 'VieNeuTTS_Cloned' : 'VieNeuTTS_Preset';
            downloadBtn.download = `${filePrefix}_${new Date().getTime()}.wav`;

            // Hiển thị Result Mượt Mà
            resultBox.classList.remove('hidden');
            // trigger repaint
            requestAnimationFrame(() => {
                resultBox.style.opacity = '1';
                resultBox.style.transform = 'translateY(0)';
            });

        } catch (error) {
            console.error(error);
            alert("Đã xảy ra lỗi từ hệ thống NamServer:\n" + error.message);
        } finally {
            // Tắt Loading
            processingOverlay.style.opacity = '0';
            setTimeout(() => {
                processingOverlay.classList.add('hidden');
                processingOverlay.classList.remove('flex');
                generateBtn.disabled = false;
            }, 500);
        }
    });
});

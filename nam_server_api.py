import os
import io
import numpy as np
import scipy.io.wavfile as wavfile
from fastapi import FastAPI, Header, HTTPException, Depends, File, UploadFile, Form
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware

# Ghi chú quan trọng: Tệp này phải được chạy từ bên trong thư mục `repo_source` (mã nguồn VieNeu-TTS do pnnbao97 viết). Đoạn code import dưới đây phụ thuộc vào Python path.

try:
    import sys
    sys.path.append(os.path.join(os.path.dirname(__file__), 'repo_source', 'src'))
    from vieneu import Vieneu
except ImportError as e:
    print(f"Warning: Could not import 'Vieneu' SDK. ({e})")
    print("Ensure you have correctly setup the environment and are running inside VieNeu workspace.")

# Security API Key 
SERVER_API_KEY = os.getenv("VIENEU_API_KEY", "pro-max-secret-key")

app = FastAPI(title="VieNeu-TTS Pro-Max Server")

# Allow CORS for WebApp (rất quan trọng để máy Client chạy index.html cục bộ không bị chặn)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_tts_engine = None

def get_tts():
    global _tts_engine
    if _tts_engine is None:
        try:
            print("Loading VieNeuTTS Model globally into GPU...")
            _tts_engine = Vieneu()  # Modeặc định sử dụng pyTorch CUDA native
            print("Model loaded successfully!")
        except Exception as e:
            print(f"Error initializing Vieneu: {e}")
            raise HTTPException(status_code=500, detail="TTS Engine failed to load on Server.")
    return _tts_engine

def get_api_key(x_api_key: str = Header(...)):
    """Middleware validate token"""
    if x_api_key != SERVER_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API Key. You are blocked by the Pro-Max API Gateway.")
    return x_api_key

def convert_ndarray_to_wav(audio_data: np.ndarray, sample_rate: int = 24000) -> bytes:
    buffer = io.BytesIO()
    wavfile.write(buffer, sample_rate, audio_data)
    buffer.seek(0)
    return buffer.read()

@app.get("/")
def home():
    return {"status": "ok", "message": "VieNeu-TTS Server API is running optimally."}

@app.get("/v1/voices")
def list_voices(api_key: str = Depends(get_api_key)):
    """API Liệt kê danh sách các Preset có sẵn trên server"""
    tts = get_tts()
    # list_preset_voices() trả về list tuples (description, voice_id)
    voices = tts.list_preset_voices()
    return {"voices": [{"id": v[1], "name": v[0]} for v in voices]}

@app.post("/v1/tts/preset")
def generate_preset_voice(
    text: str = Form(...),
    voice_id: str = Form("v1/quoc_khanh"), # Mặc định giọng quoc_khanh
    api_key: str = Depends(get_api_key)
):
    """Gen Audio bằng mô hình mặc định với một giọng mẫu có sẵn"""
    tts = get_tts()
    try:
        # Tải metadata của giọng preset
        voice_data = tts.get_preset_voice(voice_id)
        if not voice_data:
            raise HTTPException(status_code=400, detail=f"Voice ID '{voice_id}' not found.")
        
        # Generator
        audio_spec = tts.infer(text=text, voice=voice_data)
        
        # Chuyển đổi Numpy array ra Dạng tệp biên dịch WAVE (Byte level) để gửi HTTP stream
        wav_bytes = convert_ndarray_to_wav(audio_spec, tts.sample_rate)
        
        return Response(content=wav_bytes, media_type="audio/wav")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/v1/tts/clone")
async def generate_cloned_voice(
    text: str = Form(...),
    ref_audio: UploadFile = File(...),
    api_key: str = Depends(get_api_key)
):
    """Zero-shot Voice Clone - Đưa vào file audio 3s bất kỳ để mạo danh"""
    tts = get_tts()
    try:
        # Lưu file audio mồi tạm thời lên RAMDisk hoặc đĩa cứng
        temp_file = f"temp_{ref_audio.filename}"
        with open(temp_file, "wb") as f:
            f.write(await ref_audio.read())
            
        # AI Generator using Clone Target
        audio_spec = tts.infer(text=text, ref_audio=temp_file)
        
        # Dọn dẹp Garbage
        if os.path.exists(temp_file):
            os.remove(temp_file)
            
        wav_bytes = convert_ndarray_to_wav(audio_spec, tts.sample_rate)
        return Response(content=wav_bytes, media_type="audio/wav")
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

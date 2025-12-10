# Flask Chatbot - Axera API Backend

Aplikasi chatbot berbasis Flask yang lebih fleksibel dan mudah dimodifikasi dibandingkan Gradio.

## Fitur

✨ **Fitur Utama:**
- Chat interface yang modern dan responsif
- Streaming response dari AI API
- Session management untuk multiple conversations
- Real-time parameter adjustment (Temperature, Top-p, Top-k, etc.)
- Stop generation capability
- System prompt customization
- Copy session ID functionality

## Struktur Direktori

```
coba_flask.py              # Main Flask application
templates/
  └── index.html           # HTML template
static/
  ├── style.css            # Styling
  └── script.js            # Frontend logic
requirements_flask.txt     # Python dependencies
```

## Instalasi & Penggunaan

### 1. Install Dependencies

```bash
pip install -r requirements_flask.txt
```

Atau jika ingin install manual:
```bash
pip install flask flask-cors requests
```

### 2. Jalankan Aplikasi

```bash
python coba_flask.py
```

Aplikasi akan berjalan di `http://localhost:5000`

### 3. Konfigurasi API

Edit `API_URL` di `coba_flask.py`:
```python
API_URL = "http://192.168.1.21:8000"  # Sesuaikan dengan API server Anda
```

## API Endpoints

### `GET /`
Halaman utama aplikasi

### `GET /api/new-session`
Buat session ID baru
- **Response:** `{"session_id": "uuid"}`

### `POST /api/reset`
Reset chat history
- **Body:** `{"session_id": "...", "system_prompt": "..."}`
- **Response:** `{"success": bool, "message": "...", "history": []}`

### `POST /api/send`
Kirim pesan dan mulai generate response
- **Body:** 
  ```json
  {
    "session_id": "...",
    "message": "...",
    "temperature": 0.7,
    "repetition_penalty": 1.0,
    "top_p": 0.9,
    "top_k": 40
  }
  ```

### `GET /api/get-response/<session_id>`
Poll response generation progress
- **Response:** 
  ```json
  {
    "response": "...",
    "generating": true/false,
    "history": [...]
  }
  ```

### `POST /api/stop`
Stop current generation
- **Body:** `{"session_id": "..."}`

## Kustomisasi

### Mengubah Styling
Edit `static/style.css` untuk mengubah tampilan UI

### Mengubah Frontend Logic
Edit `static/script.js` untuk mengubah behavior aplikasi

### Menambah Endpoint Baru
Edit `coba_flask.py` untuk menambah route baru:

```python
@app.route('/api/custom-endpoint', methods=['POST'])
def custom_endpoint():
    data = request.json
    # Your logic here
    return jsonify({"result": "..."})
```

## Keuntungan Flask vs Gradio

✅ **Lebih Fleksibel** - Kontrol penuh atas UI dan logic
✅ **Customizable** - Mudah mengubah styling dan feature
✅ **Lightweight** - Tidak ada overhead Gradio
✅ **RESTful** - Standard API endpoints
✅ **Session Management** - Support multiple concurrent users
✅ **Better Performance** - Lebih cepat untuk use case kompleks

## Troubleshooting

### Error: "Connection refused"
- Pastikan API server berjalan di alamat yang benar
- Periksa `API_URL` di `coba_flask.py`

### CORS Error di Browser
- Flask-CORS sudah di-configure di aplikasi
- Jika masih error, tambahkan origin yang diperlukan di CORS config

### Session tidak persisten
- Session disimpan in-memory, akan hilang saat server restart
- Untuk persistence, implementasikan database (Redis, SQLite, dll)

## Development Mode

Untuk development dengan auto-reload:

```bash
python coba_flask.py
```

Aplikasi akan restart otomatis saat ada perubahan file (debug=True)

## Production Deployment

Untuk production, gunakan production WSGI server:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 coba_flask:app
```

## Lisensi

MIT

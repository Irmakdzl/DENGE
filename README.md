# DENGE – Yapay Zekâ Destekli Kişisel Yaşam Asistanı (MVP)

Bu depo, DENGE uygulamasının çalışan MVP iskeletini içerir: FastAPI backend ve React + TypeScript + Tailwind frontend.

## Güvenlik (kritik)
- Gerçek sırlar (API anahtarları, JWT secret, DB URL) **asla** repoya eklenmez. `.env` gitignored'dır; sadece `.env.example` commit edilir.
- Parolalar **Argon2** ile hashlenir.
- Kullanıcı verileri backend + veritabanında tutulur; frontend'de saklanmaz.
- CORS yalnızca yapılandırılmış origin'lere izin verir (`CORS_ORIGINS`).

## Klasör yapısı
- `backend/` – FastAPI, SQLAlchemy, JWT
- `frontend/` – Vite + React + TypeScript + Tailwind
- `.env.example` – örnek ortam değişkenleri (gerçek değer yok)

## Yerel çalıştırma

### Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy ..\.env.example .env  # Windows (ve değerleri düzenle)
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Tarayıcı: http://localhost:5173 (API istekleri `/api` ile Vite proxy üzerinden 8000'e gider).

## Yayınlama notları (özet)
- **Frontend**: GitHub Pages gibi statik barındırma uygundur (yalnızca build çıktısı). `npm run build` ile `dist/` oluşur.
- **Backend + DB**: GitHub Pages backend çalıştırmaz; ücretsiz/uygun bir PaaS ve kalıcı Postgres/uygun DB gerekir. Ücretsiz katmanların limitleri ve uykuya geçme durumları değişebilir; üretimde doğrulanmalıdır.
- HTTPS ve gerçek `SECRET_KEY` zorunludur.

## Durum
- ✅ Kayıt/giriş, JWT, profil güncelleme/şifre değiştirme, görev CRUD, hatırlatmalar (erteleme/tekrarlama/tamamlanma geçmişi), temel UI
- ⏳ Sonraki: alışkanlıklar, ders/Pomodoro, takvim görünümleri, istatistik grafikleri, DENGE AI katmanı, PWA/bildirim sertleştirmesi, deploy otomasyonu

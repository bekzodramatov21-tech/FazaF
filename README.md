# 🎓 FazaF — Talabalar uchun ko'p funksiyali AI Platformasi

Ushbu loyiha talabalar uchun 10 ta asosiy AI modulini o'z ichiga olgan to'liq **Full-Stack** (Next.js + Express + MongoDB) ta'lim platformasidir.

## 📌 10 ta AI Moduli
1. **AI Document Creator** (`/documents`) — Referat, kurs ishi, mustaqil ish, esse yaratish (`Word .docx` va `PDF .pdf` eksport).
2. **AI Presentation Maker** (`/presentations`) — 5–20 slayddan iborat taqdimotlar, spiker izohlari va `PowerPoint .pptx` eksport.
3. **AI Exam Preparation** (`/exams`) — Ma'ruza PDF yuklash, vaqtli imtihon simulyatsiyasi, xatolar tahlili va Study Plan.
4. **AI Audio Teacher** (`/audio`) — Konspekt va ma'ruzalarni podcast/ovozli darsga aylantirish.
5. **AI Smart Notes** (`/notes`) — PDF/matndan qisqa konspekt, qoidalar va interaktiv Flashcardlar.
6. **AI Personal Tutor** (`/tutor`) — Fanlar bo'yicha bosqichma-bosqich shaxsiy AI repetitor (RAG kontekst bilan).
7. **AI Student Planner** (`/planner`) — Eisenhower matritsasi, deadline'lar va AI reja generatori.
8. **AI Translator** (`/translator`) — Akademik tarjima, terminlar lug'ati va `.docx` eksport.
9. **AI Research Assistant** (`/research`) — BMI/Magistrlik ishi rejasi, gipoteza va APA/MLA/Chicago/IEEE manbalar.
10. **AI Language & Skills Tutor** (`/skills`) — IELTS/CEFR mashqlar, Spaced Repetition so'z boyligi va Speaking.

## 🚀 Ishga tushirish

1. `backend/.env` faylida MongoDB manzilini va (ixtiyoriy) AI API kalitingizni sozlang:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/fazaf
   GEMINI_API_KEY=your_key_here
   ```
   *(Agar MongoDB vaqtincha ulanmagan bo'lsa ham, backend avtomatik lokal fallback rejimida ishlaydi).*

2. Loyihani ishga tushirish:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:3000`
   - Backend API: `http://localhost:5000/api/health`

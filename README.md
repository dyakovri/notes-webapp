# 📝 Notes PWA

Веб-приложение для заметок с offline-first архитектурой, синхронизацией и WYSIWYG-редактором Markdown.

## 🚀 Основные возможности

* 📡 **Offline-first** — работа без интернета с последующей синхронизацией
* ✍️ **WYSIWYG Markdown редактор** (на базе Tiptap)
* 🔄 **Фоновая синхронизация** с сервером
* 🔐 **Аутентификация через OIDC (Authentik)**
* 📦 **PWA (Progressive Web App)** — можно установить как приложение
* ⚡ Быстрый UI (React + Zustand + IndexedDB)


## 🏗️ Стек технологий

Backend: FastAPI, SQLAlchemy, Alembic, OIDC (Authentik), PostgreSQL
Frontend: Vite, React, Zustand (state management), Dexie (IndexedDB), Tiptap (редактор)

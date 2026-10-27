# Aetheria Cloud Music - 24/7 Cloud Suite & Desktop Player (v2.0)

A next-generation multi-platform cloud music suite featuring **24/7 Google Cloud Run deployment**, a **responsive 24/7 Web Player**, Windows Desktop Electron app, **100% unlocked full-length audio streaming worldwide (no 30s limits)**, **24/7 Discord Streamer & Presence registered as Spotify**, **Spotify OAuth 2.0 Login**, and an audiophile FLAC lossless DSP audio engine.

---

## 🌟 Architecture & Features

### 1. ☁️ 24/7 Google Cloud Run Suite
- **Runs 24/7 in the Cloud:** Deployable to **Google Cloud Run** with `--min-instances 1` and `--cpu-allocation always`, ensuring your music streaming server and Discord status never sleep.
- **Web Player Anywhere:** Accessible from any browser (Chrome, Safari, iPhone, Android, tablet, or desktop) at your Cloud Run HTTPS URL.
- **Full-Length Audio Streaming Engine (`/api/stream`):** High-bitrate audio proxy with HTTP `206 Partial Content` Range headers and smart caching, unlocking full 3–5+ minute songs worldwide.
- **Unified Catalog & Search (`/api/search`, `/api/category`):** Instant search over 100M+ tracks across Spotify, YouTube Music, and iTunes with automatic stream resolution.
- **Persistent Cloud Database (`/api/playlists`, `/api/tracks`):** Synced collections, custom playlists, and user favorites saved in persistent cloud volume storage.

### 2. 🎮 24/7 Discord Streamer & Spotify Presence
- **No PC Required for 24/7 Presence:** Connects directly to the Discord Gateway (`wss://gateway.discord.gg/?v=10`) using your Discord token.
- **Registered as `Spotify` (Activity Type `2` - LISTENING):** Displays on your Discord profile as *"Listening to Spotify"* with real-time animated timebars, album artwork, and song title.
- **24/7 Continuous Radio Station Mode:** Keeps a continuous, smooth stream of music broadcasting to your Discord status 24 hours a day, 7 days a week, automatically cycling through tracks.

### 3. 🟢 Spotify Account Login
- **External Browser Authorization:** Launches your default system browser (Chrome/Edge) with OAuth 2.0 PKCE for one-click authentication without entering passwords inside the app.
- **Library Synchronization:** Instantly syncs and imports all your Spotify playlists and Liked Songs.

### 4. 🎛️ Audiophile DSP Engine
- 10-band graphic equalizer with studio acoustic presets (Bass Boost, Vocal Clarity, Electronic, Rock, Classical).
- Real-time frequency spectrum visualizer and synchronized karaoke lyrics.

---

## 🚀 How to Deploy to Google Cloud (24/7 Operation)

### Option A: 1-Click PowerShell Script (Windows)
Run the automated deployment script from your terminal:
```powershell
cd "D:\Custom Softwares\Aetheria-Music"
.\deploy-cloudrun.ps1
```
The script will:
1. Verify your `gcloud` installation and active Google Cloud login.
2. Select your Google Cloud Project and target region (e.g. `us-central1`).
3. Enable `run.googleapis.com` and `cloudbuild.googleapis.com`.
4. Prompt for your optional Discord Token for 24/7 presence.
5. Build and deploy the container to Cloud Run with `--min-instances 1` and `--cpu-allocation always`.
6. Output your live 24/7 HTTPS Web Player URL!

### Option B: Google Cloud Shell / Linux (1 Command)
If you don't have `gcloud` installed locally on Windows, deploy directly inside free [Google Cloud Shell](https://shell.cloud.google.com):
```bash
# Clone or upload the Aetheria-Music folder, then:
cd Aetheria-Music
bash deploy-cloudrun.sh
```

### Option C: Universal Docker / Compute Engine VM
Run the full suite in any Docker environment or Google Compute Engine VM:
```bash
docker compose up -d
```
Access the player at `http://localhost:8080` (or `http://YOUR_SERVER_IP:8080`).

---

## 💻 Local Windows Desktop App

To run the local desktop application on Windows:
```powershell
cd "D:\Custom Softwares\Aetheria-Music"
call Launch-Aetheria.bat
```
Or start the local cloud server:
```powershell
npm.cmd run cloud:start
```
Navigate to `http://localhost:8080` to experience the 24/7 Web Player locally.

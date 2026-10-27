# ====================================================================
# Aetheria Cloud Music - Automated Google Cloud Run Deployment Script
# ====================================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Aetheria Cloud Music - 24/7 Google Cloud Run Deployer  " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Check if gcloud CLI is installed
if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
    Write-Host "[!] Google Cloud SDK (gcloud) is not detected on your Windows PATH." -ForegroundColor Yellow
    Write-Host "    You can install it in 2 minutes from:" -ForegroundColor White
    Write-Host "    https://cloud.google.com/sdk/docs/install" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "    Alternatively, you can deploy in 1 click using Google Cloud Shell:" -ForegroundColor White
    Write-Host "    1. Open https://shell.cloud.google.com" -ForegroundColor White
    Write-Host "    2. Upload this project folder or git clone it" -ForegroundColor White
    Write-Host "    3. Run: bash deploy-cloudrun.sh" -ForegroundColor Cyan
    Write-Host ""
    $choice = Read-Host "Would you like to open the Google Cloud SDK installer in your browser? (Y/N)"
    if ($choice -match "^[Yy]") {
        Start-Process "https://cloud.google.com/sdk/docs/install"
    }
    Exit
}

# 2. Check gcloud auth
Write-Host "[1/5] Verifying Google Cloud authentication..." -ForegroundColor Cyan
$currentAccount = gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>$null
if (-not $currentAccount) {
    Write-Host "No active Google Cloud account found. Launching browser login..." -ForegroundColor Yellow
    gcloud auth login
}

# 3. Project Selection
$currentProject = gcloud config get-value project 2>$null
Write-Host "Current Google Cloud Project: $currentProject" -ForegroundColor White
$projInput = Read-Host "Press ENTER to use [$currentProject], or type a new Project ID"
if ($projInput -and $projInput.Trim()) {
    $currentProject = $projInput.Trim()
    gcloud config set project $currentProject
}

if (-not $currentProject) {
    Write-Host "[ERROR] No Google Cloud Project ID selected. Exiting." -ForegroundColor Red
    Exit
}

# 4. Region Selection
$region = "us-central1"
$regInput = Read-Host "Enter deployment region (default: us-central1)"
if ($regInput -and $regInput.Trim()) {
    $region = $regInput.Trim()
}

Write-Host "[2/5] Enabling Cloud Run & Cloud Build APIs on project [$currentProject]..." -ForegroundColor Cyan
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet

# 5. Discord 24/7 Presence Token (Optional)
Write-Host ""
Write-Host "--- Optional: 24/7 Discord Streamer/Presence Setup ---" -ForegroundColor Magenta
Write-Host "If you want Discord to show 'Listening to Spotify' 24/7 even when your PC is OFF," -ForegroundColor White
Write-Host "provide your Discord Token (Bot or User Gateway token). Otherwise press ENTER to skip." -ForegroundColor White
$discordToken = Read-Host "Discord Token (optional, press ENTER to skip)"

$envVars = "AUTO_RADIO=true,PORT=8080"
if ($discordToken -and $discordToken.Trim()) {
    $envVars += ",DISCORD_TOKEN=$($discordToken.Trim())"
}

# 6. Deploy to Cloud Run from Source
Write-Host "[3/5] Building container and deploying to Google Cloud Run..." -ForegroundColor Cyan
Write-Host "Deploying service 'aetheria-music' in region [$region] with always-on CPU..." -ForegroundColor White

gcloud run deploy aetheria-music `
    --source . `
    --region $region `
    --platform managed `
    --allow-unauthenticated `
    --port 8080 `
    --cpu 2 `
    --memory 2Gi `
    --min-instances 1 `
    --cpu-allocation always `
    --set-env-vars $envVars

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "  SUCCESS! Aetheria Cloud Music is live 24/7 in the Cloud " -ForegroundColor Green
    Write-Host "==========================================================" -ForegroundColor Green
    $serviceUrl = gcloud run services describe aetheria-music --region $region --format="value(status.url)"
    Write-Host "Your 24/7 Web Player URL: $serviceUrl" -ForegroundColor Cyan
    Write-Host "Health & Diagnostics:    $serviceUrl/health" -ForegroundColor White
    Write-Host ""
    Write-Host "You can open this URL on your phone, tablet, or browser anywhere in the world!" -ForegroundColor White
    
    $openBrowser = Read-Host "Open Web Player now? (Y/N)"
    if ($openBrowser -match "^[Yy]") {
        Start-Process $serviceUrl
    }
} else {
    Write-Host "[ERROR] Cloud Run deployment failed. Check the log output above." -ForegroundColor Red
}

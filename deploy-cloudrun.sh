#!/bin/bash
# ====================================================================
# Aetheria Cloud Music - Automated Google Cloud Run Deployment Script
# ====================================================================

set -e

echo -e "\033[1;36m==========================================================\033[0m"
echo -e "\033[1;32m  Aetheria Cloud Music - 24/7 Google Cloud Run Deployer  \033[0m"
echo -e "\033[1;36m==========================================================\033[0m"

# 1. Verify gcloud
if ! command -v gcloud &> /dev/null; then
    echo -e "\033[1;31m[ERROR] gcloud CLI not found.\033[0m"
    echo "Please run this script inside Google Cloud Shell (https://shell.cloud.google.com) or install gcloud."
    exit 1
fi

# 2. Project check
PROJECT_ID=$(gcloud config get-value project 2>/dev/null || echo "")
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "(unset)" ]; then
    echo -e "\033[1;33mListing your available Google Cloud Projects:\033[0m"
    gcloud projects list --format="table(projectId,name)" 2>/dev/null || true
    echo ""
    read -p "Enter your Google Cloud Project ID: " PROJECT_ID
    gcloud config set project "$PROJECT_ID"
else
    echo -e "Using active project: \033[1;32m$PROJECT_ID\033[0m"
fi

REGION="us-central1"
read -p "Enter deployment region [default: us-central1]: " USER_REGION
if [ -n "$USER_REGION" ]; then
    REGION="$USER_REGION"
fi

echo -e "\033[1;36m[1/4] Enabling Google Cloud Run & Build APIs...\033[0m"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet

read -p "Discord Token (optional, for 24/7 background presence, or ENTER to skip): " DISCORD_TOKEN

ENV_VARS="AUTO_RADIO=true,PORT=8080"
if [ -n "$DISCORD_TOKEN" ]; then
    ENV_VARS="$ENV_VARS,DISCORD_TOKEN=$DISCORD_TOKEN"
fi

echo -e "\033[1;36m[2/4] Deploying to Google Cloud Run with always-on CPU (min-instances=1)...\033[0m"

gcloud run deploy aetheria-music \
    --source . \
    --region "$REGION" \
    --platform managed \
    --allow-unauthenticated \
    --port 8080 \
    --cpu 2 \
    --memory 2Gi \
    --min-instances 1 \
    --cpu-allocation always \
    --set-env-vars "$ENV_VARS"

SERVICE_URL=$(gcloud run services describe aetheria-music --region "$REGION" --format="value(status.url)")

echo -e "\033[1;32m==========================================================\033[0m"
echo -e "\033[1;32m  SUCCESS! Aetheria Cloud Music is live 24/7 in the Cloud \033[0m"
echo -e "\033[1;32m==========================================================\033[0m"
echo -e "Web Player URL:  \033[1;36m$SERVICE_URL\033[0m"
echo -e "Healthcheck:     \033[1;37m$SERVICE_URL/health\033[0m"
echo -e "\033[1;32mEnjoy your 24/7 music stream and Discord Spotify presence!\033[0m"

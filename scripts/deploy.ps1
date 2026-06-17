# Secure Edu Platform - Deployment Script (Windows)
# Run this script from the project root

param(
    [string]$Environment = "development",
    [switch]$SkipBuild,
    [switch]$SkipDeploy
)

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Secure Edu Platform - Deployment" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check prerequisites
Write-Host "[1/6] Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Node.js is not installed" -ForegroundColor Red
    exit 1
}
Write-Host "  Node.js: $(node --version)" -ForegroundColor Green

# Check Flutter
if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Flutter is not installed" -ForegroundColor Red
    exit 1
}
Write-Host "  Flutter: $(flutter --version | Select-String 'Flutter' | Select-Object -First 1)" -ForegroundColor Green

# Check Firebase CLI
if (-not (Get-Command firebase -ErrorAction SilentlyContinue)) {
    Write-Host "Error: Firebase CLI is not installed" -ForegroundColor Red
    Write-Host "  Install with: npm install -g firebase-tools" -ForegroundColor Yellow
    exit 1
}
Write-Host "  Firebase CLI: $(firebase --version)" -ForegroundColor Green

Write-Host ""

# Step 2: Build Flutter Web
if (-not $SkipBuild) {
    Write-Host "[2/6] Building Flutter Web..." -ForegroundColor Yellow
    
    Set-Location frontend
    
    Write-Host "  Running flutter pub get..." -ForegroundColor Gray
    flutter pub get
    
    Write-Host "  Building for web..." -ForegroundColor Gray
    flutter build web --release
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Error: Flutter build failed" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "  Flutter build completed successfully!" -ForegroundColor Green
    Set-Location ..
} else {
    Write-Host "[2/6] Skipping Flutter build..." -ForegroundColor Yellow
}

Write-Host ""

# Step 3: Install backend dependencies
Write-Host "[3/6] Installing backend dependencies..." -ForegroundColor Yellow
Set-Location backend
npm install --production
Set-Location ..

Write-Host ""

# Step 4: Install AI service dependencies
Write-Host "[4/6] Installing AI service dependencies..." -ForegroundColor Yellow
Set-Location ai-service
npm install --production
Set-Location ..

Write-Host ""

# Step 5: Deploy to Firebase
if (-not $SkipDeploy) {
    Write-Host "[5/6] Deploying to Firebase Hosting..." -ForegroundColor Yellow
    
    # Check if logged in
    $firebaseUser = firebase login:list 2>&1
    if ($firebaseUser -match "Not logged in") {
        Write-Host "  Please login to Firebase first:" -ForegroundColor Yellow
        Write-Host "  firebase login" -ForegroundColor White
        exit 1
    }
    
    # Deploy hosting
    firebase deploy --only hosting
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Error: Firebase deployment failed" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "  Firebase deployment completed!" -ForegroundColor Green
} else {
    Write-Host "[5/6] Skipping Firebase deployment..." -ForegroundColor Yellow
}

Write-Host ""

# Step 6: Summary
Write-Host "[6/6] Deployment Summary" -ForegroundColor Yellow
Write-Host "=====================================" -ForegroundColor Cyan

if (-not $SkipDeploy) {
    Write-Host "Frontend deployed to Firebase Hosting" -ForegroundColor Green
    Write-Host "URL: https://$(firebase projects:list 2>&1 | Select-String 'secure' | Select-Object -First 1 | ForEach-Object { ($_ -split '\s+')[0] }).web.app" -ForegroundColor Cyan
} else {
    Write-Host "Build completed. Run 'firebase deploy --only hosting' to deploy." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Deployment completed successfully!" -ForegroundColor Green
Write-Host ""

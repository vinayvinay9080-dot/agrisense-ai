# 🌿 AgriSense AI

![AgriSense AI banner](assets/banner.svg)

## 👑 Built by Vinay 👑

**AgriSense AI** is a phone-first smart farming assistant created by **Vinay**, B.Tech CSE student at CMR University, Bangalore. It helps farmers screen leaf health from a photo and plan common farm work without login or internet after installation.

> AgriSense is a screening and planning aid. It does not replace a plant clinic, soil test, product label, or local agriculture officer.

## Features

### 📸 Leaf health scan
- Camera/gallery leaf photo on phone
- On-device image analysis of healthy green, yellow, brown lesion and dark areas
- Health score, lesion estimate, screening confidence and severity
- Crop profiles for tomato, chilli, brinjal, paddy, maize, banana, mango and other crops
- Symptom + weather-aware possible-issue ranking
- Organic first steps, safety guidance and a 14-day recovery plan
- Teacher demo mode with healthy/diseased sample leaves

### 🔊 Farmer-friendly advice
- Voice advice in English, Kannada and Hindi
- WhatsApp report sharing
- Downloadable text report
- Farmer diary stored on the device
- CSV export for records

### 🧮 Smart farm tools
- Disease-risk and irrigation advisor
- Fertilizer planner for Urea, DAP and MOP
- Spray-tank calculator using the product-label rate
- Seed and plant-population calculator
- Crop profit and break-even planner

### 📚 Learning support
- Searchable crop-problem library
- Weekly farm checklist
- Teacher demo guide inside the app

## Android APK

The Android wrapper is in `android/` and loads the offline web app from APK assets. Build with JDK 17 and Android SDK:

```bash
export JAVA_HOME=/path/to/jdk-17
export ANDROID_HOME=/path/to/android-sdk
npm run build:apk
```

Output:

```text
dist/AgriSense-AI-by-Vinay.apk
```

The included signing key is a local debug/demo key generated during the first build. Use a private release keystore before Play Store publication.

## Run the web/PWA version

```bash
npm start
```

Open `http://localhost:5173`.

## Test

```bash
npm test
```

Tests cover pixel analysis, diagnosis ranking, disease risk, fertilizer, spray, seed and profit calculations.

## How the screening works

1. The leaf image is drawn to a canvas on the device.
2. Pixels are classified into green, yellow, brown, dark and pale groups.
3. Lesion and chlorosis percentages produce a health score.
4. Crop, visible symptoms, humidity and rainfall adjust the possible-issue ranking.
5. The app generates first steps and a follow-up schedule.

No photo is uploaded by the app.

## Project structure

```text
index.html                 Mobile app UI
styles.css                 Responsive design
src/agri-core.js           Tested analysis and calculator engine
src/app.js                 UI, diary, voice, sharing and library
tests/                     Node tests
android/                   Native Android WebView wrapper
scripts/build-apk.sh       Manual APK build pipeline
docs/TEACHER_DEMO.md       Presentation/demo script
```

## Safety

- Confirm serious disease before chemical treatment.
- Follow the exact pesticide label, protective equipment and pre-harvest interval.
- Fertilizer output is a planning estimate; use a soil test and local recommendation.
- Do not delay expert help when disease spreads quickly.

## Author

**Vinay** — B.Tech CSE, CMR University, Bangalore  
GitHub: [@vinayvinay9080-dot](https://github.com/vinayvinay9080-dot)  
Instagram: [@itzzvinay24](https://www.instagram.com/itzzvinay24/)

## License

MIT

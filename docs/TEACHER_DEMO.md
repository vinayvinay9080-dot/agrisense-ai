# AgriSense AI — Teacher Demo Script

## 30-second introduction
“AgriSense AI, built by Vinay, is an offline Android app that screens crop leaf health from a photo and gives farmers practical next steps in English, Kannada and Hindi.”

## Live demo
1. Open the APK.
2. Tap **Demo diseased leaf**.
3. Keep **Brown/black spots** and **Yellowing** selected.
4. Tap **Analyze Leaf**.
5. Show health score, lesion percentage, possible issue, confidence and weather risk.
6. Scroll to first steps and the 14-day recovery plan.
7. Tap **Listen advice** and switch to Kannada.
8. Save the report to Farmer Diary and show WhatsApp sharing.
9. Open **Tools** and demo fertilizer + spray calculators.
10. Open **Library** and search “blast” or “tomato”.

## Technical points to explain
- On-device canvas pixel segmentation; no photo upload.
- Rule-based ranking combines image metrics, crop, symptoms and weather.
- Pure JavaScript core with automated Node tests.
- Native Android WebView wrapper packaged as an APK.
- Offline-first PWA and local diary storage.
- Safety disclaimer and expert-confirmation flow.

## Honest limitation
This is a screening aid, not a laboratory diagnosis. A future version can train a CNN on a labelled Indian crop-disease dataset and validate it with agriculture experts.

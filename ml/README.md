# AgriCare AI — Custom 6-Crop ML Training Pipeline

This folder lets you train your own **MobileNetV2** image classifier on the 6 target crops (**Cotton, Paddy, Tomato, Chilli, Maize, Sugarcane**) to pair with AgriCare AI's **Hybrid 3-Year Dataset (2024–2026) + Gemini Vision** pipeline.

## 1. Recommended Public Datasets (Download from Kaggle / PlantVillage)
Place each disease folder under `ml/data/<crop>__<disease>/`:

| Crop | Recommended Public Dataset Sources | Example Classes |
| :--- | :--- | :--- |
| **Cotton** | Kaggle: *Cotton Disease Dataset* / *Cotton Plant Disease* | `cotton__leaf_curl`, `cotton__pink_bollworm`, `cotton__bacterial_blight`, `cotton__healthy` |
| **Paddy (Rice)** | Kaggle: *Rice Leaf Diseases* / *Paddy Doctor* | `paddy__rice_blast`, `paddy__sheath_blight`, `paddy__bacterial_leaf_blight`, `paddy__healthy` |
| **Tomato** | *PlantVillage* (Tomato subset) | `tomato__early_blight`, `tomato__late_blight`, `tomato__leaf_curl`, `tomato__healthy` |
| **Chilli** | Kaggle: *Chilli Leaf Disease* / *PlantVillage Pepper* | `chilli__leaf_curl`, `chilli__anthracnose`, `chilli__bacterial_spot`, `chilli__healthy` |
| **Maize (Corn)** | *PlantVillage* (Corn subset) + Kaggle *Fall Armyworm* | `maize__fall_armyworm`, `maize__maydis_leaf_blight`, `maize__healthy` |
| **Sugarcane** | Kaggle: *Sugarcane Leaf Disease Dataset* | `sugarcane__red_rot`, `sugarcane__smut`, `sugarcane__healthy` |

## 2. Train on Google Colab (Free T4 GPU) or Local Python
```bash
cd ml
pip install -r requirements.txt
python train_6crop_classifier.py --data-dir data --out-dir artifacts --epochs-head 12 --epochs-finetune 10
```

## 3. Artifacts Generated for Your Presentation / Project Report
After training finishes, `ml/artifacts/` contains:
- `agricare_6crop_mobilenetv2.keras` — full Keras model
- `agricare_6crop_mobilenetv2.tflite` — quantized lightweight model for mobile/edge deployment
- `class_names.json` — ordered label map
- `classification_report.txt` — precision, recall, F1-score per class
- `confusion_matrix.png` — visual confusion matrix for your PPT slides
- `training_curves.png` — train vs validation accuracy & loss graphs

## 4. Run the Live Hybrid API Benchmark (Works Right Now!)
From the repo root:
```bash
node ml/evaluate_api_benchmark.mjs
```
This runs real images through the deployed **Gemini Vision + 3-Year Dataset + 6-Crop Gate** pipeline and prints exact crop accuracy, issue accuracy, dataset match rate, and average latency.

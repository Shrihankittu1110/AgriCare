/**
 * Live Accuracy Benchmark for AgriCare AI 6-Crop Detection Pipeline
 * Runs real images through detectCropDisease() and prints crop accuracy,
 * dataset match rate, disease accuracy, and average latency.
 *
 * Usage (from repo root):
 *   node ml/evaluate_api_benchmark.mjs
 */
import path from 'path';
import fs from 'fs';
import { detectCropDisease } from '../backend/src/services/cropDetection/index.js';

const SAMPLES_DIR = path.resolve('frontend/public/samples');

const BENCHMARK_CASES = [
  { file: 'cotton_leaf_curl.jpg', mime: 'image/jpeg', expectedCrop: 'cotton', expectedIssue: 'Cotton Leaf Curl' },
  { file: 'paddy_rice_blast.jpg', mime: 'image/jpeg', expectedCrop: 'paddy', expectedIssue: 'Rice Blast' },
  { file: 'tomato_early_blight.jpg', mime: 'image/jpeg', expectedCrop: 'tomato', expectedIssue: 'Early Blight' },
  { file: 'chilli_leaf_curl.jpg', mime: 'image/jpeg', expectedCrop: 'chilli', expectedIssue: 'Leaf Curl' },
  { file: 'corn_fall_armyworm.jpg', mime: 'image/png', expectedCrop: 'maize', expectedIssue: 'Fall Armyworm' },
  { file: 'sugarcane_red_rot.jpg', mime: 'image/jpeg', expectedCrop: 'sugarcane', expectedIssue: 'Red Rot' },
  { file: 'healthy_tomato_leaf.jpg', mime: 'image/jpeg', expectedCrop: 'tomato', expectedIssue: 'Healthy' },
];

const run = async () => {
  let cropCorrect = 0;
  let issueCorrect = 0;
  let datasetMatched = 0;
  let totalTime = 0;
  let tested = 0;

  console.log('\n=== AgriCare AI 6-Crop Live Benchmark ===\n');

  for (const tc of BENCHMARK_CASES) {
    const filePath = path.join(SAMPLES_DIR, tc.file);
    if (!fs.existsSync(filePath)) {
      console.log(`SKIP (missing): ${tc.file}`);
      continue;
    }

    const t0 = Date.now();
    const res = await detectCropDisease({
      imagePath: filePath,
      mimeType: tc.mime,
      targetLanguage: 'en',
      latitude: 16.3067,
      longitude: 80.4365,
    });
    const ms = Date.now() - t0;
    totalTime += ms;
    tested++;

    const cropOk = res.cropKey === tc.expectedCrop;
    const issueOk =
      tc.expectedIssue === 'Healthy'
        ? res.healthStatus === 'Healthy'
        : res.disease?.name?.toLowerCase().includes(tc.expectedIssue.toLowerCase());
    const dsOk = Boolean(res.datasetMatch?.matched);

    if (cropOk) cropCorrect++;
    if (issueOk) issueCorrect++;
    if (dsOk) datasetMatched++;

    console.log(
      `${cropOk && issueOk ? 'PASS' : 'CHECK'} | ${tc.file.padEnd(26)} | ${ms}ms | ${res.crop.name} | ${res.disease.name} | conf=${res.confidenceScore}% | ds=${res.datasetMatch?.recordId || '-'} | water=${res.waterProfile?.level || '-'}`
    );
  }

  console.log('\n--- Summary ---');
  console.log(`Images Tested    : ${tested}`);
  console.log(`Crop Accuracy    : ${cropCorrect}/${tested} (${((cropCorrect / tested) * 100).toFixed(1)}%)`);
  console.log(`Issue Accuracy   : ${issueCorrect}/${tested} (${((issueCorrect / tested) * 100).toFixed(1)}%)`);
  console.log(`Dataset Matched  : ${datasetMatched}/${tested - 1} diseased samples`);
  console.log(`Average Latency  : ${Math.round(totalTime / tested)} ms`);
};

run().catch((err) => {
  console.error('Benchmark failed:', err.message);
  process.exit(1);
});

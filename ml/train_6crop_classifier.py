"""
AgriCare AI — Custom 6-Crop Disease & Pest Image Classifier Trainer (MobileNetV2)
Target Crops: Cotton, Paddy (Rice), Tomato, Chilli, Maize (Corn), Sugarcane

Recommended: Run on Google Colab (free T4 GPU) or any Python 3.10+ machine with a GPU.

Expected folder structure:
  ml/data/
    cotton__leaf_curl/
    cotton__pink_bollworm/
    cotton__healthy/
    paddy__rice_blast/
    paddy__bacterial_leaf_blight/
    paddy__healthy/
    tomato__early_blight/
    tomato__late_blight/
    tomato__healthy/
    chilli__leaf_curl/
    chilli__anthracnose/
    chilli__healthy/
    maize__fall_armyworm/
    maize__maydis_leaf_blight/
    maize__healthy/
    sugarcane__red_rot/
    sugarcane__smut/
    sugarcane__healthy/
    ... (any subset of classes for your 6 crops)

Outputs saved to ml/artifacts/:
  - agricare_6crop_mobilenetv2.keras
  - agricare_6crop_mobilenetv2.tflite
  - class_names.json
  - classification_report.txt
  - confusion_matrix.png
  - training_curves.png
"""

import argparse
import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.utils.class_weight import compute_class_weight

IMG_SIZE = (224, 224)
AUTOTUNE = tf.data.AUTOTUNE


def parse_args():
    parser = argparse.ArgumentParser(description="Train AgriCare 6-Crop MobileNetV2 Classifier")
    parser.add_argument("--data-dir", type=str, default="data", help="Root folder with class subfolders")
    parser.add_argument("--out-dir", type=str, default="artifacts", help="Output folder for model & reports")
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--epochs-head", type=int, default=12, help="Warmup epochs with frozen base")
    parser.add_argument("--epochs-finetune", type=int, default=10, help="Fine-tuning epochs on top layers")
    parser.add_argument("--val-split", type=float, default=0.2)
    parser.add_argument("--seed", type=int, default=42)
    return parser.parse_args()


def load_datasets(data_dir: Path, batch_size: int, val_split: float, seed: int):
    train_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=val_split,
        subset="training",
        seed=seed,
        image_size=IMG_SIZE,
        batch_size=batch_size,
        label_mode="int",
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        data_dir,
        validation_split=val_split,
        subset="validation",
        seed=seed,
        image_size=IMG_SIZE,
        batch_size=batch_size,
        label_mode="int",
    )
    class_names = train_ds.class_names
    return train_ds, val_ds, class_names


def compute_balanced_weights(train_ds, num_classes: int):
    labels = np.concatenate([y.numpy() for _, y in train_ds], axis=0)
    classes = np.unique(labels)
    weights = compute_class_weight(class_weight="balanced", classes=classes, y=labels)
    weight_dict = {int(c): float(w) for c, w in zip(classes, weights)}
    for c in range(num_classes):
        weight_dict.setdefault(c, 1.0)
    return weight_dict


def build_model(num_classes: int):
    data_augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal_and_vertical"),
            tf.keras.layers.RandomRotation(0.15),
            tf.keras.layers.RandomZoom(0.15),
            tf.keras.layers.RandomContrast(0.15),
            tf.keras.layers.RandomBrightness(0.15),
        ],
        name="field_augmentation",
    )

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(*IMG_SIZE, 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = tf.keras.Input(shape=(*IMG_SIZE, 3))
    x = data_augmentation(inputs)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax")(x)

    model = tf.keras.Model(inputs, outputs, name="agricare_6crop_mobilenetv2")
    return model, base_model


def plot_curves(history_head, history_ft, out_path: Path):
    acc = history_head.history["accuracy"] + history_ft.history.get("accuracy", [])
    val_acc = history_head.history["val_accuracy"] + history_ft.history.get("val_accuracy", [])
    loss = history_head.history["loss"] + history_ft.history.get("loss", [])
    val_loss = history_head.history["val_loss"] + history_ft.history.get("val_loss", [])
    split_epoch = len(history_head.history["accuracy"])

    fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))
    axes[0].plot(acc, label="Train Accuracy")
    axes[0].plot(val_acc, label="Val Accuracy")
    axes[0].axvline(split_epoch - 1, color="gray", linestyle="--", label="Fine-tune Start")
    axes[0].set_title("Accuracy")
    axes[0].set_xlabel("Epoch")
    axes[0].legend()

    axes[1].plot(loss, label="Train Loss")
    axes[1].plot(val_loss, label="Val Loss")
    axes[1].axvline(split_epoch - 1, color="gray", linestyle="--", label="Fine-tune Start")
    axes[1].set_title("Loss")
    axes[1].set_xlabel("Epoch")
    axes[1].legend()

    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close(fig)


def plot_confusion_matrix(cm, class_names, out_path: Path):
    fig, ax = plt.subplots(figsize=(max(8, len(class_names) * 0.55), max(7, len(class_names) * 0.5)))
    im = ax.imshow(cm, cmap="Greens")
    ax.figure.colorbar(im, ax=ax)
    ax.set_xticks(np.arange(len(class_names)))
    ax.set_yticks(np.arange(len(class_names)))
    ax.set_xticklabels(class_names, rotation=45, ha="right", fontsize=8)
    ax.set_yticklabels(class_names, fontsize=8)
    ax.set_ylabel("True Class")
    ax.set_xlabel("Predicted Class")
    ax.set_title("AgriCare 6-Crop Validation Confusion Matrix")

    thresh = cm.max() / 2.0
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(
                j,
                i,
                str(cm[i, j]),
                ha="center",
                va="center",
                fontsize=7,
                color="white" if cm[i, j] > thresh else "black",
            )

    plt.tight_layout()
    plt.savefig(out_path, dpi=150)
    plt.close(fig)


def main():
    args = parse_args()
    data_dir = Path(args.data_dir)
    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    if not data_dir.exists():
        raise FileNotFoundError(
            f"Dataset folder not found: {data_dir}. See ml/README.md for dataset layout and download instructions."
        )

    train_ds, val_ds, class_names = load_datasets(data_dir, args.batch_size, args.val_split, args.seed)
    num_classes = len(class_names)
    print(f"Found {num_classes} classes: {class_names}")

    class_weights = compute_balanced_weights(train_ds, num_classes)

    train_ds = train_ds.shuffle(1000, seed=args.seed).prefetch(AUTOTUNE)
    val_ds = val_ds.prefetch(AUTOTUNE)

    model, base_model = build_model(num_classes)

    # Phase 1: Train classification head with frozen MobileNetV2 base
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_loss", patience=4, restore_best_weights=True),
        tf.keras.callbacks.ReduceLROnPlateau(monitor="val_loss", factor=0.3, patience=2),
    ]
    print("\n--- Phase 1: Training classification head ---")
    history_head = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.epochs_head,
        class_weight=class_weights,
        callbacks=callbacks,
    )

    # Phase 2: Fine-tune top 30 layers of MobileNetV2 at low LR
    base_model.trainable = True
    for layer in base_model.layers[:-30]:
        layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    print("\n--- Phase 2: Fine-tuning top MobileNetV2 layers ---")
    history_ft = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.epochs_finetune,
        class_weight=class_weights,
        callbacks=callbacks,
    )

    # Evaluate & generate reports
    y_true, y_pred = [], []
    for images, labels in val_ds:
        probs = model.predict(images, verbose=0)
        y_true.extend(labels.numpy())
        y_pred.extend(np.argmax(probs, axis=1))

    report = classification_report(y_true, y_pred, target_names=class_names, digits=4)
    cm = confusion_matrix(y_true, y_pred)
    print("\n=== Validation Classification Report ===\n")
    print(report)

    (out_dir / "classification_report.txt").write_text(report, encoding="utf-8")
    (out_dir / "class_names.json").write_text(json.dumps(class_names, indent=2), encoding="utf-8")
    plot_curves(history_head, history_ft, out_dir / "training_curves.png")
    plot_confusion_matrix(cm, class_names, out_dir / "confusion_matrix.png")

    # Save Keras model
    keras_path = out_dir / "agricare_6crop_mobilenetv2.keras"
    model.save(keras_path)
    print(f"Saved Keras model: {keras_path}")

    # Export quantized TFLite model for mobile/edge deployment
    converter = tf.lite.TFLiteConverter.from_keras_model(model)
    converter.optimizations = [tf.lite.Optimize.DEFAULT]
    tflite_bytes = converter.convert()
    tflite_path = out_dir / "agricare_6crop_mobilenetv2.tflite"
    tflite_path.write_bytes(tflite_bytes)
    print(f"Saved TFLite model: {tflite_path} ({len(tflite_bytes) / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()

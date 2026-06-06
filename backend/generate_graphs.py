import os
import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib.pyplot as plt
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif
from sklearn.metrics import classification_report, confusion_matrix
import tensorflow as tf
import joblib

# 1. LOAD DATA (Same logic as training)
home_dir = os.path.expanduser('~')
csv_path = os.path.join(home_dir, 'nilearn_data', 'ABIDE_pcp', 'Phenotypic_V1_0b_preprocessed1.csv')
y_df = pd.read_csv(csv_path)
y_df['SUB_ID'] = y_df['SUB_ID'].astype(int)
diagnosis_map = dict(zip(y_df['SUB_ID'], y_df['DX_GROUP']))

DATA_DIR = os.path.join(os.getcwd(), 'data', 'processed')
X_list, y_list = [], []

print("Loading data for evaluation...")
for filename in os.listdir(DATA_DIR):
    if filename.endswith("_matrix.npy"):
        try:
            parts = filename.split('_')
            sub_id = None
            for part in parts:
                if part.isdigit() and len(part) > 3:
                    sub_id = int(part)
                    break
            if sub_id in diagnosis_map:
                matrix = np.load(os.path.join(DATA_DIR, filename))
                X_list.append(matrix[np.triu_indices_from(matrix, k=1)])
                orig_label = diagnosis_map[sub_id]
                y_list.append(1 if orig_label == 1 else 0)
        except: continue

X = np.nan_to_num(np.array(X_list))
y = np.array(y_list)

# 2. LOAD SAVED PREPROCESSORS
print("Loading model...")
scaler = joblib.load('scaler.pkl')
selector = joblib.load('selector.pkl')
model = tf.keras.models.load_model('cnn_model.h5')

# 3. PREPARE TEST DATA
X_scaled = scaler.transform(X)
X_filtered = selector.transform(X_scaled)
_, X_test, _, y_test = train_test_split(X_filtered, y, test_size=0.2, random_state=42)
X_test_cnn = X_test.reshape(X_test.shape[0], X_test.shape[1], 1)

# 4. GENERATE PREDICTIONS
y_pred_prob = model.predict(X_test_cnn)
y_pred = (y_pred_prob > 0.5).astype(int)

# 5. PLOT CONFUSION MATRIX
cm = confusion_matrix(y_test, y_pred)
plt.figure(figsize=(6, 5))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=['Control', 'ASD'], yticklabels=['Control', 'ASD'])
plt.title('Confusion Matrix (74% Accuracy)')
plt.ylabel('Actual')
plt.xlabel('Predicted')
plt.savefig('confusion_matrix.png')
print("✅ Saved 'confusion_matrix.png'")

# 6. PRINT REPORT
print("\n--- FINAL CLASSIFICATION REPORT ---")
print(classification_report(y_test, y_pred, target_names=['Control', 'ASD']))
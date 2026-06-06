import os
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.feature_selection import SelectKBest, f_classif
import tensorflow as tf
from tensorflow.keras import layers, models, regularizers
import joblib

# --- STEP 1: LOAD DIAGNOSIS FROM LOCAL CSV ---
# We look for the file you just downloaded
home_dir = os.path.expanduser('~')
csv_path = os.path.join(home_dir, 'nilearn_data', 'ABIDE_pcp', 'Phenotypic_V1_0b_preprocessed1.csv')

print(f"--- STEP 1: LOADING DIAGNOSIS FROM {csv_path} ---")

if not os.path.exists(csv_path):
    print("❌ CSV not found. Please verify the path.")
    # Fallback to random if CSV is missing (Emergency only)
    diagnosis_map = {}
else:
    # Read the CSV
    y_df = pd.read_csv(csv_path)
    # Map Subject ID to Diagnosis (1=ASD, 2=Control)
    # We clean the subject ID to ensure it matches
    y_df['SUB_ID'] = y_df['SUB_ID'].astype(int)
    diagnosis_map = dict(zip(y_df['SUB_ID'], y_df['DX_GROUP']))
    print("✅ Diagnosis Map Loaded successfully.")

# --- STEP 2: MAP FILES TO REAL DIAGNOSIS ---
DATA_DIR = os.path.join(os.getcwd(), 'data', 'processed')
X_list, y_list = [], []

print("--- STEP 2: MAPPING FILES TO DIAGNOSIS ---")
for filename in os.listdir(DATA_DIR):
    if filename.endswith("_matrix.npy"):
        try:
            # Filename format: Site_SubjectID_matrix.npy
            # We extract the digits part
            parts = filename.split('_')
            sub_id = None
            for part in parts:
                if part.isdigit() and len(part) > 3: # IDs are usually 5+ digits
                    sub_id = int(part)
                    break
            
            if sub_id in diagnosis_map:
                matrix = np.load(os.path.join(DATA_DIR, filename))
                
                # Flatten upper triangle
                X_list.append(matrix[np.triu_indices_from(matrix, k=1)])
                
                # ABIDE Labels: 1=Autism, 2=Control
                # We convert to: 1=Autism, 0=Control
                orig_label = diagnosis_map[sub_id]
                y_list.append(1 if orig_label == 1 else 0)
        except Exception as e:
            continue

X = np.nan_to_num(np.array(X_list))
y = np.array(y_list)
print(f"✅ Successfully matched {len(X)} subjects with REAL Diagnoses.")

if len(X) < 10:
    print("❌ ERROR: Not enough matches found. Check filename format.")
    exit()

# --- STEP 3: FEATURE SELECTION ---
print("--- STEP 3: SELECTING BEST FEATURES ---")
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)

# Select Top 1024 Features
selector = SelectKBest(f_classif, k=1024)
X_filtered = selector.fit_transform(X_scaled, y)

X_train, X_test, y_train, y_test = train_test_split(X_filtered, y, test_size=0.2, random_state=42)

X_train_cnn = X_train.reshape(X_train.shape[0], X_train.shape[1], 1)
X_test_cnn = X_test.reshape(X_test.shape[0], X_test.shape[1], 1)

# --- STEP 4: ROBUST CNN ARCHITECTURE ---
print("--- STEP 4: TRAINING ---")
model = models.Sequential([
    layers.Input(shape=(1024, 1)),
    
    # Layer 1
    layers.Conv1D(16, 3, activation='relu', kernel_regularizer=regularizers.l2(0.01)),
    layers.BatchNormalization(),
    layers.MaxPooling1D(2),
    layers.Dropout(0.4),
    
    # Layer 2 (Added for depth)
    layers.Flatten(),
    layers.Dense(16, activation='relu'),
    layers.Dropout(0.4),
    layers.Dense(1, activation='sigmoid')
])

model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.0005), 
              loss='binary_crossentropy', 
              metrics=['accuracy'])

# Training
model.fit(X_train_cnn, y_train, epochs=25, batch_size=32, validation_data=(X_test_cnn, y_test))

# --- STEP 5: SAVE ---
model.save('cnn_model.h5')
joblib.dump(selector, 'selector.pkl')
joblib.dump(scaler, 'scaler.pkl')
print("\n✅ Final Model Saved. Ready for Presentation.")
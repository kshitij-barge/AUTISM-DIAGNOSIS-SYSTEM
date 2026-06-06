import os
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
import tensorflow as tf
from tensorflow.keras import layers, models, regularizers
from tensorflow.keras.callbacks import EarlyStopping
import spektral
from spektral.layers import GCNConv, GlobalAvgPool
import joblib

# --- STEP 1: LOAD DIAGNOSIS & SELECTOR ---
home_dir = os.path.expanduser('~')
csv_path = os.path.join(home_dir, 'nilearn_data', 'ABIDE_pcp', 'Phenotypic_V1_0b_preprocessed1.csv')

print("--- STEP 1: INITIALIZING OPTIMIZED GNN PIPELINE ---")
y_df = pd.read_csv(csv_path)
y_df['SUB_ID'] = y_df['SUB_ID'].astype(int)
diagnosis_map = dict(zip(y_df['SUB_ID'], y_df['DX_GROUP']))

# Load the noise-filter (The magic ingredient)
selector = joblib.load('selector.pkl')

# --- STEP 2: CREATE THE 111x111 "BIOMARKER MASK" ---
# We convert the 1D selector mask back into a 2D Brain Matrix
mask_1d = selector.get_support() # True/False for the 1024 features
mask_2d = np.zeros((111, 111))
row_idx, col_idx = np.triu_indices(111, k=1)
mask_2d[row_idx, col_idx] = mask_1d

# Make it symmetric (A->B is the same as B->A)
mask_2d = mask_2d + mask_2d.T
# Nodes must always connect to themselves in a GNN
np.fill_diagonal(mask_2d, 1.0) 

print(f"✅ Biomarker Mask Generated. Filtering out {6105 - 1024} noisy edges per patient.")

# --- STEP 3: BUILD PRUNED GRAPH DATASET ---
DATA_DIR = os.path.join(os.getcwd(), 'data', 'processed')
X_list, A_list, y_list = [], [], []

print("--- STEP 3: CONVERTING & PRUNING MATRICES ---")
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
                if matrix.shape != (111, 111): continue
                
                # --- APPLY THE MASK (Remove Noise) ---
                pruned_matrix = matrix * mask_2d 
                
                # 1. Node Features (X)
                X_matrix = np.nan_to_num(pruned_matrix)
                
                # 2. Adjacency Matrix (A)
                A_matrix = np.abs(pruned_matrix)
                np.fill_diagonal(A_matrix, 1.0) # Self-loops
                
                # 3. GCN Normalization
                rowsum = np.array(A_matrix.sum(1))
                r_inv_sqrt = np.power(rowsum, -0.5).flatten()
                r_inv_sqrt[np.isinf(r_inv_sqrt)] = 0.0
                d_mat_inv_sqrt = np.diag(r_inv_sqrt)
                A_normalized = A_matrix.dot(d_mat_inv_sqrt).transpose().dot(d_mat_inv_sqrt)

                X_list.append(X_matrix)
                A_list.append(A_normalized)
                
                orig_label = diagnosis_map[sub_id]
                y_list.append(1 if orig_label == 1 else 0)
                
        except Exception as e:
            continue

X = np.array(X_list)
A = np.array(A_list)
y = np.array(y_list)

# --- STEP 4: TRAIN-TEST SPLIT ---
X_train, X_test, A_train, A_test, y_train, y_test = train_test_split(
    X, A, y, test_size=0.2, random_state=42
)

# --- STEP 5: OPTIMIZED GNN ARCHITECTURE ---
print("--- STEP 4: COMPILING PRUNED GNN ---")

X_in = layers.Input(shape=(111, 111), name="Node_Features")
A_in = layers.Input(shape=(111, 111), name="Adjacency_Matrix")

# Layer 1
gc_1 = GCNConv(64, activation='relu', kernel_regularizer=regularizers.l2(0.005))([X_in, A_in])
gc_1 = layers.BatchNormalization()(gc_1)
gc_1 = layers.Dropout(0.4)(gc_1)

# Layer 2
gc_2 = GCNConv(32, activation='relu', kernel_regularizer=regularizers.l2(0.005))([gc_1, A_in])
gc_2 = layers.BatchNormalization()(gc_2)
gc_2 = layers.Dropout(0.4)(gc_2)

# Global Pooling
pool = GlobalAvgPool()(gc_2)

# Dense Classification
dense = layers.Dense(32, activation='relu')(pool)
dense = layers.Dropout(0.3)(dense)
output = layers.Dense(1, activation='sigmoid')(dense)

gnn_model = models.Model(inputs=[X_in, A_in], outputs=output)

# Lower learning rate to find the global minimum carefully
gnn_model.compile(optimizer=tf.keras.optimizers.Adam(learning_rate=0.0005), 
                  loss='binary_crossentropy', 
                  metrics=['accuracy'])

# Early stopping to prevent overfitting
early_stop = EarlyStopping(monitor='val_accuracy', patience=15, restore_best_weights=True)

# --- STEP 6: TRAINING ---
print("--- STEP 5: TRAINING WITH NOISE SUPPRESSION ---")
history = gnn_model.fit(
    [X_train, A_train], y_train, 
    epochs=50, # Increased epochs because we have Early Stopping
    batch_size=32, 
    validation_data=([X_test, A_test], y_test),
    callbacks=[early_stop]
)

print(f"\n✅ Peak Validation Accuracy: {max(history.history['val_accuracy']) * 100:.2f}%")
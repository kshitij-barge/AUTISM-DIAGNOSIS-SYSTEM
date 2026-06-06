import os
import numpy as np
import pandas as pd

# --- PATHS ---
# We search recursively because the .1D files are inside 'rois_ho' folders
BASE_DATA_DIR = os.path.join(os.getcwd(), 'data', 'ABIDE_pcp')
OUTPUT_DIR = os.path.join(os.getcwd(), 'data', 'processed')

if not os.path.exists(OUTPUT_DIR):
    os.makedirs(OUTPUT_DIR)

print(f"--- PREPROCESSOR STARTED ---")
print(f"Scanning recursively in: {BASE_DATA_DIR}")

# 1. FIND ALL .1D FILES
files = []
for root, dirs, filenames in os.walk(BASE_DATA_DIR):
    for f in filenames:
        if f.endswith('.1D'):
            files.append(os.path.join(root, f))

print(f"Found {len(files)} raw scans.")

count = 0
skipped = 0
errors = 0

for file_path in files:
    try:
        filename = os.path.basename(file_path)
        
        # --- FIXED ID EXTRACTION ---
        # We look for the part of the filename that is the Subject ID (Digits)
        # Ex: "UCLA_1_0051267_rois_ho.1D" -> "0051267"
        parts = filename.split('_')
        subject_id = None
        
        # Find the part that is a number (Subject ID)
        for part in parts:
            if part.isdigit() and len(part) > 3: # IDs are usually 5-7 digits
                subject_id = part
                break
        
        # Backup if no ID found (Use full prefix)
        if subject_id is None:
            subject_id = filename.replace('.1D', '')

        save_path = os.path.join(OUTPUT_DIR, f"{subject_id}_matrix.npy")
        
        # --- SMART CHECK ---
        if os.path.exists(save_path):
            skipped += 1
            continue 
        # -------------------

        # Read File
        df = pd.read_csv(file_path, sep='\t')
        
        # Calculate Pearson Correlation
        matrix = df.corr(method='pearson').values
        
        np.save(save_path, matrix)
        count += 1
        
        if count % 10 == 0:
            print(f"Processed {count} new files...", end='\r')
        
    except Exception as e:
        # print(f"Error reading {filename}: {e}")
        errors += 1

print(f"\n\n--- STATUS REPORT ---")
print(f"✅ Processed New: {count}")
print(f"⏭️ Skipped Existing: {skipped}")
print(f"📊 Total Data Ready: {count + skipped}")
print("----------------------------\n")
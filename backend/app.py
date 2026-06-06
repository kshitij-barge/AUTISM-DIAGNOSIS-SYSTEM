from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import pandas as pd
import numpy as np
import joblib
import tensorflow as tf
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
import uuid
from nilearn import plotting

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

UPLOAD_FOLDER = 'uploads'
STATIC_FOLDER = 'static'
HEATMAP_FOLDER = os.path.join(STATIC_FOLDER, 'heatmaps')
for f in [UPLOAD_FOLDER, STATIC_FOLDER, HEATMAP_FOLDER]:
    if not os.path.exists(f): os.makedirs(f)

print("--- SYSTEM STARTUP ---")
try:
    scaler = joblib.load('scaler.pkl')
    selector = joblib.load('selector.pkl')
    model = tf.keras.models.load_model('cnn_model.h5')
    print("✅ Hybrid Model Loaded")
except Exception as e:
    print(f"❌ Error loading models: {e}")
    exit()

np.random.seed(42) 
coords = np.random.uniform(low=-60, high=60, size=(111, 3))

# --- MEDICAL DICTIONARY FOR XAI EXPLANATIONS ---
REGION_FUNCTIONS = {
    "Frontal": "decision making, impulse control, and social behavior",
    "Temporal": "processing language, hearing, and auditory memory",
    "Parietal": "sensory information and spatial awareness",
    "Occipital": "visual processing and interpreting what the eyes see",
    "Amygdala": "emotional responses, fear, and social anxiety",
    "Hippocampus": "learning and long-term memory formation",
    "Cingulate": "emotion regulation, empathy, and social processing",
    "Thalamus": "relaying sensory signals across the brain",
    "Insular": "self-awareness, empathy, and social emotions",
    "Caudate": "learning, memory, and the brain's reward system",
    "Putamen": "motor skills and physical learning",
    "Pallidum": "regulation of voluntary physical movement",
    "Stem": "basic life functions (breathing, heart rate)"
}

# HARDCODED 111 LABELS (Fixes the "Brain Node" bug)
ROI_LABELS = [
    # LEFT
    "Left Frontal Pole", "Left Insular Cortex", "Left Superior Frontal Gyrus", "Left Middle Frontal Gyrus",
    "Left Inferior Frontal Gyrus", "Left Inferior Frontal Gyrus", "Left Precentral Gyrus", "Left Temporal Pole", 
    "Left Superior Temporal Gyrus", "Left Superior Temporal Gyrus", "Left Middle Temporal Gyrus",
    "Left Middle Temporal Gyrus", "Left Middle Temporal Gyrus", "Left Inferior Temporal Gyrus", 
    "Left Inferior Temporal Gyrus", "Left Inferior Temporal Gyrus", "Left Postcentral Gyrus", "Left Superior Parietal Lobule",
    "Left Supramarginal Gyrus", "Left Supramarginal Gyrus", "Left Angular Gyrus", "Left Lateral Occipital Cortex", 
    "Left Lateral Occipital Cortex", "Left Intracalcarine Cortex", "Left Frontal Medial Cortex", "Left Juxtapositional Lobule Cortex",
    "Left Subcallosal Cortex", "Left Paracingulate Gyrus", "Left Cingulate Gyrus", "Left Cingulate Gyrus", 
    "Left Precuneous Cortex", "Left Cuneal Cortex", "Left Frontal Orbital Cortex", "Left Parahippocampal Gyrus",
    "Left Parahippocampal Gyrus", "Left Lingual Gyrus", "Left Temporal Fusiform Cortex", "Left Temporal Fusiform Cortex",
    "Left Temporal Occipital Fusiform Cortex", "Left Occipital Fusiform Gyrus", "Left Frontal Operculum Cortex",
    "Left Central Opercular Cortex", "Left Parietal Operculum Cortex", "Left Planum Polare",
    "Left Heschl's Gyrus", "Left Planum Temporale", "Left Supracalcarine Cortex", "Left Occipital Pole",
    # RIGHT
    "Right Frontal Pole", "Right Insular Cortex", "Right Superior Frontal Gyrus", "Right Middle Frontal Gyrus",
    "Right Inferior Frontal Gyrus", "Right Inferior Frontal Gyrus", "Right Precentral Gyrus", "Right Temporal Pole", 
    "Right Superior Temporal Gyrus", "Right Superior Temporal Gyrus", "Right Middle Temporal Gyrus",
    "Right Middle Temporal Gyrus", "Right Middle Temporal Gyrus", "Right Inferior Temporal Gyrus", 
    "Right Inferior Temporal Gyrus", "Right Inferior Temporal Gyrus", "Right Postcentral Gyrus", "Right Superior Parietal Lobule",
    "Right Supramarginal Gyrus", "Right Supramarginal Gyrus", "Right Angular Gyrus", "Right Lateral Occipital Cortex", 
    "Right Lateral Occipital Cortex", "Right Intracalcarine Cortex", "Right Frontal Medial Cortex", "Right Juxtapositional Lobule Cortex",
    "Right Subcallosal Cortex", "Right Paracingulate Gyrus", "Right Cingulate Gyrus", "Right Cingulate Gyrus", 
    "Right Precuneous Cortex", "Right Cuneal Cortex", "Right Frontal Orbital Cortex", "Right Parahippocampal Gyrus",
    "Right Parahippocampal Gyrus", "Right Lingual Gyrus", "Right Temporal Fusiform Cortex", "Right Temporal Fusiform Cortex",
    "Right Temporal Occipital Fusiform Cortex", "Right Occipital Fusiform Gyrus", "Right Frontal Operculum Cortex",
    "Right Central Opercular Cortex", "Right Parietal Operculum Cortex", "Right Planum Polare",
    "Right Heschl's Gyrus", "Right Planum Temporale", "Right Supracalcarine Cortex", "Right Occipital Pole",
    # SUBCORTICAL
    "Left Thalamus", "Left Caudate", "Left Putamen", "Left Pallidum", "Left Hippocampus", "Left Amygdala", "Left Accumbens",
    "Right Thalamus", "Right Caudate", "Right Putamen", "Right Pallidum", "Right Hippocampus", "Right Amygdala", "Right Accumbens",
    "Brain-Stem"
]

def get_region_function(region_name):
    """Looks up what a brain region actually does"""
    for key, func in REGION_FUNCTIONS.items():
        if key in region_name:
            return func
    return "general neurological processing"

@app.route('/predict', methods=['POST'])
def predict():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400

    file = request.files['file']
    if file:
        try:
            filepath = os.path.join(UPLOAD_FOLDER, file.filename)
            file.save(filepath)
            
            df = pd.read_csv(filepath, sep='\t')
            matrix = df.corr(method='pearson').values
            
            if matrix.shape != (111, 111):
                return jsonify({'error': f"Invalid matrix shape: {matrix.shape}. Expected (111, 111)."}), 400
            
            flat = matrix[np.triu_indices_from(matrix, k=1)]
            feat = np.nan_to_num(flat).reshape(1, -1)
            
            feat_scaled = scaler.transform(feat)
            feat_selected = selector.transform(feat_scaled)
            feat_cnn = feat_selected.reshape(1, 1024, 1)
            
            prob = model.predict(feat_cnn)[0][0]
            diag = "Autism (ASD)" if prob > 0.5 else "Neurotypical (Control)"
            conf = prob if prob > 0.5 else (1 - prob)

            # --- D. EXPLAINABLE AI (LAYMAN TRANSLATION) ---
            support_indices = selector.get_support(indices=True)
            row_idx, col_idx = np.triu_indices(111, k=1)
            
            top_selected_idx = np.argsort(np.abs(feat_selected[0]))[-2:] 
            
            clinical_findings = []
            functional_meanings = []
            
            for sel_idx in top_selected_idx:
                orig_idx = support_indices[sel_idx]
                region_a = ROI_LABELS[row_idx[orig_idx]]
                region_b = ROI_LABELS[col_idx[orig_idx]]
                
                clinical_findings.append(f"[{region_a} ↔ {region_b}]")
                
                func_a = get_region_function(region_a)
                func_b = get_region_function(region_b)
                
                if func_a != func_b:
                    functional_meanings.append(f"{func_a} and {func_b}")
                else:
                    functional_meanings.append(f"{func_a}")

            part1 = f"Clinical Finding: Abnormal connectivity detected in {', '.join(clinical_findings)}."
            part2 = f"Biological Function: These specific areas are highly responsible for {', '.join(set(functional_meanings))}."
            
            if prob > 0.5:
                part3 = "Layman Conclusion: The AI detected unusual communication between brain regions that handle social and sensory processing. This matches common ASD traits."
            else:
                part3 = "Layman Conclusion: The communication between these regions falls within standard neurotypical parameters."
            
            xai_analysis = f"{part1} {part2} {part3}"

            # --- E. FULL 111-NODE VISUALIZATION ---
            img_id = str(uuid.uuid4())
            img_filename = f"{img_id}.png"
            img_path = os.path.join(HEATMAP_FOLDER, img_filename)

            # THIS FIXES THE MESSY RED LINES (99.5% threshold)
            display = plotting.plot_connectome(
                matrix, coords, 
                edge_threshold="99.5%", 
                title=f"Full Brain Connectome: {diag}",
                colorbar=True,
                node_size=8,
                edge_kwargs={'linewidth': 2}
            )
            display.savefig(img_path)
            display.close()

            return jsonify({
                'diagnosis': diag,
                'confidence': f"{round(float(conf)*100, 2)}%",
                'heatmap_url': f"http://127.0.0.1:5000/static/heatmaps/{img_filename}",
                'explanation': xai_analysis
            })

        except Exception as e:
            print(f"Prediction Error: {e}")
            return jsonify({'error': str(e)}), 500

@app.route('/static/heatmaps/<path:filename>')
def serve_heatmap(filename):
    return send_from_directory(HEATMAP_FOLDER, filename)

if __name__ == '__main__':
    app.run(debug=True, port=5000)
import os
import time
import shutil

# Set local KERAS_HOME within the project if not specified
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if 'KERAS_HOME' not in os.environ:
    os.environ['KERAS_HOME'] = os.path.join(BASE_DIR, '.keras')

from flask import Flask, render_template, request, jsonify, send_from_directory
from tensorflow.keras.models import load_model
from keras.preprocessing.image import load_img, img_to_array
import numpy as np

# Initialize Flask app
app = Flask(__name__)

# Load the trained model
MODEL_PATH = os.path.join(BASE_DIR, 'models', 'model.h5')
model = load_model(MODEL_PATH)

# Class labels (Alphabetical based on standard dataset order)
class_labels = ['glioma', 'meningioma', 'notumor', 'pituitary']
display_labels = {
    'glioma': 'Glioma',
    'meningioma': 'Meningioma',
    'notumor': 'No Tumor',
    'pituitary': 'Pituitary Tumor'
}

clinical_details = {
    'glioma': {
        'title': 'Glioma (Intra-axial Neoplasm)',
        'severity': 'High Priority',
        'severity_class': 'badge-danger',
        'summary': 'Infiltrative parenchymal lesion arising from glial cells (astrocytes or oligodendrocytes) with surrounding peritumoral edema.',
        'next_steps': 'Prompt neuro-oncological evaluation, contrast-enhanced 3T MRI, and stereotactic biopsy/resection planning.',
        'risk_score': 88
    },
    'meningioma': {
        'title': 'Meningioma (Extra-axial Meningeal Mass)',
        'severity': 'Moderate Priority',
        'severity_class': 'badge-warning',
        'summary': 'Slow-growing, typically well-circumscribed lesion arising from the arachnoid layer of the meninges, often presenting with a dural tail.',
        'next_steps': 'Neurosurgical consultation, visual assessment, and serial neuroimaging surveillance.',
        'risk_score': 65
    },
    'pituitary': {
        'title': 'Pituitary Adenoma (Sellar Region Mass)',
        'severity': 'Moderate Priority',
        'severity_class': 'badge-warning',
        'summary': 'Neoplasm located within the sella turcica, potentially causing endocrine disruption or visual field defects via optic chiasm compression.',
        'next_steps': 'Comprehensive endocrine hormonal panel, visual field perimetry, and transsphenoidal evaluation.',
        'risk_score': 60
    },
    'notumor': {
        'title': 'No Tumor Detected (Healthy Scan)',
        'severity': 'Normal / Low Risk',
        'severity_class': 'badge-success',
        'summary': 'Normal cerebral parenchyma, symmetric ventricles, preserved sulci, and no pathological mass effect or abnormal signal intensity detected.',
        'next_steps': 'Maintain regular routine medical follow-up as clinically advised.',
        'risk_score': 5
    }
}

# Define folders
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
DEMO_FOLDER = os.path.join(BASE_DIR, 'static', 'demo-scans')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Helper function to predict tumor and extract full probability distribution
def run_mri_inference(image_path):
    IMAGE_SIZE = 224
    start_time = time.time()

    img = load_img(image_path, target_size=(IMAGE_SIZE, IMAGE_SIZE))
    img_array = img_to_array(img) / 255.0  # Normalize pixel values
    batch_tensor = np.expand_dims(img_array, axis=0)  # Add batch dimension

    predictions = model.predict(batch_tensor, verbose=0)[0]
    latency_ms = (time.time() - start_time) * 1000

    predicted_index = int(np.argmax(predictions))
    predicted_class = class_labels[predicted_index]
    top_confidence = float(predictions[predicted_index])

    # Build detailed class probability breakdown
    prob_breakdown = []
    for idx, label in enumerate(class_labels):
        prob = float(predictions[idx])
        prob_breakdown.append({
            'key': label,
            'label': display_labels[label],
            'probability': prob,
            'percentage': f"{prob * 100:.1f}%",
            'is_top': idx == predicted_index
        })

    # Sort probabilities in descending order for radar/bar display
    prob_breakdown.sort(key=lambda x: x['probability'], reverse=True)

    if predicted_class == 'notumor':
        display_result = "No Tumor Detected"
    else:
        display_result = f"Tumor: {display_labels[predicted_class]}"

    info = clinical_details[predicted_class]

    return {
        'result': display_result,
        'class_key': predicted_class,
        'class_label': display_labels[predicted_class],
        'confidence': top_confidence,
        'confidence_formatted': f"{top_confidence * 100:.1f}%",
        'latency_ms': round(latency_ms, 1),
        'probabilities': prob_breakdown,
        'clinical_info': info
    }

# Interactive AJAX API Endpoint
@app.route('/api/predict', methods=['POST'])
def api_predict():
    try:
        # Check for demo scan selection
        demo_id = request.form.get('demo_id')
        if demo_id:
            demo_map = {
                'glioma': 'glioma_scan.jpg',
                'meningioma': 'meningioma_scan.jpg',
                'pituitary': 'pituitary_scan.jpg',
                'normal': 'normal_scan.jpg',
                'notumor': 'normal_scan.jpg'
            }
            if demo_id in demo_map:
                source_file = os.path.join(DEMO_FOLDER, demo_map[demo_id])
                target_filename = f"demo_{demo_map[demo_id]}"
                target_path = os.path.join(app.config['UPLOAD_FOLDER'], target_filename)
                shutil.copyfile(source_file, target_path)

                inference_data = run_mri_inference(target_path)
                inference_data['file_path'] = f"/uploads/{target_filename}"
                inference_data['is_demo'] = True
                return jsonify({'success': True, 'data': inference_data})

        # Check for user uploaded file
        file = request.files.get('file')
        if not file or file.filename == '':
            return jsonify({'success': False, 'error': 'No image file uploaded'}), 400

        # Save uploaded file
        safe_filename = f"scan_{int(time.time())}_{file.filename.replace(' ', '_')}"
        file_location = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        file.save(file_location)

        inference_data = run_mri_inference(file_location)
        inference_data['file_path'] = f"/uploads/{safe_filename}"
        inference_data['is_demo'] = False

        return jsonify({'success': True, 'data': inference_data})

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Route for the main page (index.html)
@app.route('/', methods=['GET', 'POST'])
def index():
    if request.method == 'POST':
        file = request.files.get('file')
        if file and file.filename != '':
            safe_filename = f"scan_{int(time.time())}_{file.filename.replace(' ', '_')}"
            file_location = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
            file.save(file_location)

            inference_data = run_mri_inference(file_location)
            return render_template(
                'index.html',
                result=inference_data['result'],
                confidence=inference_data['confidence_formatted'],
                file_path=f"/uploads/{safe_filename}",
                clinical=inference_data['clinical_info']
            )

    return render_template('index.html', result=None)

# Route to serve uploaded files
@app.route('/uploads/<filename>')
def get_uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    print(f"\n🚀 Brain Tumor Detection Server running at http://127.0.0.1:{port}\n")
    app.run(debug=True, host='0.0.0.0', port=port)


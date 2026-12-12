<img src=".github/project-cover.svg" width="100%" alt="MRI Classifier · Classify sample scans with a four-label Keras model.">

[Inference](main.py) · [Training](train.py) · [Evaluation](evaluate_model.py)

# Brain tumor classification · MRI research demo

A Flask app that runs a Keras image classifier on sample MRI scans. The four output labels are glioma, meningioma, pituitary and no tumor.

**Educational use only.** The predictions have no established clinical validity. Use the supplied examples and keep patient data out of the app.

## Try a sample

From the repository root, in a clean Python environment, run

```sh
pip install -r requirements.txt
flask --app main run --host 127.0.0.1
```

Open [localhost](http://127.0.0.1:5000) and select [sample_test_scan.jpg](sample_test_scan.jpg) or a file from [the demo set](static/demo-scans/). The model is included at `models/model.h5`.

## Reproducing the experiment

- [Inference](main.py) loads the model and handles uploads.
- [Training](train.py) and [evaluation](evaluate_model.py) are separate scripts. Check their data paths before running them.
- The [MRI dataset](https://www.kaggle.com/datasets/masoudnickparvar/brain-tumor-mri-dataset) is external. Record the exact split and class mapping when reporting results.

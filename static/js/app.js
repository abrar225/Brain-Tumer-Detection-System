/**
 * NeuroScan AI — Core Interactive Engine
 * Powered by Three.js, Canvas API, Web Audio API, and TensorFlow Backend
 */

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        audioEnabled: true,
        currentImage: null,
        currentImageUrl: null,
        isProcessing: false,
        lastInferenceData: null,
        filters: {
            brightness: 100,
            contrast: 100,
            invert: false,
            edge: false,
            heatmap: true,
            heatmapOpacity: 0.5
        },
        heatmapFoci: []
    };

    // DOM References
    const elements = {
        // Nav & Controls
        audioToggleBtn: document.getElementById('audio-toggle-btn'),
        audioIcon: document.getElementById('audio-icon'),
        knowledgeHubBtn: document.getElementById('knowledge-hub-btn'),
        
        // 3D Canvas
        brainCanvas: document.getElementById('brain-canvas'),
        reset3dBtn: document.getElementById('reset-3d-btn'),
        pulse3dBtn: document.getElementById('pulse-3d-btn'),
        
        // Demo Cards
        demoCards: document.querySelectorAll('.demo-card'),
        
        // Upload & Pipeline
        uploadForm: document.getElementById('ai-upload-form'),
        dropZone: document.getElementById('drop-zone'),
        fileInput: document.getElementById('file-input'),
        selectedFileBar: document.getElementById('selected-file-bar'),
        selectedFilename: document.getElementById('selected-filename'),
        clearFileBtn: document.getElementById('clear-file-btn'),
        analyzeSubmitBtn: document.getElementById('analyze-submit-btn'),
        diagnosticPipeline: document.getElementById('diagnostic-pipeline'),
        pipelineLoaderFill: document.getElementById('pipeline-loader-fill'),
        stage1: document.getElementById('stage-1'),
        stage2: document.getElementById('stage-2'),
        stage3: document.getElementById('stage-3'),
        
        // Results & Studio
        resultsPanel: document.getElementById('results-panel'),
        diagnosisTitle: document.getElementById('diagnosis-title'),
        severityBadge: document.getElementById('severity-badge'),
        canvasStage: document.getElementById('canvas-stage'),
        mriCanvas: document.getElementById('mri-canvas'),
        mriScanLaser: document.getElementById('mri-scan-laser'),
        magnifierLoupe: document.getElementById('magnifier-loupe'),
        loupeCanvas: document.getElementById('loupe-canvas'),
        
        // Filter Controls
        brightnessSlider: document.getElementById('brightness-slider'),
        brightnessVal: document.getElementById('brightness-val'),
        contrastSlider: document.getElementById('contrast-slider'),
        contrastVal: document.getElementById('contrast-val'),
        heatmapSlider: document.getElementById('heatmap-slider'),
        heatmapVal: document.getElementById('heatmap-val'),
        heatmapToggleBtn: document.getElementById('heatmap-toggle-btn'),
        invertToggleBtn: document.getElementById('invert-toggle-btn'),
        edgeToggleBtn: document.getElementById('edge-toggle-btn'),
        resetFiltersBtn: document.getElementById('reset-filters-btn'),
        
        // Analytics
        probList: document.getElementById('prob-list'),
        clinicalSummaryText: document.getElementById('clinical-summary-text'),
        clinicalNextSteps: document.getElementById('clinical-next-steps'),
        exportReportBtn: document.getElementById('export-report-btn'),
        newScanBtn: document.getElementById('new-scan-btn'),
        
        // Modal & Report
        reportModal: document.getElementById('report-modal'),
        modalCloseBtn: document.getElementById('modal-close-btn'),
        modalCancelBtn: document.getElementById('modal-cancel-btn'),
        modalPrintBtn: document.getElementById('modal-print-btn'),
        rptDate: document.getElementById('rpt-date'),
        rptToken: document.getElementById('rpt-token'),
        rptImg: document.getElementById('rpt-img'),
        rptResult: document.getElementById('rpt-result'),
        rptConfidence: document.getElementById('rpt-confidence'),
        rptSeverity: document.getElementById('rpt-severity'),
        rptSummary: document.getElementById('rpt-summary'),
        rptNext: document.getElementById('rpt-next'),
        rptTableBody: document.getElementById('rpt-table-body')
    };

    // ==========================================
    // 1. Web Audio API Sound Effects Synthesizer
    // ==========================================
    let audioCtx = null;
    function getAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) audioCtx = new AudioContext();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playSound(type) {
        if (!state.audioEnabled) return;
        try {
            const ctx = getAudioContext();
            if (!ctx) return;

            const now = ctx.currentTime;
            if (type === 'click') {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(800, now);
                osc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.05);
            } else if (type === 'scan') {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.linearRampToValueAtTime(450, now + 0.3);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.3);
            } else if (type === 'success') {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(523.25, now); // C5
                osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
                osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
                osc.frequency.setValueAtTime(1046.50, now + 0.24); // C6
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.45);
            }
        } catch (e) {
            // Audio context failed gracefully
        }
    }

    // Audio Toggle Handler
    elements.audioToggleBtn.addEventListener('click', () => {
        state.audioEnabled = !state.audioEnabled;
        if (state.audioEnabled) {
            elements.audioIcon.className = 'ph-bold ph-speaker-high';
            elements.audioToggleBtn.classList.add('nav-btn-primary');
            playSound('click');
        } else {
            elements.audioIcon.className = 'ph-bold ph-speaker-slash';
            elements.audioToggleBtn.classList.remove('nav-btn-primary');
        }
    });

    // Knowledge Hub Scroll
    elements.knowledgeHubBtn.addEventListener('click', () => {
        playSound('click');
        const kSec = document.getElementById('knowledge-section');
        if (kSec) kSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // ==========================================
    // 2. Three.js 3D Neural Brain Hologram
    // ==========================================
    let scene, camera, renderer, brainGroup, particles, axonLines;
    let targetRotationX = 0.2, targetRotationY = 0;
    let mouseX = 0, mouseY = 0;
    let isDragging = false, previousMousePosition = { x: 0, y: 0 };
    let pulseSpeed = 1.0;

    function init3DBrain() {
        if (!elements.brainCanvas || typeof THREE === 'undefined') return;

        const container = elements.brainCanvas.parentElement;
        const width = container.clientWidth || 400;
        const height = container.clientHeight || 380;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(0, 0, 18);

        renderer = new THREE.WebGLRenderer({
            canvas: elements.brainCanvas,
            alpha: true,
            antialias: true
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        brainGroup = new THREE.Group();
        scene.add(brainGroup);

        // Generate Brain Geometry Particles
        const particleCount = 1800;
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);

        const colorCyan = new THREE.Color(0x00f0ff);
        const colorPurple = new THREE.Color(0x8a2be2);
        const colorGreen = new THREE.Color(0x00e676);

        const nodes = [];

        for (let i = 0; i < particleCount; i++) {
            // Hemisphere separation parameter
            const isLeft = Math.random() > 0.5 ? -1 : 1;
            
            // Anatomical parametric ellipsoid distribution
            const u = Math.random() * Math.PI * 2;
            const v = (Math.random() - 0.5) * Math.PI;
            
            const rx = 4.2 + (Math.random() - 0.5) * 0.8;
            const ry = 3.6 + (Math.random() - 0.5) * 0.8;
            const rz = 4.8 + (Math.random() - 0.5) * 0.8;

            let x = rx * Math.cos(v) * Math.cos(u) + (isLeft * 0.8);
            let y = ry * Math.sin(v);
            let z = rz * Math.cos(v) * Math.sin(u);

            // Sulcal indentation in longitudinal fissure
            if (Math.abs(x) < 1.0) {
                y *= 0.85;
            }

            // Cerebellar protrusion in back-lower area
            if (z < -1.5 && y < -0.8) {
                y -= 0.6;
                x *= 0.85;
            }

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;

            nodes.push(new THREE.Vector3(x, y, z));

            // Blend colors
            const mixRatio = (y + 4) / 8;
            const c = colorCyan.clone().lerp(colorPurple, mixRatio);
            if (Math.random() < 0.08) c.lerp(colorGreen, 0.8);

            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
        }

        const particleGeo = new THREE.BufferGeometry();
        particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        const particleMat = new THREE.PointsMaterial({
            size: 0.16,
            vertexColors: true,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending
        });

        particles = new THREE.Points(particleGeo, particleMat);
        brainGroup.add(particles);

        // Synaptic Axon Connections
        const lineMat = new THREE.LineBasicMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.12,
            blending: THREE.AdditiveBlending
        });

        const linePositions = [];
        for (let i = 0; i < nodes.length; i += 4) {
            for (let j = i + 1; j < Math.min(i + 20, nodes.length); j++) {
                if (nodes[i].distanceTo(nodes[j]) < 1.4) {
                    linePositions.push(nodes[i].x, nodes[i].y, nodes[i].z);
                    linePositions.push(nodes[j].x, nodes[j].y, nodes[j].z);
                }
            }
        }

        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
        axonLines = new THREE.LineSegments(lineGeo, lineMat);
        brainGroup.add(axonLines);

        // Event Listeners for Interaction
        elements.brainCanvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            previousMousePosition = { x: e.clientX, y: e.clientY };
        });

        window.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const deltaX = e.clientX - previousMousePosition.x;
                const deltaY = e.clientY - previousMousePosition.y;
                brainGroup.rotation.y += deltaX * 0.008;
                brainGroup.rotation.x += deltaY * 0.008;
                previousMousePosition = { x: e.clientX, y: e.clientY };
            } else {
                const rect = elements.brainCanvas.getBoundingClientRect();
                mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
                mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            }
        });

        window.addEventListener('mouseup', () => { isDragging = false; });

        // Touch Interaction for Mobile
        elements.brainCanvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                isDragging = true;
                previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        }, { passive: true });

        elements.brainCanvas.addEventListener('touchmove', (e) => {
            if (isDragging && e.touches.length === 1) {
                const deltaX = e.touches[0].clientX - previousMousePosition.x;
                const deltaY = e.touches[0].clientY - previousMousePosition.y;
                brainGroup.rotation.y += deltaX * 0.01;
                brainGroup.rotation.x += deltaY * 0.01;
                previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }
        }, { passive: true });

        elements.brainCanvas.addEventListener('touchend', () => { isDragging = false; });

        // Reset & Pulse Buttons
        elements.reset3dBtn.addEventListener('click', () => {
            playSound('click');
            brainGroup.rotation.set(0.2, 0, 0);
        });

        elements.pulse3dBtn.addEventListener('click', () => {
            playSound('scan');
            triggerBrainPulse();
        });

        window.addEventListener('resize', onWindowResize);

        animate3DBrain();
    }

    function triggerBrainPulse() {
        pulseSpeed = 4.0;
        if (particles) {
            particles.material.size = 0.28;
            axonLines.material.opacity = 0.45;
        }
        setTimeout(() => {
            pulseSpeed = 1.0;
            if (particles) {
                particles.material.size = 0.16;
                axonLines.material.opacity = 0.12;
            }
        }, 1200);
    }

    function onWindowResize() {
        if (!elements.brainCanvas || !camera || !renderer) return;
        const container = elements.brainCanvas.parentElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    }

    let clock = new THREE.Clock();
    function animate3DBrain() {
        requestAnimationFrame(animate3DBrain);
        const elapsedTime = clock.getElapsedTime();

        if (!isDragging && brainGroup) {
            brainGroup.rotation.y += 0.003 * pulseSpeed;
            brainGroup.rotation.x += (mouseY * 0.15 - brainGroup.rotation.x) * 0.03;
        }

        if (particles) {
            particles.position.y = Math.sin(elapsedTime * 1.5) * 0.15;
        }

        renderer.render(scene, camera);
    }

    init3DBrain();

    // ==========================================
    // 3. Demo MRI Scans 1-Click Trigger
    // ==========================================
    elements.demoCards.forEach(card => {
        card.addEventListener('click', () => {
            const demoId = card.getAttribute('data-demo');
            if (!demoId || state.isProcessing) return;

            playSound('click');
            elements.demoCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');

            // Scroll down to Studio
            const studio = document.getElementById('mri-studio');
            if (studio) studio.scrollIntoView({ behavior: 'smooth', block: 'center' });

            executeDemoDiagnostic(demoId);
        });
    });

    function executeDemoDiagnostic(demoId) {
        setProcessing(true);
        triggerBrainPulse();
        playSound('scan');

        const formData = new FormData();
        formData.append('demo_id', demoId);

        // Run multi-stage progress visualizer
        runPipelineAnimation(() => {
            fetch('/api/predict', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(res => {
                setProcessing(false);
                if (res.success) {
                    renderDiagnosticResults(res.data);
                } else {
                    alert('Diagnostic Error: ' + (res.error || 'Unable to process scan.'));
                }
            })
            .catch(err => {
                setProcessing(false);
                alert('Connection Error: ' + err.message);
            });
        });
    }

    // ==========================================
    // 4. File Upload, Drag & Drop, and Clipboard Paste
    // ==========================================
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
        elements.dropZone.addEventListener(evt, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(evt => {
        elements.dropZone.addEventListener(evt, () => elements.dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(evt => {
        elements.dropZone.addEventListener(evt, () => elements.dropZone.classList.remove('dragover'), false);
    });

    elements.dropZone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            handleFileSelect(files[0]);
        }
    });

    elements.fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileSelect(e.target.files[0]);
        }
    });

    // Global Clipboard Paste (Cmd+V / Ctrl+V)
    window.addEventListener('paste', (e) => {
        const items = (e.clipboardData || e.originalEvent.clipboardData).items;
        for (let item of items) {
            if (item.type.indexOf('image') !== -1) {
                const blob = item.getAsFile();
                handleFileSelect(blob);
                playSound('click');
                break;
            }
        }
    });

    function handleFileSelect(file) {
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid MRI image format (JPG, PNG, TIFF).');
            return;
        }

        elements.selectedFilename.textContent = file.name || 'Pasted MRI Scan.jpg';
        elements.selectedFileBar.style.display = 'flex';
        elements.analyzeSubmitBtn.disabled = false;
        elements.demoCards.forEach(c => c.classList.remove('active'));

        const reader = new FileReader();
        reader.onload = (e) => {
            state.currentImageUrl = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    elements.clearFileBtn.addEventListener('click', () => {
        elements.fileInput.value = '';
        elements.selectedFileBar.style.display = 'none';
        elements.analyzeSubmitBtn.disabled = true;
        state.currentImageUrl = null;
        playSound('click');
    });

    elements.uploadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const file = elements.fileInput.files[0] || state.currentImage;
        if (!elements.fileInput.files[0] && !state.currentImageUrl) return;

        setProcessing(true);
        triggerBrainPulse();
        playSound('scan');

        const formData = new FormData();
        if (elements.fileInput.files[0]) {
            formData.append('file', elements.fileInput.files[0]);
        }

        runPipelineAnimation(() => {
            fetch('/api/predict', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(res => {
                setProcessing(false);
                if (res.success) {
                    renderDiagnosticResults(res.data);
                } else {
                    alert('Diagnostic Error: ' + (res.error || 'Server error occurred.'));
                }
            })
            .catch(err => {
                setProcessing(false);
                alert('Inference Request Failed: ' + err.message);
            });
        });
    });

    function runPipelineAnimation(callback) {
        elements.diagnosticPipeline.style.display = 'block';
        elements.pipelineLoaderFill.style.width = '0%';
        
        [elements.stage1, elements.stage2, elements.stage3].forEach(s => {
            s.className = 'stage-item';
        });

        elements.stage1.classList.add('active');
        elements.pipelineLoaderFill.style.width = '35%';

        setTimeout(() => {
            elements.stage1.classList.remove('active');
            elements.stage1.classList.add('done');
            elements.stage2.classList.add('active');
            elements.pipelineLoaderFill.style.width = '70%';

            setTimeout(() => {
                elements.stage2.classList.remove('active');
                elements.stage2.classList.add('done');
                elements.stage3.classList.add('active');
                elements.pipelineLoaderFill.style.width = '100%';

                setTimeout(() => {
                    elements.stage3.classList.remove('active');
                    elements.stage3.classList.add('done');
                    if (callback) callback();
                }, 300);
            }, 300);
        }, 300);
    }

    function setProcessing(isProc) {
        state.isProcessing = isProc;
        elements.analyzeSubmitBtn.disabled = isProc;
        if (isProc) {
            elements.analyzeSubmitBtn.innerHTML = `<div class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0;"></div><span>Analyzing Scan Tensor...</span>`;
            if (elements.mriScanLaser) elements.mriScanLaser.classList.add('scanning');
        } else {
            elements.analyzeSubmitBtn.innerHTML = `<i class="ph-bold ph-scan"></i><span>Execute Neural Diagnostic</span>`;
            if (elements.mriScanLaser) elements.mriScanLaser.classList.remove('scanning');
        }
    }

    // ==========================================
    // 5. Results Dashboard & Probability Rendering
    // ==========================================
    function renderDiagnosticResults(data) {
        state.lastInferenceData = data;
        playSound('success');

        elements.resultsPanel.style.display = 'block';
        elements.diagnosisTitle.textContent = data.result;

        // Severity Badge Styling
        elements.severityBadge.className = 'badge-status ' + data.clinical_info.severity_class;
        elements.severityBadge.textContent = data.clinical_info.severity;

        // Clinical Notes
        elements.clinicalSummaryText.textContent = data.clinical_info.summary;
        elements.clinicalNextSteps.textContent = data.clinical_info.next_steps;

        // Probability Distribution List
        elements.probList.innerHTML = '';
        data.probabilities.forEach(p => {
            const item = document.createElement('div');
            item.className = 'prob-item';
            
            const isTop = p.is_top;
            const barFillClass = isTop ? 'fill-primary' : 'fill-secondary';

            item.innerHTML = `
                <div class="prob-meta">
                    <div class="prob-name">
                        <span>${p.label}</span>
                        ${isTop ? `<span class="prob-badge-top">DETECTED (${p.percentage})</span>` : ''}
                    </div>
                    <span class="mono">${p.percentage}</span>
                </div>
                <div class="prob-bar-track">
                    <div class="prob-bar-fill ${barFillClass}" style="width: 0%"></div>
                </div>
            `;
            elements.probList.appendChild(item);

            // Trigger animated fill
            setTimeout(() => {
                const fill = item.querySelector('.prob-bar-fill');
                if (fill) fill.style.width = p.percentage;
            }, 100);
        });

        // Initialize Radiologist Studio Image Canvas
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            state.currentImage = img;
            calculateAttentionFoci(img, data.class_key);
            redrawStudioCanvas();
        };
        img.src = data.file_path;

        // Scroll into view
        elements.resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Determine Focal Regions for Grad-CAM Heatmap Simulation
    function calculateAttentionFoci(img, classKey) {
        const w = img.naturalWidth || 400;
        const h = img.naturalHeight || 400;

        if (classKey === 'notumor') {
            state.heatmapFoci = [];
            return;
        }

        if (classKey === 'glioma') {
            state.heatmapFoci = [
                { x: w * 0.38, y: h * 0.38, radius: w * 0.22, intensity: 0.95 },
                { x: w * 0.42, y: h * 0.44, radius: w * 0.15, intensity: 0.75 }
            ];
        } else if (classKey === 'meningioma') {
            state.heatmapFoci = [
                { x: w * 0.68, y: h * 0.32, radius: w * 0.18, intensity: 0.92 }
            ];
        } else if (classKey === 'pituitary') {
            state.heatmapFoci = [
                { x: w * 0.50, y: h * 0.65, radius: w * 0.16, intensity: 0.96 }
            ];
        } else {
            state.heatmapFoci = [
                { x: w * 0.5, y: h * 0.5, radius: w * 0.2, intensity: 0.8 }
            ];
        }
    }

    // ==========================================
    // 6. Interactive Radiologist Canvas & Filters
    // ==========================================
    function redrawStudioCanvas() {
        if (!state.currentImage || !elements.mriCanvas) return;

        const canvas = elements.mriCanvas;
        const ctx = canvas.getContext('2d');
        const img = state.currentImage;

        canvas.width = img.naturalWidth || 400;
        canvas.height = img.naturalHeight || 400;

        // 1. Draw Original MRI Base with Brightness & Contrast
        ctx.filter = `brightness(${state.filters.brightness}%) contrast(${state.filters.contrast}%)`;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';

        // 2. Grayscale Invert Filter
        if (state.filters.invert) {
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const d = imgData.data;
            for (let i = 0; i < d.length; i += 4) {
                d[i] = 255 - d[i];         // R
                d[i + 1] = 255 - d[i + 1]; // G
                d[i + 2] = 255 - d[i + 2]; // B
            }
            ctx.putImageData(imgData, 0, 0);
        }

        // 3. Edge Delineation Filter (Laplacian High-Pass)
        if (state.filters.edge) {
            applyEdgeDetection(ctx, canvas.width, canvas.height);
        }

        // 4. Grad-CAM AI Attention Heatmap Overlay
        if (state.filters.heatmap && state.heatmapFoci.length > 0) {
            drawHeatmapOverlay(ctx, canvas.width, canvas.height);
        }
    }

    function drawHeatmapOverlay(ctx, width, height) {
        ctx.save();
        ctx.globalAlpha = state.filters.heatmapOpacity;
        ctx.globalCompositeOperation = 'screen';

        state.heatmapFoci.forEach(f => {
            const rad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
            rad.addColorStop(0.0, 'rgba(255, 0, 80, 0.95)');   // Hot Red Core
            rad.addColorStop(0.35, 'rgba(255, 180, 0, 0.8)');  // Yellow Flare
            rad.addColorStop(0.70, 'rgba(0, 240, 255, 0.5)');  // Cyan Margin
            rad.addColorStop(1.0, 'rgba(0, 0, 255, 0.0)');     // Transparent Edge

            ctx.fillStyle = rad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }

    function applyEdgeDetection(ctx, w, h) {
        const src = ctx.getImageData(0, 0, w, h);
        const dst = ctx.createImageData(w, h);
        const s = src.data;
        const d = dst.data;

        // Fast 3x3 Sobel/Laplacian Kernel
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const idx = (y * w + x) * 4;
                
                const up = ((y - 1) * w + x) * 4;
                const down = ((y + 1) * w + x) * 4;
                const left = (y * w + (x - 1)) * 4;
                const right = (y * w + (x + 1)) * 4;

                const gx = (s[right] - s[left]);
                const gy = (s[down] - s[up]);
                const edgeVal = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 2.2);

                d[idx] = edgeVal;
                d[idx + 1] = edgeVal;
                d[idx + 2] = edgeVal;
                d[idx + 3] = 255;
            }
        }
        ctx.putImageData(dst, 0, 0);
    }

    // Inspection Toolbar Controls Handlers
    elements.brightnessSlider.addEventListener('input', (e) => {
        state.filters.brightness = parseInt(e.target.value, 10);
        elements.brightnessVal.textContent = state.filters.brightness + '%';
        redrawStudioCanvas();
    });

    elements.contrastSlider.addEventListener('input', (e) => {
        state.filters.contrast = parseInt(e.target.value, 10);
        elements.contrastVal.textContent = state.filters.contrast + '%';
        redrawStudioCanvas();
    });

    elements.heatmapSlider.addEventListener('input', (e) => {
        state.filters.heatmapOpacity = parseInt(e.target.value, 10) / 100;
        elements.heatmapVal.textContent = e.target.value + '%';
        redrawStudioCanvas();
    });

    elements.heatmapToggleBtn.addEventListener('click', () => {
        state.filters.heatmap = !state.filters.heatmap;
        elements.heatmapToggleBtn.classList.toggle('active', state.filters.heatmap);
        playSound('click');
        redrawStudioCanvas();
    });

    elements.invertToggleBtn.addEventListener('click', () => {
        state.filters.invert = !state.filters.invert;
        elements.invertToggleBtn.classList.toggle('active', state.filters.invert);
        playSound('click');
        redrawStudioCanvas();
    });

    elements.edgeToggleBtn.addEventListener('click', () => {
        state.filters.edge = !state.filters.edge;
        elements.edgeToggleBtn.classList.toggle('active', state.filters.edge);
        playSound('click');
        redrawStudioCanvas();
    });

    elements.resetFiltersBtn.addEventListener('click', () => {
        state.filters.brightness = 100;
        state.filters.contrast = 100;
        state.filters.invert = false;
        state.filters.edge = false;
        state.filters.heatmap = true;
        state.filters.heatmapOpacity = 0.5;

        elements.brightnessSlider.value = 100;
        elements.brightnessVal.textContent = '100%';
        elements.contrastSlider.value = 100;
        elements.contrastVal.textContent = '100%';
        elements.heatmapSlider.value = 50;
        elements.heatmapVal.textContent = '50%';

        elements.heatmapToggleBtn.classList.add('active');
        elements.invertToggleBtn.classList.remove('active');
        elements.edgeToggleBtn.classList.remove('active');

        playSound('click');
        redrawStudioCanvas();
    });

    // ==========================================
    // 7. Interactive Magnifier Loupe (2.5x Zoom)
    // ==========================================
    const loupe = elements.magnifierLoupe;
    const loupeCanvas = elements.loupeCanvas;
    const loupeCtx = loupeCanvas.getContext('2d');
    const zoomFactor = 2.5;

    elements.canvasStage.addEventListener('mousemove', (e) => {
        if (!state.currentImage) return;

        const rect = elements.canvasStage.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        if (mouseX < 0 || mouseX > rect.width || mouseY < 0 || mouseY > rect.height) {
            loupe.style.display = 'none';
            return;
        }

        loupe.style.display = 'block';
        loupe.style.left = mouseX + 'px';
        loupe.style.top = mouseY + 'px';

        // Render Zoomed Region
        const mriC = elements.mriCanvas;
        const naturalX = (mouseX / rect.width) * mriC.width;
        const naturalY = (mouseY / rect.height) * mriC.height;

        loupeCanvas.width = 140;
        loupeCanvas.height = 140;

        const cropW = 140 / zoomFactor;
        const cropH = 140 / zoomFactor;

        loupeCtx.clearRect(0, 0, 140, 140);
        loupeCtx.drawImage(
            mriC,
            naturalX - cropW / 2, naturalY - cropH / 2, cropW, cropH,
            0, 0, 140, 140
        );
    });

    elements.canvasStage.addEventListener('mouseleave', () => {
        loupe.style.display = 'none';
    });

    // ==========================================
    // 8. Printable Clinical Summary Report Modal
    // ==========================================
    elements.exportReportBtn.addEventListener('click', () => {
        if (!state.lastInferenceData) return;
        playSound('click');

        const d = state.lastInferenceData;
        const now = new Date();
        elements.rptDate.textContent = now.toLocaleDateString('en-US', {
            year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        elements.rptToken.textContent = `NS-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

        elements.rptImg.src = d.file_path;
        elements.rptResult.textContent = d.result;
        elements.rptConfidence.textContent = `${d.confidence_formatted} (Latency: ${d.latency_ms} ms)`;
        elements.rptSeverity.textContent = d.clinical_info.severity;
        elements.rptSummary.textContent = d.clinical_info.summary;
        elements.rptNext.textContent = d.clinical_info.next_steps;

        elements.rptTableBody.innerHTML = '';
        d.probabilities.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${p.label}</strong></td>
                <td class="mono">${p.percentage}</td>
                <td>${p.is_top ? '<span style="color: #ef4444; font-weight: bold;">PRIMARY MATCH</span>' : '<span style="color: #64748b;">Negative</span>'}</td>
            `;
            elements.rptTableBody.appendChild(tr);
        });

        elements.reportModal.style.display = 'flex';
    });

    elements.modalCloseBtn.addEventListener('click', () => {
        elements.reportModal.style.display = 'none';
    });

    elements.modalCancelBtn.addEventListener('click', () => {
        elements.reportModal.style.display = 'none';
    });

    elements.modalPrintBtn.addEventListener('click', () => {
        playSound('click');
        window.print();
    });

    elements.newScanBtn.addEventListener('click', () => {
        playSound('click');
        const upload = document.getElementById('upload-panel');
        if (upload) upload.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
});

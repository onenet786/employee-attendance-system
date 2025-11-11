// Biometric integration for Digital Persona URU4500 and Face Detection
class BiometricManager {
    constructor() {
        this.dpuruInitialized = false;
        this.faceDetectionActive = false;
        this.currentStream = null;
    }

    // Digital Persona URU4500 Integration
    async initializeFingerprint() {
        try {
            // Check if Digital Persona SDK is available
            if (typeof DPUruSDK !== 'undefined') {
                await this.initializeDPUruSDK();
                this.dpuruInitialized = true;
                updateScannerStatus('Scanner ready - Place finger');
                return true;
            } else {
                console.warn('Digital Persona SDK not found, using simulation mode');
                return this.simulateFingerprintScanner();
            }
        } catch (error) {
            console.error('Fingerprint initialization failed:', error);
            updateScannerStatus('Scanner error');
            return false;
        }
    }

    async initializeDPUruSDK() {
        // Initialize Digital Persona URU4500 SDK
        // This is a placeholder for actual SDK integration
        return new Promise((resolve, reject) => {
            try {
                // SDK initialization code would go here
                console.log('Initializing Digital Persona URU4500...');
                
                // Set up event handlers for finger detection
                this.setupFingerprintEvents();
                
                resolve();
            } catch (error) {
                reject(error);
            }
        });
    }

    setupFingerprintEvents() {
        // Set up SDK event handlers
        // This is where you would integrate with the actual SDK
        
        // Simulate finger placement detection
        setInterval(() => {
            if (this.dpuruInitialized && Math.random() > 0.7) {
                this.onFingerDetected();
            }
        }, 2000);
    }

    simulateFingerprintScanner() {
        // Simulation for testing without actual hardware
        updateScannerStatus('Simulation mode - Click to scan');
        
        const scannerElement = document.querySelector('.fingerprint-scanner');
        if (scannerElement) {
            scannerElement.addEventListener('click', () => {
                this.simulateFingerScan();
            });
        }
        
        return true;
    }

    async simulateFingerScan() {
        updateScannerStatus('Scanning...');
        
        // Simulate scanning delay
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Simulate successful recognition (80% success rate)
        if (Math.random() > 0.2) {
            const mockEmployee = {
                emp_code: 'EMP001',
                name: 'John Smith',
                department: 'IT',
                photo_path: null
            };
            
            this.onFingerprintRecognized(mockEmployee);
        } else {
            this.onFingerprintFailed();
        }
    }

    async onFingerDetected() {
        updateScannerStatus('Finger detected - Scanning...');
        
        try {
            // Capture fingerprint template
            const template = await this.captureFingerprint();
            
            // Match against database
            const employee = await this.matchFingerprint(template);
            
            if (employee) {
                this.onFingerprintRecognized(employee);
            } else {
                this.onFingerprintFailed();
            }
        } catch (error) {
            console.error('Fingerprint processing failed:', error);
            updateScannerStatus('Scan failed - Try again');
        }
    }

    async captureFingerprint() {
        // Capture fingerprint template using SDK
        return new Promise((resolve) => {
            // SDK capture code would go here
            setTimeout(() => {
                resolve('mock_template_data');
            }, 1500);
        });
    }

    async matchFingerprint(template) {
        // Match fingerprint template against database
        try {
            const result = await API.post('/api/biometric/match-fingerprint', {
                template: template
            });
            
            return result?.data?.employee || null;
        } catch (error) {
            console.error('Fingerprint matching failed:', error);
            return null;
        }
    }

    onFingerprintRecognized(employee) {
        updateScannerStatus(`Recognized: ${employee.name}`);
        
        // Auto-fill employee info
        currentEmployee = employee;
        displayCurrentEmployee(employee, null);
        
        // Auto-trigger check-in after short delay
        setTimeout(() => {
            if (confirm(`Process check-in for ${employee.name}?`)) {
                processCheckIn();
            }
            updateScannerStatus('Ready - Place finger');
        }, 2000);
    }

    onFingerprintFailed() {
        updateScannerStatus('Not recognized - Try again');
        setTimeout(() => {
            updateScannerStatus('Ready - Place finger');
        }, 3000);
    }

    // Face Detection Integration
    async initializeFaceDetection() {
        try {
            const video = document.getElementById('faceVideo');
            const canvas = document.getElementById('faceCanvas');
            const status = document.querySelector('.face-status');

            // Get camera access
            this.currentStream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: 320, 
                    height: 240 
                } 
            });
            
            video.srcObject = this.currentStream;
            
            // Load face detection model
            await this.loadFaceDetectionModel();
            
            // Start face detection
            this.startFaceDetection(video, canvas, status);
            this.faceDetectionActive = true;
            
            return true;
        } catch (error) {
            console.error('Face detection initialization failed:', error);
            return false;
        }
    }

    async loadFaceDetectionModel() {
        // Load face-api.js models or similar
        if (typeof faceapi !== 'undefined') {
            const modelUrl = '/models'; // Path to face-api.js models
            
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
                faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl),
                faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl),
                faceapi.nets.faceExpressionNet.loadFromUri(modelUrl)
            ]);
            
            console.log('Face detection models loaded');
        } else {
            console.warn('face-api.js not available, using simulation');
            this.simulateFaceDetection();
        }
    }

    startFaceDetection(video, canvas, status) {
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const detectFaces = async () => {
            if (!this.faceDetectionActive) return;

            try {
                // Detect faces
                const detections = await faceapi
                    .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
                    .withFaceLandmarks()
                    .withFaceDescriptors();

                if (detections.length > 0) {
                    status.textContent = 'Face detected - Processing...';
                    
                    // Get the best face detection
                    const detection = detections[0];
                    
                    // Match against known faces
                    const employee = await this.matchFace(detection.descriptor);
                    
                    if (employee) {
                        this.onFaceRecognized(employee);
                    } else {
                        status.textContent = 'Face not recognized';
                        setTimeout(() => {
                            status.textContent = 'Position your face in the camera';
                        }, 2000);
                    }
                } else {
                    status.textContent = 'Position your face in the camera';
                }
            } catch (error) {
                console.error('Face detection error:', error);
            }

            // Continue detection
            setTimeout(detectFaces, 1000);
        };

        video.addEventListener('loadedmetadata', () => {
            detectFaces();
        });
    }

    simulateFaceDetection() {
        const video = document.getElementById('faceVideo');
        const status = document.querySelector('.face-status');
        
        status.textContent = 'Simulation mode - Click video to scan';
        
        video.addEventListener('click', async () => {
            status.textContent = 'Processing face...';
            
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            if (Math.random() > 0.3) {
                const mockEmployee = {
                    emp_code: 'EMP002',
                    name: 'Sarah Johnson',
                    department: 'HR',
                    photo_path: null
                };
                
                this.onFaceRecognized(mockEmployee);
            } else {
                status.textContent = 'Face not recognized';
                setTimeout(() => {
                    status.textContent = 'Click video to scan';
                }, 2000);
            }
        });
    }

    async matchFace(faceDescriptor) {
        try {
            const result = await API.post('/api/biometric/match-face', {
                descriptor: Array.from(faceDescriptor)
            });
            
            return result?.data?.employee || null;
        } catch (error) {
            console.error('Face matching failed:', error);
            return null;
        }
    }

    onFaceRecognized(employee) {
        const status = document.querySelector('.face-status');
        status.textContent = `Recognized: ${employee.name}`;
        
        // Auto-fill employee info
        currentEmployee = employee;
        displayCurrentEmployee(employee, null);
        
        // Auto-trigger check-in after short delay
        setTimeout(() => {
            if (confirm(`Process check-in for ${employee.name}?`)) {
                processCheckIn();
            }
            status.textContent = 'Position your face in the camera';
        }, 3000);
    }

    stopFaceDetection() {
        this.faceDetectionActive = false;
        
        if (this.currentStream) {
            this.currentStream.getTracks().forEach(track => track.stop());
            this.currentStream = null;
        }
        
        const video = document.getElementById('faceVideo');
        if (video) {
            video.srcObject = null;
        }
    }

    cleanup() {
        this.dpuruInitialized = false;
        this.stopFaceDetection();
    }
}

// Global biometric manager instance
let biometricManager = new BiometricManager();

// Override the auth method switching to handle biometric initialization
const originalSwitchAuthMethod = window.switchAuthMethod;
window.switchAuthMethod = function(method) {
    // Call original function
    originalSwitchAuthMethod(method);
    
    // Handle biometric initialization
    if (method === 'fingerprint') {
        biometricManager.initializeFingerprint();
    } else if (method === 'face') {
        biometricManager.initializeFaceDetection();
    } else {
        // Stop any active biometric processes when switching to manual
        biometricManager.stopFaceDetection();
    }
};

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    biometricManager.cleanup();
});

// Export for use in other files
window.biometricManager = biometricManager;
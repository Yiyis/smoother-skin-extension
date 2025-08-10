// MediaPipe Face Detection and Skin Segmentation System
class MediaPipeFaceDetector {
    constructor(options = {}) {
        this.options = {
            maxFaces: 1,
            refineLandmarks: true,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5,
            ...options
        };
        
        this.faceMesh = null;
        this.isInitialized = false;
        this.isProcessing = false;
        this.currentFaces = [];
        this.skinMasks = new Map();
        
        // Performance tracking
        this.processingTimes = [];
        this.maxProcessingTimeHistory = 30;
        
        // Face tracking for stabilization
        this.faceTrackingHistory = [];
        this.maxTrackingHistory = 10;
        
        this.init();
    }
    
    async init() {
        try {
            // Load MediaPipe Face Mesh
            if (typeof FaceMesh === 'undefined') {
                await this.loadMediaPipeLibraries();
            }
            
            // Initialize FaceMesh
            this.faceMesh = new FaceMesh({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
                }
            });
            
            // Configure FaceMesh
            this.faceMesh.setOptions({
                maxNumFaces: this.options.maxFaces,
                refineLandmarks: this.options.refineLandmarks,
                minDetectionConfidence: this.options.minDetectionConfidence,
                minTrackingConfidence: this.options.minTrackingConfidence
            });
            
            // Set up result handler
            this.faceMesh.onResults((results) => {
                this.handleFaceMeshResults(results);
            });
            
            this.isInitialized = true;
            console.log('MediaPipe Face Detector initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize MediaPipe Face Detector:', error);
            this.isInitialized = false;
        }
    }
    
    async loadMediaPipeLibraries() {
        // Load MediaPipe libraries dynamically
        const libraries = [
            'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/face_mesh.js',
            'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js',
            'https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js'
        ];
        
        for (const lib of libraries) {
            await this.loadScript(lib);
        }
    }
    
    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }
    
    async detectFaces(videoElement) {
        if (!this.isInitialized || !this.faceMesh) {
            throw new Error('MediaPipe Face Detector not initialized');
        }
        
        const startTime = performance.now();
        
        try {
            // Send video frame to FaceMesh for processing
            await this.faceMesh.send({ image: videoElement });
            
            const processingTime = performance.now() - startTime;
            this.recordProcessingTime(processingTime);
            
            return {
                faces: this.currentFaces,
                skinMasks: this.skinMasks,
                processingTime,
                timestamp: Date.now()
            };
            
        } catch (error) {
            console.error('Face detection failed:', error);
            throw error;
        }
    }
    
    handleFaceMeshResults(results) {
        if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
            this.currentFaces = [];
            this.skinMasks.clear();
            return;
        }
        
        this.currentFaces = results.multiFaceLandmarks.map((landmarks, faceIndex) => {
            const face = this.processFaceLandmarks(landmarks, faceIndex);
            this.updateFaceTracking(face, faceIndex);
            return face;
        });
        
        // Generate skin masks for each detected face
        this.generateSkinMasks();
    }
    
    processFaceLandmarks(landmarks, faceIndex) {
        const face = {
            id: faceIndex,
            landmarks: landmarks,
            boundingBox: this.calculateBoundingBox(landmarks),
            skinRegions: this.identifySkinRegions(landmarks),
            confidence: this.calculateFaceConfidence(landmarks),
            timestamp: Date.now()
        };
        
        return face;
    }
    
    calculateBoundingBox(landmarks) {
        let minX = Infinity, minY = Infinity;
        let maxX = -Infinity, maxY = -Infinity;
        
        landmarks.forEach(landmark => {
            minX = Math.min(minX, landmark.x);
            minY = Math.min(minY, landmark.y);
            maxX = Math.max(maxX, landmark.x);
            maxY = Math.max(maxY, landmark.y);
        });
        
        return {
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            centerX: (minX + maxX) / 2,
            centerY: (minY + maxY) / 2
        };
    }
    
    identifySkinRegions(landmarks) {
        // Define skin region indices based on MediaPipe Face Mesh model
        const skinRegions = {
            // Cheeks
            leftCheek: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
            rightCheek: [338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10],
            
            // Forehead
            forehead: [103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54],
            
            // Chin and jawline
            chin: [152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377],
            
            // Nose bridge and sides
            nose: [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 11, 12, 14, 15, 16, 17, 18, 200, 199, 175, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454, 356, 389, 251, 284, 332, 297, 338, 10, 109, 67, 103, 54, 21, 162, 127, 234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 175, 199, 200, 18, 17, 16, 15, 14, 12, 11, 0, 164, 2, 94, 19, 1, 4, 5, 195, 197, 6, 168]
        };
        
        // Extract skin region coordinates
        const regions = {};
        Object.entries(skinRegions).forEach(([regionName, indices]) => {
            regions[regionName] = indices.map(index => {
                if (landmarks[index]) {
                    return {
                        x: landmarks[index].x,
                        y: landmarks[index].y,
                        z: landmarks[index].z
                    };
                }
                return null;
            }).filter(point => point !== null);
        });
        
        return regions;
    }
    
    calculateFaceConfidence(landmarks) {
        // Calculate confidence based on landmark visibility and positioning
        let visibleLandmarks = 0;
        let totalLandmarks = landmarks.length;
        
        landmarks.forEach(landmark => {
            if (landmark.visibility && landmark.visibility > 0.5) {
                visibleLandmarks++;
            }
        });
        
        return visibleLandmarks / totalLandmarks;
    }
    
    updateFaceTracking(face, faceIndex) {
        // Update tracking history for face stabilization
        if (!this.faceTrackingHistory[faceIndex]) {
            this.faceTrackingHistory[faceIndex] = [];
        }
        
        this.faceTrackingHistory[faceIndex].push({
            boundingBox: face.boundingBox,
            timestamp: face.timestamp
        });
        
        // Keep only recent tracking data
        if (this.faceTrackingHistory[faceIndex].length > this.maxTrackingHistory) {
            this.faceTrackingHistory[faceIndex].shift();
        }
    }
    
    generateSkinMasks() {
        this.skinMasks.clear();
        
        this.currentFaces.forEach((face, faceIndex) => {
            const skinMask = this.createSkinMask(face);
            this.skinMasks.set(faceIndex, skinMask);
        });
    }
    
    createSkinMask(face) {
        // Create a canvas-based skin mask for the detected face
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Set canvas size to match video dimensions
        canvas.width = 640; // Default size, will be updated
        canvas.height = 480;
        
        // Create skin mask using detected skin regions
        ctx.fillStyle = 'rgba(255, 255, 255, 0)'; // Transparent
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Fill skin regions with white (opaque)
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        
        Object.values(face.skinRegions).forEach(region => {
            if (region.length > 2) {
                ctx.beginPath();
                region.forEach((point, index) => {
                    const x = point.x * canvas.width;
                    const y = point.y * canvas.height;
                    
                    if (index === 0) {
                        ctx.moveTo(x, y);
                    } else {
                        ctx.lineTo(x, y);
                    }
                });
                ctx.closePath();
                ctx.fill();
            }
        });
        
        return {
            canvas: canvas,
            boundingBox: face.boundingBox,
            confidence: face.confidence,
            timestamp: face.timestamp
        };
    }
    
    getStabilizedFacePosition(faceIndex) {
        // Get stabilized face position using tracking history
        const trackingData = this.faceTrackingHistory[faceIndex];
        if (!trackingData || trackingData.length < 3) {
            return null;
        }
        
        // Calculate weighted average of recent positions
        let totalWeight = 0;
        let weightedX = 0;
        let weightedY = 0;
        
        trackingData.forEach((data, index) => {
            const weight = index + 1; // More recent = higher weight
            totalWeight += weight;
            weightedX += data.boundingBox.centerX * weight;
            weightedY += data.boundingBox.centerY * weight;
        });
        
        return {
            centerX: weightedX / totalWeight,
            centerY: weightedY / totalWeight,
            boundingBox: trackingData[trackingData.length - 1].boundingBox
        };
    }
    
    recordProcessingTime(time) {
        this.processingTimes.push(time);
        if (this.processingTimes.length > this.maxProcessingTimeHistory) {
            this.processingTimes.shift();
        }
    }
    
    getAverageProcessingTime() {
        if (this.processingTimes.length === 0) return 0;
        return this.processingTimes.reduce((sum, time) => sum + time, 0) / this.processingTimes.length;
    }
    
    getPerformanceMetrics() {
        return {
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            faceCount: this.currentFaces.length,
            averageProcessingTime: this.getAverageProcessingTime(),
            skinMaskCount: this.skinMasks.size,
            trackingHistorySize: this.faceTrackingHistory.length
        };
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
        
        if (this.faceMesh) {
            this.faceMesh.setOptions({
                maxNumFaces: this.options.maxFaces,
                refineLandmarks: this.options.refineLandmarks,
                minDetectionConfidence: this.options.minDetectionConfidence,
                minTrackingConfidence: this.options.minTrackingConfidence
            });
        }
    }
    
    destroy() {
        if (this.faceMesh) {
            this.faceMesh.close();
            this.faceMesh = null;
        }
        
        this.currentFaces = [];
        this.skinMasks.clear();
        this.faceTrackingHistory = [];
        this.processingTimes = [];
        
        this.isInitialized = false;
        this.isProcessing = false;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MediaPipeFaceDetector;
} else if (typeof window !== 'undefined') {
    window.MediaPipeFaceDetector = MediaPipeFaceDetector;
}

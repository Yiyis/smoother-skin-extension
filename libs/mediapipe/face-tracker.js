// Face Tracking and Stabilization System for MediaPipe
class FaceTracker {
    constructor(options = {}) {
        this.options = {
            maxFaces: 1,
            stabilizationStrength: 0.7,
            predictionFrames: 3,
            smoothingWindow: 10,
            enablePrediction: true,
            enableSmoothing: true,
            enableOcclusionHandling: true,
            ...options
        };
        
        this.trackedFaces = new Map();
        this.faceHistory = new Map();
        this.predictionModels = new Map();
        this.occlusionStates = new Map();
        
        // Performance tracking
        this.trackingMetrics = {
            totalFrames: 0,
            detectedFaces: 0,
            trackingAccuracy: 0,
            stabilizationTime: 0
        };
        
        // Kalman filter parameters for smooth tracking
        this.kalmanFilters = new Map();
        this.initKalmanFilters();
    }
    
    /**
     * Initialize Kalman filters for each tracked face
     */
    initKalmanFilters() {
        // Simple Kalman filter for 2D position tracking
        this.kalmanConfig = {
            processNoise: 0.01,
            measurementNoise: 0.1,
            initialState: [0, 0, 0, 0], // [x, y, vx, vy]
            stateTransition: [
                [1, 0, 1, 0],  // x = x + vx
                [0, 1, 0, 1],  // y = y + vy
                [0, 0, 1, 0],  // vx = vx
                [0, 0, 0, 1]   // vy = vy
            ]
        };
    }
    
    /**
     * Process new face detection results and update tracking
     */
    processDetectionResults(faces, timestamp) {
        const startTime = performance.now();
        
        // Update tracking metrics
        this.trackingMetrics.totalFrames++;
        this.trackingMetrics.detectedFaces = faces.length;
        
        // Process each detected face
        const updatedFaces = faces.map((face, index) => {
            return this.processFace(face, index, timestamp);
        });
        
        // Handle face tracking updates
        this.updateFaceTracking(updatedFaces, timestamp);
        
        // Apply stabilization
        if (this.options.enableSmoothing) {
            this.applyStabilization();
        }
        
        // Handle occlusions
        if (this.options.enableOcclusionHandling) {
            this.handleOcclusions(timestamp);
        }
        
        // Update prediction models
        if (this.options.enablePrediction) {
            this.updatePredictionModels(timestamp);
        }
        
        this.trackingMetrics.stabilizationTime = performance.now() - startTime;
        
        return {
            trackedFaces: Array.from(this.trackedFaces.values()),
            metrics: this.trackingMetrics,
            timestamp: timestamp
        };
    }
    
    /**
     * Process individual face detection
     */
    processFace(face, index, timestamp) {
        const faceId = this.assignFaceId(face, index);
        
        // Initialize tracking for new faces
        if (!this.trackedFaces.has(faceId)) {
            this.initializeFaceTracking(faceId, face);
        }
        
        // Update face data
        const trackedFace = this.trackedFaces.get(faceId);
        const updatedFace = this.updateFaceData(trackedFace, face, timestamp);
        
        // Update tracking history
        this.updateFaceHistory(faceId, updatedFace);
        
        // Update Kalman filter
        this.updateKalmanFilter(faceId, updatedFace);
        
        return updatedFace;
    }
    
    /**
     * Assign unique ID to detected face
     */
    assignFaceId(face, index) {
        // Try to match with existing tracked faces
        let bestMatch = null;
        let bestDistance = Infinity;
        
        this.trackedFaces.forEach((trackedFace, faceId) => {
            if (trackedFace.boundingBox) {
                const distance = this.calculateFaceDistance(face, trackedFace);
                if (distance < bestDistance && distance < 0.3) { // 30% threshold
                    bestDistance = distance;
                    bestMatch = faceId;
                }
            }
        });
        
        if (bestMatch) {
            return bestMatch;
        }
        
        // Assign new ID
        return `face_${Date.now()}_${index}`;
    }
    
    /**
     * Calculate distance between two face detections
     */
    calculateFaceDistance(face1, face2) {
        if (!face1.boundingBox || !face2.boundingBox) return Infinity;
        
        const center1 = {
            x: face1.boundingBox.centerX,
            y: face1.boundingBox.centerY
        };
        
        const center2 = {
            x: face2.boundingBox.centerX,
            y: face2.boundingBox.centerY
        };
        
        const dx = center1.x - center2.x;
        const dy = center1.y - center2.y;
        
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    /**
     * Initialize tracking for a new face
     */
    initializeFaceTracking(faceId, face) {
        const trackedFace = {
            id: faceId,
            boundingBox: face.boundingBox,
            landmarks: face.landmarks,
            skinRegions: face.skinRegions,
            confidence: face.confidence,
            timestamp: face.timestamp,
            trackingState: 'active',
            velocity: { x: 0, y: 0 },
            acceleration: { x: 0, y: 0 }
        };
        
        this.trackedFaces.set(faceId, trackedFace);
        this.faceHistory.set(faceId, []);
        this.occlusionStates.set(faceId, { isOccluded: false, occlusionStart: null });
        
        // Initialize Kalman filter
        this.initializeKalmanFilter(faceId, face.boundingBox);
    }
    
    /**
     * Initialize Kalman filter for face tracking
     */
    initializeKalmanFilter(faceId, boundingBox) {
        const initialState = [
            boundingBox.centerX,
            boundingBox.centerY,
            0, // initial velocity x
            0  // initial velocity y
        ];
        
        this.kalmanFilters.set(faceId, {
            state: initialState,
            covariance: this.createIdentityMatrix(4).map(row => row.map(val => val * 10))
        });
    }
    
    /**
     * Create identity matrix
     */
    createIdentityMatrix(size) {
        const matrix = [];
        for (let i = 0; i < size; i++) {
            matrix[i] = [];
            for (let j = 0; j < size; j++) {
                matrix[i][j] = i === j ? 1 : 0;
            }
        }
        return matrix;
    }
    
    /**
     * Update face data with new detection
     */
    updateFaceData(trackedFace, newFace, timestamp) {
        const updatedFace = { ...trackedFace };
        
        // Calculate velocity and acceleration
        if (trackedFace.boundingBox && newFace.boundingBox) {
            const dt = (timestamp - trackedFace.timestamp) / 1000; // seconds
            
            if (dt > 0) {
                const velocityX = (newFace.boundingBox.centerX - trackedFace.boundingBox.centerX) / dt;
                const velocityY = (newFace.boundingBox.centerY - trackedFace.boundingBox.centerY) / dt;
                
                updatedFace.velocity = { x: velocityX, y: velocityY };
                
                if (trackedFace.velocity) {
                    const accelerationX = (velocityX - trackedFace.velocity.x) / dt;
                    const accelerationY = (velocityY - trackedFace.velocity.y) / dt;
                    updatedFace.acceleration = { x: accelerationX, y: accelerationY };
                }
            }
        }
        
        // Update face properties
        updatedFace.boundingBox = newFace.boundingBox;
        updatedFace.landmarks = newFace.landmarks;
        updatedFace.skinRegions = newFace.skinRegions;
        updatedFace.confidence = newFace.confidence;
        updatedFace.timestamp = timestamp;
        
        return updatedFace;
    }
    
    /**
     * Update face tracking history
     */
    updateFaceHistory(faceId, face) {
        if (!this.faceHistory.has(faceId)) {
            this.faceHistory.set(faceId, []);
        }
        
        const history = this.faceHistory.get(faceId);
        history.push(face);
        
        // Keep only recent history
        if (history.length > this.options.smoothingWindow) {
            history.shift();
        }
    }
    
    /**
     * Update Kalman filter for face tracking
     */
    updateKalmanFilter(faceId, face) {
        const kalman = this.kalmanFilters.get(faceId);
        if (!kalman) return;
        
        // Prediction step
        const predictedState = this.predictKalmanState(kalman);
        const predictedCovariance = this.predictKalmanCovariance(kalman);
        
        // Measurement (current detection)
        const measurement = [face.boundingBox.centerX, face.boundingBox.centerY];
        
        // Update step
        const updatedState = this.updateKalmanState(
            predictedState,
            predictedCovariance,
            measurement
        );
        
        // Update Kalman filter
        kalman.state = updatedState.state;
        kalman.covariance = updatedState.covariance;
    }
    
    /**
     * Predict next state using Kalman filter
     */
    predictKalmanState(kalman) {
        const state = kalman.state;
        const transition = this.kalmanConfig.stateTransition;
        
        const predictedState = [];
        for (let i = 0; i < transition.length; i++) {
            let sum = 0;
            for (let j = 0; j < state.length; j++) {
                sum += transition[i][j] * state[j];
            }
            predictedState.push(sum);
        }
        
        return predictedState;
    }
    
    /**
     * Predict Kalman filter covariance
     */
    predictKalmanCovariance(kalman) {
        const transition = this.kalmanConfig.stateTransition;
        const covariance = kalman.covariance;
        const processNoise = this.kalmanConfig.processNoise;
        
        // Simplified covariance prediction
        const predictedCovariance = covariance.map(row => 
            row.map(val => val + processNoise)
        );
        
        return predictedCovariance;
    }
    
    /**
     * Update Kalman filter with measurement
     */
    updateKalmanState(predictedState, predictedCovariance, measurement) {
        const measurementNoise = this.kalmanConfig.measurementNoise;
        
        // Simplified Kalman update
        const innovation = [
            measurement[0] - predictedState[0],
            measurement[1] - predictedState[1]
        ];
        
        const kalmanGain = 0.5; // Simplified gain calculation
        
        const updatedState = predictedState.map((val, i) => {
            if (i < 2) { // Only update position, not velocity
                return val + kalmanGain * innovation[i];
            }
            return val;
        });
        
        const updatedCovariance = predictedCovariance.map(row =>
            row.map(val => val * (1 - kalmanGain))
        );
        
        return {
            state: updatedState,
            covariance: updatedCovariance
        };
    }
    
    /**
     * Apply stabilization to tracked faces
     */
    applyStabilization() {
        this.trackedFaces.forEach((face, faceId) => {
            const history = this.faceHistory.get(faceId);
            if (!history || history.length < 3) return;
            
            // Apply temporal smoothing
            const stabilizedBoundingBox = this.temporalSmoothing(history);
            face.stabilizedBoundingBox = stabilizedBoundingBox;
            
            // Apply velocity-based prediction
            if (this.options.enablePrediction) {
                const predictedPosition = this.predictPosition(face);
                face.predictedPosition = predictedPosition;
            }
        });
    }
    
    /**
     * Apply temporal smoothing to face positions
     */
    temporalSmoothing(history) {
        const weights = [];
        let totalWeight = 0;
        
        // Create weights (more recent = higher weight)
        for (let i = 0; i < history.length; i++) {
            const weight = Math.exp(i * 0.3); // Exponential weighting
            weights.push(weight);
            totalWeight += weight;
        }
        
        // Calculate weighted average
        let weightedX = 0;
        let weightedY = 0;
        let weightedWidth = 0;
        let weightedHeight = 0;
        
        history.forEach((face, index) => {
            const weight = weights[index] / totalWeight;
            weightedX += face.boundingBox.centerX * weight;
            weightedY += face.boundingBox.centerY * weight;
            weightedWidth += face.boundingBox.width * weight;
            weightedHeight += face.boundingBox.height * weight;
        });
        
        return {
            centerX: weightedX,
            centerY: weightedY,
            width: weightedWidth,
            height: weightedHeight,
            x: weightedX - weightedWidth / 2,
            y: weightedY - weightedHeight / 2
        };
    }
    
    /**
     * Predict future position based on velocity
     */
    predictPosition(face) {
        if (!face.velocity) return null;
        
        const predictionTime = this.options.predictionFrames * (1000 / 30); // 30fps assumption
        const dt = predictionTime / 1000; // seconds
        
        const predictedX = face.boundingBox.centerX + face.velocity.x * dt;
        const predictedY = face.boundingBox.centerY + face.velocity.y * dt;
        
        return {
            x: predictedX,
            y: predictedY,
            confidence: this.calculatePredictionConfidence(face)
        };
    }
    
    /**
     * Calculate confidence in position prediction
     */
    calculatePredictionConfidence(face) {
        let confidence = 1.0;
        
        // Reduce confidence based on velocity magnitude
        if (face.velocity) {
            const velocityMagnitude = Math.sqrt(
                face.velocity.x * face.velocity.x + 
                face.velocity.y * face.velocity.y
            );
            
            if (velocityMagnitude > 0.1) { // High velocity
                confidence *= 0.8;
            }
        }
        
        // Reduce confidence based on acceleration
        if (face.acceleration) {
            const accelerationMagnitude = Math.sqrt(
                face.acceleration.x * face.acceleration.x + 
                face.acceleration.y * face.acceleration.y
            );
            
            if (accelerationMagnitude > 0.05) { // High acceleration
                confidence *= 0.9;
            }
        }
        
        return Math.max(0.1, confidence);
    }
    
    /**
     * Handle face occlusions
     */
    handleOcclusions(timestamp) {
        this.trackedFaces.forEach((face, faceId) => {
            const occlusionState = this.occlusionStates.get(faceId);
            
            if (face.confidence < 0.3) { // Low confidence might indicate occlusion
                if (!occlusionState.isOccluded) {
                    occlusionState.isOccluded = true;
                    occlusionState.occlusionStart = timestamp;
                }
                
                // Use prediction during occlusion
                if (face.predictedPosition) {
                    face.boundingBox.centerX = face.predictedPosition.x;
                    face.boundingBox.centerY = face.predictedPosition.y;
                }
            } else {
                if (occlusionState.isOccluded) {
                    occlusionState.isOccluded = false;
                    occlusionState.occlusionStart = null;
                }
            }
        });
    }
    
    /**
     * Update prediction models
     */
    updatePredictionModels(timestamp) {
        this.trackedFaces.forEach((face, faceId) => {
            const history = this.faceHistory.get(faceId);
            if (!history || history.length < 5) return;
            
            // Update prediction model based on recent movement patterns
            this.updateMovementModel(faceId, history);
        });
    }
    
    /**
     * Update movement prediction model
     */
    updateMovementModel(faceId, history) {
        // Simple linear regression for movement prediction
        const positions = history.map(face => ({
            x: face.boundingBox.centerX,
            y: face.boundingBox.centerY,
            t: face.timestamp
        }));
        
        if (positions.length < 3) return;
        
        // Calculate movement trend
        const trend = this.calculateMovementTrend(positions);
        
        if (!this.predictionModels.has(faceId)) {
            this.predictionModels.set(faceId, {});
        }
        
        this.predictionModels.get(faceId).trend = trend;
    }
    
    /**
     * Calculate movement trend from position history
     */
    calculateMovementTrend(positions) {
        const n = positions.length;
        let sumX = 0, sumY = 0, sumT = 0;
        let sumXT = 0, sumYT = 0, sumT2 = 0;
        
        positions.forEach(pos => {
            sumX += pos.x;
            sumY += pos.y;
            sumT += pos.t;
            sumXT += pos.x * pos.t;
            sumYT += pos.y * pos.t;
            sumT2 += pos.t * pos.t;
        });
        
        const denominator = n * sumT2 - sumT * sumT;
        if (Math.abs(denominator) < 1e-10) return { dx: 0, dy: 0 };
        
        const dx = (n * sumXT - sumX * sumT) / denominator;
        const dy = (n * sumYT - sumY * sumT) / denominator;
        
        return { dx, dy };
    }
    
    /**
     * Get stabilized face data
     */
    getStabilizedFaces() {
        const stabilizedFaces = [];
        
        this.trackedFaces.forEach(face => {
            const stabilizedFace = {
                ...face,
                boundingBox: face.stabilizedBoundingBox || face.boundingBox,
                predictedPosition: face.predictedPosition,
                trackingQuality: this.calculateTrackingQuality(face)
            };
            
            stabilizedFaces.push(stabilizedFace);
        });
        
        return stabilizedFaces;
    }
    
    /**
     * Calculate tracking quality for a face
     */
    calculateTrackingQuality(face) {
        let quality = face.confidence;
        
        // Boost quality for stable tracking
        if (face.velocity) {
            const velocityMagnitude = Math.sqrt(
                face.velocity.x * face.velocity.x + 
                face.velocity.y * face.velocity.y
            );
            
            if (velocityMagnitude < 0.05) { // Very stable
                quality *= 1.2;
            } else if (velocityMagnitude > 0.2) { // Unstable
                quality *= 0.8;
            }
        }
        
        // Consider occlusion state
        const occlusionState = this.occlusionStates.get(face.id);
        if (occlusionState && occlusionState.isOccluded) {
            quality *= 0.6;
        }
        
        return Math.min(1.0, Math.max(0.0, quality));
    }
    
    /**
     * Get tracking performance metrics
     */
    getTrackingMetrics() {
        return {
            ...this.trackingMetrics,
            trackedFaceCount: this.trackedFaces.size,
            averageTrackingQuality: this.calculateAverageTrackingQuality(),
            predictionAccuracy: this.calculatePredictionAccuracy()
        };
    }
    
    /**
     * Calculate average tracking quality
     */
    calculateAverageTrackingQuality() {
        if (this.trackedFaces.size === 0) return 0;
        
        let totalQuality = 0;
        this.trackedFaces.forEach(face => {
            totalQuality += this.calculateTrackingQuality(face);
        });
        
        return totalQuality / this.trackedFaces.size;
    }
    
    /**
     * Calculate prediction accuracy
     */
    calculatePredictionAccuracy() {
        // This would require comparing predictions with actual results
        // For now, return a placeholder value
        return 0.85;
    }
    
    /**
     * Update tracker options
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    /**
     * Clean up tracking resources
     */
    destroy() {
        this.trackedFaces.clear();
        this.faceHistory.clear();
        this.predictionModels.clear();
        this.occlusionStates.clear();
        this.kalmanFilters.clear();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FaceTracker;
} else if (typeof window !== 'undefined') {
    window.FaceTracker = FaceTracker;
}

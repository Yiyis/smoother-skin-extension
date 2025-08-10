// MediaPipe Integration Manager - Coordinates Face Detection, Skin Segmentation, and Tracking
class MediaPipeManager {
    constructor(options = {}) {
        this.options = {
            enableFaceDetection: true,
            enableSkinSegmentation: true,
            enableFaceTracking: true,
            maxFaces: 1,
            detectionInterval: 100, // ms between detections
            enableRealTimeProcessing: true,
            quality: 'high', // 'low', 'medium', 'high'
            ...options
        };
        
        // Core components
        this.faceDetector = null;
        this.skinSegmentation = null;
        this.faceTracker = null;
        
        // Processing state
        this.isInitialized = false;
        this.isProcessing = false;
        this.processingQueue = [];
        this.lastDetectionTime = 0;
        
        // Performance metrics
        this.performanceMetrics = {
            totalFrames: 0,
            processedFrames: 0,
            averageProcessingTime: 0,
            detectionAccuracy: 0,
            trackingStability: 0,
            memoryUsage: 0
        };
        
        // Event callbacks
        this.eventCallbacks = {
            onFaceDetected: null,
            onSkinMaskGenerated: null,
            onTrackingUpdated: null,
            onProcessingComplete: null,
            onError: null
        };
        
        // Initialize components
        this.initializeComponents();
    }
    
    /**
     * Initialize MediaPipe components
     */
    async initializeComponents() {
        try {
            console.log('Initializing MediaPipe Manager...');
            
            // Initialize face detector
            if (this.options.enableFaceDetection) {
                this.faceDetector = new MediaPipeFaceDetector({
                    maxFaces: this.options.maxFaces,
                    refineLandmarks: this.options.quality === 'high',
                    minDetectionConfidence: this.options.quality === 'high' ? 0.7 : 0.5,
                    minTrackingConfidence: this.options.quality === 'high' ? 0.7 : 0.5
                });
                
                // Wait for initialization
                while (!this.faceDetector.isInitialized) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            }
            
            // Initialize skin segmentation
            if (this.options.enableSkinSegmentation) {
                this.skinSegmentation = new SkinSegmentation({
                    maskBlurRadius: this.options.quality === 'high' ? 5 : 3,
                    maskFeatherAmount: this.options.quality === 'high' ? 0.15 : 0.1,
                    preserveFeatures: true,
                    skinToneDetection: this.options.quality === 'high',
                    adaptiveThresholding: this.options.quality === 'high'
                });
            }
            
            // Initialize face tracker
            if (this.options.enableFaceTracking) {
                this.faceTracker = new FaceTracker({
                    maxFaces: this.options.maxFaces,
                    stabilizationStrength: this.options.quality === 'high' ? 0.8 : 0.6,
                    predictionFrames: this.options.quality === 'high' ? 5 : 3,
                    smoothingWindow: this.options.quality === 'high' ? 15 : 10,
                    enablePrediction: true,
                    enableSmoothing: true,
                    enableOcclusionHandling: true
                });
            }
            
            this.isInitialized = true;
            console.log('MediaPipe Manager initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize MediaPipe Manager:', error);
            this.isInitialized = false;
            this.triggerEvent('onError', error);
        }
    }
    
    /**
     * Process video frame with MediaPipe pipeline
     */
    async processFrame(videoElement, options = {}) {
        if (!this.isInitialized) {
            throw new Error('MediaPipe Manager not initialized');
        }
        
        const startTime = performance.now();
        const frameOptions = { ...this.options, ...options };
        
        try {
            // Check if we should process this frame
            if (!this.shouldProcessFrame()) {
                return null;
            }
            
            this.isProcessing = true;
            this.performanceMetrics.totalFrames++;
            
            // Step 1: Face Detection
            let detectionResults = null;
            if (this.faceDetector && frameOptions.enableFaceDetection) {
                detectionResults = await this.faceDetector.detectFaces(videoElement);
                
                if (detectionResults.faces.length > 0) {
                    this.triggerEvent('onFaceDetected', detectionResults);
                }
            }
            
            // Step 2: Face Tracking (if enabled)
            let trackingResults = null;
            if (this.faceTracker && frameOptions.enableFaceTracking && detectionResults) {
                trackingResults = this.faceTracker.processDetectionResults(
                    detectionResults.faces,
                    detectionResults.timestamp
                );
                
                this.triggerEvent('onTrackingUpdated', trackingResults);
            }
            
            // Step 3: Skin Segmentation (if enabled)
            let skinMasks = null;
            if (this.skinSegmentation && frameOptions.enableSkinSegmentation && detectionResults) {
                skinMasks = await this.generateSkinMasks(
                    detectionResults.faces,
                    videoElement,
                    trackingResults
                );
                
                this.triggerEvent('onSkinMaskGenerated', skinMasks);
            }
            
            // Update performance metrics
            const processingTime = performance.now() - startTime;
            this.updatePerformanceMetrics(processingTime);
            
            // Create final result
            const result = {
                faces: detectionResults?.faces || [],
                skinMasks: skinMasks || [],
                tracking: trackingResults || null,
                processingTime,
                timestamp: Date.now(),
                quality: frameOptions.quality
            };
            
            this.triggerEvent('onProcessingComplete', result);
            this.lastDetectionTime = Date.now();
            
            return result;
            
        } catch (error) {
            console.error('Frame processing failed:', error);
            this.triggerEvent('onError', error);
            throw error;
        } finally {
            this.isProcessing = false;
        }
    }
    
    /**
     * Determine if current frame should be processed
     */
    shouldProcessFrame() {
        if (!this.options.enableRealTimeProcessing) {
            return true;
        }
        
        const now = Date.now();
        const timeSinceLastDetection = now - this.lastDetectionTime;
        
        return timeSinceLastDetection >= this.options.detectionInterval;
    }
    
    /**
     * Generate skin masks for detected faces
     */
    async generateSkinMasks(faces, videoElement, trackingResults) {
        if (!this.skinSegmentation || faces.length === 0) {
            return [];
        }
        
        const skinMasks = [];
        
        for (const face of faces) {
            try {
                // Get stabilized face data if tracking is available
                let faceData = face;
                if (trackingResults && trackingResults.trackedFaces) {
                    const trackedFace = trackingResults.trackedFaces.find(tf => tf.id === face.id);
                    if (trackedFace) {
                        faceData = trackedFace;
                    }
                }
                
                // Generate enhanced skin mask
                const skinMask = this.skinSegmentation.generateEnhancedSkinMask(
                    faceData,
                    videoElement
                );
                
                if (skinMask) {
                    skinMasks.push(skinMask);
                }
                
            } catch (error) {
                console.warn('Failed to generate skin mask for face:', error);
            }
        }
        
        return skinMasks;
    }
    
    /**
     * Update performance metrics
     */
    updatePerformanceMetrics(processingTime) {
        this.performanceMetrics.processedFrames++;
        
        // Update average processing time
        const currentAvg = this.performanceMetrics.averageProcessingTime;
        const frameCount = this.performanceMetrics.processedFrames;
        this.performanceMetrics.averageProcessingTime = 
            (currentAvg * (frameCount - 1) + processingTime) / frameCount;
        
        // Update detection accuracy
        if (this.faceDetector) {
            const detectorMetrics = this.faceDetector.getPerformanceMetrics();
            this.performanceMetrics.detectionAccuracy = detectorMetrics.isInitialized ? 0.95 : 0;
        }
        
        // Update tracking stability
        if (this.faceTracker) {
            const trackerMetrics = this.faceTracker.getTrackingMetrics();
            this.performanceMetrics.trackingStability = trackerMetrics.averageTrackingQuality || 0;
        }
        
        // Update memory usage
        this.performanceMetrics.memoryUsage = this.estimateMemoryUsage();
    }
    
    /**
     * Estimate current memory usage
     */
    estimateMemoryUsage() {
        if (performance.memory) {
            return performance.memory.usedJSHeapSize;
        }
        
        // Fallback estimation
        let estimatedMemory = 0;
        
        if (this.faceDetector) {
            estimatedMemory += this.faceDetector.currentFaces.length * 1024; // ~1KB per face
        }
        
        if (this.skinSegmentation) {
            estimatedMemory += this.skinSegmentation.skinMasks.size * 51200; // ~50KB per mask
        }
        
        if (this.faceTracker) {
            estimatedMemory += this.faceTracker.trackedFaces.size * 2048; // ~2KB per tracked face
        }
        
        return estimatedMemory;
    }
    
    /**
     * Get comprehensive performance metrics
     */
    getPerformanceMetrics() {
        const metrics = {
            ...this.performanceMetrics,
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            componentStatus: this.getComponentStatus()
        };
        
        // Add component-specific metrics
        if (this.faceDetector) {
            metrics.faceDetection = this.faceDetector.getPerformanceMetrics();
        }
        
        if (this.skinSegmentation) {
            metrics.skinSegmentation = this.skinSegmentation.getPerformanceMetrics();
        }
        
        if (this.faceTracker) {
            metrics.faceTracking = this.faceTracker.getTrackingMetrics();
        }
        
        return metrics;
    }
    
    /**
     * Get status of all components
     */
    getComponentStatus() {
        return {
            faceDetector: {
                available: !!this.faceDetector,
                initialized: this.faceDetector?.isInitialized || false,
                status: this.faceDetector?.isInitialized ? 'active' : 'inactive'
            },
            skinSegmentation: {
                available: !!this.skinSegmentation,
                status: 'active'
            },
            faceTracker: {
                available: !!this.faceTracker,
                status: 'active'
            }
        };
    }
    
    /**
     * Update MediaPipe Manager options
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
        
        // Update component options
        if (this.faceDetector) {
            this.faceDetector.updateOptions({
                maxFaces: this.options.maxFaces,
                refineLandmarks: this.options.quality === 'high',
                minDetectionConfidence: this.options.quality === 'high' ? 0.7 : 0.5,
                minTrackingConfidence: this.options.quality === 'high' ? 0.7 : 0.5
            });
        }
        
        if (this.skinSegmentation) {
            this.skinSegmentation.updateOptions({
                maskBlurRadius: this.options.quality === 'high' ? 5 : 3,
                maskFeatherAmount: this.options.quality === 'high' ? 0.15 : 0.1,
                skinToneDetection: this.options.quality === 'high',
                adaptiveThresholding: this.options.quality === 'high'
            });
        }
        
        if (this.faceTracker) {
            this.faceTracker.updateOptions({
                maxFaces: this.options.maxFaces,
                stabilizationStrength: this.options.quality === 'high' ? 0.8 : 0.6,
                predictionFrames: this.options.quality === 'high' ? 5 : 3,
                smoothingWindow: this.options.quality === 'high' ? 15 : 10
            });
        }
    }
    
    /**
     * Set event callback
     */
    on(eventName, callback) {
        if (this.eventCallbacks.hasOwnProperty(eventName)) {
            this.eventCallbacks[eventName] = callback;
        }
    }
    
    /**
     * Trigger event callback
     */
    triggerEvent(eventName, data) {
        const callback = this.eventCallbacks[eventName];
        if (callback && typeof callback === 'function') {
            try {
                callback(data);
            } catch (error) {
                console.error(`Error in ${eventName} callback:`, error);
            }
        }
    }
    
    /**
     * Start continuous processing
     */
    startContinuousProcessing(videoElement, options = {}) {
        if (!this.isInitialized) {
            throw new Error('MediaPipe Manager not initialized');
        }
        
        const processingOptions = {
            ...this.options,
            ...options
        };
        
        // Set up continuous processing loop
        const processLoop = async () => {
            if (this.isProcessing) return;
            
            try {
                await this.processFrame(videoElement, processingOptions);
            } catch (error) {
                console.error('Continuous processing error:', error);
            }
            
            // Schedule next frame
            if (this.options.enableRealTimeProcessing) {
                setTimeout(processLoop, this.options.detectionInterval);
            }
        };
        
        // Start processing
        processLoop();
    }
    
    /**
     * Stop continuous processing
     */
    stopContinuousProcessing() {
        this.isProcessing = false;
    }
    
    /**
     * Get current processing status
     */
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            components: this.getComponentStatus(),
            performance: this.getPerformanceMetrics()
        };
    }
    
    /**
     * Reset MediaPipe Manager state
     */
    reset() {
        this.isProcessing = false;
        this.processingQueue = [];
        this.lastDetectionTime = 0;
        
        // Reset performance metrics
        this.performanceMetrics = {
            totalFrames: 0,
            processedFrames: 0,
            averageProcessingTime: 0,
            detectionAccuracy: 0,
            trackingStability: 0,
            memoryUsage: 0
        };
        
        // Reset components
        if (this.faceTracker) {
            this.faceTracker.destroy();
        }
        
        if (this.skinSegmentation) {
            this.skinSegmentation.destroy();
        }
    }
    
    /**
     * Clean up resources
     */
    destroy() {
        this.stopContinuousProcessing();
        
        if (this.faceDetector) {
            this.faceDetector.destroy();
        }
        
        if (this.skinSegmentation) {
            this.skinSegmentation.destroy();
        }
        
        if (this.faceTracker) {
            this.faceTracker.destroy();
        }
        
        this.isInitialized = false;
        this.isProcessing = false;
        
        // Clear event callbacks
        this.eventCallbacks = {
            onFaceDetected: null,
            onSkinMaskGenerated: null,
            onTrackingUpdated: null,
            onProcessingComplete: null,
            onError: null
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MediaPipeManager;
} else if (typeof window !== 'undefined') {
    window.MediaPipeManager = MediaPipeManager;
}

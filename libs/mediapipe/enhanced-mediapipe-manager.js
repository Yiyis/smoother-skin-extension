// Enhanced MediaPipe Integration Manager - Advanced Coordination and Performance Optimization
class EnhancedMediaPipeManager {
    constructor(options = {}) {
        this.options = {
            // Core features
            enableFaceDetection: true,
            enableSkinSegmentation: true,
            enableFaceTracking: true,
            enablePerformanceOptimization: true,
            
            // Quality settings
            quality: 'high', // 'low', 'medium', 'high', 'ultra'
            maxFaces: 1,
            
            // Performance tuning
            targetFPS: 30,
            enableFrameSkipping: true,
            enableAdaptiveQuality: true,
            enableMemoryOptimization: true,
            
            // Detection settings
            detectionInterval: 100, // ms between detections
            minDetectionConfidence: 0.7,
            minTrackingConfidence: 0.7,
            
            // Advanced features
            enableMultiScaleDetection: true,
            enableOcclusionHandling: true,
            enableStabilization: true,
            enablePrediction: true,
            
            ...options
        };
        
        // Core MediaPipe components
        this.faceDetector = null;
        this.skinSegmentation = null;
        this.faceTracker = null;
        
        // Performance and optimization
        this.performanceOptimizer = null;
        this.qualityManager = null;
        this.memoryManager = null;
        
        // Processing state
        this.isInitialized = false;
        this.isProcessing = false;
        this.processingQueue = [];
        this.lastDetectionTime = 0;
        this.frameCount = 0;
        
        // Performance metrics
        this.performanceMetrics = {
            totalFrames: 0,
            processedFrames: 0,
            skippedFrames: 0,
            averageProcessingTime: 0,
            detectionAccuracy: 0,
            trackingStability: 0,
            memoryUsage: 0,
            currentFPS: 0,
            qualityLevel: this.options.quality
        };
        
        // Event system
        this.eventCallbacks = new Map();
        this.eventQueue = [];
        
        // Error handling
        this.errorCount = 0;
        this.maxErrors = 5;
        this.errorRecoveryMode = false;
        
        // Initialize the enhanced manager
        this.initializeEnhancedManager();
    }
    
    /**
     * Initialize enhanced MediaPipe manager with all components
     */
    async initializeEnhancedManager() {
        try {
            console.log('Initializing Enhanced MediaPipe Manager...');
            
            // Initialize performance optimization systems
            if (this.options.enablePerformanceOptimization) {
                await this.initializePerformanceSystems();
            }
            
            // Initialize core MediaPipe components
            await this.initializeCoreComponents();
            
            // Initialize quality management
            if (this.options.enableAdaptiveQuality) {
                await this.initializeQualityManagement();
            }
            
            // Initialize memory management
            if (this.options.enableMemoryOptimization) {
                await this.initializeMemoryManagement();
            }
            
            // Set up event handling
            this.setupEventHandling();
            
            // Set up performance monitoring
            this.setupPerformanceMonitoring();
            
            this.isInitialized = true;
            console.log('Enhanced MediaPipe Manager initialized successfully');
            
            // Trigger initialization event
            this.triggerEvent('onInitialized', {
                components: this.getComponentStatus(),
                performance: this.getPerformanceMetrics()
            });
            
        } catch (error) {
            console.error('Failed to initialize Enhanced MediaPipe Manager:', error);
            this.isInitialized = false;
            this.triggerEvent('onError', error);
            throw error;
        }
    }
    
    /**
     * Initialize performance optimization systems
     */
    async initializePerformanceSystems() {
        // Performance optimizer for adaptive quality and frame skipping
        this.performanceOptimizer = {
            frameSkipThreshold: 16.67, // 60fps threshold
            qualityAdjustmentThreshold: 33.33, // 30fps threshold
            memoryThreshold: 0.8, // 80% memory usage threshold
            
            shouldSkipFrame: (processingTime, currentFPS) => {
                if (!this.options.enableFrameSkipping) return false;
                return processingTime > this.frameSkipThreshold || currentFPS < 25;
            },
            
            shouldReduceQuality: (processingTime, memoryUsage) => {
                if (!this.options.enableAdaptiveQuality) return false;
                return processingTime > this.qualityAdjustmentThreshold || memoryUsage > this.memoryThreshold;
            },
            
            getOptimalQuality: (performanceMetrics) => {
                const { averageProcessingTime, memoryUsage, currentFPS } = performanceMetrics;
                
                if (averageProcessingTime > 50 || memoryUsage > 0.9 || currentFPS < 20) {
                    return 'low';
                } else if (averageProcessingTime > 30 || memoryUsage > 0.7 || currentFPS < 25) {
                    return 'medium';
                } else if (averageProcessingTime > 20 || memoryUsage > 0.5 || currentFPS < 30) {
                    return 'high';
                } else {
                    return 'ultra';
                }
            }
        };
    }
    
    /**
     * Initialize core MediaPipe components
     */
    async initializeCoreComponents() {
        // Initialize face detector with enhanced options
        if (this.options.enableFaceDetection) {
            this.faceDetector = new MediaPipeFaceDetector({
                maxFaces: this.options.maxFaces,
                refineLandmarks: this.options.quality !== 'low',
                minDetectionConfidence: this.options.minDetectionConfidence,
                minTrackingConfidence: this.options.minTrackingConfidence,
                enableMultiScale: this.options.enableMultiScaleDetection
            });
            
            // Wait for initialization
            await this.waitForComponentInitialization(this.faceDetector, 'Face Detector');
        }
        
        // Initialize skin segmentation with quality-based options
        if (this.options.enableSkinSegmentation) {
            this.skinSegmentation = new SkinSegmentation({
                maskBlurRadius: this.getQualityBasedValue([2, 3, 5, 7]),
                maskFeatherAmount: this.getQualityBasedValue([0.05, 0.1, 0.15, 0.2]),
                preserveFeatures: true,
                skinToneDetection: this.options.quality !== 'low',
                adaptiveThresholding: this.options.quality !== 'low'
            });
        }
        
        // Initialize face tracker with advanced features
        if (this.options.enableFaceTracking) {
            this.faceTracker = new FaceTracker({
                maxFaces: this.options.maxFaces,
                stabilizationStrength: this.getQualityBasedValue([0.5, 0.6, 0.8, 0.9]),
                predictionFrames: this.getQualityBasedValue([2, 3, 5, 7]),
                smoothingWindow: this.getQualityBasedValue([8, 10, 15, 20]),
                enablePrediction: this.options.enablePrediction,
                enableSmoothing: this.options.enableStabilization,
                enableOcclusionHandling: this.options.enableOcclusionHandling
            });
        }
    }
    
    /**
     * Initialize quality management system
     */
    async initializeQualityManagement() {
        this.qualityManager = {
            currentQuality: this.options.quality,
            qualityLevels: ['low', 'medium', 'high', 'ultra'],
            qualityMetrics: {
                low: { maxProcessingTime: 50, targetFPS: 20, memoryLimit: 0.9 },
                medium: { maxProcessingTime: 30, targetFPS: 25, memoryLimit: 0.7 },
                high: { maxProcessingTime: 20, targetFPS: 30, memoryLimit: 0.5 },
                ultra: { maxProcessingTime: 15, targetFPS: 60, memoryLimit: 0.3 }
            },
            
            adjustQuality: (performanceMetrics) => {
                const optimalQuality = this.performanceOptimizer.getOptimalQuality(performanceMetrics);
                if (optimalQuality !== this.currentQuality) {
                    this.updateQuality(optimalQuality);
                }
            },
            
            updateQuality: (newQuality) => {
                if (this.qualityLevels.includes(newQuality) && newQuality !== this.currentQuality) {
                    console.log(`Adjusting quality from ${this.currentQuality} to ${newQuality}`);
                    this.currentQuality = newQuality;
                    this.performanceMetrics.qualityLevel = newQuality;
                    
                    // Update component options based on new quality
                    this.updateComponentQuality(newQuality);
                    
                    // Trigger quality change event
                    this.triggerEvent('onQualityChanged', {
                        previousQuality: this.options.quality,
                        newQuality: newQuality,
                        reason: 'performance_optimization'
                    });
                }
            }
        };
    }
    
    /**
     * Initialize memory management system
     */
    async initializeMemoryManagement() {
        this.memoryManager = {
            memoryThresholds: {
                warning: 0.7,    // 70% memory usage
                critical: 0.9,   // 90% memory usage
                emergency: 0.95  // 95% memory usage
            },
            
            checkMemoryUsage: () => {
                const memoryUsage = this.estimateMemoryUsage();
                const normalizedUsage = memoryUsage / (performance.memory?.jsHeapSizeLimit || 2147483648);
                
                if (normalizedUsage > this.memoryThresholds.emergency) {
                    this.handleMemoryEmergency();
                } else if (normalizedUsage > this.memoryThresholds.critical) {
                    this.handleMemoryCritical();
                } else if (normalizedUsage > this.memoryThresholds.warning) {
                    this.handleMemoryWarning();
                }
                
                return normalizedUsage;
            },
            
            handleMemoryWarning: () => {
                console.warn('Memory usage high, optimizing...');
                this.triggerEvent('onMemoryWarning', { usage: this.estimateMemoryUsage() });
            },
            
            handleMemoryCritical: () => {
                console.warn('Memory usage critical, reducing quality...');
                this.qualityManager.updateQuality('medium');
                this.triggerEvent('onMemoryCritical', { usage: this.estimateMemoryUsage() });
            },
            
            handleMemoryEmergency: () => {
                console.error('Memory usage emergency, switching to low quality...');
                this.qualityManager.updateQuality('low');
                this.triggerEvent('onMemoryEmergency', { usage: this.estimateMemoryUsage() });
            }
        };
    }
    
    /**
     * Enhanced frame processing with performance optimization
     */
    async processFrame(videoElement, options = {}) {
        if (!this.isInitialized) {
            throw new Error('Enhanced MediaPipe Manager not initialized');
        }
        
        const startTime = performance.now();
        const frameOptions = { ...this.options, ...options };
        
        try {
            // Check if we should process this frame
            if (!this.shouldProcessFrame()) {
                this.performanceMetrics.skippedFrames++;
                return null;
            }
            
            this.isProcessing = true;
            this.performanceMetrics.totalFrames++;
            this.frameCount++;
            
            // Memory check
            if (this.options.enableMemoryOptimization) {
                this.memoryManager.checkMemoryUsage();
            }
            
            // Step 1: Face Detection with error handling
            let detectionResults = null;
            if (this.faceDetector && frameOptions.enableFaceDetection) {
                try {
                    detectionResults = await this.faceDetector.detectFaces(videoElement);
                    
                    if (detectionResults.faces.length > 0) {
                        this.triggerEvent('onFaceDetected', detectionResults);
                    }
                } catch (error) {
                    console.warn('Face detection failed, using previous results:', error);
                    detectionResults = this.getLastSuccessfulDetection();
                }
            }
            
            // Step 2: Face Tracking with stabilization
            let trackingResults = null;
            if (this.faceTracker && frameOptions.enableFaceTracking && detectionResults) {
                try {
                    trackingResults = this.faceTracker.processDetectionResults(
                        detectionResults.faces,
                        detectionResults.timestamp
                    );
                    
                    this.triggerEvent('onTrackingUpdated', trackingResults);
                } catch (error) {
                    console.warn('Face tracking failed:', error);
                }
            }
            
            // Step 3: Skin Segmentation with quality optimization
            let skinMasks = null;
            if (this.skinSegmentation && frameOptions.enableSkinSegmentation && detectionResults) {
                try {
                    skinMasks = await this.generateEnhancedSkinMasks(
                        detectionResults.faces,
                        videoElement,
                        trackingResults
                    );
                    
                    this.triggerEvent('onSkinMaskGenerated', skinMasks);
                } catch (error) {
                    console.warn('Skin segmentation failed:', error);
                }
            }
            
            // Update performance metrics
            const processingTime = performance.now() - startTime;
            this.updatePerformanceMetrics(processingTime);
            
            // Quality adjustment based on performance
            if (this.options.enableAdaptiveQuality && this.qualityManager) {
                this.qualityManager.adjustQuality(this.performanceMetrics);
            }
            
            // Create comprehensive result
            const result = {
                faces: detectionResults?.faces || [],
                skinMasks: skinMasks || [],
                tracking: trackingResults || null,
                processingTime,
                timestamp: Date.now(),
                quality: this.qualityManager?.currentQuality || this.options.quality,
                frameNumber: this.frameCount,
                performance: this.getPerformanceMetrics()
            };
            
            this.triggerEvent('onProcessingComplete', result);
            this.lastDetectionTime = Date.now();
            
            return result;
            
        } catch (error) {
            this.handleProcessingError(error);
            throw error;
        } finally {
            this.isProcessing = false;
        }
    }
    
    /**
     * Enhanced skin mask generation with quality optimization
     */
    async generateEnhancedSkinMasks(faces, videoElement, trackingResults) {
        if (!this.skinSegmentation || faces.length === 0) {
            return [];
        }
        
        const skinMasks = [];
        const currentQuality = this.qualityManager?.currentQuality || this.options.quality;
        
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
                
                // Generate enhanced skin mask with quality-based options
                const skinMask = this.skinSegmentation.generateEnhancedSkinMask(
                    faceData,
                    videoElement,
                    {
                        quality: currentQuality,
                        enableOptimization: true,
                        preserveFeatures: true
                    }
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
     * Advanced performance monitoring and optimization
     */
    setupPerformanceMonitoring() {
        // Monitor performance every second
        setInterval(() => {
            if (this.isProcessing) {
                // Update FPS calculation
                const now = performance.now();
                const timeDiff = now - this.lastFrameTime;
                this.performanceMetrics.currentFPS = 1000 / timeDiff;
                this.lastFrameTime = now;
                
                // Memory monitoring
                if (this.options.enableMemoryOptimization) {
                    this.performanceMetrics.memoryUsage = this.estimateMemoryUsage();
                }
                
                // Performance optimization
                if (this.options.enablePerformanceOptimization) {
                    this.optimizePerformance();
                }
            }
        }, 1000);
    }
    
    /**
     * Performance optimization based on metrics
     */
    optimizePerformance() {
        const { currentFPS, averageProcessingTime, memoryUsage } = this.performanceMetrics;
        
        // Frame skipping optimization
        if (this.options.enableFrameSkipping && currentFPS < 25) {
            this.options.detectionInterval = Math.min(200, this.options.detectionInterval + 10);
        }
        
        // Quality optimization
        if (this.options.enableAdaptiveQuality && this.qualityManager) {
            this.qualityManager.adjustQuality(this.performanceMetrics);
        }
        
        // Memory optimization
        if (this.options.enableMemoryOptimization && memoryUsage > 0.8) {
            this.cleanupUnusedResources();
        }
    }
    
    /**
     * Enhanced error handling with recovery mechanisms
     */
    handleProcessingError(error) {
        this.errorCount++;
        console.error(`Frame processing error (${this.errorCount}/${this.maxErrors}):`, error);
        
        if (this.errorCount >= this.maxErrors) {
            this.enterErrorRecoveryMode();
        }
        
        this.triggerEvent('onError', {
            error: error,
            errorCount: this.errorCount,
            timestamp: Date.now()
        });
    }
    
    /**
     * Error recovery mode with degraded functionality
     */
    enterErrorRecoveryMode() {
        console.warn('Entering error recovery mode...');
        this.errorRecoveryMode = true;
        
        // Reduce quality to minimum
        if (this.qualityManager) {
            this.qualityManager.updateQuality('low');
        }
        
        // Increase detection interval
        this.options.detectionInterval = Math.min(500, this.options.detectionInterval * 2);
        
        // Disable advanced features
        this.options.enableMultiScaleDetection = false;
        this.options.enableOcclusionHandling = false;
        
        this.triggerEvent('onErrorRecoveryMode', {
            quality: 'low',
            detectionInterval: this.options.detectionInterval
        });
        
        // Reset error count after recovery period
        setTimeout(() => {
            this.errorCount = 0;
            this.errorRecoveryMode = false;
            console.log('Exiting error recovery mode');
        }, 10000);
    }
    
    /**
     * Utility methods
     */
    getQualityBasedValue(values) {
        const qualityIndex = ['low', 'medium', 'high', 'ultra'].indexOf(this.options.quality);
        return values[Math.min(qualityIndex, values.length - 1)] || values[0];
    }
    
    waitForComponentInitialization(component, name) {
        return new Promise((resolve) => {
            const checkInit = () => {
                if (component.isInitialized) {
                    console.log(`${name} initialized successfully`);
                    resolve();
                } else {
                    setTimeout(checkInit, 100);
                }
            };
            checkInit();
        });
    }
    
    getLastSuccessfulDetection() {
        // Return last successful detection results for fallback
        return this.lastDetectionResults || { faces: [], timestamp: Date.now() };
    }
    
    cleanupUnusedResources() {
        // Clean up unused textures, canvases, and other resources
        if (this.skinSegmentation) {
            this.skinSegmentation.cleanupUnusedMasks();
        }
        
        if (this.faceTracker) {
            this.faceTracker.cleanupOldTracks();
        }
        
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
        }
    }
    
    // ... existing methods from the original MediaPipeManager ...
    
    shouldProcessFrame() {
        if (!this.options.enableRealTimeProcessing) {
            return true;
        }
        
        const now = Date.now();
        const timeSinceLastDetection = now - this.lastDetectionTime;
        
        return timeSinceLastDetection >= this.options.detectionInterval;
    }
    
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
    }
    
    estimateMemoryUsage() {
        if (performance.memory) {
            return performance.memory.usedJSHeapSize;
        }
        
        // Fallback estimation
        let estimatedMemory = 0;
        
        if (this.faceDetector) {
            estimatedMemory += this.faceDetector.currentFaces.length * 1024;
        }
        
        if (this.skinSegmentation) {
            estimatedMemory += this.skinSegmentation.skinMasks.size * 51200;
        }
        
        if (this.faceTracker) {
            estimatedMemory += this.faceTracker.trackedFaces.size * 2048;
        }
        
        return estimatedMemory;
    }
    
    getPerformanceMetrics() {
        return {
            ...this.performanceMetrics,
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            errorRecoveryMode: this.errorRecoveryMode,
            componentStatus: this.getComponentStatus()
        };
    }
    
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
                initialized: this.faceTracker?.isInitialized || false,
                status: this.faceTracker?.isInitialized ? 'active' : 'inactive'
            },
            performanceOptimizer: {
                available: !!this.performanceOptimizer,
                status: 'active'
            },
            qualityManager: {
                available: !!this.qualityManager,
                currentQuality: this.qualityManager?.currentQuality || this.options.quality,
                status: 'active'
            },
            memoryManager: {
                available: !!this.memoryManager,
                status: 'active'
            }
        };
    }
    
    // Event handling methods
    on(eventName, callback) {
        if (!this.eventCallbacks.has(eventName)) {
            this.eventCallbacks.set(eventName, []);
        }
        this.eventCallbacks.get(eventName).push(callback);
    }
    
    triggerEvent(eventName, data) {
        const callbacks = this.eventCallbacks.get(eventName);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Error in ${eventName} callback:`, error);
                }
            });
        }
    }
    
    // Lifecycle methods
    startContinuousProcessing(videoElement, options = {}) {
        if (!this.isInitialized) {
            throw new Error('Enhanced MediaPipe Manager not initialized');
        }
        
        const processingOptions = { ...this.options, ...options };
        
        const processLoop = async () => {
            if (this.isProcessing) return;
            
            try {
                await this.processFrame(videoElement, processingOptions);
            } catch (error) {
                console.error('Continuous processing error:', error);
            }
            
            if (this.options.enableRealTimeProcessing) {
                setTimeout(processLoop, this.options.detectionInterval);
            }
        };
        
        processLoop();
    }
    
    stopContinuousProcessing() {
        this.isProcessing = false;
    }
    
    getStatus() {
        return {
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            errorRecoveryMode: this.errorRecoveryMode,
            components: this.getComponentStatus(),
            performance: this.getPerformanceMetrics()
        };
    }
    
    reset() {
        this.isProcessing = false;
        this.processingQueue = [];
        this.lastDetectionTime = 0;
        this.frameCount = 0;
        this.errorCount = 0;
        this.errorRecoveryMode = false;
        
        // Reset performance metrics
        this.performanceMetrics = {
            totalFrames: 0,
            processedFrames: 0,
            skippedFrames: 0,
            averageProcessingTime: 0,
            detectionAccuracy: 0,
            trackingStability: 0,
            memoryUsage: 0,
            currentFPS: 0,
            qualityLevel: this.options.quality
        };
        
        // Reset components
        if (this.faceTracker) {
            this.faceTracker.reset();
        }
        
        if (this.skinSegmentation) {
            this.skinSegmentation.reset();
        }
        
        // Reset quality to original
        if (this.qualityManager) {
            this.qualityManager.updateQuality(this.options.quality);
        }
    }
    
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
        this.errorRecoveryMode = false;
        
        // Clear event callbacks
        this.eventCallbacks.clear();
        
        // Clear intervals
        if (this.performanceMonitoringInterval) {
            clearInterval(this.performanceMonitoringInterval);
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EnhancedMediaPipeManager;
} else if (typeof window !== 'undefined') {
    window.EnhancedMediaPipeManager = EnhancedMediaPipeManager;
}

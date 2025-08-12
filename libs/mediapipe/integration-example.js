// Enhanced MediaPipe Integration Example - Complete Usage Guide
class MediaPipeIntegrationExample {
    constructor() {
        this.mediaPipeManager = null;
        this.videoElement = null;
        this.outputCanvas = null;
        this.isRunning = false;
        
        // AI Beautification Pipeline
        this.beautificationPipeline = null;
        
        // UI controls
        this.controls = {
            quality: 'high',
            smoothing: 0.5,
            enableTracking: true,
            enableOptimization: true,
            beautificationIntensity: 0.6,
            enableFeaturePreservation: true
        };
        
        this.init();
    }
    
    async init() {
        try {
            // Initialize enhanced MediaPipe manager
            this.mediaPipeManager = new EnhancedMediaPipeManager({
                quality: this.controls.quality,
                enablePerformanceOptimization: this.controls.enableOptimization,
                enableAdaptiveQuality: true,
                enableMemoryOptimization: true,
                targetFPS: 30,
                maxFaces: 1
            });
            
            // Initialize AI Beautification Pipeline
            this.beautificationPipeline = new AIBeautificationPipeline({
                smoothingIntensity: this.controls.smoothing,
                quality: this.controls.quality,
                enableAdaptiveQuality: true,
                enableRealTimeOptimization: true,
                preserveFeatures: this.controls.enableFeaturePreservation,
                featurePreservationStrength: 0.8
            });
            
            // Set up event handlers
            this.setupEventHandlers();
            
            // Wait for initialization
            await this.waitForInitialization();
            
            console.log('MediaPipe integration ready');
            
        } catch (error) {
            console.error('Failed to initialize MediaPipe integration:', error);
        }
    }
    
    setupEventHandlers() {
        // Face detection events
        this.mediaPipeManager.on('onFaceDetected', (data) => {
            console.log('Face detected:', data.faces.length);
            this.updateFaceCount(data.faces.length);
        });
        
        // Skin mask events
        this.mediaPipeManager.on('onSkinMaskGenerated', (data) => {
            this.applySkinSmoothing(data.skinMasks);
        });
        
        // Tracking events
        this.mediaPipeManager.on('onTrackingUpdated', (data) => {
            this.updateTrackingDisplay(data);
        });
        
        // Processing events
        this.mediaPipeManager.on('onProcessingComplete', (data) => {
            this.updatePerformanceDisplay(data.performance);
        });
        
        // Quality change events
        this.mediaPipeManager.on('onQualityChanged', (data) => {
            console.log(`Quality changed to: ${data.newQuality}`);
            this.updateQualityIndicator(data.newQuality);
        });
        
        // Error events
        this.mediaPipeManager.on('onError', (data) => {
            console.error('MediaPipe error:', data);
            this.handleError(data);
        });
        
        // Memory events
        this.mediaPipeManager.on('onMemoryWarning', (data) => {
            this.showMemoryWarning(data.usage);
        });
    }
    
    async waitForInitialization() {
        return new Promise((resolve) => {
            const checkInit = () => {
                if (this.mediaPipeManager.isInitialized) {
                    resolve();
                } else {
                    setTimeout(checkInit, 100);
                }
            };
            checkInit();
        });
    }
    
    startProcessing(videoElement, outputCanvas) {
        if (!this.mediaPipeManager.isInitialized) {
            throw new Error('MediaPipe manager not initialized');
        }
        
        this.videoElement = videoElement;
        this.outputCanvas = outputCanvas;
        this.isRunning = true;
        
        // Start continuous processing
        this.mediaPipeManager.startContinuousProcessing(videoElement, {
            quality: this.controls.quality,
            enableFaceDetection: true,
            enableSkinSegmentation: true,
            enableFaceTracking: this.controls.enableTracking
        });
        
        console.log('Started MediaPipe processing');
    }
    
    stopProcessing() {
        if (this.mediaPipeManager) {
            this.mediaPipeManager.stopContinuousProcessing();
        }
        this.isRunning = false;
        console.log('Stopped MediaPipe processing');
    }
    
    updateQuality(newQuality) {
        if (this.mediaPipeManager && this.mediaPipeManager.qualityManager) {
            this.mediaPipeManager.qualityManager.updateQuality(newQuality);
            this.controls.quality = newQuality;
        }
    }
    
    updateSmoothing(intensity) {
        this.controls.smoothing = intensity;
        // Update skin segmentation options
        if (this.mediaPipeManager && this.mediaPipeManager.skinSegmentation) {
            this.mediaPipeManager.skinSegmentation.updateOptions({
                maskBlurRadius: Math.floor(intensity * 10),
                maskFeatherAmount: intensity * 0.3
            });
        }
    }
    
    toggleTracking(enabled) {
        this.controls.enableTracking = enabled;
        if (this.mediaPipeManager) {
            this.mediaPipeManager.updateOptions({
                enableFaceTracking: enabled
            });
        }
    }
    
    toggleOptimization(enabled) {
        this.controls.enableOptimization = enabled;
        if (this.mediaPipeManager) {
            this.mediaPipeManager.updateOptions({
                enablePerformanceOptimization: enabled,
                enableAdaptiveQuality: enabled,
                enableMemoryOptimization: enabled
            });
        }
    }
    
    /**
     * Apply skin smoothing using the AI Beautification Pipeline
     */
    async applySkinSmoothing(skinMasks) {
        if (!this.beautificationPipeline || !this.videoElement || !this.outputCanvas) {
            return;
        }
        
        try {
            // Process beautification with current controls
            const result = await this.beautificationPipeline.processBeautification(
                this.videoElement,
                skinMasks,
                {
                    smoothingIntensity: this.controls.smoothing,
                    beautificationIntensity: this.controls.beautificationIntensity,
                    preserveFeatures: this.controls.enableFeaturePreservation,
                    quality: this.controls.quality
                }
            );
            
            // Display the result
            if (result && result.result) {
                const ctx = this.outputCanvas.getContext('2d');
                ctx.clearRect(0, 0, this.outputCanvas.width, this.outputCanvas.height);
                ctx.drawImage(result.result, 0, 0, this.outputCanvas.width, this.outputCanvas.height);
                
                // Update performance metrics
                this.updatePerformanceDisplay({
                    currentFPS: 1000 / result.processingTime,
                    memoryUsage: performance.memory ? performance.memory.usedJSHeapSize : 0,
                    averageProcessingTime: result.processingTime
                });
            }
            
        } catch (error) {
            console.error('Skin smoothing failed:', error);
            this.handleError({ error });
        }
    }
    
    /**
     * Update beautification intensity
     */
    updateBeautificationIntensity(intensity) {
        this.controls.beautificationIntensity = Math.max(0, Math.min(1, intensity));
        
        if (this.beautificationPipeline) {
            this.beautificationPipeline.updateOptions({
                smoothingIntensity: this.controls.smoothing,
                enableSkinToneEnhancement: this.controls.beautificationIntensity > 0.3,
                enablePoreReduction: this.controls.beautificationIntensity > 0.5,
                enableWrinkleSmoothing: this.controls.beautificationIntensity > 0.6,
                enableBlemishRemoval: this.controls.beautificationIntensity > 0.7
            });
        }
    }
    
    /**
     * Toggle feature preservation
     */
    toggleFeaturePreservation(enabled) {
        this.controls.enableFeaturePreservation = enabled;
        
        if (this.beautificationPipeline) {
            this.beautificationPipeline.updateOptions({
                preserveFeatures: enabled,
                featurePreservationStrength: enabled ? 0.8 : 0.0
            });
        }
    }
    
    /**
     * Get beautification pipeline status
     */
    getBeautificationStatus() {
        if (!this.beautificationPipeline) {
            return { initialized: false, processing: false };
        }
        
        return {
            initialized: this.beautificationPipeline.isInitialized,
            processing: this.beautificationPipeline.isProcessing,
            performance: this.beautificationPipeline.getPerformanceMetrics(),
            options: this.beautificationPipeline.options
        };
    }
    
    // UI update methods
    updateFaceCount(count) {
        const faceCountElement = document.getElementById('face-count');
        if (faceCountElement) {
            faceCountElement.textContent = count;
        }
    }
    
    updateQualityIndicator(quality) {
        const qualityElement = document.getElementById('quality-indicator');
        if (qualityElement) {
            qualityElement.textContent = quality.toUpperCase();
            qualityElement.className = `quality-${quality}`;
        }
    }
    
    updatePerformanceDisplay(performance) {
        const fpsElement = document.getElementById('fps-display');
        const memoryElement = document.getElementById('memory-usage');
        const processingElement = document.getElementById('processing-time');
        
        if (fpsElement) {
            fpsElement.textContent = Math.round(performance.currentFPS);
        }
        
        if (memoryElement) {
            const memoryMB = (performance.memoryUsage / 1024 / 1024).toFixed(1);
            memoryElement.textContent = `${memoryMB} MB`;
        }
        
        if (processingElement) {
            processingElement.textContent = `${performance.averageProcessingTime.toFixed(1)}ms`;
        }
    }
    
    updateTrackingDisplay(trackingData) {
        const trackingElement = document.getElementById('tracking-status');
        if (trackingElement) {
            const quality = trackingData.metrics.averageTrackingQuality || 0;
            trackingElement.textContent = `${(quality * 100).toFixed(0)}%`;
        }
    }
    
    showMemoryWarning(usage) {
        const warningElement = document.getElementById('memory-warning');
        if (warningElement) {
            warningElement.style.display = 'block';
            warningElement.textContent = `High memory usage: ${(usage / 1024 / 1024).toFixed(1)} MB`;
            
            setTimeout(() => {
                warningElement.style.display = 'none';
            }, 3000);
        }
    }
    
    handleError(errorData) {
        const errorElement = document.getElementById('error-display');
        if (errorElement) {
            errorElement.style.display = 'block';
            errorElement.textContent = `Error: ${errorData.error.message}`;
            
            setTimeout(() => {
                errorElement.style.display = 'none';
            }, 5000);
        }
    }
    
    // Utility methods
    getStatus() {
        return this.mediaPipeManager ? this.mediaPipeManager.getStatus() : null;
    }
    
    getPerformanceMetrics() {
        return this.mediaPipeManager ? this.mediaPipeManager.getPerformanceMetrics() : null;
    }
    
    reset() {
        if (this.mediaPipeManager) {
            this.mediaPipeManager.reset();
        }
    }
    
    destroy() {
        if (this.mediaPipeManager) {
            this.mediaPipeManager.destroy();
        }
        this.isRunning = false;
    }
}

// Usage example
function createMediaPipeIntegration() {
    const integration = new MediaPipeIntegrationExample();
    
    // Example: Start processing when video is ready
    const video = document.querySelector('video');
    const canvas = document.querySelector('canvas');
    
    if (video && canvas) {
        video.addEventListener('loadedmetadata', () => {
            integration.startProcessing(video, canvas);
        });
    }
    
    return integration;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MediaPipeIntegrationExample;
} else if (typeof window !== 'undefined') {
    window.MediaPipeIntegrationExample = MediaPipeIntegrationExample;
}

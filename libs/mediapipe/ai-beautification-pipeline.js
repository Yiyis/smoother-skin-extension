// AI Beautification Pipeline - Advanced Skin Smoothing and Beautification
class AIBeautificationPipeline {
    constructor(options = {}) {
        this.options = {
            // Core beautification settings
            smoothingIntensity: 0.5,        // 0.0 to 1.0
            blurRadius: 3,                  // Gaussian blur radius
            featherAmount: 0.15,           // Edge feathering
            preserveFeatures: true,         // Preserve eyes, mouth, nose
            
            // Advanced filters
            enableSkinToneEnhancement: true,
            enablePoreReduction: true,
            enableWrinkleSmoothing: true,
            enableBlemishRemoval: true,
            
            // Quality and performance
            quality: 'high',                // 'low', 'medium', 'high', 'ultra'
            enableAdaptiveQuality: true,
            enableRealTimeOptimization: true,
            
            // Feature preservation settings
            featurePreservationStrength: 0.8,
            eyeRegionBuffer: 0.1,          // Buffer around eyes
            mouthRegionBuffer: 0.15,       // Buffer around mouth
            noseRegionBuffer: 0.12,        // Buffer around nose
            
            // Performance thresholds
            targetFPS: 30,
            maxProcessingTime: 33,         // ms per frame
            qualityDegradationThreshold: 0.8, // Performance threshold for quality reduction
            qualityImprovementThreshold: 0.6, // Performance threshold for quality improvement
            
            ...options
        };
        
        // Processing state
        this.isInitialized = false;
        this.isProcessing = false;
        
        // Canvas and WebGL contexts
        this.canvas = null;
        this.ctx = null;
        this.gl = null;
        this.programs = new Map();
        this.textures = new Map();
        
        // Filter pipelines
        this.filters = {
            skinSmoothing: null,
            featurePreservation: null,
            skinToneEnhancement: null,
            poreReduction: null,
            wrinkleSmoothing: null,
            blemishRemoval: null
        };
        
        // Performance tracking
        this.performanceMetrics = {
            totalFrames: 0,
            processedFrames: 0,
            averageProcessingTime: 0,
            currentQuality: this.options.quality,
            frameRateHistory: [],
            processingTimeHistory: [],
            qualityHistory: []
        };
        
        // Performance monitoring
        this.performanceMonitor = {
            lastFrameTime: 0,
            frameCount: 0,
            fpsUpdateInterval: 1000, // Update FPS every second
            lastFpsUpdate: 0
        };
        
        // Initialize the pipeline
        this.initializePipeline();
    }
    
    /**
     * Initialize the beautification pipeline
     */
    async initializePipeline() {
        try {
            console.log('Initializing AI Beautification Pipeline...');
            
            // Create canvas for processing
            this.canvas = document.createElement('canvas');
            this.ctx = this.canvas.getContext('2d');
            
            // Initialize WebGL if available
            if (this.options.quality !== 'low') {
                await this.initializeWebGL();
            }
            
            // Initialize filter pipelines
            await this.initializeFilters();
            
            this.isInitialized = true;
            console.log('AI Beautification Pipeline initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize AI Beautification Pipeline:', error);
            this.isInitialized = false;
            throw error;
        }
    }
    
    /**
     * Initialize WebGL context for advanced filtering
     */
    async initializeWebGL() {
        try {
            this.gl = this.canvas.getContext('webgl2') || this.canvas.getContext('webgl');
            
            if (!this.gl) {
                console.warn('WebGL not available, falling back to 2D canvas');
                return;
            }
            
            // Set up WebGL context
            this.gl.enable(this.gl.BLEND);
            this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
            
            // Create shader programs for different filters
            await this.createShaderPrograms();
            
            console.log('WebGL initialized for beautification pipeline');
            
        } catch (error) {
            console.warn('WebGL initialization failed:', error);
        }
    }
    
    /**
     * Create WebGL shader programs for advanced filtering
     */
    async createShaderPrograms() {
        // Skin smoothing shader
        const smoothingVertexShader = `
            attribute vec2 a_position;
            attribute vec2 a_texCoord;
            varying vec2 v_texCoord;
            
            void main() {
                gl_Position = vec4(a_position, 0.0, 1.0);
                v_texCoord = a_texCoord;
            }
        `;
        
        const smoothingFragmentShader = `
            precision mediump float;
            uniform sampler2D u_texture;
            uniform float u_intensity;
            uniform float u_blurRadius;
            uniform vec2 u_resolution;
            varying vec2 v_texCoord;
            
            void main() {
                vec2 texelSize = 1.0 / u_resolution;
                vec4 color = vec4(0.0);
                float totalWeight = 0.0;
                
                // Gaussian blur for skin smoothing
                for (int i = -2; i <= 2; i++) {
                    for (int j = -2; j <= 2; j++) {
                        vec2 offset = vec2(float(i), float(j)) * texelSize * u_blurRadius;
                        float weight = exp(-(float(i*i + j*j)) / (2.0 * u_blurRadius * u_blurRadius));
                        
                        color += texture2D(u_texture, v_texCoord + offset) * weight;
                        totalWeight += weight;
                    }
                }
                
                color = color / totalWeight;
                
                // Apply intensity-based smoothing
                vec4 original = texture2D(u_texture, v_texCoord);
                gl_FragColor = mix(original, color, u_intensity);
            }
        `;
        
        // Feature preservation shader
        const preservationFragmentShader = `
            precision mediump float;
            uniform sampler2D u_texture;
            uniform sampler2D u_featureMask;
            uniform float u_preservationStrength;
            varying vec2 v_texCoord;
            
            void main() {
                vec4 color = texture2D(u_texture, v_texCoord);
                vec4 featureMask = texture2D(u_featureMask, v_texCoord);
                
                // Preserve features based on mask
                float preservationFactor = featureMask.r * u_preservationStrength;
                gl_FragColor = mix(color, color * (1.0 - preservationFactor), preservationFactor);
            }
        `;
        
        // Create programs
        this.filters.skinSmoothing = this.createProgram(smoothingVertexShader, smoothingFragmentShader);
        this.filters.featurePreservation = this.createProgram(smoothingVertexShader, preservationFragmentShader);
        
        console.log('WebGL shader programs created');
    }
    
    /**
     * Initialize filter pipelines
     */
    async initializeFilters() {
        // Initialize each filter based on quality and options
        if (this.options.enableSkinToneEnhancement) {
            this.filters.skinToneEnhancement = new SkinToneEnhancementFilter(this.options);
        }
        
        if (this.options.enablePoreReduction) {
            this.filters.poreReduction = new PoreReductionFilter(this.options);
        }
        
        if (this.options.enableWrinkleSmoothing) {
            this.filters.wrinkleSmoothing = new WrinkleSmoothingFilter(this.options);
        }
        
        if (this.options.enableBlemishRemoval) {
            this.filters.blemishRemoval = new BlemishRemovalFilter(this.options);
        }
    }
    
    /**
     * Main beautification processing method
     */
    async processBeautification(videoElement, skinMasks, options = {}) {
        if (!this.isInitialized) {
            throw new Error('AI Beautification Pipeline not initialized');
        }
        
        const startTime = performance.now();
        const processingOptions = { ...this.options, ...options };
        
        try {
            this.isProcessing = true;
            this.performanceMetrics.totalFrames++;
            
            // Step 1: Create feature preservation mask
            const featureMask = this.createFeaturePreservationMask(skinMasks, videoElement);
            
            // Step 2: Apply skin smoothing with feature preservation
            const smoothedResult = await this.applySkinSmoothing(
                videoElement, 
                skinMasks, 
                featureMask, 
                processingOptions
            );
            
            // Step 3: Apply additional beautification filters
            const beautifiedResult = await this.applyBeautificationFilters(
                smoothedResult,
                skinMasks,
                processingOptions
            );
            
            // Step 4: Final composition and blending
            const finalResult = this.composeFinalResult(
                videoElement,
                beautifiedResult,
                skinMasks,
                featureMask,
                processingOptions
            );
            
            // Update performance metrics
            const processingTime = performance.now() - startTime;
            this.updatePerformanceMetrics(processingTime);
            
            return {
                result: finalResult,
                featureMask: featureMask,
                processingTime: processingTime,
                quality: processingOptions.quality,
                filtersApplied: Object.keys(this.filters).filter(key => this.filters[key])
            };
            
        } catch (error) {
            console.error('Beautification processing failed:', error);
            throw error;
        } finally {
            this.isProcessing = false;
        }
    }
    
    /**
     * Create feature preservation mask to protect eyes, mouth, and nose
     */
    createFeaturePreservationMask(skinMasks, videoElement) {
        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth || 640;
        canvas.height = videoElement.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Create feature preservation mask
        ctx.fillStyle = 'rgba(255, 255, 255, 0)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // For each skin mask, identify and protect facial features
        skinMasks.forEach(skinMask => {
            if (skinMask.face && skinMask.face.landmarks) {
                this.drawFeatureProtection(ctx, skinMask.face.landmarks, canvas.width, canvas.height);
            }
        });
        
        return canvas;
    }
    
    /**
     * Draw feature protection zones around eyes, mouth, and nose
     */
    drawFeatureProtection(ctx, landmarks, width, height) {
        const featureRegions = this.defineFeatureRegions(landmarks, width, height);
        
        // Draw protection zones with gradient falloff
        featureRegions.forEach(region => {
            const gradient = ctx.createRadialGradient(
                region.centerX, region.centerY, 0,
                region.centerX, region.centerY, region.radius
            );
            
            gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.8)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(region.centerX, region.centerY, region.radius, 0, 2 * Math.PI);
            ctx.fill();
        });
    }
    
    /**
     * Define feature regions based on MediaPipe landmarks
     */
    defineFeatureRegions(landmarks, width, height) {
        const regions = [];
        
        // Eye regions (MediaPipe landmarks 33-46 for left eye, 362-375 for right eye)
        const leftEyePoints = this.getEyeRegionPoints(landmarks, 'left');
        const rightEyePoints = this.getEyeRegionPoints(landmarks, 'right');
        
        if (leftEyePoints.length > 0) {
            regions.push({
                type: 'leftEye',
                centerX: leftEyePoints.reduce((sum, p) => sum + p.x, 0) / leftEyePoints.length,
                centerY: leftEyePoints.reduce((sum, p) => sum + p.y, 0) / leftEyePoints.length,
                radius: this.calculateRegionRadius(leftEyePoints) * (1 + this.options.eyeRegionBuffer)
            });
        }
        
        if (rightEyePoints.length > 0) {
            regions.push({
                type: 'rightEye',
                centerX: rightEyePoints.reduce((sum, p) => sum + p.x, 0) / rightEyePoints.length,
                centerY: rightEyePoints.reduce((sum, p) => sum + p.y, 0) / rightEyePoints.length,
                radius: this.calculateRegionRadius(rightEyePoints) * (1 + this.options.eyeRegionBuffer)
            });
        }
        
        // Mouth region (MediaPipe landmarks 61-68, 69-76)
        const mouthPoints = this.getMouthRegionPoints(landmarks);
        if (mouthPoints.length > 0) {
            regions.push({
                type: 'mouth',
                centerX: mouthPoints.reduce((sum, p) => sum + p.x, 0) / mouthPoints.length,
                centerY: mouthPoints.reduce((sum, p) => sum + p.y, 0) / mouthPoints.length,
                radius: this.calculateRegionRadius(mouthPoints) * (1 + this.options.mouthRegionBuffer)
            });
        }
        
        // Nose region (MediaPipe landmarks 1-10)
        const nosePoints = this.getNoseRegionPoints(landmarks);
        if (nosePoints.length > 0) {
            regions.push({
                type: 'nose',
                centerX: nosePoints.reduce((sum, p) => sum + p.x, 0) / nosePoints.length,
                centerY: nosePoints.reduce((sum, p) => sum + p.y, 0) / nosePoints.length,
                radius: this.calculateRegionRadius(nosePoints) * (1 + this.options.noseRegionBuffer)
            });
        }
        
        return regions;
    }
    
    /**
     * Get eye region points from MediaPipe landmarks
     */
    getEyeRegionPoints(landmarks, eyeSide) {
        const eyeIndices = eyeSide === 'left' 
            ? [33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46]
            : [362, 363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375];
        
        return eyeIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Get mouth region points from MediaPipe landmarks
     */
    getMouthRegionPoints(landmarks) {
        const mouthIndices = [61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76];
        return mouthIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Get nose region points from MediaPipe landmarks
     */
    getNoseRegionPoints(landmarks) {
        const noseIndices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        return noseIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Calculate region radius based on point distribution
     */
    calculateRegionRadius(points) {
        if (points.length < 2) return 20;
        
        let maxDistance = 0;
        const centerX = points.reduce((sum, p) => sum + p.x, 0) / points.length;
        const centerY = points.reduce((sum, p) => sum + p.y, 0) / points.length;
        
        points.forEach(point => {
            const distance = Math.sqrt((point.x - centerX) ** 2 + (point.y - centerY) ** 2);
            maxDistance = Math.max(maxDistance, distance);
        });
        
        return maxDistance * 1.5; // Add buffer
    }
    
    /**
     * Apply skin smoothing with feature preservation
     */
    async applySkinSmoothing(videoElement, skinMasks, featureMask, options) {
        if (this.gl && this.filters.skinSmoothing) {
            return this.applyWebGLSmoothing(videoElement, skinMasks, featureMask, options);
        } else {
            return this.applyCanvasSmoothing(videoElement, skinMasks, featureMask, options);
        }
    }
    
    /**
     * Apply WebGL-based skin smoothing
     */
    async applyWebGLSmoothing(videoElement, skinMasks, featureMask, options) {
        const program = this.filters.skinSmoothing;
        const gl = this.gl;
        
        // Set up WebGL state
        gl.useProgram(program);
        
        // Create and bind textures
        const videoTexture = this.createTexture(videoElement);
        const featureTexture = this.createTexture(featureMask);
        
        // Set uniforms
        gl.uniform1f(gl.getUniformLocation(program, 'u_intensity'), options.smoothingIntensity);
        gl.uniform1f(gl.getUniformLocation(program, 'u_blurRadius'), options.blurRadius);
        gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), videoElement.videoWidth, videoElement.videoHeight);
        
        // Render to framebuffer
        const framebuffer = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        
        // Create output texture
        const outputTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, outputTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, outputTexture, 0);
        
        // Render
        this.renderQuad(program);
        
        // Read pixels
        const pixels = new Uint8Array(videoElement.videoWidth * videoElement.videoHeight * 4);
        gl.readPixels(0, 0, videoElement.videoWidth, videoElement.videoHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        
        // Clean up
        gl.deleteFramebuffer(framebuffer);
        gl.deleteTexture(videoTexture);
        gl.deleteTexture(featureTexture);
        gl.deleteTexture(outputTexture);
        
        // Create result canvas
        const resultCanvas = document.createElement('canvas');
        resultCanvas.width = videoElement.videoWidth;
        resultCanvas.height = videoElement.videoHeight;
        const resultCtx = resultCanvas.getContext('2d');
        
        // Convert pixels to canvas
        const imageData = resultCtx.createImageData(videoElement.videoWidth, videoElement.videoHeight);
        imageData.data.set(pixels);
        resultCtx.putImageData(imageData, 0, 0);
        
        return resultCanvas;
    }
    
    /**
     * Apply canvas-based skin smoothing
     */
    async applyCanvasSmoothing(videoElement, skinMasks, featureMask, options) {
        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth || 640;
        canvas.height = videoElement.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        
        // Draw original video
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        
        // Apply skin smoothing to detected regions
        skinMasks.forEach(skinMask => {
            if (skinMask.canvas) {
                this.applySkinMaskSmoothing(ctx, skinMask, featureMask, options);
            }
        });
        
        return canvas;
    }
    
    /**
     * Apply smoothing to individual skin mask regions
     */
    applySkinMaskSmoothing(ctx, skinMask, featureMask, options) {
        const { canvas, boundingBox } = skinMask;
        
        if (!canvas || !boundingBox) return;
        
        // Create temporary canvas for processing
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = boundingBox.width;
        tempCanvas.height = boundingBox.height;
        const tempCtx = tempCanvas.getContext('2d');
        
        // Extract region from main canvas
        tempCtx.drawImage(
            ctx.canvas,
            boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height,
            0, 0, boundingBox.width, boundingBox.height
        );
        
        // Apply Gaussian blur for smoothing
        this.applyGaussianBlur(tempCtx, options.blurRadius);
        
        // Apply feature preservation
        if (options.preserveFeatures && featureMask) {
            this.applyFeaturePreservation(tempCtx, featureMask, boundingBox);
        }
        
        // Blend back to main canvas
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = options.smoothingIntensity;
        ctx.drawImage(tempCanvas, boundingBox.x, boundingBox.y);
        ctx.globalAlpha = 1.0;
    }
    
    /**
     * Apply Gaussian blur to canvas context
     */
    applyGaussianBlur(ctx, radius) {
        const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
        const data = imageData.data;
        const width = ctx.canvas.width;
        const height = ctx.canvas.height;
        
        // Create kernel
        const kernel = this.createGaussianKernel(radius);
        const kernelSize = kernel.length;
        const halfKernel = Math.floor(kernelSize / 2);
        
        // Apply horizontal blur
        const tempData = new Uint8ClampedArray(data);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0, a = 0;
                let weightSum = 0;
                
                for (let i = 0; i < kernelSize; i++) {
                    const sampleX = Math.max(0, Math.min(width - 1, x + i - halfKernel));
                    const index = (y * width + sampleX) * 4;
                    const weight = kernel[i];
                    
                    r += data[index] * weight;
                    g += data[index + 1] * weight;
                    b += data[index + 2] * weight;
                    a += data[index + 3] * weight;
                    weightSum += weight;
                }
                
                const resultIndex = (y * width + x) * 4;
                tempData[resultIndex] = r / weightSum;
                tempData[resultIndex + 1] = g / weightSum;
                tempData[resultIndex + 2] = b / weightSum;
                tempData[resultIndex + 3] = a / weightSum;
            }
        }
        
        // Apply vertical blur
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0, a = 0;
                let weightSum = 0;
                
                for (let i = 0; i < kernelSize; i++) {
                    const sampleY = Math.max(0, Math.min(height - 1, y + i - halfKernel));
                    const index = (sampleY * width + x) * 4;
                    const weight = kernel[i];
                    
                    r += tempData[index] * weight;
                    g += tempData[index + 1] * weight;
                    b += tempData[index + 2] * weight;
                    a += tempData[index + 3] * weight;
                    weightSum += weight;
                }
                
                const resultIndex = (y * width + x) * 4;
                data[resultIndex] = r / weightSum;
                data[index + 1] = g / weightSum;
                data[index + 2] = b / weightSum;
                data[index + 3] = a / weightSum;
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }
    
    /**
     * Create Gaussian kernel for blur
     */
    createGaussianKernel(radius) {
        const size = Math.ceil(radius * 2 + 1);
        const kernel = new Array(size);
        const sigma = radius / 3;
        let sum = 0;
        
        for (let i = 0; i < size; i++) {
            const x = i - Math.floor(size / 2);
            kernel[i] = Math.exp(-(x * x) / (2 * sigma * sigma));
            sum += kernel[i];
        }
        
        // Normalize
        for (let i = 0; i < size; i++) {
            kernel[i] /= sum;
        }
        
        return kernel;
    }
    
    /**
     * Apply feature preservation to processed region
     */
    applyFeaturePreservation(ctx, featureMask, boundingBox) {
        // Extract feature mask region
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = boundingBox.width;
        maskCanvas.height = boundingBox.height;
        const maskCtx = maskCanvas.getContext('2d');
        
        maskCtx.drawImage(
            featureMask,
            boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height,
            0, 0, boundingBox.width, boundingBox.height
        );
        
        // Get feature mask data
        const maskData = maskCtx.getImageData(0, 0, boundingBox.width, boundingBox.height);
        const imageData = ctx.getImageData(0, 0, boundingBox.width, boundingBox.height);
        
        // Blend based on feature mask
        for (let i = 0; i < maskData.data.length; i += 4) {
            const maskAlpha = maskData.data[i] / 255;
            const preservationFactor = maskAlpha * this.options.featurePreservationStrength;
            
            // Reduce smoothing in feature areas
            imageData.data[i] = imageData.data[i] * (1 - preservationFactor);
            imageData.data[i + 1] = imageData.data[i + 1] * (1 - preservationFactor);
            imageData.data[i + 2] = imageData.data[i + 2] * (1 - preservationFactor);
        }
        
        ctx.putImageData(imageData, 0, 0);
    }
    
    /**
     * Apply additional beautification filters
     */
    async applyBeautificationFilters(smoothedResult, skinMasks, options) {
        let result = smoothedResult;
        
        // Apply skin tone enhancement
        if (this.filters.skinToneEnhancement) {
            result = await this.filters.skinToneEnhancement.apply(result, skinMasks, options);
        }
        
        // Apply pore reduction
        if (this.filters.poreReduction) {
            result = await this.filters.poreReduction.apply(result, skinMasks, options);
        }
        
        // Apply wrinkle smoothing
        if (this.filters.wrinkleSmoothing) {
            result = await this.filters.wrinkleSmoothing.apply(result, skinMasks, options);
        }
        
        // Apply blemish removal
        if (this.filters.blemishRemoval) {
            result = await this.filters.blemishRemoval.apply(result, skinMasks, options);
        }
        
        return result;
    }
    
    /**
     * Compose final result with proper blending
     */
    composeFinalResult(videoElement, beautifiedResult, skinMasks, featureMask, options) {
        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth || 640;
        canvas.height = videoElement.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        
        // Draw original video as background
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        
        // Blend beautified skin regions
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = options.smoothingIntensity;
        
        // Draw each skin mask region
        skinMasks.forEach(skinMask => {
            if (skinMask.canvas && skinMask.boundingBox) {
                ctx.drawImage(
                    skinMask.canvas,
                    skinMask.boundingBox.x,
                    skinMask.boundingBox.y
                );
            }
        });
        
        // Reset context
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
        
        return canvas;
    }
    
    /**
     * Update performance metrics
     */
    updatePerformanceMetrics(processingTime) {
        this.performanceMetrics.processedFrames++;
        
        const currentAvg = this.performanceMetrics.averageProcessingTime;
        const frameCount = this.performanceMetrics.processedFrames;
        this.performanceMetrics.averageProcessingTime = 
            (currentAvg * (frameCount - 1) + processingTime) / frameCount;
        
        // Update processing time history
        this.performanceMetrics.processingTimeHistory.push(processingTime);
        if (this.performanceMetrics.processingTimeHistory.length > 60) {
            this.performanceMetrics.processingTimeHistory.shift();
        }
        
        // Update frame rate
        this.updateFrameRate();
        
        // Check if quality adjustment is needed
        if (this.options.enableAdaptiveQuality) {
            this.adjustQualityBasedOnPerformance();
        }
    }
    
    /**
     * Update frame rate calculation
     */
    updateFrameRate() {
        const now = performance.now();
        this.performanceMonitor.frameCount++;
        
        if (now - this.performanceMonitor.lastFpsUpdate >= this.performanceMonitor.fpsUpdateInterval) {
            const fps = (this.performanceMonitor.frameCount * 1000) / (now - this.performanceMonitor.lastFpsUpdate);
            this.performanceMetrics.frameRateHistory.push(fps);
            
            if (this.performanceMetrics.frameRateHistory.length > 10) {
                this.performanceMetrics.frameRateHistory.shift();
            }
            
            this.performanceMonitor.frameCount = 0;
            this.performanceMonitor.lastFpsUpdate = now;
        }
    }
    
    /**
     * Adjust quality based on real-time performance
     */
    adjustQualityBasedOnPerformance() {
        const currentFPS = this.getCurrentFPS();
        const avgProcessingTime = this.performanceMetrics.averageProcessingTime;
        
        // Quality degradation logic
        if (currentFPS < this.options.targetFPS * this.options.qualityDegradationThreshold ||
            avgProcessingTime > this.options.maxProcessingTime) {
            
            this.degradeQuality();
        }
        // Quality improvement logic
        else if (currentFPS > this.options.targetFPS * this.options.qualityImprovementThreshold &&
                 avgProcessingTime < this.options.maxProcessingTime * 0.7) {
            
            this.improveQuality();
        }
    }
    
    /**
     * Degrade quality to improve performance
     */
    degradeQuality() {
        const qualityLevels = ['ultra', 'high', 'medium', 'low'];
        const currentIndex = qualityLevels.indexOf(this.performanceMetrics.currentQuality);
        
        if (currentIndex < qualityLevels.length - 1) {
            const newQuality = qualityLevels[currentIndex + 1];
            this.setQuality(newQuality);
            console.log(`Quality degraded to ${newQuality} for better performance`);
        }
    }
    
    /**
     * Improve quality when performance allows
     */
    improveQuality() {
        const qualityLevels = ['ultra', 'high', 'medium', 'low'];
        const currentIndex = qualityLevels.indexOf(this.performanceMetrics.currentQuality);
        
        if (currentIndex > 0) {
            const newQuality = qualityLevels[currentIndex - 1];
            this.setQuality(newQuality);
            console.log(`Quality improved to ${newQuality} - performance is good`);
        }
    }
    
    /**
     * Set quality level and adjust processing accordingly
     */
    setQuality(quality) {
        if (this.performanceMetrics.currentQuality === quality) {
            return;
        }
        
        this.performanceMetrics.currentQuality = quality;
        this.performanceMetrics.qualityHistory.push({
            quality: quality,
            timestamp: performance.now(),
            reason: 'performance_adjustment'
        });
        
        // Update processing options based on quality
        this.updateProcessingOptionsForQuality(quality);
        
        // Emit quality change event if available
        if (this.onQualityChanged) {
            this.onQualityChanged({
                previousQuality: this.options.quality,
                newQuality: quality,
                performance: this.getPerformanceMetrics()
            });
        }
    }
    
    /**
     * Update processing options based on quality level
     */
    updateProcessingOptionsForQuality(quality) {
        const qualitySettings = {
            'ultra': {
                blurRadius: 5,
                enableSkinToneEnhancement: true,
                enablePoreReduction: true,
                enableWrinkleSmoothing: true,
                enableBlemishRemoval: true,
                featurePreservationStrength: 0.9
            },
            'high': {
                blurRadius: 4,
                enableSkinToneEnhancement: true,
                enablePoreReduction: true,
                enableWrinkleSmoothing: true,
                enableBlemishRemoval: false,
                featurePreservationStrength: 0.8
            },
            'medium': {
                blurRadius: 3,
                enableSkinToneEnhancement: true,
                enablePoreReduction: false,
                enableWrinkleSmoothing: false,
                enableBlemishRemoval: false,
                featurePreservationStrength: 0.7
            },
            'low': {
                blurRadius: 2,
                enableSkinToneEnhancement: false,
                enablePoreReduction: false,
                enableWrinkleSmoothing: false,
                enableBlemishRemoval: false,
                featurePreservationStrength: 0.6
            }
        };
        
        const settings = qualitySettings[quality];
        if (settings) {
            this.options = { ...this.options, ...settings };
            
            // Update filter options
            Object.values(this.filters).forEach(filter => {
                if (filter && filter.updateOptions) {
                    filter.updateOptions(this.options);
                }
            });
        }
    }
    
    /**
     * Get current frame rate
     */
    getCurrentFPS() {
        if (this.performanceMetrics.frameRateHistory.length === 0) {
            return 0;
        }
        
        // Return average of last few FPS measurements
        const recentFPS = this.performanceMetrics.frameRateHistory.slice(-3);
        return recentFPS.reduce((sum, fps) => sum + fps, 0) / recentFPS.length;
    }
    
    /**
     * Get comprehensive performance metrics
     */
    getPerformanceMetrics() {
        return {
            ...this.performanceMetrics,
            currentFPS: this.getCurrentFPS(),
            isInitialized: this.isInitialized,
            isProcessing: this.isProcessing,
            qualitySettings: {
                blurRadius: this.options.blurRadius,
                enableSkinToneEnhancement: this.options.enableSkinToneEnhancement,
                enablePoreReduction: this.options.enablePoreReduction,
                enableWrinkleSmoothing: this.options.enableWrinkleSmoothing,
                enableBlemishRemoval: this.options.enableBlemishRemoval,
                featurePreservationStrength: this.options.featurePreservationStrength
            }
        };
    }
    
    /**
     * Update pipeline options
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
        
        // Update filter options
        Object.values(this.filters).forEach(filter => {
            if (filter && filter.updateOptions) {
                filter.updateOptions(this.options);
            }
        });
    }
    
    /**
     * Utility methods
     */
    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, this.createShader(this.gl.VERTEX_SHADER, vertexShader));
        this.gl.attachShader(program, this.createShader(this.gl.FRAGMENT_SHADER, fragmentShader));
        this.gl.linkProgram(program);
        
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error('Program link error:', this.gl.getProgramInfoLog(program));
            return null;
        }
        
        return program;
    }
    
    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error('Shader compile error:', this.gl.getShaderInfoLog(shader));
            return null;
        }
        
        return shader;
    }
    
    createTexture(source) {
        const texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
        
        if (source instanceof HTMLVideoElement) {
            this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, source);
        } else if (source instanceof HTMLCanvasElement) {
            this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, source);
        }
        
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
        
        return texture;
    }
    
    renderQuad(program) {
        // Simple quad rendering
        const positions = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
        const texCoords = new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]);
        
        const positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, positions, this.gl.STATIC_DRAW);
        
        const positionLocation = this.gl.getAttribLocation(program, 'a_position');
        this.gl.enableVertexAttribArray(positionLocation);
        this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
        
        const texCoordBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, texCoordBuffer);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, texCoords, this.gl.STATIC_DRAW);
        
        const texCoordLocation = this.gl.getAttribLocation(program, 'a_texCoord');
        this.gl.enableVertexAttribArray(texCoordLocation);
        this.gl.vertexAttribPointer(texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
        
        this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
    }
    
    /**
     * Cleanup resources
     */
    destroy() {
        this.isProcessing = false;
        this.isInitialized = false;
        
        // Clean up WebGL resources
        if (this.gl) {
            Object.values(this.filters).forEach(filter => {
                if (filter && filter.destroy) {
                    filter.destroy();
                }
            });
            
            this.gl.deleteProgram(this.filters.skinSmoothing);
            this.gl.deleteProgram(this.filters.featurePreservation);
        }
        
        // Clean up canvas
        if (this.canvas) {
            this.canvas.width = 0;
            this.canvas.height = 0;
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIBeautificationPipeline;
} else if (typeof window !== 'undefined') {
    window.AIBeautificationPipeline = AIBeautificationPipeline;
}


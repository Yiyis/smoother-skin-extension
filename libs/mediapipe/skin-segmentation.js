// Skin Segmentation and Mask Generation for MediaPipe Face Detection
class SkinSegmentation {
    constructor(options = {}) {
        this.options = {
            maskBlurRadius: 3,
            maskFeatherAmount: 0.1,
            preserveFeatures: true,
            skinToneDetection: true,
            adaptiveThresholding: true,
            ...options
        };
        
        this.skinToneRanges = [
            // Light skin tones
            { min: [200, 180, 160], max: [255, 220, 200] },
            { min: [180, 160, 140], max: [220, 200, 180] },
            { min: [160, 140, 120], max: [200, 180, 160] },
            // Medium skin tones
            { min: [140, 120, 100], max: [180, 160, 140] },
            { min: [120, 100, 80], max: [160, 140, 120] },
            { min: [100, 80, 60], max: [140, 120, 100] },
            // Dark skin tones
            { min: [80, 60, 40], max: [120, 100, 80] },
            { min: [60, 40, 20], max: [100, 80, 60] },
            { min: [40, 20, 0], max: [80, 60, 40] }
        ];
        
        this.featurePreservationMasks = new Map();
        this.skinMasks = new Map();
    }
    
    /**
     * Generate enhanced skin mask from MediaPipe face detection results
     */
    generateEnhancedSkinMask(face, videoElement, canvasSize = null) {
        if (!face || !face.skinRegions) {
            return null;
        }
        
        const size = canvasSize || {
            width: videoElement.videoWidth || 640,
            height: videoElement.videoHeight || 480
        };
        
        // Create main skin mask canvas
        const skinMaskCanvas = document.createElement('canvas');
        skinMaskCanvas.width = size.width;
        skinMaskCanvas.height = size.height;
        const skinMaskCtx = skinMaskCanvas.getContext('2d');
        
        // Create feature preservation mask
        const featureMaskCanvas = document.createElement('canvas');
        featureMaskCanvas.width = size.width;
        featureMaskCanvas.height = size.height;
        const featureMaskCtx = featureMaskCanvas.getContext('2d');
        
        // Generate base skin mask
        this.generateBaseSkinMask(skinMaskCtx, face, size);
        
        // Generate feature preservation mask
        if (this.options.preserveFeatures) {
            this.generateFeaturePreservationMask(featureMaskCtx, face, size);
        }
        
        // Apply skin tone detection if enabled
        if (this.options.skinToneDetection) {
            this.applySkinToneDetection(skinMaskCtx, videoElement, face, size);
        }
        
        // Apply adaptive thresholding
        if (this.options.adaptiveThresholding) {
            this.applyAdaptiveThresholding(skinMaskCtx, size);
        }
        
        // Apply mask refinement
        this.refineSkinMask(skinMaskCtx, size);
        
        // Combine with feature preservation
        if (this.options.preserveFeatures) {
            this.combineMasks(skinMaskCtx, featureMaskCanvas);
        }
        
        return {
            canvas: skinMaskCanvas,
            featureMask: featureMaskCanvas,
            boundingBox: face.boundingBox,
            confidence: face.confidence,
            timestamp: face.timestamp
        };
    }
    
    /**
     * Generate base skin mask from MediaPipe landmarks
     */
    generateBaseSkinMask(ctx, face, size) {
        // Clear canvas
        ctx.clearRect(0, 0, size.width, size.height);
        
        // Set up drawing context
        ctx.fillStyle = 'rgba(255, 255, 255, 0)';
        ctx.fillRect(0, 0, size.width, size.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        
        // Draw skin regions with proper scaling
        Object.entries(face.skinRegions).forEach(([regionName, points]) => {
            if (points.length > 2) {
                ctx.beginPath();
                
                points.forEach((point, index) => {
                    const x = point.x * size.width;
                    const y = point.y * size.height;
                    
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
    }
    
    /**
     * Generate feature preservation mask for eyes, mouth, nose
     */
    generateFeaturePreservationMask(ctx, face, size) {
        ctx.clearRect(0, 0, size.width, size.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 0)';
        ctx.fillRect(0, 0, size.width, size.height);
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        
        // Define feature regions to preserve (eyes, mouth, nose)
        const featureRegions = this.defineFeatureRegions(face.landmarks);
        
        featureRegions.forEach(region => {
            if (region.points.length > 2) {
                ctx.beginPath();
                
                region.points.forEach((point, index) => {
                    const x = point.x * size.width;
                    const y = point.y * size.height;
                    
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
    }
    
    /**
     * Define regions that should be preserved (not smoothed)
     */
    defineFeatureRegions(landmarks) {
        const features = [];
        
        // Left eye region
        const leftEyePoints = this.getEyeRegionPoints(landmarks, 'left');
        if (leftEyePoints.length > 0) {
            features.push({
                name: 'leftEye',
                points: leftEyePoints,
                type: 'preserve'
            });
        }
        
        // Right eye region
        const rightEyePoints = this.getEyeRegionPoints(landmarks, 'right');
        if (rightEyePoints.length > 0) {
            features.push({
                name: 'rightEye',
                points: rightEyePoints,
                type: 'preserve'
            });
        }
        
        // Mouth region
        const mouthPoints = this.getMouthRegionPoints(landmarks);
        if (mouthPoints.length > 0) {
            features.push({
                name: 'mouth',
                points: mouthPoints,
                type: 'preserve'
            });
        }
        
        // Nose region (partial preservation)
        const nosePoints = this.getNoseRegionPoints(landmarks);
        if (nosePoints.length > 0) {
            features.push({
                name: 'nose',
                points: nosePoints,
                type: 'partial'
            });
        }
        
        return features;
    }
    
    /**
     * Get eye region points from MediaPipe landmarks
     */
    getEyeRegionPoints(landmarks, eyeSide) {
        // MediaPipe eye landmark indices
        const eyeIndices = eyeSide === 'left' ? 
            [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246] :
            [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
        
        return eyeIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Get mouth region points from MediaPipe landmarks
     */
    getMouthRegionPoints(landmarks) {
        // MediaPipe mouth landmark indices
        const mouthIndices = [61, 84, 17, 314, 405, 320, 307, 375, 321, 308, 324, 318, 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 321, 375, 307, 320, 405, 314, 17, 84, 61];
        
        return mouthIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Get nose region points from MediaPipe landmarks
     */
    getNoseRegionPoints(landmarks) {
        // MediaPipe nose landmark indices (bridge and tip)
        const noseIndices = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 164, 0, 11, 12, 14, 15, 16, 17, 18, 200, 199, 175];
        
        return noseIndices.map(index => landmarks[index]).filter(point => point);
    }
    
    /**
     * Apply skin tone detection to refine the mask
     */
    applySkinToneDetection(ctx, videoElement, face, size) {
        try {
            // Create temporary canvas to analyze video frame
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = size.width;
            tempCanvas.height = size.height;
            const tempCtx = tempCanvas.getContext('2d');
            
            // Draw current video frame
            tempCtx.drawImage(videoElement, 0, 0, size.width, size.height);
            
            // Get image data for analysis
            const imageData = tempCtx.getImageData(0, 0, size.width, size.height);
            const data = imageData.data;
            
            // Get current mask data
            const maskData = ctx.getImageData(0, 0, size.width, size.height);
            const maskPixels = maskData.data;
            
            // Analyze each pixel in the mask region
            for (let i = 0; i < data.length; i += 4) {
                const pixelIndex = i / 4;
                const x = pixelIndex % size.width;
                const y = Math.floor(pixelIndex / size.width);
                
                // Check if this pixel is in the mask
                if (maskPixels[i + 3] > 0) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    
                    // Check if pixel color matches skin tone ranges
                    const isSkinTone = this.isSkinTone(r, g, b);
                    
                    if (!isSkinTone) {
                        // Reduce alpha for non-skin pixels
                        maskPixels[i + 3] = Math.max(0, maskPixels[i + 3] - 100);
                    }
                }
            }
            
            // Update the mask with refined data
            ctx.putImageData(maskData, 0, 0);
            
        } catch (error) {
            console.warn('Skin tone detection failed:', error);
        }
    }
    
    /**
     * Check if a color is within skin tone ranges
     */
    isSkinTone(r, g, b) {
        return this.skinToneRanges.some(range => {
            return r >= range.min[0] && r <= range.max[0] &&
                   g >= range.min[1] && g <= range.max[1] &&
                   b >= range.min[2] && b <= range.max[2];
        });
    }
    
    /**
     * Apply adaptive thresholding to the mask
     */
    applyAdaptiveThresholding(ctx, size) {
        try {
            const imageData = ctx.getImageData(0, 0, size.width, size.height);
            const data = imageData.data;
            
            // Calculate local threshold for each pixel
            for (let y = 0; y < size.height; y++) {
                for (let x = 0; x < size.width; x++) {
                    const index = (y * size.width + x) * 4;
                    const alpha = data[index + 3];
                    
                    if (alpha > 0) {
                        // Apply local thresholding based on surrounding pixels
                        const localThreshold = this.calculateLocalThreshold(data, x, y, size.width, size.height);
                        
                        if (alpha < localThreshold) {
                            data[index + 3] = 0; // Remove pixel from mask
                        }
                    }
                }
            }
            
            ctx.putImageData(imageData, 0, 0);
            
        } catch (error) {
            console.warn('Adaptive thresholding failed:', error);
        }
    }
    
    /**
     * Calculate local threshold for adaptive thresholding
     */
    calculateLocalThreshold(data, x, y, width, height) {
        const windowSize = 5;
        let sum = 0;
        let count = 0;
        
        for (let dy = -windowSize; dy <= windowSize; dy++) {
            for (let dx = -windowSize; dx <= windowSize; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const index = (ny * width + nx) * 4;
                    sum += data[index + 3];
                    count++;
                }
            }
        }
        
        return count > 0 ? (sum / count) * 0.8 : 128; // 80% of local mean
    }
    
    /**
     * Refine the skin mask with blur and feathering
     */
    refineSkinMask(ctx, size) {
        try {
            // Apply Gaussian blur for smooth edges
            if (this.options.maskBlurRadius > 0) {
                this.applyGaussianBlur(ctx, size, this.options.maskBlurRadius);
            }
            
            // Apply feathering for natural transitions
            if (this.options.maskFeatherAmount > 0) {
                this.applyFeathering(ctx, size, this.options.maskFeatherAmount);
            }
            
        } catch (error) {
            console.warn('Mask refinement failed:', error);
        }
    }
    
    /**
     * Apply Gaussian blur to the mask
     */
    applyGaussianBlur(ctx, size, radius) {
        const imageData = ctx.getImageData(0, 0, size.width, size.height);
        const data = imageData.data;
        const blurredData = new Uint8ClampedArray(data);
        
        const kernel = this.createGaussianKernel(radius);
        const kernelSize = kernel.length;
        const halfKernel = Math.floor(kernelSize / 2);
        
        for (let y = 0; y < size.height; y++) {
            for (let x = 0; x < size.width; x++) {
                let sum = 0;
                let weightSum = 0;
                
                for (let ky = 0; ky < kernelSize; ky++) {
                    for (let kx = 0; kx < kernelSize; kx++) {
                        const nx = x + kx - halfKernel;
                        const ny = y + ky - halfKernel;
                        
                        if (nx >= 0 && nx < size.width && ny >= 0 && ny < size.height) {
                            const index = (ny * size.width + nx) * 4;
                            const weight = kernel[ky][kx];
                            sum += data[index + 3] * weight;
                            weightSum += weight;
                        }
                    }
                }
                
                const index = (y * size.width + x) * 4;
                blurredData[index + 3] = weightSum > 0 ? sum / weightSum : 0;
            }
        }
        
        const blurredImageData = new ImageData(blurredData, size.width, size.height);
        ctx.putImageData(blurredImageData, 0, 0);
    }
    
    /**
     * Create Gaussian kernel for blurring
     */
    createGaussianKernel(radius) {
        const size = radius * 2 + 1;
        const kernel = [];
        const sigma = radius / 3;
        
        for (let y = 0; y < size; y++) {
            kernel[y] = [];
            for (let x = 0; x < size; x++) {
                const dx = x - radius;
                const dy = y - radius;
                const distance = Math.sqrt(dx * dx + dy * dy);
                kernel[y][x] = Math.exp(-(distance * distance) / (2 * sigma * sigma));
            }
        }
        
        return kernel;
    }
    
    /**
     * Apply feathering to the mask edges
     */
    applyFeathering(ctx, size, amount) {
        const imageData = ctx.getImageData(0, 0, size.width, size.height);
        const data = imageData.data;
        
        for (let y = 0; y < size.height; y++) {
            for (let x = 0; x < size.width; x++) {
                const index = (y * size.width + x) * 4;
                const alpha = data[index + 3];
                
                if (alpha > 0) {
                    // Calculate distance to edge
                    const edgeDistance = this.calculateEdgeDistance(data, x, y, size.width, size.height);
                    const featherFactor = Math.min(1, edgeDistance / (amount * 10));
                    
                    data[index + 3] = alpha * featherFactor;
                }
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
    }
    
    /**
     * Calculate distance to nearest edge
     */
    calculateEdgeDistance(data, x, y, width, height) {
        let minDistance = Infinity;
        
        for (let dy = -5; dy <= 5; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
                const nx = x + dx;
                const ny = y + dy;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const index = (ny * width + nx) * 4;
                    const alpha = data[index + 3];
                    
                    if (alpha === 0) { // Edge found
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        minDistance = Math.min(minDistance, distance);
                    }
                }
            }
        }
        
        return minDistance === Infinity ? 10 : minDistance;
    }
    
    /**
     * Combine skin mask with feature preservation mask
     */
    combineMasks(skinMaskCtx, featureMaskCanvas) {
        const skinImageData = skinMaskCtx.getImageData(0, 0, skinMaskCtx.canvas.width, skinMaskCtx.canvas.height);
        const featureImageData = featureMaskCtx.getContext('2d').getImageData(0, 0, featureMaskCanvas.width, featureMaskCanvas.height);
        
        const skinData = skinImageData.data;
        const featureData = featureImageData.data;
        
        // Subtract feature mask from skin mask
        for (let i = 0; i < skinData.length; i += 4) {
            if (featureData[i + 3] > 0) {
                skinData[i + 3] = 0; // Remove features from skin mask
            }
        }
        
        skinMaskCtx.putImageData(skinImageData, 0, 0);
    }
    
    /**
     * Update options
     */
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    /**
     * Get performance metrics
     */
    getPerformanceMetrics() {
        return {
            skinMaskCount: this.skinMasks.size,
            featureMaskCount: this.featurePreservationMasks.size,
            options: this.options
        };
    }
    
    /**
     * Clean up resources
     */
    destroy() {
        this.skinMasks.clear();
        this.featurePreservationMasks.clear();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SkinSegmentation;
} else if (typeof window !== 'undefined') {
    window.SkinSegmentation = SkinSegmentation;
}

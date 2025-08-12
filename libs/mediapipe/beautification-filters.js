// Beautification Filters - Individual Filter Implementations
// These filters work with the AI Beautification Pipeline

/**
 * Skin Tone Enhancement Filter
 * Enhances natural skin tones and reduces uneven coloring
 */
class SkinToneEnhancementFilter {
    constructor(options = {}) {
        this.options = {
            enhancementStrength: 0.6,
            colorBalance: { r: 1.1, g: 1.05, b: 0.95 },
            saturationBoost: 0.2,
            brightnessAdjustment: 0.05,
            ...options
        };
    }
    
    async apply(inputCanvas, skinMasks, options = {}) {
        const processingOptions = { ...this.options, ...options };
        const canvas = document.createElement('canvas');
        canvas.width = inputCanvas.width;
        canvas.height = inputCanvas.height;
        const ctx = canvas.getContext('2d');
        
        // Draw input canvas
        ctx.drawImage(inputCanvas, 0, 0);
        
        // Apply skin tone enhancement to detected regions
        skinMasks.forEach(skinMask => {
            if (skinMask.boundingBox) {
                this.enhanceSkinTone(ctx, skinMask, processingOptions);
            }
        });
        
        return canvas;
    }
    
    enhanceSkinTone(ctx, skinMask, options) {
        const { boundingBox } = skinMask;
        const imageData = ctx.getImageData(boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
            // Check if pixel is in skin region (simple RGB-based skin detection)
            if (this.isSkinPixel(data[i], data[i + 1], data[i + 2])) {
                // Apply color balance
                data[i] = Math.min(255, data[i] * options.colorBalance.r);
                data[i + 1] = Math.min(255, data[i + 1] * options.colorBalance.g);
                data[i + 2] = Math.min(255, data[i + 2] * options.colorBalance.b);
                
                // Enhance saturation
                const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
                data[i] = Math.min(255, avg + (data[i] - avg) * (1 + options.saturationBoost));
                data[i + 1] = Math.min(255, avg + (data[i + 1] - avg) * (1 + options.saturationBoost));
                data[i + 2] = Math.min(255, avg + (data[i + 2] - avg) * (1 + options.saturationBoost));
                
                // Adjust brightness
                const brightnessFactor = 1 + options.brightnessAdjustment;
                data[i] = Math.min(255, data[i] * brightnessFactor);
                data[i + 1] = Math.min(255, data[i + 1] * brightnessFactor);
                data[i + 2] = Math.min(255, data[i + 2] * brightnessFactor);
            }
        }
        
        ctx.putImageData(imageData, boundingBox.x, boundingBox.y);
    }
    
    isSkinPixel(r, g, b) {
        // Simple skin pixel detection based on RGB ratios
        const total = r + g + b;
        if (total === 0) return false;
        
        const rRatio = r / total;
        const gRatio = g / total;
        const bRatio = b / total;
        
        // Skin typically has higher red and green ratios, lower blue
        return rRatio > 0.3 && gRatio > 0.25 && bRatio < 0.4 && r > g && g > b;
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    destroy() {
        // Cleanup if needed
    }
}

/**
 * Pore Reduction Filter
 * Reduces the appearance of pores and fine skin texture
 */
class PoreReductionFilter {
    constructor(options = {}) {
        this.options = {
            reductionStrength: 0.7,
            textureThreshold: 0.3,
            smoothingRadius: 2,
            preserveDetail: true,
            ...options
        };
    }
    
    async apply(inputCanvas, skinMasks, options = {}) {
        const processingOptions = { ...this.options, ...options };
        const canvas = document.createElement('canvas');
        canvas.width = inputCanvas.width;
        canvas.height = inputCanvas.height;
        const ctx = canvas.getContext('2d');
        
        // Draw input canvas
        ctx.drawImage(inputCanvas, 0, 0);
        
        // Apply pore reduction to detected regions
        skinMasks.forEach(skinMask => {
            if (skinMask.boundingBox) {
                this.reducePores(ctx, skinMask, processingOptions);
            }
        });
        
        return canvas;
    }
    
    reducePores(ctx, skinMask, options) {
        const { boundingBox } = skinMask;
        const imageData = ctx.getImageData(boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height);
        const data = imageData.data;
        const width = boundingBox.width;
        const height = boundingBox.height;
        
        // Create texture map to identify pores and fine details
        const textureMap = this.createTextureMap(data, width, height);
        
        // Apply selective smoothing based on texture
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const textureValue = textureMap[y * width + x];
                
                if (textureValue > options.textureThreshold) {
                    // Apply smoothing to high-texture areas (pores)
                    const smoothedColor = this.getSmoothedColor(data, x, y, width, height, options.smoothingRadius);
                    
                    // Blend based on reduction strength and texture intensity
                    const blendFactor = Math.min(1.0, (textureValue - options.textureThreshold) * options.reductionStrength);
                    
                    data[index] = data[index] * (1 - blendFactor) + smoothedColor.r * blendFactor;
                    data[index + 1] = data[index + 1] * (1 - blendFactor) + smoothedColor.g * blendFactor;
                    data[index + 2] = data[index + 2] * (1 - blendFactor) + smoothedColor.b * blendFactor;
                }
            }
        }
        
        ctx.putImageData(imageData, boundingBox.x, boundingBox.y);
    }
    
    createTextureMap(data, width, height) {
        const textureMap = new Float32Array(width * height);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const index = (y * width + x) * 4;
                
                // Calculate local variance (texture measure)
                let variance = 0;
                let samples = 0;
                
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        
                        const sampleIndex = ((y + dy) * width + (x + dx)) * 4;
                        const currentLuminance = this.getLuminance(data[index], data[index + 1], data[index + 2]);
                        const sampleLuminance = this.getLuminance(data[sampleIndex], data[sampleIndex + 1], data[sampleIndex + 2]);
                        
                        variance += Math.pow(currentLuminance - sampleLuminance, 2);
                        samples++;
                    }
                }
                
                textureMap[y * width + x] = Math.sqrt(variance / samples);
            }
        }
        
        return textureMap;
    }
    
    getLuminance(r, g, b) {
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }
    
    getSmoothedColor(data, x, y, width, height, radius) {
        let r = 0, g = 0, b = 0, count = 0;
        
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const sampleX = Math.max(0, Math.min(width - 1, x + dx));
                const sampleY = Math.max(0, Math.min(height - 1, y + dy));
                const index = (sampleY * width + sampleX) * 4;
                
                r += data[index];
                g += data[index + 1];
                b += data[index + 2];
                count++;
            }
        }
        
        return {
            r: r / count,
            g: g / count,
            b: b / count
        };
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    destroy() {
        // Cleanup if needed
    }
}

/**
 * Wrinkle Smoothing Filter
 * Reduces the appearance of fine lines and wrinkles
 */
class WrinkleSmoothingFilter {
    constructor(options = {}) {
        this.options = {
            smoothingStrength: 0.6,
            wrinkleDetectionThreshold: 0.4,
            smoothingRadius: 3,
            preserveExpression: true,
            ...options
        };
    }
    
    async apply(inputCanvas, skinMasks, options = {}) {
        const processingOptions = { ...this.options, ...options };
        const canvas = document.createElement('canvas');
        canvas.width = inputCanvas.width;
        canvas.height = inputCanvas.height;
        const ctx = canvas.getContext('2d');
        
        // Draw input canvas
        ctx.drawImage(inputCanvas, 0, 0);
        
        // Apply wrinkle smoothing to detected regions
        skinMasks.forEach(skinMask => {
            if (skinMask.boundingBox) {
                this.smoothWrinkles(ctx, skinMask, processingOptions);
            }
        });
        
        return canvas;
    }
    
    smoothWrinkles(ctx, skinMask, options) {
        const { boundingBox } = skinMask;
        const imageData = ctx.getImageData(boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height);
        const data = imageData.data;
        const width = boundingBox.width;
        const height = boundingBox.height;
        
        // Create wrinkle detection map
        const wrinkleMap = this.createWrinkleMap(data, width, height);
        
        // Apply directional smoothing along wrinkle lines
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const wrinkleValue = wrinkleMap[y * width + x];
                
                if (wrinkleValue > options.wrinkleDetectionThreshold) {
                    // Get wrinkle direction
                    const direction = this.getWrinkleDirection(wrinkleMap, x, y, width, height);
                    
                    // Apply directional smoothing
                    const smoothedColor = this.getDirectionalSmoothedColor(data, x, y, width, height, direction, options.smoothingRadius);
                    
                    // Blend based on wrinkle intensity and smoothing strength
                    const blendFactor = Math.min(1.0, wrinkleValue * options.smoothingStrength);
                    
                    data[index] = data[index] * (1 - blendFactor) + smoothedColor.r * blendFactor;
                    data[index + 1] = data[index + 1] * (1 - blendFactor) + smoothedColor.g * blendFactor;
                    data[index + 2] = data[index + 2] * (1 - blendFactor) + smoothedColor.b * blendFactor;
                }
            }
        }
        
        ctx.putImageData(imageData, boundingBox.x, boundingBox.y);
    }
    
    createWrinkleMap(data, width, height) {
        const wrinkleMap = new Float32Array(width * height);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const index = (y * width + x) * 4;
                
                // Calculate directional gradients
                const gx = this.calculateGradientX(data, x, y, width);
                const gy = this.calculateGradientY(data, x, y, width);
                
                // Wrinkle strength is related to gradient magnitude
                const gradientMagnitude = Math.sqrt(gx * gx + gy * gy);
                wrinkleMap[y * width + x] = Math.min(1.0, gradientMagnitude / 50);
            }
        }
        
        return wrinkleMap;
    }
    
    calculateGradientX(data, x, y, width) {
        const leftIndex = (y * width + Math.max(0, x - 1)) * 4;
        const rightIndex = (y * width + Math.min(width - 1, x + 1)) * 4;
        
        const leftLuminance = this.getLuminance(data[leftIndex], data[leftIndex + 1], data[leftIndex + 2]);
        const rightLuminance = this.getLuminance(data[rightIndex], data[rightIndex + 1], data[rightIndex + 2]);
        
        return rightLuminance - leftLuminance;
    }
    
    calculateGradientY(data, x, y, width) {
        const topIndex = (Math.max(0, y - 1) * width + x) * 4;
        const bottomIndex = (Math.min(height - 1, y + 1) * width + x) * 4;
        
        const topLuminance = this.getLuminance(data[topIndex], data[topIndex + 1], data[topIndex + 2]);
        const bottomLuminance = this.getLuminance(data[bottomIndex], data[bottomIndex + 1], data[bottomIndex + 2]);
        
        return bottomLuminance - topLuminance;
    }
    
    getWrinkleDirection(wrinkleMap, x, y, width, height) {
        // Calculate dominant direction in local neighborhood
        let gx = 0, gy = 0;
        const radius = 2;
        
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const sampleX = Math.max(0, Math.min(width - 1, x + dx));
                const sampleY = Math.max(0, Math.min(height - 1, y + dy));
                const value = wrinkleMap[sampleY * width + sampleX];
                
                gx += dx * value;
                gy += dy * value;
            }
        }
        
        return Math.atan2(gy, gx);
    }
    
    getDirectionalSmoothedColor(data, x, y, width, height, direction, radius) {
        let r = 0, g = 0, b = 0, count = 0;
        
        // Sample along wrinkle direction
        for (let offset = -radius; offset <= radius; offset++) {
            const sampleX = Math.round(x + Math.cos(direction) * offset);
            const sampleY = Math.round(y + Math.sin(direction) * offset);
            
            if (sampleX >= 0 && sampleX < width && sampleY >= 0 && sampleY < height) {
                const index = (sampleY * width + sampleX) * 4;
                
                r += data[index];
                g += data[index + 1];
                b += data[index + 2];
                count++;
            }
        }
        
        return {
            r: r / count,
            g: g / count,
            b: b / count
        };
    }
    
    getLuminance(r, g, b) {
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    destroy() {
        // Cleanup if needed
    }
}

/**
 * Blemish Removal Filter
 * Removes or reduces the appearance of blemishes and spots
 */
class BlemishRemovalFilter {
    constructor(options = {}) {
        this.options = {
            removalStrength: 0.8,
            blemishDetectionThreshold: 0.5,
            searchRadius: 5,
            enableInpainting: true,
            ...options
        };
    }
    
    async apply(inputCanvas, skinMasks, options = {}) {
        const processingOptions = { ...this.options, ...options };
        const canvas = document.createElement('canvas');
        canvas.width = inputCanvas.width;
        canvas.height = inputCanvas.height;
        const ctx = canvas.getContext('2d');
        
        // Draw input canvas
        ctx.drawImage(inputCanvas, 0, 0);
        
        // Apply blemish removal to detected regions
        skinMasks.forEach(skinMask => {
            if (skinMask.boundingBox) {
                this.removeBlemishes(ctx, skinMask, processingOptions);
            }
        });
        
        return canvas;
    }
    
    removeBlemishes(ctx, skinMask, options) {
        const { boundingBox } = skinMask;
        const imageData = ctx.getImageData(boundingBox.x, boundingBox.y, boundingBox.width, boundingBox.height);
        const data = imageData.data;
        const width = boundingBox.width;
        const height = boundingBox.height;
        
        // Create blemish detection map
        const blemishMap = this.createBlemishMap(data, width, height);
        
        // Remove detected blemishes
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const blemishValue = blemishMap[y * width + x];
                
                if (blemishValue > options.blemishDetectionThreshold) {
                    // Get replacement color from surrounding area
                    const replacementColor = this.getReplacementColor(data, x, y, width, height, blemishMap, options.searchRadius);
                    
                    // Blend based on blemish intensity and removal strength
                    const blendFactor = Math.min(1.0, blemishValue * options.removalStrength);
                    
                    data[index] = data[index] * (1 - blendFactor) + replacementColor.r * blendFactor;
                    data[index + 1] = data[index + 1] * (1 - blendFactor) + replacementColor.g * blendFactor;
                    data[index + 2] = data[index + 2] * (1 - blendFactor) + replacementColor.b * blendFactor;
                }
            }
        }
        
        ctx.putImageData(imageData, boundingBox.x, boundingBox.y);
    }
    
    createBlemishMap(data, width, height) {
        const blemishMap = new Float32Array(width * height);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const index = (y * width + x) * 4;
                
                // Calculate local contrast and color deviation
                const localStats = this.calculateLocalStats(data, x, y, width, height, 3);
                const currentLuminance = this.getLuminance(data[index], data[index + 1], data[index + 2]);
                
                // Blemish detection based on local contrast and color deviation
                const contrast = Math.abs(currentLuminance - localStats.meanLuminance) / localStats.stdLuminance;
                const colorDeviation = this.calculateColorDeviation(data, x, y, width, height, localStats);
                
                // Combine metrics for blemish probability
                blemishMap[y * width + x] = Math.min(1.0, (contrast + colorDeviation) / 2);
            }
        }
        
        return blemishMap;
    }
    
    calculateLocalStats(data, x, y, width, height, radius) {
        let sumLuminance = 0;
        let sumSquaredLuminance = 0;
        let count = 0;
        
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const sampleX = Math.max(0, Math.min(width - 1, x + dx));
                const sampleY = Math.max(0, Math.min(height - 1, y + dy));
                const index = (sampleY * width + sampleX) * 4;
                
                const luminance = this.getLuminance(data[index], data[index + 1], data[index + 2]);
                sumLuminance += luminance;
                sumSquaredLuminance += luminance * luminance;
                count++;
            }
        }
        
        const meanLuminance = sumLuminance / count;
        const variance = (sumSquaredLuminance / count) - (meanLuminance * meanLuminance);
        const stdLuminance = Math.sqrt(Math.max(0, variance));
        
        return { meanLuminance, stdLuminance };
    }
    
    calculateColorDeviation(data, x, y, width, height, localStats) {
        const index = (y * width + x) * 4;
        const r = data[index];
        const g = data[index + 1];
        const b = data[index + 2];
        
        // Calculate color deviation from local average
        const localAvgR = localStats.meanLuminance * 1.1; // Approximate
        const localAvgG = localStats.meanLuminance * 1.05;
        const localAvgB = localStats.meanLuminance * 0.95;
        
        const rDev = Math.abs(r - localAvgR) / 255;
        const gDev = Math.abs(g - localAvgG) / 255;
        const bDev = Math.abs(b - localAvgB) / 255;
        
        return (rDev + gDev + bDev) / 3;
    }
    
    getReplacementColor(data, x, y, width, height, blemishMap, searchRadius) {
        let r = 0, g = 0, b = 0, count = 0;
        
        // Search for non-blemish pixels in surrounding area
        for (let dy = -searchRadius; dy <= searchRadius; dy++) {
            for (let dx = -searchRadius; dx <= searchRadius; dx++) {
                const sampleX = x + dx;
                const sampleY = y + dy;
                
                if (sampleX >= 0 && sampleX < width && sampleY >= 0 && sampleY < height) {
                    const blemishValue = blemishMap[sampleY * width + sampleX];
                    
                    // Only use non-blemish pixels
                    if (blemishValue < this.options.blemishDetectionThreshold * 0.5) {
                        const index = (sampleY * width + sampleX) * 4;
                        
                        r += data[index];
                        g += data[index + 1];
                        b += data[index + 2];
                        count++;
                    }
                }
            }
        }
        
        // If no good samples found, use immediate neighbors
        if (count === 0) {
            return this.getImmediateNeighborColor(data, x, y, width, height);
        }
        
        return {
            r: r / count,
            g: g / count,
            b: b / count
        };
    }
    
    getImmediateNeighborColor(data, x, y, width, height) {
        let r = 0, g = 0, b = 0, count = 0;
        
        // Use 8-connected neighbors
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (dx === 0 && dy === 0) continue;
                
                const sampleX = x + dx;
                const sampleY = y + dy;
                
                if (sampleX >= 0 && sampleX < width && sampleY >= 0 && sampleY < height) {
                    const index = (sampleY * width + sampleX) * 4;
                    
                    r += data[index];
                    g += data[index + 1];
                    b += data[index + 2];
                    count++;
                }
            }
        }
        
        return {
            r: r / count,
            g: g / count,
            b: b / count
        };
    }
    
    getLuminance(r, g, b) {
        return 0.299 * r + 0.587 * g + 0.114 * b;
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
    }
    
    destroy() {
        // Cleanup if needed
    }
}

// Export all filter classes
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        SkinToneEnhancementFilter,
        PoreReductionFilter,
        WrinkleSmoothingFilter,
        BlemishRemovalFilter
    };
} else if (typeof window !== 'undefined') {
    window.SkinToneEnhancementFilter = SkinToneEnhancementFilter;
    window.PoreReductionFilter = PoreReductionFilter;
    window.WrinkleSmoothingFilter = WrinkleSmoothingFilter;
    window.BlemishRemovalFilter = BlemishRemovalFilter;
}


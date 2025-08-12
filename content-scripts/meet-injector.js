// Google Meet Injector - Integrates AI Beautification Pipeline
class MeetInjector {
  constructor() {
    this.isInitialized = false;
    this.videoProcessor = null;
    this.settings = {};
    this.init();
  }
  
  async init() {
    try {
      console.log('Meet Injector initializing...');
      
      // Load settings
      await this.loadSettings();
      console.log('Settings loaded');
      
      // Wait for page to be ready
      await this.waitForPageReady();
      console.log('Page ready');
      
      // Instead of dynamic script injection, create a minimal processor directly
      console.log('Creating minimal video processor for Google Meet...');
      this.createMinimalProcessor();
      
      // Set up observers
      this.setupObservers();
      console.log('Observers set up');
      
      // Set up message listener
      this.setupMessageListener();
      console.log('Message listener set up');
      
      this.isInitialized = true;
      console.log('Meet Injector initialized successfully with minimal processor');
      
    } catch (error) {
      console.error('Failed to initialize Meet Injector:', error);
      // Try to continue with basic functionality
      this.setupMessageListener();
      console.log('Meet Injector initialized with limited functionality');
    }
  }
  
  async loadSettings() {
    try {
      const response = await this.sendMessage({ action: 'getSettings' });
      if (response) {
        this.settings = response;
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }
  
  async waitForPageReady() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        window.addEventListener('load', resolve);
      }
    });
  }
  
  /**
   * Create a minimal video processor that works within Google Meet's constraints
   */
  createMinimalProcessor() {
    console.log('Creating minimal video processor...');
    
    // Create a simple object that provides basic video processing
    this.videoProcessor = {
      isProcessing: false,
      videos: new Set(),
      canvases: new Map(),
      
      startProcessing: () => {
        console.log('Minimal processor: startProcessing called');
        this.videoProcessor.isProcessing = true;
        this.videoProcessor.processVideos();
      },
      
      stopProcessing: () => {
        console.log('Minimal processor: stopProcessing called');
        this.videoProcessor.isProcessing = false;
      },
      
      destroy: () => {
        console.log('Minimal processor: destroy called');
        this.videoProcessor.isProcessing = false;
        this.videoProcessor.cleanup();
      },
      
      cleanup: () => {
        // Remove all canvases
        this.videoProcessor.canvases.forEach((canvas, video) => {
          if (canvas && canvas.parentNode) {
            canvas.parentNode.removeChild(canvas);
          }
        });
        this.videoProcessor.canvases.clear();
        this.videoProcessor.videos.clear();
      },
      
      processVideos: () => {
        if (!this.videoProcessor.isProcessing) return;
        
        try {
          // Find all video elements
          const videos = document.querySelectorAll('video');
          
          videos.forEach(video => {
            if (!this.videoProcessor.videos.has(video)) {
              this.videoProcessor.setupVideoProcessing(video);
            }
          });
          
          // Continue processing
          if (this.videoProcessor.isProcessing) {
            requestAnimationFrame(() => this.videoProcessor.processVideos());
          }
        } catch (error) {
          console.error('Error processing videos:', error);
          // Continue processing even if there's an error
          if (this.videoProcessor.isProcessing) {
            requestAnimationFrame(() => this.videoProcessor.processVideos());
          }
        }
      },
      
      setupVideoProcessing: (video) => {
        try {
          // Create canvas for processing
          const canvas = document.createElement('canvas');
          canvas.style.position = 'absolute';
          canvas.style.top = '0';
          canvas.style.left = '0';
          canvas.style.pointerEvents = 'none';
          canvas.style.zIndex = '1000';
          
          // Match video dimensions
          canvas.width = video.videoWidth || video.clientWidth;
          canvas.height = video.videoHeight || video.clientHeight;
          
          // Insert canvas after video
          if (video.parentNode) {
            video.parentNode.insertBefore(canvas, video.nextSibling);
          }
          
          // Store references
          this.videoProcessor.videos.add(video);
          this.videoProcessor.canvases.set(video, canvas);
          
          // Start processing this video
          this.videoProcessor.processVideo(video, canvas);
          
          console.log('Video processing setup for:', video);
        } catch (error) {
          console.error('Failed to setup video processing:', error);
        }
      },
      
      processVideo: (video, canvas) => {
        if (!this.videoProcessor.isProcessing) return;
        
        try {
          // Check if video is playing and has valid dimensions
          if (video.paused || video.ended || !video.videoWidth || !video.videoHeight) {
            // Retry after a short delay
            setTimeout(() => this.videoProcessor.processVideo(video, canvas), 100);
            return;
          }
          
          // Update canvas dimensions if needed
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }
          
          // Apply basic beautification effects
          this.videoProcessor.applyBasicBeautification(video, canvas);
          
          // Continue processing this video
          if (this.videoProcessor.isProcessing) {
            requestAnimationFrame(() => this.videoProcessor.processVideo(video, canvas));
          }
          
        } catch (error) {
          console.error('Error processing video:', error);
          // Continue processing even if there's an error
          if (this.videoProcessor.isProcessing) {
            requestAnimationFrame(() => this.videoProcessor.processVideo(video, canvas));
          }
        }
      },
      
      applyBasicBeautification: (video, canvas) => {
        const ctx = canvas.getContext('2d');
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Get video frame data
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        // Apply intelligent beautification
        this.applyIntelligentBeautification(data, canvas.width, canvas.height);
        
        // Put the processed image data back
        ctx.putImageData(imageData, 0, 0);
      },
      
      applyIntelligentBeautification: (data, width, height) => {
        const intensity = this.settings.beautificationIntensity || 0.6;
        
        // Skip processing if intensity is very low
        if (intensity < 0.1) {
          return;
        }
        
        // Create a skin mask
        const skinMask = this.createSkinMask(data, width, height);
        
        // Create feature preservation mask if enabled
        let featureMask = null;
        if (this.settings.featurePreservation) {
          featureMask = this.createFeaturePreservationMask(data, width, height);
        }
        
        // Apply selective smoothing only to skin areas
        // Process every other pixel for better performance
        const step = intensity > 0.5 ? 1 : 2;
        
        for (let y = 0; y < height; y += step) {
          for (let x = 0; x < width; x += step) {
            const index = (y * width + x) * 4;
            
            if (skinMask[y * width + x]) {
              // Check if this pixel should be protected (facial features)
              let smoothingIntensity = intensity;
              
              if (featureMask && featureMask[y * width + x]) {
                // This is a facial feature - reduce smoothing
                smoothingIntensity = intensity * 0.2; // Only 20% of normal intensity
              }
              
              // Apply smoothing with adjusted intensity
              this.smoothSkinPixel(data, x, y, width, height, smoothingIntensity);
            }
            // Non-skin pixels remain unchanged (sharp)
          }
        }
        
        // If we processed every other pixel, fill in the gaps
        if (step > 1) {
          this.fillGaps(data, skinMask, featureMask, width, height, intensity, step);
        }
      },
      
      fillGaps: (data, skinMask, featureMask, width, height, intensity, step) => {
        // Fill in the gaps by processing skipped pixels
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            // Skip pixels that were already processed
            if (x % step === 0 && y % step === 0) continue;
            
            const index = (y * width + x) * 4;
            
            if (skinMask[y * width + x]) {
              let smoothingIntensity = intensity;
              
              if (featureMask && featureMask[y * width + x]) {
                smoothingIntensity = intensity * 0.2;
              }
              
              // Apply lighter smoothing to fill gaps
              this.smoothSkinPixel(data, x, y, width, height, smoothingIntensity * 0.5);
            }
          }
        }
      },
      
      createFeaturePreservationMask: (data, width, height) => {
        const mask = new Uint8Array(width * height);
        
        // Simple facial feature detection based on brightness and contrast
        // This is a basic implementation - in a full version, you'd use face detection
        
        // Look for potential eye regions (darker areas)
        this.detectEyeRegions(data, mask, width, height);
        
        // Look for potential mouth regions (darker areas with specific patterns)
        this.detectMouthRegions(data, mask, width, height);
        
        // Look for potential nose regions
        this.detectNoseRegions(data, mask, width, height);
        
        return mask;
      },
      
      detectEyeRegions: (data, mask, width, height) => {
        // Simple eye detection based on dark regions
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];
            
            // Eyes are typically darker than surrounding skin
            const brightness = (r + g + b) / 3;
            const isDark = brightness < 100;
            
            if (isDark) {
              // Check if this is in the upper portion of the image (likely face area)
              if (y < height * 0.6) {
                mask[index / 4] = 1;
              }
            }
          }
        }
      },
      
      detectMouthRegions: (data, mask, width, height) => {
        // Simple mouth detection based on darker regions in lower face area
        for (let y = height * 0.4; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];
            
            // Mouth is typically darker and more red
            const brightness = (r + g + b) / 3;
            const redness = r / (g + b + 1);
            
            if (brightness < 120 && redness > 1.2) {
              mask[index / 4] = 1;
            }
          }
        }
      },
      
      detectNoseRegions: (data, mask, width, height) => {
        // Simple nose detection based on central face area
        const centerX = width / 2;
        const centerY = height * 0.4;
        const noseRadius = Math.min(width, height) * 0.1;
        
        for (let y = centerY - noseRadius; y < centerY + noseRadius; y++) {
          for (let x = centerX - noseRadius; x < centerX + noseRadius; x++) {
            if (x >= 0 && x < width && y >= 0 && y < height) {
              const index = (y * width + x) * 4;
              const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
              
              if (distance <= noseRadius) {
                mask[index / 4] = 1;
              }
            }
          }
        }
      },
      
      createSkinMask: (data, width, height) => {
        const mask = new Uint8Array(width * height);
        
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          
          // Enhanced skin detection algorithm
          if (this.isSkinPixel(r, g, b)) {
            mask[i / 4] = 1;
          }
        }
        
        // Apply morphological operations to clean up the mask
        this.cleanupSkinMask(mask, width, height);
        
        return mask;
      },
      
      isSkinPixel: (r, g, b) => {
        // Enhanced skin detection using multiple criteria
        
        // 1. RGB ratios (skin typically has higher red and green)
        const total = r + g + b;
        if (total === 0) return false;
        
        const rRatio = r / total;
        const gRatio = g / total;
        const bRatio = b / total;
        
        // 2. Hue-based detection
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const delta = max - min;
        
        let hue = 0;
        if (delta !== 0) {
          if (max === r) {
            hue = ((g - b) / delta) % 6;
          } else if (max === g) {
            hue = (b - r) / delta + 2;
          } else {
            hue = (r - g) / delta + 4;
          }
          hue *= 60;
          if (hue < 0) hue += 360;
        }
        
        // 3. Saturation and value
        const saturation = max === 0 ? 0 : delta / max;
        const value = max / 255;
        
        // 4. Skin color ranges
        const isSkinHue = (hue >= 0 && hue <= 50) || (hue >= 300 && hue <= 360);
        const isSkinSaturation = saturation >= 0.1 && saturation <= 0.8;
        const isSkinValue = value >= 0.2 && value <= 0.95;
        
        // 5. RGB constraints
        const isSkinRGB = rRatio > 0.25 && gRatio > 0.2 && bRatio < 0.45 && r > g && g > b;
        
        // 6. Additional constraints for better accuracy
        const isWarmColor = r > g * 1.1 && g > b * 1.1;
        const isNotTooDark = r > 50 && g > 40 && b > 30;
        const isNotTooBright = r < 250 && g < 250 && b < 250;
        
        return isSkinHue && isSkinSaturation && isSkinValue && isSkinRGB && isWarmColor && isNotTooDark && isNotTooBright;
      },
      
      cleanupSkinMask: (mask, width, height) => {
        // Apply morphological operations to clean up the mask
        
        // 1. Remove small isolated pixels (noise reduction)
        const cleanedMask = new Uint8Array(mask);
        
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const index = y * width + x;
            if (mask[index]) {
              // Count neighbors
              let neighbors = 0;
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    if (mask[ny * width + nx]) neighbors++;
                  }
                }
              }
              
              // Remove isolated pixels
              if (neighbors < 2) {
                cleanedMask[index] = 0;
              }
            }
          }
        }
        
        // 2. Fill small holes
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const index = y * width + x;
            if (!cleanedMask[index]) {
              // Count neighbors
              let neighbors = 0;
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    if (cleanedMask[ny * width + nx]) neighbors++;
                  }
                }
              }
              
              // Fill small holes
              if (neighbors >= 6) {
                cleanedMask[index] = 1;
              }
            }
          }
        }
        
        // Copy back to original mask
        mask.set(cleanedMask);
      },
      
      smoothSkinPixel: (data, x, y, width, height, intensity) => {
        const index = (y * width + x) * 4;
        
        // Apply selective smoothing based on intensity
        if (intensity > 0.1) {
          // Calculate smoothing radius based on intensity
          const radius = Math.max(1, Math.floor(intensity * 3));
          
          let r = 0, g = 0, b = 0, count = 0;
          
          // Sample neighboring pixels within radius
          for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              
              if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                const sampleIndex = (ny * width + nx) * 4;
                
                // Apply Gaussian weight based on distance
                const distance = Math.sqrt(dx * dx + dy * dy);
                const weight = Math.exp(-(distance * distance) / (2 * radius * radius));
                
                r += data[sampleIndex] * weight;
                g += data[sampleIndex + 1] * weight;
                b += data[sampleIndex + 2] * weight;
                count += weight;
              }
            }
          }
          
          // Apply smoothed values with intensity control
          if (count > 0) {
            const smoothedR = r / count;
            const smoothedG = g / count;
            const smoothedB = b / count;
            
            // Blend between original and smoothed based on intensity
            data[index] = data[index] * (1 - intensity) + smoothedR * intensity;
            data[index + 1] = data[index + 1] * (1 - intensity) + smoothedG * intensity;
            data[index + 2] = data[index + 2] * (1 - intensity) + smoothedB * intensity;
          }
        }
        
        // Apply subtle color enhancement for skin
        if (intensity > 0.3) {
          // Enhance warm tones slightly
          const warmEnhancement = intensity * 0.1;
          data[index] = Math.min(255, data[index] * (1 + warmEnhancement)); // Enhance red
          data[index + 1] = Math.min(255, data[index + 1] * (1 + warmEnhancement * 0.5)); // Enhance green slightly
        }
      }
    };
    
    console.log('Minimal video processor created');
  }
  
  /**
   * Wait for required classes to be available
   */
  async waitForClasses() {
    return new Promise((resolve) => {
      let attempts = 0;
      const maxAttempts = 50; // 10 seconds max
      
      const checkClasses = () => {
        attempts++;
        
        if (typeof SmootherSkinProcessor !== 'undefined' && 
            typeof AIBeautificationPipeline !== 'undefined') {
          console.log('All required classes are now available');
          resolve();
        } else if (attempts >= maxAttempts) {
          console.error('Timeout waiting for classes to load');
          resolve(); // Resolve anyway to prevent hanging
        } else {
          console.log(`Waiting for classes to load... (attempt ${attempts}/${maxAttempts})`, {
            SmootherSkinProcessor: typeof SmootherSkinProcessor,
            AIBeautificationPipeline: typeof AIBeautificationPipeline
          });
          setTimeout(checkClasses, 200);
        }
      };
      checkClasses();
    });
  }
  
  setupObservers() {
    // Observe for new video elements being added
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if the added node is a video or contains videos
            if (node.tagName === 'VIDEO') {
              this.handleNewVideo(node);
            } else if (node.querySelectorAll) {
              const videos = node.querySelectorAll('video');
              videos.forEach(video => this.handleNewVideo(video));
            }
          }
        });
      });
    });
    
    // Start observing
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // Also check for existing videos
    const existingVideos = document.querySelectorAll('video');
    existingVideos.forEach(video => this.handleNewVideo(video));
    
    // Start processing if extension is enabled
    if (this.settings.enabled && this.videoProcessor) {
      console.log('Starting video processing...');
      this.videoProcessor.startProcessing();
    }
  }
  
  handleNewVideo(video) {
    if (this.videoProcessor && this.settings.enabled) {
      // The video processor will handle this video automatically
      console.log('New video detected:', video);
      
      // If processing isn't started yet, start it
      if (!this.videoProcessor.isProcessing) {
        console.log('Starting video processing for new video...');
        this.videoProcessor.startProcessing();
      }
    }
  }
  
  // Message handling
  setupMessageListener() {
    // Listen for messages from the background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Message received:', message);
      
      switch (message.action) {
        case 'extensionToggled':
          this.settings.enabled = message.enabled;
          if (this.videoProcessor) {
            if (message.enabled) {
              this.videoProcessor.startProcessing();
            } else {
              this.videoProcessor.stopProcessing();
            }
          }
          break;
          
        case 'smoothingLevelChanged':
          this.settings.smoothingLevel = message.level;
          console.log('Smoothing level updated:', message.level);
          break;
          
        case 'beautificationIntensityChanged':
          this.settings.beautificationIntensity = message.intensity;
          console.log('Beautification intensity updated:', message.intensity);
          break;
          
        case 'featurePreservationChanged':
          this.settings.featurePreservation = message.enabled;
          console.log('Feature preservation updated:', message.enabled);
          break;
          
        case 'performanceModeChanged':
          this.settings.performanceMode = message.mode;
          console.log('Performance mode updated:', message.mode);
          break;
          
        case 'settingsReset':
          this.settings = message.settings;
          console.log('Settings reset to defaults');
          break;
      }
    });
  }
  
  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }
  
  // Cleanup
  destroy() {
    if (this.videoProcessor) {
      this.videoProcessor.destroy();
    }
    this.isInitialized = false;
  }
}

// Initialize the injector when the script loads
let meetInjector = null;

// Wait for the page to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    meetInjector = new MeetInjector();
  });
} else {
  meetInjector = new MeetInjector();
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (meetInjector) {
    meetInjector.destroy();
  }
});

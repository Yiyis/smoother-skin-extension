// Worker Thread Manager for heavy computations
class WorkerManager {
  constructor() {
    this.workers = new Map();
    this.workerCount = 0;
    this.maxWorkers = navigator.hardwareConcurrency || 4;
    this.isSupported = typeof Worker !== 'undefined';
    
    if (!this.isSupported) {
      console.warn('Web Workers not supported, falling back to main thread processing');
    }
  }

  async createWorker(workerType, options = {}) {
    if (!this.isSupported) {
      return null;
    }

    if (this.workerCount >= this.maxWorkers) {
      console.warn('Maximum worker count reached, reusing existing workers');
      return this.getAvailableWorker(workerType);
    }

    try {
      let worker;
      
      switch (workerType) {
        case 'image-processing':
          worker = this.createImageProcessingWorker(options);
          break;
        case 'face-detection':
          worker = this.createFaceDetectionWorker(options);
          break;
        case 'filter-processing':
          worker = this.createFilterProcessingWorker(options);
          break;
        default:
          throw new Error(`Unknown worker type: ${workerType}`);
      }

      if (worker) {
        this.workers.set(worker.id, {
          worker,
          type: workerType,
          busy: false,
          lastUsed: Date.now(),
          options
        });
        this.workerCount++;
        
        console.log(`Created ${workerType} worker (${this.workerCount}/${this.maxWorkers})`);
      }

      return worker;
    } catch (error) {
      console.error('Failed to create worker:', error);
      return null;
    }
  }

  createImageProcessingWorker(options) {
    const workerCode = `
      // Image Processing Worker
      self.onmessage = function(e) {
        const { action, data, id } = e.data;
        
        switch (action) {
          case 'processImage':
            const result = processImageData(data);
            self.postMessage({ id, result, type: 'image-processed' });
            break;
          case 'applyFilters':
            const filteredResult = applyImageFilters(data);
            self.postMessage({ id, result: filteredResult, type: 'filters-applied' });
            break;
          case 'terminate':
            self.close();
            break;
        }
      };

      function processImageData(imageData) {
        const { data, width, height, filters } = imageData;
        const processedData = new Uint8ClampedArray(data);
        
        // Apply basic image processing
        if (filters.brightness !== 1.0) {
          applyBrightness(processedData, filters.brightness);
        }
        if (filters.contrast !== 1.0) {
          applyContrast(processedData, filters.contrast);
        }
        if (filters.saturation !== 1.0) {
          applySaturation(processedData, filters.saturation);
        }
        
        return { data: processedData, width, height };
      }

      function applyImageFilters(imageData) {
        const { data, width, height, filters } = imageData;
        const filteredData = new Uint8ClampedArray(data);
        
        // Apply blur filter
        if (filters.blur > 0) {
          applyBlur(filteredData, width, height, filters.blur);
        }
        
        // Apply smoothing filter
        if (filters.smoothing > 0) {
          applySmoothing(filteredData, width, height, filters.smoothing);
        }
        
        return { data: filteredData, width, height };
      }

      function applyBrightness(data, factor) {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.min(255, data[i] * factor);     // Red
          data[i + 1] = Math.min(255, data[i + 1] * factor); // Green
          data[i + 2] = Math.min(255, data[i + 2] * factor); // Blue
        }
      }

      function applyContrast(data, factor) {
        const factor2 = (factor - 1) * 128;
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.min(255, Math.max(0, (data[i] - 128) * factor + 128 + factor2));
          data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * factor + 128 + factor2));
          data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * factor + 128 + factor2));
        }
      }

      function applySaturation(data, factor) {
        for (let i = 0; i < data.length; i += 4) {
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          data[i] = Math.min(255, Math.max(0, gray + factor * (data[i] - gray)));
          data[i + 1] = Math.min(255, Math.max(0, gray + factor * (data[i + 1] - gray)));
          data[i + 2] = Math.min(255, Math.max(0, gray + factor * (data[i + 2] - gray)));
        }
      }

      function applyBlur(data, width, height, intensity) {
        const radius = Math.floor(intensity * 3);
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0, count = 0;
            
            for (let ky = -radius; ky <= radius; ky++) {
              for (let kx = -radius; kx <= radius; kx++) {
                const nx = x + kx;
                const ny = y + ky;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                  const idx = (ny * width + nx) * 4;
                  r += tempData[idx];
                  g += tempData[idx + 1];
                  b += tempData[idx + 2];
                  count++;
                }
              }
            }
            
            const idx = (y * width + x) * 4;
            data[idx] = r / count;
            data[idx + 1] = g / count;
            data[idx + 2] = b / count;
          }
        }
      }

      function applySmoothing(data, width, height, intensity) {
        const kernel = [
          [1, 1, 1],
          [1, 2, 1],
          [1, 1, 1]
        ];
        const kernelSum = 10;
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            let r = 0, g = 0, b = 0;
            
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                const weight = kernel[ky + 1][kx + 1];
                const idx = ((y + ky) * width + (x + kx)) * 4;
                r += tempData[idx] * weight;
                g += tempData[idx + 1] * weight;
                b += tempData[idx + 2] * weight;
              }
            }
            
            const idx = (y * width + x) * 4;
            data[idx] = r / kernelSum;
            data[idx + 1] = g / kernelSum;
            data[idx + 2] = b / kernelSum;
          }
        }
      }
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    worker.id = `image-processing-${Date.now()}`;
    
    return worker;
  }

  createFaceDetectionWorker(options) {
    const workerCode = `
      // Face Detection Worker
      self.onmessage = function(e) {
        const { action, data, id } = e.data;
        
        switch (action) {
          case 'detectFaces':
            const faces = detectFacesInImage(data);
            self.postMessage({ id, result: faces, type: 'faces-detected' });
            break;
          case 'terminate':
            self.close();
            break;
        }
      };

      function detectFacesInImage(imageData) {
        // Simplified face detection for worker thread
        // In a real implementation, this would use MediaPipe or similar
        const { data, width, height } = imageData;
        
        // Basic skin tone detection as placeholder
        const skinRegions = [];
        const skinThreshold = 0.6;
        
        for (let y = 0; y < height; y += 10) { // Sample every 10th pixel
          for (let x = 0; x < width; x += 10) {
            const idx = (y * width + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            
            // Simple skin tone detection
            if (r > g && r > b && g > b && r > 100 && g > 80 && b > 60) {
              skinRegions.push({ x, y, width: 10, height: 10, confidence: 0.8 });
            }
          }
        }
        
        return {
          faces: skinRegions.length > 0 ? [{ regions: skinRegions }] : [],
          skinRegions,
          confidence: skinRegions.length > 0 ? 0.8 : 0
        };
      }
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    worker.id = `face-detection-${Date.now()}`;
    
    return worker;
  }

  createFilterProcessingWorker(options) {
    const workerCode = `
      // Filter Processing Worker
      self.onmessage = function(e) {
        const { action, data, id } = e.data;
        
        switch (action) {
          case 'applyFilters':
            const result = applyAdvancedFilters(data);
            self.postMessage({ id, result, type: 'filters-applied' });
            break;
          case 'terminate':
            self.close();
            break;
        }
      };

      function applyAdvancedFilters(imageData) {
        const { data, width, height, filters } = imageData;
        const processedData = new Uint8ClampedArray(data);
        
        // Apply various advanced filters
        if (filters.gaussianBlur) {
          applyGaussianBlur(processedData, width, height, filters.gaussianBlur);
        }
        
        if (filters.bilateralFilter) {
          applyBilateralFilter(processedData, width, height, filters.bilateralFilter);
        }
        
        if (filters.edgePreserving) {
          applyEdgePreservingFilter(processedData, width, height, filters.edgePreserving);
        }
        
        return { data: processedData, width, height };
      }

      function applyGaussianBlur(data, width, height, sigma) {
        const radius = Math.floor(sigma * 3);
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0, weightSum = 0;
            
            for (let ky = -radius; ky <= radius; ky++) {
              for (let kx = -radius; kx <= radius; kx++) {
                const nx = x + kx;
                const ny = y + ky;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                  const weight = Math.exp(-(kx * kx + ky * ky) / (2 * sigma * sigma));
                  const idx = (ny * width + nx) * 4;
                  r += tempData[idx] * weight;
                  g += tempData[idx + 1] * weight;
                  b += tempData[idx + 2] * weight;
                  weightSum += weight;
                }
              }
            }
            
            const idx = (y * width + x) * 4;
            data[idx] = r / weightSum;
            data[idx + 1] = g / weightSum;
            data[idx + 2] = b / weightSum;
          }
        }
      }

      function applyBilateralFilter(data, width, height, options) {
        // Simplified bilateral filter implementation
        const { spatialSigma, intensitySigma } = options;
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            let r = 0, g = 0, b = 0, weightSum = 0;
            const centerIdx = (y * width + x) * 4;
            const centerR = tempData[centerIdx];
            const centerG = tempData[centerIdx + 1];
            const centerB = tempData[centerIdx + 2];
            
            for (let ky = -3; ky <= 3; ky++) {
              for (let kx = -3; kx <= 3; kx++) {
                const nx = x + kx;
                const ny = y + ky;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                  const spatialWeight = Math.exp(-(kx * kx + ky * ky) / (2 * spatialSigma * spatialSigma));
                  const idx = (ny * width + nx) * 4;
                  const intensityDiff = Math.sqrt(
                    Math.pow(tempData[idx] - centerR, 2) +
                    Math.pow(tempData[idx + 1] - centerG, 2) +
                    Math.pow(tempData[idx + 2] - centerB, 2)
                  );
                  const intensityWeight = Math.exp(-intensityDiff * intensityDiff / (2 * intensitySigma * intensitySigma));
                  const weight = spatialWeight * intensityWeight;
                  
                  r += tempData[idx] * weight;
                  g += tempData[idx + 1] * weight;
                  b += tempData[idx + 2] * weight;
                  weightSum += weight;
                }
              }
            }
            
            data[centerIdx] = r / weightSum;
            data[centerIdx + 1] = g / weightSum;
            data[centerIdx + 2] = b / weightSum;
          }
        }
      }

      function applyEdgePreservingFilter(data, width, height, strength) {
        // Simple edge-preserving filter
        const tempData = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const idx = (y * width + x) * 4;
            const centerR = tempData[idx];
            const centerG = tempData[idx + 1];
            const centerB = tempData[idx + 2];
            
            // Calculate gradient
            let gradX = 0, gradY = 0;
            for (let c = 0; c < 3; c++) {
              const gx = tempData[idx + c + 4] - tempData[idx + c - 4];
              const gy = tempData[idx + c + width * 4] - tempData[idx + c - width * 4];
              gradX += gx * gx;
              gradY += gy * gy;
            }
            
            const gradient = Math.sqrt(gradX + gradY);
            const weight = Math.exp(-gradient / strength);
            
            // Apply weighted smoothing
            data[idx] = centerR * weight + centerR * (1 - weight);
            data[idx + 1] = centerG * weight + centerG * (1 - weight);
            data[idx + 2] = centerB * weight + centerB * (1 - weight);
          }
        }
      }
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    worker.id = `filter-processing-${Date.now()}`;
    
    return worker;
  }

  getAvailableWorker(workerType) {
    for (const [id, workerInfo] of this.workers) {
      if (workerInfo.type === workerType && !workerInfo.busy) {
        return workerInfo.worker;
      }
    }
    return null;
  }

  async executeTask(workerType, taskData, options = {}) {
    if (!this.isSupported) {
      // Fallback to main thread processing
      return this.executeOnMainThread(workerType, taskData, options);
    }

    let worker = this.getAvailableWorker(workerType);
    
    if (!worker) {
      worker = await this.createWorker(workerType, options);
      if (!worker) {
        throw new Error(`Failed to create ${workerType} worker`);
      }
    }

    return new Promise((resolve, reject) => {
      const taskId = Date.now() + Math.random();
      const timeout = options.timeout || 30000; // 30 second timeout
      
      const timeoutId = setTimeout(() => {
        reject(new Error(`Worker task timed out after ${timeout}ms`));
        this.markWorkerAsAvailable(worker.id);
      }, timeout);

      const messageHandler = (e) => {
        if (e.data.id === taskId) {
          clearTimeout(timeoutId);
          worker.removeEventListener('message', messageHandler);
          this.markWorkerAsAvailable(worker.id);
          resolve(e.data.result);
        }
      };

      const errorHandler = (e) => {
        clearTimeout(timeoutId);
        worker.removeEventListener('error', errorHandler);
        this.markWorkerAsAvailable(worker.id);
        reject(new Error(`Worker error: ${e.message}`));
      };

      worker.addEventListener('message', messageHandler);
      worker.addEventListener('error', errorHandler);

      // Mark worker as busy
      this.markWorkerAsBusy(worker.id);

      // Send task to worker
      worker.postMessage({
        action: this.getActionForWorkerType(workerType),
        data: taskData,
        id: taskId
      });
    });
  }

  getActionForWorkerType(workerType) {
    switch (workerType) {
      case 'image-processing':
        return 'processImage';
      case 'face-detection':
        return 'detectFaces';
      case 'filter-processing':
        return 'applyFilters';
      default:
        return 'process';
    }
  }

  executeOnMainThread(workerType, taskData, options = {}) {
    // Fallback implementation for when workers aren't supported
    console.warn(`Executing ${workerType} task on main thread (workers not supported)`);
    
    // This would implement the same logic as the workers but synchronously
    // For now, return a simple processed result
    return Promise.resolve({
      processed: true,
      workerType,
      fallback: true
    });
  }

  markWorkerAsBusy(workerId) {
    const workerInfo = this.workers.get(workerId);
    if (workerInfo) {
      workerInfo.busy = true;
      workerInfo.lastUsed = Date.now();
    }
  }

  markWorkerAsAvailable(workerId) {
    const workerInfo = this.workers.get(workerId);
    if (workerInfo) {
      workerInfo.busy = false;
    }
  }

  cleanup() {
    // Terminate all workers
    for (const [id, workerInfo] of this.workers) {
      workerInfo.worker.postMessage({ action: 'terminate' });
      workerInfo.worker.terminate();
    }
    
    this.workers.clear();
    this.workerCount = 0;
    
    console.log('All workers terminated');
  }

  destroy() {
    this.cleanup();
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WorkerManager;
} else if (typeof window !== 'undefined') {
  window.WorkerManager = WorkerManager;
}

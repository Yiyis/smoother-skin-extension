// Optimized Frame Processor for smooth 30fps video processing
class FrameProcessor {
  constructor(options = {}) {
    this.options = {
      targetFPS: 30,
      enableFrameSkipping: true,
      enableWebGL: true,
      enableWorkers: true,
      quality: 'high', // 'low', 'medium', 'high'
      ...options
    };
    
    this.isProcessing = false;
    this.frameCount = 0;
    this.lastFrameTime = 0;
    this.frameInterval = 1000 / this.options.targetFPS; // Target 30fps = 33.33ms per frame
    
    // Performance monitoring
    this.performanceMonitor = null;
    this.workerManager = null;
    
    // WebGL context
    this.gl = null;
    this.canvas = null;
    this.programs = new Map();
    this.textures = new Map();
    
    // Frame processing queue
    this.processingQueue = [];
    this.maxQueueSize = 10;
    
    // Statistics
    this.stats = {
      processedFrames: 0,
      skippedFrames: 0,
      averageProcessingTime: 0,
      currentFPS: 0,
      memoryUsage: 0
    };
    
    this.init();
  }

  async init() {
    try {
      // Initialize performance monitor
      if (window.PerformanceMonitor) {
        this.performanceMonitor = new window.PerformanceMonitor();
        this.performanceMonitor.startMonitoring();
      }
      
      // Initialize worker manager
      if (window.WorkerManager && this.options.enableWorkers) {
        this.workerManager = new window.WorkerManager();
      }
      
      // Initialize WebGL if enabled
      if (this.options.enableWebGL) {
        this.initWebGL();
      }
      
      console.log('Frame Processor initialized with options:', this.options);
    } catch (error) {
      console.error('Failed to initialize Frame Processor:', error);
    }
  }

  initWebGL() {
    try {
      this.canvas = document.createElement('canvas');
      this.gl = this.canvas.getContext('webgl2') || this.canvas.getContext('webgl');
      
      if (!this.gl) {
        console.warn('WebGL not supported, falling back to 2D canvas');
        this.options.enableWebGL = false;
        return;
      }
      
      // Set up WebGL context
      this.gl.enable(this.gl.BLEND);
      this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
      
      // Create shader programs
      this.createShaderPrograms();
      
      console.log('WebGL initialized successfully');
    } catch (error) {
      console.error('Failed to initialize WebGL:', error);
      this.options.enableWebGL = false;
    }
  }

  createShaderPrograms() {
    // Basic texture rendering program
    const vertexShader = `
      attribute vec2 a_position;
      attribute vec2 a_texCoord;
      varying vec2 v_texCoord;
      
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        v_texCoord = a_texCoord;
      }
    `;
    
    const fragmentShader = `
      precision mediump float;
      uniform sampler2D u_texture;
      uniform float u_brightness;
      uniform float u_contrast;
      uniform float u_saturation;
      varying vec2 v_texCoord;
      
      void main() {
        vec4 color = texture2D(u_texture, v_texCoord);
        
        // Apply brightness
        color.rgb *= u_brightness;
        
        // Apply contrast
        color.rgb = (color.rgb - 0.5) * u_contrast + 0.5;
        
        // Apply saturation
        float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        color.rgb = mix(vec3(gray), color.rgb, u_saturation);
        
        gl_FragColor = color;
      }
    `;
    
    const program = this.createProgram(vertexShader, fragmentShader);
    this.programs.set('basic', program);
    
    // Smoothing filter program
    const smoothingFragmentShader = `
      precision mediump float;
      uniform sampler2D u_texture;
      uniform vec2 u_resolution;
      uniform float u_smoothing;
      varying vec2 v_texCoord;
      
      void main() {
        vec2 texelSize = 1.0 / u_resolution;
        vec4 color = vec4(0.0);
        float totalWeight = 0.0;
        
        // 3x3 smoothing kernel
        for (int y = -1; y <= 1; y++) {
          for (int x = -1; x <= 1; x++) {
            vec2 offset = vec2(float(x), float(y)) * texelSize;
            vec4 sample = texture2D(u_texture, v_texCoord + offset);
            float weight = 1.0 - u_smoothing * length(offset) / texelSize.x;
            color += sample * weight;
            totalWeight += weight;
          }
        }
        
        gl_FragColor = color / totalWeight;
      }
    `;
    
    const smoothingProgram = this.createProgram(vertexShader, smoothingFragmentShader);
    this.programs.set('smoothing', smoothingProgram);
  }

  createProgram(vertexShader, fragmentShader) {
    const program = this.gl.createProgram();
    const vs = this.createShader(this.gl.VERTEX_SHADER, vertexShader);
    const fs = this.createShader(this.gl.FRAGMENT_SHADER, fragmentShader);
    
    this.gl.attachShader(program, vs);
    this.gl.attachShader(program, fs);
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

  startProcessing() {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    this.lastFrameTime = performance.now();
    this.processNextFrame();
    
    console.log('Frame processing started');
  }

  stopProcessing() {
    this.isProcessing = false;
    console.log('Frame processing stopped');
  }

  processNextFrame() {
    if (!this.isProcessing) return;
    
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastFrameTime;
    
    // Check if it's time to process the next frame
    if (deltaTime >= this.frameInterval) {
      // Check if we should skip this frame for performance
      if (this.shouldSkipFrame()) {
        this.stats.skippedFrames++;
        this.requestNextFrame();
        return;
      }
      
      // Process the frame
      this.processFrame();
      
      // Update timing
      this.lastFrameTime = currentTime;
      this.frameCount++;
      
      // Update performance monitor
      if (this.performanceMonitor) {
        this.performanceMonitor.recordFrame();
      }
    }
    
    // Request next frame
    this.requestNextFrame();
  }

  requestNextFrame() {
    if (this.isProcessing) {
      requestAnimationFrame(() => this.processNextFrame());
    }
  }

  shouldSkipFrame() {
    if (!this.options.enableFrameSkipping) return false;
    
    // Use performance monitor if available
    if (this.performanceMonitor) {
      return this.performanceMonitor.shouldSkipFrame();
    }
    
    // Simple frame skipping based on current FPS
    const currentFPS = 1000 / (performance.now() - this.lastFrameTime);
    return currentFPS < this.options.targetFPS * 0.8;
  }

  async processFrame() {
    const startTime = performance.now();
    
    try {
      // Process queued frames
      while (this.processingQueue.length > 0 && this.processingQueue.length <= this.maxQueueSize) {
        const frameData = this.processingQueue.shift();
        await this.processFrameData(frameData);
      }
      
      // Update statistics
      const processingTime = performance.now() - startTime;
      this.stats.processedFrames++;
      this.stats.averageProcessingTime = 
        (this.stats.averageProcessingTime * (this.stats.processedFrames - 1) + processingTime) / this.stats.processedFrames;
      
      // Update current FPS
      this.stats.currentFPS = 1000 / this.frameInterval;
      
      // Update memory usage
      if (performance.memory) {
        this.stats.memoryUsage = performance.memory.usedJSHeapSize;
      }
      
    } catch (error) {
      console.error('Error processing frame:', error);
    }
  }

  async processFrameData(frameData) {
    const { video, canvas, options = {} } = frameData;
    
    try {
      if (this.options.enableWebGL && this.gl) {
        // Use WebGL processing
        await this.processWithWebGL(video, canvas, options);
      } else {
        // Use 2D canvas processing
        await this.processWithCanvas(video, canvas, options);
      }
      
      // Use worker threads for heavy computations if available
      if (this.workerManager && this.options.enableWorkers) {
        await this.processWithWorkers(canvas, options);
      }
      
    } catch (error) {
      console.error('Error processing frame data:', error);
      // Fallback to basic processing
      this.processBasic(video, canvas, options);
    }
  }

  async processWithWebGL(video, canvas, options) {
    if (!this.gl || !this.programs.has('basic')) return;
    
    try {
      // Set up canvas size
      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        this.gl.viewport(0, 0, canvas.width, canvas.height);
      }
      
      // Create texture from video
      const texture = this.gl.createTexture();
      this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, video);
      
      // Set texture parameters
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
      this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
      
      // Use basic program
      const program = this.programs.get('basic');
      this.gl.useProgram(program);
      
      // Set uniforms
      const brightnessLocation = this.gl.getUniformLocation(program, 'u_brightness');
      const contrastLocation = this.gl.getUniformLocation(program, 'u_contrast');
      const saturationLocation = this.gl.getUniformLocation(program, 'u_saturation');
      
      this.gl.uniform1f(brightnessLocation, options.brightness || 1.0);
      this.gl.uniform1f(contrastLocation, options.contrast || 1.0);
      this.gl.uniform1f(saturationLocation, options.saturation || 1.0);
      
      // Set up geometry
      this.setupGeometry(program);
      
      // Draw
      this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
      
      // Read pixels back to canvas
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      this.gl.readPixels(0, 0, canvas.width, canvas.height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixels);
      
      // Flip Y coordinate (WebGL has Y=0 at bottom)
      const ctx = canvas.getContext('2d');
      const imageData = ctx.createImageData(canvas.width, canvas.height);
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const srcIdx = (y * canvas.width + x) * 4;
          const dstIdx = ((canvas.height - 1 - y) * canvas.width + x) * 4;
          imageData.data[dstIdx] = pixels[srcIdx];
          imageData.data[dstIdx + 1] = pixels[srcIdx + 1];
          imageData.data[dstIdx + 2] = pixels[srcIdx + 2];
          imageData.data[dstIdx + 3] = pixels[srcIdx + 3];
        }
      }
      ctx.putImageData(imageData, 0, 0);
      
      // Clean up
      this.gl.deleteTexture(texture);
      
    } catch (error) {
      console.error('WebGL processing failed:', error);
      // Fallback to canvas processing
      this.processWithCanvas(video, canvas, options);
    }
  }

  setupGeometry(program) {
    // Create a full-screen quad
    const positions = new Float32Array([
      -1, -1,  1, -1,  1,  1,
      -1, -1,  1,  1, -1,  1
    ]);
    
    const texCoords = new Float32Array([
      0, 0,  1, 0,  1, 1,
      0, 0,  1, 1,  0, 1
    ]);
    
    // Position buffer
    const positionBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, positionBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, positions, this.gl.STATIC_DRAW);
    
    const positionLocation = this.gl.getAttribLocation(program, 'a_position');
    this.gl.enableVertexAttribArray(positionLocation);
    this.gl.vertexAttribPointer(positionLocation, 2, this.gl.FLOAT, false, 0, 0);
    
    // Texture coordinate buffer
    const texCoordBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, texCoordBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, texCoords, this.gl.STATIC_DRAW);
    
    const texCoordLocation = this.gl.getAttribLocation(program, 'a_texCoord');
    this.gl.enableVertexAttribArray(texCoordLocation);
    this.gl.vertexAttribPointer(texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
  }

  async processWithCanvas(video, canvas, options) {
    const ctx = canvas.getContext('2d');
    
    // Update canvas size if needed
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    
    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Apply basic filters
    if (options.brightness !== 1.0 || options.contrast !== 1.0 || options.saturation !== 1.0) {
      this.applyCanvasFilters(ctx, canvas.width, canvas.height, options);
    }
  }

  applyCanvasFilters(ctx, width, height, options) {
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    const brightness = options.brightness || 1.0;
    const contrast = options.contrast || 1.0;
    const saturation = options.saturation || 1.0;
    
    for (let i = 0; i < data.length; i += 4) {
      // Apply brightness
      data[i] = Math.min(255, Math.max(0, data[i] * brightness));
      data[i + 1] = Math.min(255, Math.max(0, data[i + 1] * brightness));
      data[i + 2] = Math.min(255, Math.max(0, data[i + 2] * brightness));
      
      // Apply contrast
      const factor = (contrast - 1) * 128;
      data[i] = Math.min(255, Math.max(0, (data[i] - 128) * contrast + 128 + factor));
      data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * contrast + 128 + factor));
      data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * contrast + 128 + factor));
      
      // Apply saturation
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      data[i] = Math.min(255, Math.max(0, gray + saturation * (data[i] - gray)));
      data[i + 1] = Math.min(255, Math.max(0, gray + saturation * (data[i + 1] - gray)));
      data[i + 2] = Math.min(255, Math.max(0, gray + saturation * (data[i + 2] - gray)));
    }
    
    ctx.putImageData(imageData, 0, 0);
  }

  async processWithWorkers(canvas, options) {
    if (!this.workerManager) return;
    
    try {
      const ctx = canvas.getContext('2d');
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      
      // Process with worker threads
      const result = await this.workerManager.executeTask('filter-processing', {
        data: imageData.data,
        width: canvas.width,
        height: canvas.height,
        filters: options
      });
      
      if (result && result.data) {
        // Create new ImageData with processed data
        const processedImageData = new ImageData(
          new Uint8ClampedArray(result.data),
          result.width,
          result.height
        );
        ctx.putImageData(processedImageData, 0, 0);
      }
      
    } catch (error) {
      console.error('Worker processing failed:', error);
    }
  }

  processBasic(video, canvas, options) {
    // Basic processing without advanced features
    const ctx = canvas.getContext('2d');
    
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  }

  addFrameToQueue(video, canvas, options = {}) {
    if (this.processingQueue.length >= this.maxQueueSize) {
      // Remove oldest frame if queue is full
      this.processingQueue.shift();
    }
    
    this.processingQueue.push({ video, canvas, options });
  }

  getStats() {
    return { ...this.stats };
  }

  getPerformanceMetrics() {
    if (this.performanceMonitor) {
      return this.performanceMonitor.getMetrics();
    }
    return this.stats;
  }

  updateOptions(newOptions) {
    this.options = { ...this.options, ...newOptions };
    
    // Recalculate frame interval if target FPS changed
    if (newOptions.targetFPS) {
      this.frameInterval = 1000 / this.options.targetFPS;
    }
    
    console.log('Frame Processor options updated:', this.options);
  }

  destroy() {
    this.stopProcessing();
    
    if (this.performanceMonitor) {
      this.performanceMonitor.destroy();
    }
    
    if (this.workerManager) {
      this.workerManager.destroy();
    }
    
    // Clean up WebGL resources
    if (this.gl) {
      this.programs.forEach(program => {
        this.gl.deleteProgram(program);
      });
      this.programs.clear();
      
      this.textures.forEach(texture => {
        this.gl.deleteTexture(texture);
      });
      this.textures.clear();
      
      this.gl = null;
    }
    
    this.canvas = null;
    this.processingQueue = [];
    
    console.log('Frame Processor destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FrameProcessor;
} else if (typeof window !== 'undefined') {
  window.FrameProcessor = FrameProcessor;
}

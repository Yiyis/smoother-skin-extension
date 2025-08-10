// Video processor for real-time skin smoothing
class SmootherSkinProcessor {
  constructor() {
    this.videos = new Set();
    this.canvases = new Map();
    this.contexts = new Map();
    this.isProcessing = false;
    this.smoothingLevel = 'medium';
    this.filters = {
      blur: 0.5,
      brightness: 1.1,
      contrast: 1.05,
      saturation: 0.95
    };
  }
  
  async init() {
    try {
      // Load settings
      const response = await this.sendMessage({ action: 'getSettings' });
      if (response) {
        this.smoothingLevel = response.smoothingLevel || 'medium';
        this.updateFilterSettings();
      }
      
      // Set up WebGL context
      this.setupWebGL();
      
      console.log('SmootherSkinProcessor initialized');
    } catch (error) {
      console.error('Failed to initialize SmootherSkinProcessor:', error);
    }
  }
  
  setupWebGL() {
    // Create a shared WebGL canvas for processing
    const canvas = document.createElement('canvas');
    canvas.style.display = 'none';
    document.body.appendChild(canvas);
    
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      console.error('WebGL not supported');
      return;
    }
    
    this.gl = gl;
    this.canvas = canvas;
    
    // Initialize shaders and programs
    this.initShaders();
  }
  
  initShaders() {
    // Vertex shader for rendering
    const vertexShaderSource = `
      attribute vec2 a_position;
      attribute vec2 a_texCoord;
      varying vec2 v_texCoord;
      
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
        v_texCoord = a_texCoord;
      }
    `;
    
    // Fragment shader for skin smoothing
    const fragmentShaderSource = `
      precision mediump float;
      uniform sampler2D u_image;
      uniform float u_blur;
      uniform float u_brightness;
      uniform float u_contrast;
      uniform float u_saturation;
      uniform vec2 u_resolution;
      varying vec2 v_texCoord;
      
      void main() {
        vec2 texCoord = v_texCoord;
        vec4 color = texture2D(u_image, texCoord);
        
        // Apply blur effect
        if (u_blur > 0.0) {
          vec2 pixelSize = 1.0 / u_resolution;
          vec4 blurred = vec4(0.0);
          float total = 0.0;
          
          for (float x = -2.0; x <= 2.0; x += 1.0) {
            for (float y = -2.0; y <= 2.0; y += 1.0) {
              vec2 offset = vec2(x, y) * pixelSize * u_blur;
              vec2 sampleCoord = texCoord + offset;
              if (sampleCoord.x >= 0.0 && sampleCoord.x <= 1.0 && 
                  sampleCoord.y >= 0.0 && sampleCoord.y <= 1.0) {
                blurred += texture2D(u_image, sampleCoord);
                total += 1.0;
              }
            }
          }
          color = blurred / total;
        }
        
        // Apply brightness and contrast
        color.rgb = (color.rgb - 0.5) * u_contrast + 0.5;
        color.rgb *= u_brightness;
        
        // Apply saturation
        float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
        color.rgb = mix(vec3(gray), color.rgb, u_saturation);
        
        gl_FragColor = color;
      }
    `;
    
    // Compile shaders
    const vertexShader = this.compileShader(vertexShaderSource, this.gl.VERTEX_SHADER);
    const fragmentShader = this.compileShader(fragmentShaderSource, this.gl.FRAGMENT_SHADER);
    
    // Create program
    this.program = this.gl.createProgram();
    this.gl.attachShader(this.program, vertexShader);
    this.gl.attachShader(this.program, fragmentShader);
    this.gl.linkProgram(this.program);
    
    if (!this.gl.getProgramParameter(this.program, this.gl.LINK_STATUS)) {
      console.error('Failed to link program:', this.gl.getProgramInfoLog(this.program));
      return;
    }
    
    // Get attribute and uniform locations
    this.positionLocation = this.gl.getAttribLocation(this.program, 'a_position');
    this.texCoordLocation = this.gl.getAttribLocation(this.program, 'a_texCoord');
    this.imageLocation = this.gl.getUniformLocation(this.program, 'u_image');
    this.blurLocation = this.gl.getUniformLocation(this.program, 'u_blur');
    this.brightnessLocation = this.gl.getUniformLocation(this.program, 'u_brightness');
    this.contrastLocation = this.gl.getUniformLocation(this.program, 'u_contrast');
    this.saturationLocation = this.gl.getUniformLocation(this.program, 'u_saturation');
    this.resolutionLocation = this.gl.getUniformLocation(this.program, 'u_resolution');
    
    // Set up buffers
    this.setupBuffers();
  }
  
  compileShader(source, type) {
    const shader = this.gl.createShader(type);
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error('Shader compilation error:', this.gl.getShaderInfoLog(shader));
      this.gl.deleteShader(shader);
      return null;
    }
    
    return shader;
  }
  
  setupBuffers() {
    // Position buffer
    this.positionBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
       1,  1
    ]), this.gl.STATIC_DRAW);
    
    // Texture coordinate buffer
    this.texCoordBuffer = this.gl.createBuffer();
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.texCoordBuffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array([
      0, 0,
      1, 0,
      0, 1,
      1, 1
    ]), this.gl.STATIC_DRAW);
  }
  
  updateFilterSettings() {
    switch (this.smoothingLevel) {
      case 'light':
        this.filters = { blur: 0.3, brightness: 1.05, contrast: 1.02, saturation: 0.98 };
        break;
      case 'medium':
        this.filters = { blur: 0.5, brightness: 1.1, contrast: 1.05, saturation: 0.95 };
        break;
      case 'strong':
        this.filters = { blur: 0.8, brightness: 1.15, contrast: 1.08, saturation: 0.92 };
        break;
      default:
        this.filters = { blur: 0.5, brightness: 1.1, contrast: 1.05, saturation: 0.95 };
    }
  }
  
  addVideos(videos) {
    videos.forEach(video => {
      if (!this.videos.has(video)) {
        this.videos.add(video);
        this.setupVideoProcessing(video);
      }
    });
  }
  
  setupVideoProcessing(video) {
    // Create canvas for this video
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Position canvas over video
    const rect = video.getBoundingClientRect();
    canvas.style.position = 'absolute';
    canvas.style.left = rect.left + 'px';
    canvas.style.top = rect.top + 'px';
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '1000';
    
    // Hide original video
    video.style.opacity = '0';
    
    // Store references
    this.canvases.set(video, canvas);
    this.contexts.set(video, ctx);
    
    // Add canvas to DOM
    video.parentElement.appendChild(canvas);
    
    // Start processing
    this.processVideo(video, canvas, ctx);
  }
  
  processVideo(video, canvas, ctx) {
    const processFrame = () => {
      if (!this.videos.has(video)) return;
      
      try {
        // Update canvas size if needed
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        
        // Draw video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Apply WebGL processing
        this.applyWebGLFilters(canvas);
        
        // Continue processing
        requestAnimationFrame(processFrame);
      } catch (error) {
        console.error('Error processing video frame:', error);
      }
    };
    
    processFrame();
  }
  
  applyWebGLFilters(canvas) {
    if (!this.gl || !this.program) return;
    
    // Bind framebuffer
    const framebuffer = this.gl.createFramebuffer();
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, framebuffer);
    
    // Create texture from canvas
    const texture = this.gl.createTexture();
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
    this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, canvas);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
    
    // Attach texture to framebuffer
    this.gl.framebufferTexture2D(this.gl.FRAMEBUFFER, this.gl.COLOR_ATTACHMENT0, this.gl.TEXTURE_2D, texture, 0);
    
    // Use program
    this.gl.useProgram(this.program);
    
    // Set uniforms
    this.gl.uniform1i(this.imageLocation, 0);
    this.gl.uniform1f(this.blurLocation, this.filters.blur);
    this.gl.uniform1f(this.brightnessLocation, this.filters.brightness);
    this.gl.uniform1f(this.contrastLocation, this.filters.contrast);
    this.gl.uniform1f(this.saturationLocation, this.filters.saturation);
    this.gl.uniform2f(this.resolutionLocation, canvas.width, canvas.height);
    
    // Set attributes
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
    this.gl.enableVertexAttribArray(this.positionLocation);
    this.gl.vertexAttribPointer(this.positionLocation, 2, this.gl.FLOAT, false, 0, 0);
    
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.texCoordBuffer);
    this.gl.enableVertexAttribArray(this.texCoordLocation);
    this.gl.vertexAttribPointer(this.texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
    
    // Draw
    this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4);
    
    // Read pixels back to canvas
    const pixels = new Uint8ClampedArray(canvas.width * canvas.height * 4);
    this.gl.readPixels(0, 0, canvas.width, canvas.height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixels);
    
    // Flip Y coordinate and put pixels back
    const imageData = ctx.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const srcIndex = (y * canvas.width + x) * 4;
        const dstIndex = ((canvas.height - 1 - y) * canvas.width + x) * 4;
        imageData.data[dstIndex] = pixels[srcIndex];
        imageData.data[dstIndex + 1] = pixels[srcIndex + 1];
        imageData.data[dstIndex + 2] = pixels[srcIndex + 2];
        imageData.data[dstIndex + 3] = pixels[srcIndex + 3];
      }
    }
    ctx.putImageData(imageData, 0, 0);
    
    // Cleanup
    this.gl.deleteTexture(texture);
    this.gl.deleteFramebuffer(framebuffer);
  }
  
  sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }

  // Method for processing video frames from stream interceptor
  async processVideoFrame(video, canvas, options = {}) {
    try {
      // Update canvas size if needed
      if (video && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }
      
      // Apply WebGL processing
      this.applyWebGLFilters(canvas);
      
      return canvas;
    } catch (error) {
      console.error('Error processing video frame:', error);
      return canvas;
    }
  }
  
  destroy() {
    // Stop processing all videos
    this.videos.forEach(video => {
      video.style.opacity = '1';
      const canvas = this.canvases.get(video);
      if (canvas && canvas.parentElement) {
        canvas.parentElement.removeChild(canvas);
      }
    });
    
    // Clear references
    this.videos.clear();
    this.canvases.clear();
    this.contexts.clear();
    
    // Clean up WebGL
    if (this.gl) {
      this.gl.deleteProgram(this.program);
      this.gl.deleteBuffer(this.positionBuffer);
      this.gl.deleteBuffer(this.texCoordBuffer);
    }
    
    console.log('SmootherSkinProcessor destroyed');
  }
}

// Make class globally available
window.SmootherSkinProcessor = SmootherSkinProcessor;

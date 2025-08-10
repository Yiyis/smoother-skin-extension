// WebRTC Stream Interceptor for real-time video processing
class WebRTCStreamInterceptor {
  constructor() {
    this.originalGetUserMedia = null;
    this.originalGetDisplayMedia = null;
    this.processedStreams = new Map();
    this.isIntercepted = false;
    this.videoProcessor = null;
    this.settings = {
      enabled: true,
      smoothingLevel: 'medium',
      aiEnhancement: true,
      advancedFilters: true
    };
  }

  async init(videoProcessor) {
    this.videoProcessor = videoProcessor;
    
    // Load current settings
    try {
      const response = await this.sendMessage({ action: 'getSettings' });
      if (response) {
        this.settings = { ...this.settings, ...response };
      }
    } catch (error) {
      console.warn('Could not load settings, using defaults:', error);
    }

    // Intercept getUserMedia and getDisplayMedia
    this.interceptMediaStreams();
    
    console.log('WebRTC Stream Interceptor initialized');
  }

  interceptMediaStreams() {
    if (this.isIntercepted) return;

    // Store original methods
    this.originalGetUserMedia = navigator.mediaDevices.getUserMedia;
    this.originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia;

    // Intercept getUserMedia
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      try {
        console.log('Intercepting getUserMedia call:', constraints);
        
        // Get original stream
        const originalStream = await this.originalGetUserMedia.call(navigator.mediaDevices, constraints);
        
        // Process video tracks if present
        if (constraints.video && originalStream.getVideoTracks().length > 0) {
          const processedStream = await this.createProxyStream(originalStream, constraints);
          return processedStream;
        }
        
        return originalStream;
      } catch (error) {
        console.error('Error in intercepted getUserMedia:', error);
        // Fallback to original method
        return this.originalGetUserMedia.call(navigator.mediaDevices, constraints);
      }
    };

    // Intercept getDisplayMedia
    navigator.mediaDevices.getDisplayMedia = async (constraints) => {
      try {
        console.log('Intercepting getDisplayMedia call:', constraints);
        
        // Get original stream
        const originalStream = await this.originalGetDisplayMedia.call(navigator.mediaDevices, constraints);
        
        // Process video tracks if present
        if (originalStream.getVideoTracks().length > 0) {
          const processedStream = await this.createProxyStream(originalStream, constraints);
          return processedStream;
        }
        
        return originalStream;
      } catch (error) {
        console.error('Error in intercepted getDisplayMedia:', error);
        // Fallback to original method
        return this.originalGetDisplayMedia.call(navigator.mediaDevices, constraints);
      }
    };

    this.isIntercepted = true;
    console.log('Media stream methods intercepted successfully');
  }

  async createProxyStream(originalStream, constraints) {
    try {
      // Create a new MediaStream
      const proxyStream = new MediaStream();
      
      // Add audio tracks unchanged
      const audioTracks = originalStream.getAudioTracks();
      audioTracks.forEach(track => {
        proxyStream.addTrack(track);
        console.log('Added audio track to proxy stream:', track.label);
      });

      // Process video tracks
      const videoTracks = originalStream.getVideoTracks();
      for (const videoTrack of videoTracks) {
        const processedTrack = await this.createProcessedVideoTrack(videoTrack, constraints);
        if (processedTrack) {
          proxyStream.addTrack(processedTrack);
          console.log('Added processed video track to proxy stream:', processedTrack.label);
        }
      }

      // Store reference for cleanup
      this.processedStreams.set(proxyStream, {
        originalStream,
        videoTracks: videoTracks,
        processedTracks: proxyStream.getVideoTracks()
      });

      return proxyStream;
    } catch (error) {
      console.error('Error creating proxy stream:', error);
      return originalStream;
    }
  }

  async createProcessedVideoTrack(originalTrack, constraints) {
    try {
      // Create a MediaStreamTrackProcessor for real-time processing
      if (!window.MediaStreamTrackProcessor) {
        console.warn('MediaStreamTrackProcessor not supported, falling back to basic processing');
        return this.createBasicProcessedTrack(originalTrack);
      }

      // Create processor and generator
      const processor = new MediaStreamTrackProcessor({
        track: originalTrack
      });
      
      const generator = new MediaStreamTrackGenerator({
        kind: 'video'
      });

      // Set up processing pipeline
      this.setupProcessingPipeline(processor.readable, generator.writable, constraints);

      // Create new track
      const processedTrack = generator.mediaStreamTrack;
      processedTrack.label = `Processed ${originalTrack.label}`;
      processedTrack.id = `processed-${originalTrack.id}`;

      return processedTrack;
    } catch (error) {
      console.error('Error creating processed video track:', error);
      return this.createBasicProcessedTrack(originalTrack);
    }
  }

  createBasicProcessedTrack(originalTrack) {
    try {
      // Fallback: create a canvas-based processed track
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Create a video element to receive the track
      const video = document.createElement('video');
      video.srcObject = new MediaStream([originalTrack]);
      video.muted = true;
      video.playsInline = true;
      
      // Set up canvas processing
      const processFrame = () => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          // Draw video frame to canvas
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // Apply video processing if available
          if (this.videoProcessor) {
            this.videoProcessor.processVideoFrame(video, canvas, this.settings);
          }
        }
        
        // Continue processing
        requestAnimationFrame(processFrame);
      };
      
      video.play().then(() => {
        processFrame();
      }).catch(error => {
        console.error('Error playing video for processing:', error);
      });

      // Create a MediaStream from the canvas
      const canvasStream = canvas.captureStream(30); // 30 FPS
      const processedTrack = canvasStream.getVideoTracks()[0];
      
      if (processedTrack) {
        processedTrack.label = `Processed ${originalTrack.label}`;
        processedTrack.id = `processed-${originalTrack.id}`;
        return processedTrack;
      }
    } catch (error) {
      console.error('Error in basic track processing:', error);
    }

    // Ultimate fallback: return original track
    return originalTrack;
  }

  setupProcessingPipeline(readable, writable, constraints) {
    const reader = readable.getReader();
    const writer = writable.getWriter();

    const processFrame = async () => {
      try {
        const { value: frame, done } = await reader.read();
        
        if (done) {
          writer.close();
          return;
        }

        // Process the frame
        const processedFrame = await this.processVideoFrame(frame, constraints);
        
        // Write the processed frame
        await writer.write(processedFrame);
        
        // Continue processing
        processFrame();
      } catch (error) {
        console.error('Error in processing pipeline:', error);
        writer.close();
      }
    };

    processFrame();
  }

  async processVideoFrame(frame, constraints) {
    try {
      // Create a canvas to process the frame
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      canvas.width = frame.displayWidth;
      canvas.height = frame.displayHeight;
      
      // Draw the frame to canvas
      ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
      
      // Apply video processing if available
      if (this.videoProcessor) {
        await this.videoProcessor.processVideoFrame(null, canvas, this.settings);
      }
      
      // Create a new VideoFrame from the processed canvas
      const processedFrame = new VideoFrame(canvas, {
        timestamp: frame.timestamp,
        duration: frame.duration
      });
      
      // Close the original frame
      frame.close();
      
      return processedFrame;
    } catch (error) {
      console.error('Error processing video frame:', error);
      return frame; // Return original frame if processing fails
    }
  }

  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    console.log('WebRTC Stream Interceptor settings updated:', this.settings);
  }

  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }

  restoreOriginalMethods() {
    if (!this.isIntercepted) return;

    // Restore original methods
    if (this.originalGetUserMedia) {
      navigator.mediaDevices.getUserMedia = this.originalGetUserMedia;
    }
    if (this.originalGetDisplayMedia) {
      navigator.mediaDevices.getDisplayMedia = this.originalGetDisplayMedia;
    }

    this.isIntercepted = false;
    console.log('Original media stream methods restored');
  }

  destroy() {
    // Restore original methods
    this.restoreOriginalMethods();
    
    // Stop all processed tracks
    this.processedStreams.forEach((streamInfo, proxyStream) => {
      streamInfo.processedTracks.forEach(track => {
        track.stop();
      });
    });
    
    // Clear references
    this.processedStreams.clear();
    this.videoProcessor = null;
    
    console.log('WebRTC Stream Interceptor destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = WebRTCStreamInterceptor;
} else if (typeof window !== 'undefined') {
  window.WebRTCStreamInterceptor = WebRTCStreamInterceptor;
}

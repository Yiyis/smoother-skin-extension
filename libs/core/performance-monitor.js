// Performance Monitor for real-time video processing optimization
class PerformanceMonitor {
  constructor() {
    this.fpsHistory = [];
    this.frameTimeHistory = [];
    this.memoryHistory = [];
    this.cpuHistory = [];
    this.maxHistorySize = 60; // Keep last 60 frames (2 seconds at 30fps)
    
    this.currentFPS = 0;
    this.averageFrameTime = 0;
    this.memoryUsage = 0;
    this.cpuUsage = 0;
    
    this.frameCount = 0;
    this.lastFrameTime = performance.now();
    this.frameSkipCounter = 0;
    this.frameSkipThreshold = 1; // Skip every Nth frame when performance is poor
    
    this.isMonitoring = false;
    this.monitoringInterval = null;
    
    // Performance thresholds
    this.thresholds = {
      targetFPS: 30,
      maxFrameTime: 33.33, // 30fps = 33.33ms per frame
      memoryWarning: 100 * 1024 * 1024, // 100MB
      cpuWarning: 80 // 80%
    };
  }

  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.monitoringInterval = setInterval(() => {
      this.updateMetrics();
    }, 1000); // Update metrics every second
    
    console.log('Performance monitoring started');
  }

  stopMonitoring() {
    if (!this.isMonitoring) return;
    
    this.isMonitoring = false;
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    console.log('Performance monitoring stopped');
  }

  recordFrame() {
    const currentTime = performance.now();
    const frameTime = currentTime - this.lastFrameTime;
    
    // Record frame time
    this.frameTimeHistory.push(frameTime);
    if (this.frameTimeHistory.length > this.maxHistorySize) {
      this.frameTimeHistory.shift();
    }
    
    // Calculate current FPS
    this.currentFPS = 1000 / frameTime;
    this.fpsHistory.push(this.currentFPS);
    if (this.fpsHistory.length > this.maxHistorySize) {
      this.fpsHistory.shift();
    }
    
    // Calculate average frame time
    this.averageFrameTime = this.frameTimeHistory.reduce((sum, time) => sum + time, 0) / this.frameTimeHistory.length;
    
    this.frameCount++;
    this.lastFrameTime = currentTime;
  }

  updateMetrics() {
    // Update memory usage
    if (performance.memory) {
      this.memoryUsage = performance.memory.usedJSHeapSize;
      this.memoryHistory.push(this.memoryUsage);
      if (this.memoryHistory.length > this.maxHistorySize) {
        this.memoryHistory.shift();
      }
    }
    
    // Update CPU usage (estimated based on frame time vs target)
    const targetFrameTime = 1000 / this.thresholds.targetFPS;
    this.cpuUsage = Math.min(100, (this.averageFrameTime / targetFrameTime) * 100);
    this.cpuHistory.push(this.cpuUsage);
    if (this.cpuHistory.length > this.maxHistorySize) {
      this.cpuHistory.shift();
    }
  }

  shouldSkipFrame() {
    // Implement frame skipping for lower-end devices
    if (this.currentFPS < this.thresholds.targetFPS * 0.8) { // Below 80% of target FPS
      this.frameSkipCounter++;
      if (this.frameSkipCounter >= this.frameSkipThreshold) {
        this.frameSkipCounter = 0;
        return true;
      }
    } else {
      // Reset frame skip counter when performance is good
      this.frameSkipCounter = 0;
      this.frameSkipThreshold = Math.max(1, this.frameSkipThreshold - 1);
    }
    
    return false;
  }

  getPerformanceRecommendations() {
    const recommendations = [];
    
    // FPS recommendations
    if (this.currentFPS < this.thresholds.targetFPS * 0.7) {
      recommendations.push({
        type: 'fps',
        severity: 'high',
        message: 'Performance is poor. Consider reducing processing quality or enabling frame skipping.',
        action: 'increaseFrameSkip'
      });
    } else if (this.currentFPS < this.thresholds.targetFPS * 0.9) {
      recommendations.push({
        type: 'fps',
        severity: 'medium',
        message: 'Performance could be improved. Consider enabling frame skipping.',
        action: 'enableFrameSkip'
      });
    }
    
    // Memory recommendations
    if (this.memoryUsage > this.thresholds.memoryWarning) {
      recommendations.push({
        type: 'memory',
        severity: 'high',
        message: 'High memory usage detected. Consider reducing processing quality.',
        action: 'reduceQuality'
      });
    }
    
    // CPU recommendations
    if (this.cpuUsage > this.thresholds.cpuWarning) {
      recommendations.push({
        type: 'cpu',
        severity: 'high',
        message: 'High CPU usage detected. Consider reducing processing quality or enabling frame skipping.',
        action: 'reduceQuality'
      });
    }
    
    return recommendations;
  }

  getAdaptiveSettings() {
    const recommendations = this.getPerformanceRecommendations();
    const settings = {
      frameSkip: this.frameSkipThreshold,
      quality: 'high',
      enableWorkerThreads: true
    };
    
    // Adjust settings based on performance
    recommendations.forEach(rec => {
      switch (rec.action) {
        case 'increaseFrameSkip':
          settings.frameSkip = Math.min(5, settings.frameSkip + 1);
          break;
        case 'enableFrameSkip':
          if (settings.frameSkip === 1) settings.frameSkip = 2;
          break;
        case 'reduceQuality':
          settings.quality = 'medium';
          break;
      }
    });
    
    return settings;
  }

  getMetrics() {
    return {
      currentFPS: Math.round(this.currentFPS * 100) / 100,
      averageFPS: Math.round(this.getAverageFPS() * 100) / 100,
      averageFrameTime: Math.round(this.averageFrameTime * 100) / 100,
      memoryUsage: this.formatBytes(this.memoryUsage),
      cpuUsage: Math.round(this.cpuUsage * 100) / 100,
      frameCount: this.frameCount,
      frameSkipThreshold: this.frameSkipThreshold,
      recommendations: this.getPerformanceRecommendations()
    };
  }

  getAverageFPS() {
    if (this.fpsHistory.length === 0) return 0;
    return this.fpsHistory.reduce((sum, fps) => sum + fps, 0) / this.fpsHistory.length;
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  reset() {
    this.fpsHistory = [];
    this.frameTimeHistory = [];
    this.memoryHistory = [];
    this.cpuHistory = [];
    this.frameCount = 0;
    this.frameSkipCounter = 0;
    this.frameSkipThreshold = 1;
    this.currentFPS = 0;
    this.averageFrameTime = 0;
    this.memoryUsage = 0;
    this.cpuUsage = 0;
  }

  destroy() {
    this.stopMonitoring();
    this.reset();
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = PerformanceMonitor;
} else if (typeof window !== 'undefined') {
  window.PerformanceMonitor = PerformanceMonitor;
}

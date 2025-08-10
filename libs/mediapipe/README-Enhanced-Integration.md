# Enhanced MediaPipe Integration Manager

## Overview

The Enhanced MediaPipe Integration Manager is a comprehensive system that coordinates all MediaPipe components for real-time face detection, skin segmentation, and face tracking. It provides advanced performance optimization, adaptive quality management, and robust error handling.

## Features

### 🚀 **Core Capabilities**
- **Face Detection**: Multi-scale face detection with MediaPipe Face Mesh
- **Skin Segmentation**: Advanced skin mask generation with feature preservation
- **Face Tracking**: Kalman filter-based tracking with stabilization
- **Real-time Processing**: Optimized for 30fps+ performance

### ⚡ **Performance Optimization**
- **Adaptive Quality**: Automatically adjusts quality based on device performance
- **Frame Skipping**: Intelligent frame skipping for performance maintenance
- **Memory Management**: Proactive memory monitoring and cleanup
- **WebGL Acceleration**: GPU-accelerated processing when available

### 🛡️ **Reliability Features**
- **Error Recovery**: Automatic fallback to degraded mode on errors
- **Component Isolation**: Individual component failures don't crash the system
- **Performance Monitoring**: Real-time metrics and health checks
- **Graceful Degradation**: Maintains functionality even under stress

## Architecture

```
EnhancedMediaPipeManager
├── Core Components
│   ├── MediaPipeFaceDetector
│   ├── SkinSegmentation
│   └── FaceTracker
├── Performance Systems
│   ├── PerformanceOptimizer
│   ├── QualityManager
│   └── MemoryManager
└── Event System
    ├── Event Handlers
    └── Performance Monitoring
```

## Quick Start

### 1. Basic Usage

```javascript
// Initialize the enhanced manager
const mediaPipeManager = new EnhancedMediaPipeManager({
    quality: 'high',
    enablePerformanceOptimization: true,
    enableAdaptiveQuality: true,
    targetFPS: 30
});

// Wait for initialization
await mediaPipeManager.waitForInitialization();

// Start processing
mediaPipeManager.startContinuousProcessing(videoElement);
```

### 2. Event Handling

```javascript
// Set up event handlers
mediaPipeManager.on('onFaceDetected', (data) => {
    console.log('Faces detected:', data.faces.length);
});

mediaPipeManager.on('onSkinMaskGenerated', (data) => {
    // Apply skin smoothing to the masks
    applySkinSmoothing(data.skinMasks);
});

mediaPipeManager.on('onQualityChanged', (data) => {
    console.log(`Quality adjusted to: ${data.newQuality}`);
});
```

### 3. Quality Management

```javascript
// Manual quality adjustment
mediaPipeManager.qualityManager.updateQuality('ultra');

// Check current quality
const currentQuality = mediaPipeManager.qualityManager.currentQuality;
```

## Configuration Options

### Quality Levels
- **`low`**: Fast processing, basic features (20fps target)
- **`medium`**: Balanced performance (25fps target)
- **`high`**: High quality, good performance (30fps target)
- **`ultra`**: Maximum quality, best performance (60fps target)

### Performance Options
```javascript
const options = {
    // Core features
    enableFaceDetection: true,
    enableSkinSegmentation: true,
    enableFaceTracking: true,
    
    // Performance tuning
    targetFPS: 30,
    enableFrameSkipping: true,
    enableAdaptiveQuality: true,
    enableMemoryOptimization: true,
    
    // Detection settings
    maxFaces: 1,
    detectionInterval: 100,
    minDetectionConfidence: 0.7,
    
    // Advanced features
    enableMultiScaleDetection: true,
    enableOcclusionHandling: true,
    enableStabilization: true
};
```

## Event System

### Available Events

| Event | Description | Data |
|-------|-------------|------|
| `onInitialized` | Manager fully initialized | Component status, performance metrics |
| `onFaceDetected` | Face detection completed | Detected faces, confidence scores |
| `onSkinMaskGenerated` | Skin masks created | Skin masks, bounding boxes |
| `onTrackingUpdated` | Face tracking updated | Tracked faces, stability metrics |
| `onProcessingComplete` | Frame processing complete | Full results, performance data |
| `onQualityChanged` | Quality level adjusted | Previous/new quality, reason |
| `onError` | Error occurred | Error details, error count |
| `onMemoryWarning` | High memory usage | Memory usage data |
| `onErrorRecoveryMode` | Entered recovery mode | Recovery settings |

### Event Handler Example

```javascript
mediaPipeManager.on('onProcessingComplete', (data) => {
    const { faces, skinMasks, processingTime, quality } = data;
    
    // Update UI with results
    updateFaceCount(faces.length);
    updateQualityIndicator(quality);
    updatePerformanceMetrics(processingTime);
    
    // Apply skin smoothing
    if (skinMasks.length > 0) {
        applySkinSmoothing(skinMasks);
    }
});
```

## Performance Monitoring

### Metrics Available

```javascript
const metrics = mediaPipeManager.getPerformanceMetrics();

console.log('Performance Metrics:', {
    totalFrames: metrics.totalFrames,
    processedFrames: metrics.processedFrames,
    skippedFrames: metrics.skippedFrames,
    averageProcessingTime: metrics.averageProcessingTime,
    currentFPS: metrics.currentFPS,
    memoryUsage: metrics.memoryUsage,
    qualityLevel: metrics.qualityLevel,
    detectionAccuracy: metrics.detectionAccuracy,
    trackingStability: metrics.trackingStability
});
```

### Component Status

```javascript
const status = mediaPipeManager.getComponentStatus();

console.log('Component Status:', {
    faceDetector: status.faceDetector.status,
    skinSegmentation: status.skinSegmentation.status,
    faceTracker: status.faceTracker.status,
    performanceOptimizer: status.performanceOptimizer.status,
    qualityManager: status.qualityManager.currentQuality,
    memoryManager: status.memoryManager.status
});
```

## Advanced Features

### 1. Adaptive Quality Management

The system automatically adjusts quality based on:
- Processing time performance
- Memory usage
- Current FPS
- Device capabilities

```javascript
// Quality automatically adjusts from 'high' to 'medium' if performance drops
// No manual intervention required
```

### 2. Memory Management

Proactive memory monitoring with automatic cleanup:
- Warning at 70% usage
- Critical at 90% usage
- Emergency at 95% usage

```javascript
// Memory warnings trigger automatic quality reduction
mediaPipeManager.on('onMemoryWarning', (data) => {
    console.warn('High memory usage detected');
});
```

### 3. Error Recovery

Automatic error handling with graceful degradation:
- Tracks error count
- Enters recovery mode after 5 errors
- Reduces quality and disables advanced features
- Automatically recovers after 10 seconds

```javascript
mediaPipeManager.on('onErrorRecoveryMode', (data) => {
    console.log('System entered recovery mode');
    // UI can show recovery status
});
```

## Integration with Frame Processor

The Enhanced MediaPipe Manager works seamlessly with the Frame Processor:

```javascript
// In your frame processing pipeline
class VideoProcessor {
    constructor() {
        this.mediaPipeManager = new EnhancedMediaPipeManager();
        this.frameProcessor = new FrameProcessor();
    }
    
    async processFrame(videoElement) {
        // MediaPipe processing
        const mediaPipeResults = await this.mediaPipeManager.processFrame(videoElement);
        
        // Frame processing with results
        const processedFrame = await this.frameProcessor.processFrameData({
            video: videoElement,
            mediaPipe: mediaPipeResults,
            options: { quality: 'high' }
        });
        
        return processedFrame;
    }
}
```

## Best Practices

### 1. Initialization
- Always wait for initialization before starting processing
- Handle initialization errors gracefully
- Check component status before use

### 2. Performance
- Start with 'high' quality and let adaptive system adjust
- Monitor performance metrics regularly
- Use frame skipping for lower-end devices

### 3. Error Handling
- Implement comprehensive error event handlers
- Provide user feedback for quality changes
- Handle memory warnings appropriately

### 4. Memory Management
- Monitor memory usage in production
- Implement cleanup for long-running sessions
- Use quality reduction for memory-constrained devices

## Troubleshooting

### Common Issues

1. **Initialization Fails**
   - Check MediaPipe library loading
   - Verify component dependencies
   - Check browser compatibility

2. **Performance Issues**
   - Reduce initial quality setting
   - Enable frame skipping
   - Check memory usage

3. **Face Detection Issues**
   - Verify video element properties
   - Check detection confidence settings
   - Ensure proper lighting conditions

### Debug Mode

Enable detailed logging:

```javascript
const mediaPipeManager = new EnhancedMediaPipeManager({
    debug: true,
    logLevel: 'verbose'
});
```

## Browser Compatibility

- **Chrome**: 88+ (Full support)
- **Firefox**: 88+ (Partial support)
- **Edge**: 88+ (Full support)
- **Safari**: 14+ (Partial support)

## Dependencies

- MediaPipe Face Mesh
- Canvas API
- WebGL (optional, for acceleration)
- Performance API

## License

This enhanced MediaPipe integration is part of the Smoother Skin Chrome Extension project.

# Smoother Skin Extension

A Chrome extension that applies real-time skin smoothing filters to video calls on popular platforms like Google Meet, Zoom, and Microsoft Teams.

## Features

- **Real-time Video Processing**: Applies skin smoothing filters in real-time during video calls
- **Multiple Smoothing Levels**: Choose from Light, Medium, or Strong smoothing effects
- **Cross-Platform Support**: Works with Google Meet, Zoom, and Microsoft Teams
- **WebGL-Powered**: Uses WebGL for efficient video processing
- **Customizable Settings**: Adjust smoothing intensity and auto-start preferences
- **Privacy-Focused**: All processing happens locally in your browser

## Installation

### From Source
1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/smoother-skin-extension.git
   cd smoother-skin-extension
   ```

2. Open Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" in the top right

4. Click "Load unpacked" and select the extension directory

5. The extension icon should appear in your Chrome toolbar

## Usage

1. **Enable the Extension**: Click the extension icon and toggle "Enable Skin Smoothing"

2. **Choose Smoothing Level**: Select from Light, Medium, or Strong smoothing

3. **Join a Video Call**: Navigate to Google Meet, Zoom, or Microsoft Teams

4. **Auto-Start**: Enable auto-start to automatically apply filters on supported platforms

## How It Works

The extension uses a multi-layered approach to process video:

1. **Content Script Injection**: Detects when you're on a supported video call platform
2. **Video Element Detection**: Finds video elements on the page
3. **Canvas Overlay**: Creates transparent canvases positioned over video elements
4. **WebGL Processing**: Applies real-time filters using WebGL shaders
5. **Frame-by-Frame Processing**: Continuously processes video frames for smooth results

### Technical Details

- **WebGL Shaders**: Custom GLSL shaders for blur, brightness, contrast, and saturation
- **Real-time Rendering**: 60fps processing using requestAnimationFrame
- **Memory Management**: Efficient texture and buffer management
- **Cross-Origin Support**: Handles video streams from various sources

## Supported Platforms

- ✅ **Google Meet** (meet.google.com)
- ✅ **Zoom** (zoom.us)
- ✅ **Microsoft Teams** (teams.microsoft.com)

## Browser Requirements

- Chrome 88+ (Manifest V3 support)
- WebGL 2.0 support
- Hardware acceleration enabled

## Performance

- **CPU Usage**: Minimal impact due to WebGL acceleration
- **Memory Usage**: ~10-20MB additional memory
- **Battery Impact**: Low impact on battery life
- **Network**: No additional network usage

## Settings

- **Enable/Disable**: Toggle the extension on/off
- **Smoothing Level**: Light, Medium, or Strong
- **Auto-Start**: Automatically enable on supported platforms
- **Reset to Defaults**: Restore default settings

## Development

### Project Structure
```
smoother-skin-extension/
├── manifest.json          # Extension manifest
├── background.js          # Service worker
├── content-scripts/       # Content scripts
│   ├── meet-injector.js   # Main injection script
│   └── video-processor.js # Video processing logic
├── popup/                 # Extension popup UI
│   ├── popup.html         # Popup HTML
│   ├── popup.css          # Popup styles
│   └── popup.js           # Popup functionality
├── libs/                  # External libraries (future)
│   ├── mediapipe/         # MediaPipe integration
│   ├── tensorflow/        # TensorFlow.js models
│   └── webgl-filters/     # Additional WebGL filters
└── assets/                # Icons and models
    ├── icons/             # Extension icons
    └── models/            # ML models (future)
```

### Building

Currently, no build process is required. The extension can be loaded directly from source.

### Testing

1. Load the extension in Chrome
2. Navigate to a supported video call platform
3. Check browser console for debug information
4. Test different smoothing levels

## Troubleshooting

### Common Issues

**Extension not working on video calls:**
- Ensure the extension is enabled
- Check if you're on a supported platform
- Verify WebGL is enabled in Chrome

**Performance issues:**
- Disable other extensions that might interfere
- Check if hardware acceleration is enabled
- Try reducing the smoothing level

**Video not showing:**
- Refresh the page
- Check browser console for errors
- Ensure the extension has necessary permissions

### Debug Mode

Enable debug logging by checking the browser console. The extension logs detailed information about:
- Platform detection
- Video element discovery
- WebGL initialization
- Processing performance

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Roadmap

### Version 1.1
- [ ] Performance optimizations
- [ ] Additional filter presets
- [ ] Keyboard shortcuts

### Version 1.2
- [ ] MediaPipe face detection
- [ ] Advanced skin region targeting
- [ ] Custom filter creation

### Version 2.0
- [ ] TensorFlow.js integration
- [ ] Machine learning models
- [ ] Cross-browser support

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Privacy

- **No Data Collection**: The extension doesn't collect or transmit any personal data
- **Local Processing**: All video processing happens locally in your browser
- **No Cloud Services**: No external services are contacted
- **Open Source**: Full transparency of all code and functionality

## Support

- **Issues**: Report bugs and feature requests on GitHub
- **Discussions**: Join community discussions
- **Documentation**: Check the wiki for detailed guides

## Acknowledgments

- WebGL community for shader examples
- Chrome Extensions team for Manifest V3
- Open source contributors and testers

---

**Note**: This extension is designed for personal use and should be used in accordance with the terms of service of video call platforms.

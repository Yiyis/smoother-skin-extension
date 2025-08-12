// Popup functionality for Smoother Skin Extension
class PopupController {
  constructor() {
    this.elements = {};
    this.settings = {};
    this.init();
  }
  
  init() {
    this.cacheElements();
    this.bindEvents();
    this.loadSettings();
  }
  
  cacheElements() {
    this.elements = {
      enableToggle: document.getElementById('enableToggle'),
      smoothingLevel: document.getElementById('smoothingLevel'),
      beautificationIntensity: document.getElementById('beautificationIntensity'),
      beautificationValue: document.getElementById('beautificationValue'),
      featurePreservation: document.getElementById('featurePreservation'),
      autoStart: document.getElementById('autoStart'),
      performanceMode: document.getElementById('performanceMode'),
      statusDot: document.getElementById('statusDot'),
      statusText: document.getElementById('statusText'),
      currentQuality: document.getElementById('currentQuality'),
      processingTime: document.getElementById('processingTime'),
      frameRate: document.getElementById('frameRate'),
      resetSettings: document.getElementById('resetSettings')
    };
  }
  
  bindEvents() {
    // Enable/disable toggle
    this.elements.enableToggle.addEventListener('change', (e) => {
      this.toggleExtension(e.target.checked);
    });
    
    // Smoothing level change
    this.elements.smoothingLevel.addEventListener('change', (e) => {
      this.updateSmoothingLevel(e.target.value);
    });
    
    // Beautification intensity change
    this.elements.beautificationIntensity.addEventListener('input', (e) => {
      this.updateBeautificationIntensity(e.target.value);
    });
    
    // Feature preservation toggle
    this.elements.featurePreservation.addEventListener('change', (e) => {
      this.updateFeaturePreservation(e.target.checked);
    });
    
    // Auto-start toggle
    this.elements.autoStart.addEventListener('change', (e) => {
      this.updateAutoStart(e.target.checked);
    });
    
    // Performance mode change
    this.elements.performanceMode.addEventListener('change', (e) => {
      this.updatePerformanceMode(e.target.value);
    });
    
    // Reset settings
    this.elements.resetSettings.addEventListener('click', () => {
      this.resetToDefaults();
    });
  }
  
  async loadSettings() {
    try {
      const response = await this.sendMessage({ action: 'getSettings' });
      if (response) {
        this.settings = response;
        this.updateUI();
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.showError('Failed to load settings');
    }
  }
  
  updateUI() {
    const { enabled, smoothingLevel, beautificationIntensity, featurePreservation, autoStart, performanceMode } = this.settings;
    
    // Update toggle state
    this.elements.enableToggle.checked = enabled;
    
    // Update smoothing level
    this.elements.smoothingLevel.value = smoothingLevel || 'medium';
    this.elements.smoothingLevel.disabled = !enabled;
    
    // Update beautification intensity
    const intensity = beautificationIntensity || 60;
    this.elements.beautificationIntensity.value = intensity;
    this.elements.beautificationValue.textContent = `${intensity}%`;
    this.elements.beautificationIntensity.disabled = !enabled;
    
    // Update feature preservation
    this.elements.featurePreservation.checked = featurePreservation !== false;
    this.elements.featurePreservation.disabled = !enabled;
    
    // Update auto-start
    this.elements.autoStart.checked = autoStart || false;
    
    // Update performance mode
    this.elements.performanceMode.value = performanceMode || 'balanced';
    
    // Update status indicator
    this.updateStatusIndicator(enabled);
    
    // Enable/disable controls based on extension state
    this.toggleControls(enabled);
  }
  
  toggleControls(enabled) {
    const controls = [
      this.elements.smoothingLevel,
      this.elements.beautificationIntensity,
      this.elements.featurePreservation
    ];
    
    controls.forEach(control => {
      if (control) {
        control.disabled = !enabled;
      }
    });
  }
  
  updateStatusIndicator(enabled) {
    const { statusDot, statusText } = this.elements;
    
    if (enabled) {
      statusDot.className = 'status-dot active';
      statusText.textContent = 'Active';
    } else {
      statusDot.className = 'status-dot inactive';
      statusText.textContent = 'Inactive';
    }
  }
  
  async toggleExtension(enabled) {
    try {
      const response = await this.sendMessage({ action: 'toggleExtension' });
      if (response && response.enabled !== undefined) {
        this.settings.enabled = response.enabled;
        this.updateUI();
        
        // Show feedback
        this.showFeedback(enabled ? 'Extension enabled' : 'Extension disabled');
      }
    } catch (error) {
      console.error('Failed to toggle extension:', error);
      this.showError('Failed to toggle extension');
    }
  }
  
  async updateSmoothingLevel(level) {
    try {
      const response = await this.sendMessage({ 
        action: 'updateSmoothingLevel', 
        level: level 
      });
      
      if (response && response.success) {
        this.settings.smoothingLevel = level;
        this.showFeedback(`Smoothing level set to ${level}`);
      }
    } catch (error) {
      console.error('Failed to update smoothing level:', error);
      this.showError('Failed to update smoothing level');
    }
  }
  
  async updateBeautificationIntensity(intensity) {
    try {
      // Update display immediately
      this.elements.beautificationValue.textContent = `${intensity}%`;
      
      const response = await this.sendMessage({ 
        action: 'updateBeautificationIntensity', 
        intensity: parseInt(intensity) / 100 
      });
      
      if (response && response.success) {
        this.settings.beautificationIntensity = parseInt(intensity);
        this.showFeedback(`Beautification intensity set to ${intensity}%`);
      }
    } catch (error) {
      console.error('Failed to update beautification intensity:', error);
      this.showError('Failed to update beautification intensity');
    }
  }
  
  async updateFeaturePreservation(enabled) {
    try {
      const response = await this.sendMessage({ 
        action: 'updateFeaturePreservation', 
        enabled: enabled 
      });
      
      if (response && response.success) {
        this.settings.featurePreservation = enabled;
        this.showFeedback(`Feature preservation ${enabled ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Failed to update feature preservation:', error);
      this.showError('Failed to update feature preservation');
    }
  }
  
  async updateAutoStart(enabled) {
    try {
      const response = await this.sendMessage({ 
        action: 'updateAutoStart', 
        enabled: enabled 
      });
      
      if (response && response.success) {
        this.settings.autoStart = enabled;
        this.showFeedback(`Auto-start ${enabled ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Failed to update auto-start:', error);
      this.showError('Failed to update auto-start');
    }
  }
  
  async updatePerformanceMode(mode) {
    try {
      const response = await this.sendMessage({ 
        action: 'updatePerformanceMode', 
        mode: mode 
      });
      
      if (response && response.success) {
        this.settings.performanceMode = mode;
        this.showFeedback(`Performance mode set to ${mode}`);
      }
    } catch (error) {
      console.error('Failed to update performance mode:', error);
      this.showError('Failed to update performance mode');
    }
  }
  
  async resetToDefaults() {
    try {
      const response = await this.sendMessage({ action: 'resetSettings' });
      if (response && response.success) {
        this.settings = response.settings;
        this.updateUI();
        this.showFeedback('Settings reset to defaults');
      }
    } catch (error) {
      console.error('Failed to reset settings:', error);
      this.showError('Failed to reset settings');
    }
  }
  
  // Update performance display
  updatePerformanceDisplay(performance) {
    if (performance.currentQuality) {
      this.elements.currentQuality.textContent = performance.currentQuality;
    }
    
    if (performance.averageProcessingTime) {
      this.elements.processingTime.textContent = `${performance.averageProcessingTime.toFixed(1)}ms`;
    }
    
    if (performance.currentFPS) {
      this.elements.frameRate.textContent = `${Math.round(performance.currentFPS)} FPS`;
    }
  }
  
  // Show feedback message
  showFeedback(message) {
    // Create temporary feedback element
    const feedback = document.createElement('div');
    feedback.className = 'feedback-message';
    feedback.textContent = message;
    
    document.body.appendChild(feedback);
    
    // Remove after 2 seconds
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.parentNode.removeChild(feedback);
      }
    }, 2000);
  }
  
  // Show error message
  showError(message) {
    const feedback = document.createElement('div');
    feedback.className = 'feedback-message error';
    feedback.textContent = message;
    
    document.body.appendChild(feedback);
    
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.parentNode.removeChild(feedback);
      }
    }, 3000);
  }
  
  // Send message to background script
  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});

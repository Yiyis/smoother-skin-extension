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
      autoStart: document.getElementById('autoStart'),
      statusDot: document.getElementById('statusDot'),
      statusText: document.getElementById('statusText'),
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
    
    // Auto-start toggle
    this.elements.autoStart.addEventListener('change', (e) => {
      this.updateAutoStart(e.target.checked);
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
    const { enabled, smoothingLevel, autoStart } = this.settings;
    
    // Update toggle state
    this.elements.enableToggle.checked = enabled;
    
    // Update smoothing level
    this.elements.smoothingLevel.value = smoothingLevel || 'medium';
    this.elements.smoothingLevel.disabled = !enabled;
    
    // Update auto-start
    this.elements.autoStart.checked = autoStart || false;
    
    // Update status indicator
    this.updateStatusIndicator(enabled);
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
        
        // Enable/disable other controls
        this.elements.smoothingLevel.disabled = !response.enabled;
        
        // Show feedback
        this.showFeedback(enabled ? 'Extension enabled' : 'Extension disabled');
      }
    } catch (error) {
      console.error('Failed to toggle extension:', error);
      this.showError('Failed to toggle extension');
      
      // Revert toggle state
      this.elements.enableToggle.checked = !enabled;
    }
  }
  
  async updateSmoothingLevel(level) {
    try {
      const newSettings = { ...this.settings, smoothingLevel: level };
      const response = await this.sendMessage({ 
        action: 'updateSettings', 
        settings: newSettings 
      });
      
      if (response && response.success) {
        this.settings.smoothingLevel = level;
        this.showFeedback(`Smoothing level set to ${level}`);
      }
    } catch (error) {
      console.error('Failed to update smoothing level:', error);
      this.showError('Failed to update smoothing level');
      
      // Revert selection
      this.elements.smoothingLevel.value = this.settings.smoothingLevel || 'medium';
    }
  }
  
  async updateAutoStart(enabled) {
    try {
      const newSettings = { ...this.settings, autoStart: enabled };
      const response = await this.sendMessage({ 
        action: 'updateSettings', 
        settings: newSettings 
      });
      
      if (response && response.success) {
        this.settings.autoStart = enabled;
        this.showFeedback(`Auto-start ${enabled ? 'enabled' : 'disabled'}`);
      }
    } catch (error) {
      console.error('Failed to update auto-start setting:', error);
      this.showError('Failed to update auto-start setting');
      
      // Revert checkbox state
      this.elements.autoStart.checked = !enabled;
    }
  }
  
  async resetToDefaults() {
    try {
      const defaultSettings = {
        enabled: true,
        smoothingLevel: 'medium',
        autoStart: false
      };
      
      const response = await this.sendMessage({ 
        action: 'updateSettings', 
        settings: defaultSettings 
      });
      
      if (response && response.success) {
        this.settings = defaultSettings;
        this.updateUI();
        this.showFeedback('Settings reset to defaults');
      }
    } catch (error) {
      console.error('Failed to reset settings:', error);
      this.showError('Failed to reset settings');
    }
  }
  
  sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }
  
  showFeedback(message) {
    // Create temporary feedback element
    const feedback = document.createElement('div');
    feedback.textContent = message;
    feedback.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #10b981;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 12px;
      z-index: 1000;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    
    document.body.appendChild(feedback);
    
    // Fade in
    setTimeout(() => feedback.style.opacity = '1', 10);
    
    // Remove after delay
    setTimeout(() => {
      feedback.style.opacity = '0';
      setTimeout(() => {
        if (feedback.parentElement) {
          feedback.parentElement.removeChild(feedback);
        }
      }, 300);
    }, 2000);
  }
  
  showError(message) {
    // Create temporary error element
    const error = document.createElement('div');
    error.textContent = message;
    error.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #ef4444;
      color: white;
      padding: 8px 16px;
      border-radius: 6px;
      font-size: 12px;
      z-index: 1000;
      opacity: 0;
      transition: opacity 0.3s ease;
    `;
    
    document.body.appendChild(error);
    
    // Fade in
    setTimeout(() => error.style.opacity = '1', 10);
    
    // Remove after delay
    setTimeout(() => {
      error.style.opacity = '0';
      setTimeout(() => {
        if (error.parentElement) {
          error.parentElement.removeChild(error);
        }
      }, 300);
    }, 3000);
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});

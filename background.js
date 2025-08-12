// Background service worker for Smoother Skin Extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Smoother Skin Extension installed');
  
  // Set default settings
  chrome.storage.sync.set({
    enabled: true,
    smoothingLevel: 'medium',
    beautificationIntensity: 0.6,
    featurePreservation: true,
    autoStart: false,
    performanceMode: 'balanced'
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getSettings':
      chrome.storage.sync.get([
        'enabled', 
        'smoothingLevel', 
        'beautificationIntensity', 
        'featurePreservation', 
        'autoStart', 
        'performanceMode'
      ], (result) => {
        sendResponse(result);
      });
      return true; // Keep message channel open for async response
      
    case 'updateSmoothingLevel':
      chrome.storage.sync.set({ smoothingLevel: request.level }, () => {
        // Notify content scripts of the change
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'smoothingLevelChanged',
              level: request.level
            }).catch(() => {}); // Ignore errors if content script not ready
          });
        });
        sendResponse({ success: true });
      });
      return true;
      
    case 'updateBeautificationIntensity':
      chrome.storage.sync.set({ beautificationIntensity: request.intensity }, () => {
        // Notify content scripts of the change
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'beautificationIntensityChanged',
              intensity: request.intensity
            }).catch(() => {}); // Ignore errors if content script not ready
          });
        });
        sendResponse({ success: true });
      });
      return true;
      
    case 'updateFeaturePreservation':
      chrome.storage.sync.set({ featurePreservation: request.enabled }, () => {
        // Notify content scripts of the change
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'featurePreservationChanged',
              enabled: request.enabled
            }).catch(() => {}); // Ignore errors if content script not ready
          });
        });
        sendResponse({ success: true });
      });
      return true;
      
    case 'updateAutoStart':
      chrome.storage.sync.set({ autoStart: request.enabled }, () => {
        sendResponse({ success: true });
      });
      return true;
      
    case 'updatePerformanceMode':
      chrome.storage.sync.set({ performanceMode: request.mode }, () => {
        // Notify content scripts of the change
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'performanceModeChanged',
              mode: request.mode
            }).catch(() => {}); // Ignore errors if content script not ready
          });
        });
        sendResponse({ success: true });
      });
      return true;
      
    case 'toggleExtension':
      chrome.storage.sync.get(['enabled'], (result) => {
        const newState = !result.enabled;
        chrome.storage.sync.set({ enabled: newState }, () => {
          // Notify content scripts of the change
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            tabs.forEach(tab => {
              chrome.tabs.sendMessage(tab.id, {
                action: 'extensionToggled',
                enabled: newState
              }).catch(() => {}); // Ignore errors if content script not ready
            });
          });
          sendResponse({ enabled: newState });
        });
      });
      return true;
      
    case 'resetSettings':
      const defaultSettings = {
        enabled: true,
        smoothingLevel: 'medium',
        beautificationIntensity: 0.6,
        featurePreservation: true,
        autoStart: false,
        performanceMode: 'balanced'
      };
      chrome.storage.sync.set(defaultSettings, () => {
        // Notify content scripts of the reset
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
              action: 'settingsReset',
              settings: defaultSettings
            }).catch(() => {}); // Ignore errors if content script not ready
          });
        });
        sendResponse({ success: true, settings: defaultSettings });
      });
      return true;
      
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Handle tab updates to inject content scripts when needed
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    const supportedSites = [
      'meet.google.com',
      'zoom.us',
      'teams.microsoft.com'
    ];
    
    const isSupported = supportedSites.some(site => tab.url.includes(site));
    
    if (isSupported) {
      chrome.storage.sync.get(['enabled', 'autoStart'], (result) => {
        if (result.enabled) {
          // Inject the meet injector script
          chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content-scripts/meet-injector.js']
          });
          
          // If auto-start is enabled, also inject the video processor
          if (result.autoStart) {
            setTimeout(() => {
              chrome.scripting.executeScript({
                target: { tabId: tabId },
                files: ['content-scripts/video-processor.js']
              });
            }, 1000); // Small delay to ensure meet-injector is loaded first
          }
        }
      });
    }
  }
});

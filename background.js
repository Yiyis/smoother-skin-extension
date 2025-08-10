// Background service worker for Smoother Skin Extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Smoother Skin Extension installed');
  
  // Set default settings
  chrome.storage.sync.set({
    enabled: true,
    smoothingLevel: 'medium',
    autoStart: false
  });
});

// Handle messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getSettings':
      chrome.storage.sync.get(['enabled', 'smoothingLevel', 'autoStart'], (result) => {
        sendResponse(result);
      });
      return true; // Keep message channel open for async response
      
    case 'updateSettings':
      chrome.storage.sync.set(request.settings, () => {
        sendResponse({ success: true });
      });
      return true;
      
    case 'toggleExtension':
      chrome.storage.sync.get(['enabled'], (result) => {
        const newState = !result.enabled;
        chrome.storage.sync.set({ enabled: newState }, () => {
          sendResponse({ enabled: newState });
        });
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
        if (result.enabled && result.autoStart) {
          chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content-scripts/meet-injector.js']
          });
        }
      });
    }
  }
});

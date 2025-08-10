// Content script for injecting video processing into video call platforms
(function() {
  'use strict';
  
  let isInjected = false;
  let videoProcessor = null;
  
  // Check if we're on a supported platform
  function getPlatform() {
    const url = window.location.href;
    if (url.includes('meet.google.com')) return 'google-meet';
    if (url.includes('zoom.us')) return 'zoom';
    if (url.includes('teams.microsoft.com')) return 'teams';
    return null;
  }
  
  // Wait for video elements to be available
  function waitForVideos() {
    return new Promise((resolve) => {
      const checkVideos = () => {
        const videos = document.querySelectorAll('video');
        if (videos.length > 0) {
          resolve(videos);
        } else {
          setTimeout(checkVideos, 1000);
        }
      };
      checkVideos();
    });
  }
  
  // Inject the video processor script
  function injectVideoProcessor() {
    if (isInjected) return;
    
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('content-scripts/video-processor.js');
    script.onload = () => {
      console.log('Video processor injected successfully');
      isInjected = true;
      
      // Initialize video processing
      if (window.SmootherSkinProcessor) {
        videoProcessor = new window.SmootherSkinProcessor();
        videoProcessor.init();
      }
    };
    script.onerror = (error) => {
      console.error('Failed to inject video processor:', error);
    };
    
    document.head.appendChild(script);
  }
  
  // Main initialization function
  async function init() {
    const platform = getPlatform();
    if (!platform) {
      console.log('Not a supported video call platform');
      return;
    }
    
    console.log(`Initializing Smoother Skin for ${platform}`);
    
    // Wait for videos to be available
    const videos = await waitForVideos();
    console.log(`Found ${videos.length} video elements`);
    
    // Inject the video processor
    injectVideoProcessor();
    
    // Set up mutation observer to handle dynamically added videos
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const newVideos = node.querySelectorAll ? node.querySelectorAll('video') : [];
              if (newVideos.length > 0 && videoProcessor) {
                videoProcessor.addVideos(newVideos);
              }
            }
          });
        }
      });
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
  
  // Check if extension is enabled before initializing
  chrome.runtime.sendMessage({ action: 'getSettings' }, (response) => {
    if (response && response.enabled) {
      // Wait for page to be fully loaded
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
      } else {
        init();
      }
    }
  });
  
  // Listen for settings changes
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggleExtension') {
      if (request.enabled) {
        init();
      } else if (videoProcessor) {
        videoProcessor.destroy();
        videoProcessor = null;
        isInjected = false;
      }
    }
  });
  
})();

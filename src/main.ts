import './styles.css';
import { PhotoTransferApp } from './app';

// Initialize the app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new PhotoTransferApp();
  });
} else {
  new PhotoTransferApp();
}

// Register service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(console.error);
}
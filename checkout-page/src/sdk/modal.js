// src/sdk/modal.js
import './styles.css';

export function createModal(iframeUrl, onClose) {
    // Container
    const container = document.createElement('div');
    container.id = 'payment-gateway-modal';
    container.dataset.testId = 'payment-modal';

    // Overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.onclick = onClose; // Click outside to close

    // Content
    const content = document.createElement('div');
    content.className = 'modal-content';

    // Iframe
    const iframe = document.createElement('iframe');
    iframe.src = iframeUrl;
    iframe.dataset.testId = 'payment-iframe';

    // Close Button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-button';
    closeBtn.dataset.testId = 'close-modal-button';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = onClose;

    // Assembly
    content.appendChild(iframe);
    content.appendChild(closeBtn);
    container.appendChild(overlay);
    container.appendChild(content);

    return container;
}

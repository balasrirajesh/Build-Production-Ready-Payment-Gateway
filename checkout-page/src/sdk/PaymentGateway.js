// src/sdk/PaymentGateway.js
import { createModal } from './modal';

class PaymentGateway {
    constructor(options) {
        this.options = options || {};
        this.modal = null;
        this.handleMessage = this.handleMessage.bind(this);

        // Validate required options
        if (!this.options.key) console.warn('PaymentGateway: "key" is missing');
        if (!this.options.orderId) console.warn('PaymentGateway: "orderId" is missing');
    }

    open() {
        if (this.modal) return; // Already open

        // Base URL for the checkout page (Where this script is hosted usually, or configurable)
        // For this project, it's the same host on port 3001
        // In production, might be different. We'll default to localhost:3001 or infer from script tag?
        // Let's hardcode localhost:3001 for dev as per instructions.
        // Or better, use origin if possible.
        const baseUrl = 'http://localhost:3001';

        const params = new URLSearchParams({
            order_id: this.options.orderId,
            key: this.options.key,
            embedded: 'true' // Flag to tell checkout page it's embedded
        });

        const iframeUrl = `${baseUrl}?${params.toString()}`;

        this.modal = createModal(iframeUrl, () => this.close());
        document.body.appendChild(this.modal);

        // Listen for messages from iframe
        window.addEventListener('message', this.handleMessage);
    }

    close() {
        if (this.modal) {
            document.body.removeChild(this.modal);
            this.modal = null;
        }
        window.removeEventListener('message', this.handleMessage);
        if (this.options.onClose) this.options.onClose();
    }

    handleMessage(event) {
        // Security: In production, check event.origin
        // if (event.origin !== "http://localhost:3001") return;

        if (!event.data) return;

        switch (event.data.type) {
            case 'payment_success':
                if (this.options.onSuccess) this.options.onSuccess(event.data.data);
                this.close();
                break;
            case 'payment_failed':
                if (this.options.onFailure) this.options.onFailure(event.data.data);
                // Don't close automatically on failure? Let user retry in iframe.
                // Or user might want to handle it.
                break;
            case 'close_modal':
                this.close();
                break;
        }
    }
}

// Expose globally
window.PaymentGateway = PaymentGateway;
export default PaymentGateway;

// class PaymentGateway {
//   constructor(options) {
//     this.key = options.key;
//     this.onSuccess = options.onSuccess;
//     this.modal = null;
//   }

//   open(config) {
//     // FIX: Check if we are already inside an iframe to prevent infinite recursion
//     if (window.self !== window.top) return;

//     const modalHtml = `
//       <div id="payment-gateway-modal" data-test-id="payment-modal" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);display:flex;justify-content:center;align-items:center;z-index:9999;">
//         <div style="background:white;width:450px;height:600px;border-radius:12px;position:relative;overflow:hidden;">
//           <button id="close-pg-modal" style="position:absolute;top:15px;right:15px;border:none;background:none;font-size:24px;cursor:pointer;">&times;</button>
//           <iframe 
//             src="http://localhost:3001?order_id=${config.order_id}&amount=${config.amount}&embedded=true" 
//             style="width:100%;height:100%;border:none;">
//           </iframe>
//         </div>
//       </div>
//     `;
//     document.body.insertAdjacentHTML('beforeend', modalHtml);
//     this.modal = document.getElementById('payment-gateway-modal');
//     document.getElementById('close-pg-modal').onclick = () => this.close();

//     window.addEventListener('message', (event) => {
//       if (event.data.type === 'payment_success') {
//         if (this.onSuccess) this.onSuccess(event.data.data);
//         this.close();
//       }
//     });
//   }

//   close() {
//     if (this.modal) this.modal.remove();
//   }
// }
// window.PaymentGateway = PaymentGateway;
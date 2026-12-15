import { useEffect, useState } from 'react';
import { CheckCircle2Icon, InfoIcon, XIcon } from 'lucide-react';

type CheckoutState = 'success' | 'cancelled' | null;

export function CheckoutNotice() {
  const [checkoutState, setCheckoutState] = useState<CheckoutState>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const state = params.get('checkout');
    const order = params.get('order')?.trim() || null;
    if (state === 'success' || state === 'cancelled') {
      setCheckoutState(state);
      setOrderId(order);
    }
  }, []);

  const dismiss = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('checkout');
    url.searchParams.delete('item');
    url.searchParams.delete('order');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    setCheckoutState(null);
    setOrderId(null);
  };

  if (!checkoutState) return null;

  const success = checkoutState === 'success';

  return (
    <aside
      className={`checkout-notice ${success ? 'checkout-notice--success' : ''}`}
      aria-live="polite"
      aria-label="Checkout update"
    >
      {success ? (
        <CheckCircle2Icon aria-hidden="true" />
      ) : (
        <InfoIcon aria-hidden="true" />
      )}
      <p>
        <strong>{success ? 'You returned from Stripe.' : 'Checkout was cancelled.'}</strong>
        <span>
          {success
            ? ` Payment status will be confirmed separately via webhook${
                orderId ? ` (order ${orderId.slice(0, 8).toUpperCase()})` : ''
              }; check your student dashboard once confirmed.`
            : ' Nothing was charged. You can return to any item whenever you are ready.'}
        </span>
      </p>
      <button type="button" onClick={dismiss} aria-label="Dismiss checkout update">
        <XIcon aria-hidden="true" />
      </button>
    </aside>
  );
}

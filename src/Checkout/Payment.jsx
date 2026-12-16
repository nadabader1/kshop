/*
  MAISON | Payment.jsx

  - صفحة الدفع.
  - إعادة استخدام مكون Checkout في وضع الدفع.
*/

import { Checkout } from "./Checkout.jsx";

export default function Payment() {
  return <Checkout payment />;
}
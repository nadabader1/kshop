import { useState } from "react";

import { CartContext } from "./CartState.js";

export function CartProvider({ children }) {
  const [numberOfItems, setNumberOfItems] = useState(1);

  return (
    <CartContext.Provider value={{ numberOfItems, setNumberOfItems }}>
      {children}
    </CartContext.Provider>
  );
}
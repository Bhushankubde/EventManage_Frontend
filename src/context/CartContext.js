import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const fetchCart = async () => {
    if (!isAuthenticated) return;
    try {
      const data = await api.getCart();
      setCart(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch cart from backend:", error);
    }
  };

  const fetchedRef = useRef(false);

  useEffect(() => {
    const syncCartOnAuth = async () => {
      if (isAuthenticated) {
        if (!fetchedRef.current) {
          fetchedRef.current = true;
          const pendingRaw = localStorage.getItem('eventdeco_pending_cart_item');
          if (pendingRaw) {
            localStorage.removeItem('eventdeco_pending_cart_item');
            try {
              const pending = JSON.parse(pendingRaw);
              await api.addToCart({
                itemId: pending.itemId,
                quantity: pending.quantity,
                eventDate: pending.eventDate,
                selectedPackage: pending.selectedPackage,
                notes: pending.notes,
              });
              toast.success(`${pending.itemName || 'Item'} added to booking cart!`);
            } catch (err) {
              toast.error(err.message || 'Failed to add pending item to cart');
            }
          }
          await fetchCart();
        }
      } else {
        fetchedRef.current = false;
        setCart([]);
      }
    };

    syncCartOnAuth();
  }, [isAuthenticated]);

  // Listen to WebSocket inventory updates dynamically to sync cart item stocks
  useEffect(() => {
    const handleInventoryUpdate = (e) => {
      const { itemId, availableQuantity } = e.detail;
      setCart(prevCart => 
        prevCart.map(ci => {
          if (ci.item && ci.item.id === itemId) {
            const updatedItem = { ...ci.item, stock: availableQuantity };
            const updatedQty = Math.min(ci.quantity, availableQuantity > 0 ? availableQuantity : 1);
            return { ...ci, item: updatedItem, quantity: updatedQty };
          }
          return ci;
        })
      );
    };

    window.addEventListener('inventory-update', handleInventoryUpdate);
    return () => window.removeEventListener('inventory-update', handleInventoryUpdate);
  }, []);

  const addToCart = async (item, quantity = 1, eventDate = null, selectedPackage = null, notes = null) => {
    if (!isAuthenticated) {
      localStorage.setItem(
        'eventdeco_pending_cart_item',
        JSON.stringify({
          itemId: item.id,
          itemName: item.name,
          quantity,
          eventDate,
          selectedPackage,
          notes,
        })
      );
      toast.info('Please log in to continue. Your item details are saved!');
      navigate('/login', { state: { from: { pathname: '/cart' } } });
      return false;
    }

    try {
      const requestData = {
        itemId: item.id,
        quantity,
        eventDate,
        selectedPackage,
        notes
      };
      await api.addToCart(requestData);
      toast.success(`${item.name} added to booking cart!`);
      await fetchCart();
      return true;
    } catch (error) {
      toast.error(error.message || 'Failed to add item to cart');
      return false;
    }
  };

  const removeFromCart = async (cartItemId) => {
    try {
      await api.removeCartItem(cartItemId);
      toast.success('Item removed from cart');
      await fetchCart();
    } catch (error) {
      toast.error(error.message || 'Failed to remove item from cart');
    }
  };

  const updateQuantity = async (cartItemId, newQuantity) => {
    if (newQuantity < 1) return;
    try {
      await api.updateCartItemQuantity(cartItemId, newQuantity);
      await fetchCart();
    } catch (error) {
      toast.error(error.message || 'Failed to update quantity');
    }
  };

  const clearCart = async () => {
    try {
      await api.clearCart();
      setCart([]);
    } catch (error) {
      toast.error(error.message || 'Failed to clear cart');
    }
  };

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, fetchCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);

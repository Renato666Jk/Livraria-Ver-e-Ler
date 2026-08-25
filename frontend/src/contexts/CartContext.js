import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

import { API } from '../lib/api';

export const CartProvider = ({ children }) => {
    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const { user } = useAuth();

    const fetchCart = async () => {
        if (!user) {
            setCartItems([]);
            return;
        }
        try {
            setLoading(true);
            const response = await api.get(`${API}/cart`);
            setCartItems(response.data);
        } catch (error) {
            console.error('Error fetching cart:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, [user]);

    const addToCart = async (bookId, quantity = 1) => {
        try {
            await api.post(`${API}/cart`, { book_id: bookId, quantity });
            await fetchCart();
        } catch (error) {
            throw error;
        }
    };

    const removeFromCart = async (bookId) => {
        try {
            await api.delete(`${API}/cart/${bookId}`);
            await fetchCart();
        } catch (error) {
            throw error;
        }
    };

    const clearCart = async () => {
        try {
            await api.delete(`${API}/cart`);
            setCartItems([]);
        } catch (error) {
            throw error;
        }
    };

    const cartTotal = cartItems.reduce((total, item) => {
        return total + (item.book?.price || 0) * item.quantity;
    }, 0);

    const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

    return (
        <CartContext.Provider value={{ 
            cartItems, 
            loading, 
            addToCart, 
            removeFromCart, 
            clearCart, 
            fetchCart,
            cartTotal,
            cartCount
        }}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};

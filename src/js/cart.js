// This file handles cart functionalities, including adding, removing, and updating items in the cart.

let cart = [];

// Function to add item to cart
function addToCart(product) {
    const existingProduct = cart.find(item => item.id === product.id);
    if (existingProduct) {
        existingProduct.quantity += 1;
    } else {
        product.quantity = 1;
        cart.push(product);
    }
    updateCartDisplay();
}

// Function to remove item from cart
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartDisplay();
}

// Function to update item quantity in cart
function updateCartQuantity(productId, quantity) {
    const product = cart.find(item => item.id === productId);
    if (product) {
        product.quantity = quantity;
        if (product.quantity <= 0) {
            removeFromCart(productId);
        }
    }
    updateCartDisplay();
}

// Function to get total items in cart
function getTotalItems() {
    return cart.reduce((total, item) => total + item.quantity, 0);
}

// Function to get total price of items in cart
function getTotalPrice() {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0).toFixed(2);
}

// Function to update cart display
function updateCartDisplay() {
    const cartCount = document.getElementById('cart-count');
    const cartTotal = document.getElementById('cart-total');
    
    cartCount.textContent = getTotalItems();
    cartTotal.textContent = `$${getTotalPrice()}`;
}

// Function to clear cart
function clearCart() {
    cart = [];
    updateCartDisplay();
}

// Export functions for use in other modules
export { addToCart, removeFromCart, updateCartQuantity, clearCart, cart };
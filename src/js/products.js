const productContainer = document.getElementById('product-container');

async function fetchProducts() {
    const response = await fetch('../data/products.json');
    const products = await response.json();
    displayProducts(products);
}

function displayProducts(products) {
    products.forEach(product => {
        const productCard = createProductCard(product);
        productContainer.appendChild(productCard);
    });
}

function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const img = document.createElement('img');
    img.src = product.image;
    img.alt = product.name;

    const name = document.createElement('h3');
    name.textContent = product.name;

    const price = document.createElement('p');
    price.textContent = `$${product.price.toFixed(2)}`;

    const button = document.createElement('button');
    button.textContent = 'Add to Cart';
    button.onclick = () => addToCart(product.id);

    card.appendChild(img);
    card.appendChild(name);
    card.appendChild(price);
    card.appendChild(button);

    return card;
}

function addToCart(productId) {
    // Logic to add the product to the cart
    console.log(`Product ${productId} added to cart`);
}

fetchProducts();
// This file implements the search functionality, allowing users to search for products.

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    const searchResultsContainer = document.getElementById('search-results');
    const products = []; // This will hold the product data

    // Fetch products from the JSON file
    fetch('../data/products.json')
        .then(response => response.json())
        .then(data => {
            products.push(...data);
        })
        .catch(error => console.error('Error fetching products:', error));

    // Event listener for search input
    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase();
        searchResultsContainer.innerHTML = '';

        if (query) {
            const filteredProducts = products.filter(product => 
                product.name.toLowerCase().includes(query) || 
                product.description.toLowerCase().includes(query)
            );

            displaySearchResults(filteredProducts);
        }
    });

    // Function to display search results
    function displaySearchResults(filteredProducts) {
        if (filteredProducts.length > 0) {
            filteredProducts.forEach(product => {
                const productElement = document.createElement('div');
                productElement.classList.add('search-result');
                productElement.innerHTML = `
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <p>Price: $${product.price}</p>
                    <img src="${product.image}" alt="${product.name}">
                `;
                searchResultsContainer.appendChild(productElement);
            });
        } else {
            searchResultsContainer.innerHTML = '<p>No products found.</p>';
        }
    }
});
import { useState, useEffect } from 'react';
import { FaSearch, FaFilter, FaUndo, FaPlus, FaSlidersH } from 'react-icons/fa';
import ProductCard from '../components/ProductCard';
import { useProductStore } from '../store/productStore';

const Products = ({ onNavigate, category, search: initialSearch }) => {
  const { products, loading, error, fetchProducts } = useProductStore();

  const savedFilters = JSON.parse(localStorage.getItem('productFilters')) || {};
  
  // The applied filters that actually drive results
  const [filters, setFilters] = useState({
    search: initialSearch || savedFilters.search || '',
    category: category || savedFilters.category || 'Any',
    condition: savedFilters.condition || 'Any',
    min: savedFilters.min || '',
    max: savedFilters.max || '',
    sortBy: savedFilters.sortBy || 'Newest'
  });

  // The draft filters in the UI
  const [draft, setDraft] = useState({ ...filters });
  const [filteredProducts, setFilteredProducts] = useState([]);

  const productTypes = [
    'Stationery', // Matching user image, standardizing categories to what user likely wants given image context
    'Books & Stationery',
    'Electronics',
    'Clothing',
    'Furniture',
    'Sport Items',
    'Music Instruments',
    'Handmade Creations',
    'Other'
  ];

  const conditions = ['New', 'Like New', 'Used', 'Used - Good', 'Used - Fair'];
  const sortOptions = ['Newest', 'Oldest', 'Price: Low to High', 'Price: High to Low'];

  useEffect(() => {
    fetchProducts();
  }, []);

  // Update draft and applied filters if external category/search params arrive
  useEffect(() => {
    if (initialSearch !== undefined) {
      setFilters(f => ({ ...f, search: initialSearch }));
      setDraft(d => ({ ...d, search: initialSearch }));
    }
  }, [initialSearch]);
  
  useEffect(() => {
    if (category !== undefined) {
      setFilters(f => ({ ...f, category: category }));
      setDraft(d => ({ ...d, category: category }));
    }
  }, [category]);

  const applyFilters = () => {
    setFilters({ ...draft });
    localStorage.setItem('productFilters', JSON.stringify(draft));
  };

  const resetFilters = () => {
    const empty = { search: '', category: 'Any', condition: 'Any', min: '', max: '', sortBy: 'Newest' };
    setDraft(empty);
    setFilters(empty);
    localStorage.setItem('productFilters', JSON.stringify(empty));
  };

  useEffect(() => {
    let result = [...products];

    // Search Filter
    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(p =>
        p.ProductName?.toLowerCase().includes(q) ||
        p.Description?.toLowerCase().includes(q)
      );
    }

    // Category Filter
    if (filters.category && filters.category !== 'Any') {
      // In case they had 'Stationery' strictly matching from old filters vs what actually exists in the DB
      if (filters.category === 'Stationery') {
        result = result.filter(p => p.ProductType?.includes('Stationery') || p.ProductType === 'Stationery');
      } else {
        result = result.filter(p => p.ProductType === filters.category);
      }
    }

    // Condition Filter (Assuming backend might not always support it natively yet, we do safe matching)
    if (filters.condition && filters.condition !== 'Any') {
       result = result.filter(p => p.Condition === filters.condition || p.status === filters.condition); 
    }

    // Price Filter
    if (filters.min) {
      result = result.filter(p => p.Price >= parseFloat(filters.min));
    }
    if (filters.max) {
      result = result.filter(p => p.Price <= parseFloat(filters.max));
    }

    // Sort By Filter
    if (filters.sortBy === 'Price: Low to High') {
      result.sort((a, b) => parseFloat(a.Price || 0) - parseFloat(b.Price || 0));
    } else if (filters.sortBy === 'Price: High to Low') {
      result.sort((a, b) => parseFloat(b.Price || 0) - parseFloat(a.Price || 0));
    } else if (filters.sortBy === 'Oldest') {
      result.sort((a, b) => new Date(a.createdDate || 0) - new Date(b.createdDate || 0));
    } else {
      // Default: Newest
      result.sort((a, b) => new Date(b.createdDate || 0) - new Date(a.createdDate || 0));
    }

    setFilteredProducts(result);
  }, [products, filters]);

  const openProductDetails = (product) => {
    onNavigate('productDetail', { product: product._id });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-rose-500"></div>
      </div>
    );
  }

  return (
    <div className="bg-[#f8f9fc] min-h-screen pb-12">
      <div className="max-w-7xl mx-auto px-4 py-8">
        
        {/* Title row */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-800">
            <FaSearch className="text-[#3b82f6] text-2xl" /> Search Products
          </h1>
          <button
            onClick={() => onNavigate('profile', { openAddProduct: true })}
            className="hidden md:flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none transition-colors shadow-sm font-semibold"
          >
            <FaPlus className="text-sm" />
            Add Product
          </button>
        </div>

        {/* Global Search Bar */}
        <div className="bg-white rounded-full flex items-center p-1.5 border border-gray-200 shadow-sm mb-6">
          <input
            type="text"
            value={draft.search}
            onChange={(e) => setDraft({ ...draft, search: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            placeholder="Search for books, electronics, clothing..."
            className="flex-grow px-6 py-2.5 outline-none text-gray-700 bg-transparent rounded-full"
          />
          <button
            onClick={applyFilters}
            className="bg-green-600 text-white px-8 py-2.5 rounded-full font-bold hover:bg-green-700 transition shadow-md"
          >
            Search
          </button>
        </div>

        {/* Filter Box */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm mb-6">
          <h2 className="text-sm font-bold text-gray-700 flex items-center gap-2 mb-4 uppercase tracking-wider">
            <FaSlidersH className="text-gray-400" /> Filter Results
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap">Category</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm focus:border-green-600 focus:ring-1 focus:ring-green-600 transition bg-white"
              >
                <option value="Any">Any</option>
                {productTypes.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Condition */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap">Condition</label>
              <select
                value={draft.condition}
                onChange={(e) => setDraft({ ...draft, condition: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm focus:border-green-600 focus:ring-1 focus:ring-green-600 transition bg-white"
              >
                <option value="Any">Any</option>
                {conditions.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Min Price */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap">Min Price (Rs.)</label>
              <input
                type="number"
                value={draft.min}
                onChange={(e) => setDraft({ ...draft, min: e.target.value })}
                placeholder="Rs. 0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm focus:border-green-600 focus:ring-1 focus:ring-green-600 transition bg-white"
              />
            </div>

            {/* Max Price */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap">Max Price (Rs.)</label>
              <input
                type="number"
                value={draft.max}
                onChange={(e) => setDraft({ ...draft, max: e.target.value })}
                placeholder="Any"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm focus:border-green-600 focus:ring-1 focus:ring-green-600 transition bg-white"
              />
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-2 whitespace-nowrap">Sort By</label>
              <select
                value={draft.sortBy}
                onChange={(e) => setDraft({ ...draft, sortBy: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none text-sm focus:border-green-600 focus:ring-1 focus:ring-green-600 transition bg-white"
              >
                {sortOptions.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={applyFilters}
              className="bg-green-600 text-white px-5 py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition flex items-center gap-2 shadow-sm"
            >
              <FaPlus size={12} /> Apply Filters
            </button>
            <button
              onClick={resetFilters}
              className="bg-white text-gray-700 border border-gray-300 px-5 py-2 rounded-lg font-bold text-sm hover:bg-gray-50 transition flex items-center gap-2 shadow-sm"
            >
              <FaUndo size={12} /> Reset
            </button>
          </div>
        </div>

        {/* Results Counter */}
        <p className="text-sm text-gray-600 mb-4">{filteredProducts.length} results found</p>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-100">
            <FaSearch className="mx-auto text-4xl mb-4 text-gray-300" />
            <h3 className="text-xl font-bold text-gray-500 mb-2">No products found</h3>
            <p className="text-gray-400">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => (
              <ProductCard
                key={product._id}
                product={product}
                onClick={openProductDetails}
                onBuy={() => onNavigate('buyNow', { product })}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default Products;

import { useState, useEffect } from 'react';
import { FaSearch, FaBook, FaLaptop, FaTag, FaTrophy, FaMusic, FaCoffee, FaEllipsisH, FaCheckCircle, FaRocket, FaUsers, FaArrowRight } from 'react-icons/fa';
import { useProductStore } from '../store/productStore';

const Home = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const { fetchProducts } = useProductStore();

  useEffect(() => {
    fetchProducts();
  }, []);

  const productCategories = [
    {
      id: 'Books & Stationery',
      name: 'Books & Stationery',
      icon: FaBook,
      color: 'bg-gradient-to-br from-green-50 to-emerald-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-700',
      iconColor: 'text-green-600',
      description: 'Books, notes & stationery items'
    },
    {
      id: 'Electronics',
      name: 'Electronics',
      icon: FaLaptop,
      color: 'bg-gradient-to-br from-teal-50 to-cyan-50',
      borderColor: 'border-teal-200',
      textColor: 'text-teal-700',
      iconColor: 'text-teal-600',
      description: 'Laptops, phones & gadgets'
    },
    {
      id: 'Clothing',
      name: 'Clothing',
      icon: FaTag,
      color: 'bg-gradient-to-br from-green-50 to-lime-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-700',
      iconColor: 'text-green-600',
      description: 'Fashion & apparel'
    },
    {
      id: 'Furniture',
      name: 'Furniture',
      icon: FaCoffee,
      color: 'bg-gradient-to-br from-emerald-50 to-green-50',
      borderColor: 'border-emerald-200',
      textColor: 'text-emerald-700',
      iconColor: 'text-emerald-600',
      description: 'Room & study furniture'
    },
    {
      id: 'Sport Items',
      name: 'Sport Items',
      icon: FaTrophy,
      color: 'bg-gradient-to-br from-lime-50 to-green-50',
      borderColor: 'border-lime-200',
      textColor: 'text-lime-700',
      iconColor: 'text-lime-600',
      description: 'Sports equipment & gear'
    },
    {
      id: 'Music Instruments',
      name: 'Music Instruments',
      icon: FaMusic,
      color: 'bg-gradient-to-br from-green-50 to-teal-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-700',
      iconColor: 'text-green-600',
      description: 'Musical instruments & audio'
    },
    {
      id: 'Handmade Creations',
      name: 'Handmade Creations',
      icon: FaEllipsisH,
      color: 'bg-gradient-to-br from-emerald-50 to-teal-50',
      borderColor: 'border-emerald-200',
      textColor: 'text-emerald-700',
      iconColor: 'text-emerald-600',
      description: 'Unique handmade items'
    },
    {
      id: 'Other',
      name: 'Other',
      icon: FaEllipsisH,
      color: 'bg-gradient-to-br from-green-50 to-slate-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-700',
      iconColor: 'text-green-600',
      description: 'Everything else'
    }
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('products', { search: searchQuery });
      setSearchQuery('');
    }
  };

  const handleCategoryClick = (categoryId) => {
    onNavigate('products', { category: categoryId });
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-green-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 py-24 md:py-32">
          <div className="text-center space-y-8">
            {/* Main Heading */}
            <div className="space-y-4">
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight">
                Find Everything<br />You Need
              </h1>
              <p className="text-lg md:text-xl text-emerald-100 max-w-2xl mx-auto">
                Buy and sell campus essentials in one place. Connect with verified students and discover amazing deals.
              </p>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="pt-4">
              <div className="max-w-3xl mx-auto">
                <div className="flex gap-2 bg-white rounded-2xl p-2 shadow-2xl">
                  <div className="flex-1 relative flex items-center">
                    <FaSearch className="absolute left-4 text-green-500 text-lg" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products, books, electronics..."
                      className="w-full pl-12 pr-4 py-3 rounded-lg text-gray-800 text-lg focus:outline-none focus:ring-2 focus:ring-green-400 placeholder-gray-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105 flex items-center gap-2"
                  >
                    <FaSearch /> Search
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Categories Section */}
      <div className="bg-gradient-to-b from-white to-green-50 py-20 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Shop by Category</h2>
            <div className="w-16 h-1 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto mb-6"></div>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Browse through our popular categories and find exactly what you're looking for
            </p>
          </div>

          {/* Category Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {productCategories.map((category) => {
              const Icon = category.icon;
              return (
                <button
                  key={category.id}
                  onClick={() => handleCategoryClick(category.id)}
                  className="group cursor-pointer h-full"
                >
                  <div className={`${category.color} ${category.borderColor} border-2 rounded-2xl p-8 h-full flex flex-col items-center justify-center text-center transform transition-all duration-300 hover:shadow-xl hover:scale-105 hover:border-green-300`}>
                    <div className={`${category.iconColor} text-6xl mb-4 group-hover:scale-125 transition-transform duration-300`}>
                      <Icon />
                    </div>
                    <h4 className={`text-xl font-bold mb-2 ${category.textColor}`}>{category.name}</h4>
                    <p className="text-sm text-gray-600">{category.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          {/* Section Header */}
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Why Choose CampusMart?</h2>
            <div className="w-16 h-1 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto"></div>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="group p-8 rounded-2xl bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 hover:border-green-400 transition-all hover:shadow-lg">
              <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full mb-6 group-hover:scale-110 transition-transform">
                <FaCheckCircle className="text-white text-2xl" />
              </div>
              <h3 className="text-2xl font-bold text-green-900 mb-3">Verified Users</h3>
              <p className="text-gray-700 leading-relaxed">
                Trade safely with verified student accounts. Our platform ensures you connect with trusted community members.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="group p-8 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200 hover:border-emerald-400 transition-all hover:shadow-lg">
              <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full mb-6 group-hover:scale-110 transition-transform">
                <FaRocket className="text-white text-2xl" />
              </div>
              <h3 className="text-2xl font-bold text-emerald-900 mb-3">Quick & Easy</h3>
              <p className="text-gray-700 leading-relaxed">
                List your items in seconds and start selling immediately. Simple process, zero hassle.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="group p-8 rounded-2xl bg-gradient-to-br from-teal-50 to-green-50 border-2 border-teal-200 hover:border-teal-400 transition-all hover:shadow-lg">
              <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-teal-500 to-green-600 rounded-full mb-6 group-hover:scale-110 transition-transform">
                <FaUsers className="text-white text-2xl" />
              </div>
              <h3 className="text-2xl font-bold text-teal-900 mb-3">Community Connect</h3>
              <p className="text-gray-700 leading-relaxed">
                Connect with students on your campus. Build relationships within your academic community.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="relative bg-gradient-to-r from-green-600 via-emerald-600 to-teal-700 py-16 px-4 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-green-500 rounded-full mix-blend-multiply filter blur-3xl opacity-10"></div>
        
        <div className="relative max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Buy or Sell?
          </h2>
          <p className="text-lg text-emerald-100 mb-8">
            Join thousands of students already using CampusMart to find great deals and connect with the community.
          </p>
          <button
            onClick={() => onNavigate('products')}
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-green-600 font-bold rounded-lg hover:bg-emerald-50 transition-all transform hover:scale-105 shadow-lg"
          >
            Explore Products <FaArrowRight />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;

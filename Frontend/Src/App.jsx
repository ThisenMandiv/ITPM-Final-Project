// imports
import { useState, useEffect, useRef } from 'react';
import Login from "./pages/Login";
import Home from "./pages/Home";
import Products from "./pages/Products";
import Profile from "./pages/Profile";
import Events from "./pages/EventsPage";
import Sports from "./pages/SportsPage";
import AdminDashboard from "./pages/AdminDashboard";
import BuyNow from "./pages/BuyNow";
import ProductDetail from "./pages/ProductDetail";
import MyReviews from "./pages/MyReviews";
import { useUserStore } from "./store/userStore";

import Navigation from "./components/Navigation";
import Footer from "./components/Footer";
import PaymentMethodPage from "./pages/PaymentMethodPage";

const App = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [filterParams, setFilterParams] = useState({});
  const [pageHistory, setPageHistory] = useState([]);
  const hasRestoredState = useRef(false);
  const { initializeUser, isAuthenticated, isAdmin, user } = useUserStore();

  // Initialize user on first mount
  useEffect(() => {
    initializeUser();
  }, [initializeUser]);

  // Restore page state from localStorage - runs after user is initialized
  useEffect(() => {
    if (isAuthenticated && !hasRestoredState.current) {
      hasRestoredState.current = true;
      
      // Restore previous page from localStorage
      const savedPage = localStorage.getItem('currentPage');
      const savedParams = localStorage.getItem('filterParams');
      const savedHistory = localStorage.getItem('pageHistory');
      
      if (savedPage) {
        setCurrentPage(savedPage);
        if (savedParams) {
          try {
            setFilterParams(JSON.parse(savedParams));
          } catch (e) {
            console.error('Failed to parse saved params:', e);
          }
        }
      }
      
      if (savedHistory) {
        try {
          setPageHistory(JSON.parse(savedHistory));
        } catch (e) {
          console.error('Failed to parse page history:', e);
        }
      }
    }
  }, [isAuthenticated]);

  // Handle browser back button
  useEffect(() => {
    const handlePopState = () => {
      if (pageHistory.length > 0) {
        const newHistory = [...pageHistory];
        const previousPage = newHistory.pop();
        setPageHistory(newHistory);
        setCurrentPage(previousPage.page);
        setFilterParams(previousPage.params || {});
        // Save to localStorage
        localStorage.setItem('currentPage', previousPage.page);
        localStorage.setItem('filterParams', JSON.stringify(previousPage.params || {}));
        localStorage.setItem('pageHistory', JSON.stringify(newHistory));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [pageHistory]);

  // Save page state to localStorage whenever it changes (after initial restore)
  useEffect(() => {
    if (isAuthenticated && !isAdmin && hasRestoredState.current) {
      localStorage.setItem('currentPage', currentPage);
      localStorage.setItem('filterParams', JSON.stringify(filterParams));
      localStorage.setItem('pageHistory', JSON.stringify(pageHistory));
    }
  }, [currentPage, filterParams, pageHistory, isAuthenticated, isAdmin]);

  const handleNavigate = (page, params = {}) => {
    // Add current page to history before navigating to new page
    if (currentPage !== page) {
      setPageHistory([...pageHistory, { page: currentPage, params: filterParams }]);
    }
    setCurrentPage(page);
    setFilterParams(params);
    // Push browser history state
    window.history.pushState({ page, params }, '');
  };

  // If user is not authenticated, show login page
  if (!isAuthenticated) {
    return <Login onNavigate={handleNavigate} />;
  }

  // If admin is logged in, show admin dashboard
  if (isAdmin) {
    return <AdminDashboard onNavigate={handleNavigate} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navigation
        currentPage={currentPage}
        onNavigate={handleNavigate}
      />
      <main className="flex-1">
        {currentPage === 'home' && (
          <Home onNavigate={handleNavigate} />
        )}
        {currentPage === 'products' && (
          <Products
            onNavigate={handleNavigate}
            category={filterParams.category}
            search={filterParams.search}
          />
        )}
        {currentPage === 'events' && (
          <Events onNavigate={handleNavigate} />
        )}
        {currentPage === 'sports' && (
          <Sports onNavigate={handleNavigate} />
        )}
        {currentPage === 'profile' && (
          <Profile onNavigate={handleNavigate} openAddProduct={filterParams.openAddProduct} />
        )}
        {currentPage === 'buyNow' && (
          <BuyNow onNavigate={handleNavigate} product={filterParams.product} />
        )}
        {currentPage === 'productDetail' && (
          <ProductDetail
            onNavigate={handleNavigate}
            productId={filterParams.product}
            returnCategory={filterParams.returnCategory}
            returnSearch={filterParams.returnSearch}
          />
        )}
        {currentPage === 'myReviews' && (
          <MyReviews onNavigate={handleNavigate} />
        )}
        {currentPage === 'login' && (
          <Login onNavigate={handleNavigate} />
        )}
        {currentPage === 'payment' && (
          <PaymentMethodPage onNavigate={handleNavigate} />
        )}
      </main>
      <Footer />
    </div>
  );
};

export default App;



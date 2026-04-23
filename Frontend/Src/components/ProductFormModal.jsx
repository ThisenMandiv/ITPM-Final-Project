import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from "framer-motion";
import { useUserStore } from '../store/userStore';

const ProductFormModal = ({ setModalOpen, fetchProducts, editingProduct, onProductCreated }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const { user, userId, initializeUser } = useUserStore();

  const [formData, setFormData] = useState({
    ProductName: '',
    ProductType: 'Books & Stationery',
    Price: '',
    Description: '',
    image: '',
    Quantity: '',
    Contact: '',
    status: 'Available',
    ownerId: user?.id || userId || '',
  });

  const [imagePreview, setImagePreview] = useState('');

  useEffect(() => {
    // Update ownerId if user changes
    setFormData(prev => ({
      ...prev,
      ownerId: editingProduct?.ownerId || user?.id || userId || ''
    }));
  }, [user, userId, editingProduct]);

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        ProductName: editingProduct.ProductName,
        ProductType: editingProduct.ProductType,
        Price: editingProduct.Price,
        Description: editingProduct.Description,
        image: editingProduct.image || '',
        Quantity: editingProduct.Quantity,
        Contact: editingProduct.Contact,
        status: editingProduct.status || editingProduct.availability || 'Available', // Fallback for old products
        ownerId: editingProduct.ownerId || user?.id || '',
      });
      setImagePreview(editingProduct.image || '');
    } else {
      setFormData({
        ProductName: '',
        ProductType: 'Books & Stationery',
        Price: '',
        Description: '',
        image: '',
        Quantity: '',
        Contact: '',
        status: 'Available',
        ownerId: user?.id || '',
      });
      setImagePreview('');
    }
    setError('');
    setErrors({});
    setTouched({});
  }, [editingProduct, user]);

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    // ProductName validation
    if (!formData.ProductName.trim()) {
      newErrors.ProductName = 'Product name is required';
      isValid = false;
    } else if (formData.ProductName.trim().length < 2) {
      newErrors.ProductName = 'Product name must be at least 2 characters';
      isValid = false;
    }

    // Price validation
    if (!formData.Price || formData.Price === '') {
      newErrors.Price = 'Price is required';
      isValid = false;
    } else if (parseFloat(formData.Price) < 0) {
      newErrors.Price = 'Price cannot be negative';
      isValid = false;
    }

    // Quantity validation
    if (!formData.Quantity || formData.Quantity === '') {
      newErrors.Quantity = 'Quantity is required';
      isValid = false;
    } else if (parseInt(formData.Quantity) < 0) {
      newErrors.Quantity = 'Quantity cannot be negative';
      isValid = false;
    } else if (!Number.isInteger(parseFloat(formData.Quantity))) {
      newErrors.Quantity = 'Quantity must be a whole number';
      isValid = false;
    }

    // Description validation
    if (!formData.Description.trim()) {
      newErrors.Description = 'Description is required';
      isValid = false;
    } else if (formData.Description.trim().length < 10) {
      newErrors.Description = 'Description must be at least 10 characters';
      isValid = false;
    }

    // Contact validation
    if (!formData.Contact.trim()) {
      newErrors.Contact = 'Contact is required';
      isValid = false;
    } else {
      // Validate contact format (must contain only numbers)
      const contactRegex = /^\d+$/;
      if (!contactRegex.test(formData.Contact.trim())) {
        newErrors.Contact = 'Only numbers can be added to contact number.';
        isValid = false;
      }
    }

    // Image validation (optional but if provided, must be base64)
    if (formData.image && formData.image.trim() && !formData.image.startsWith('data:image')) {
      newErrors.image = 'Please upload a valid image file';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const validateField = (name, value) => {
    const fieldErrors = { ...errors };
    
    switch (name) {
      case 'ProductName':
        if (!value.trim()) {
          fieldErrors.ProductName = 'Product name is required';
        } else if (value.trim().length < 2) {
          fieldErrors.ProductName = 'Product name must be at least 2 characters';
        } else {
          delete fieldErrors.ProductName;
        }
        break;
      case 'Price':
        if (!value || value === '') {
          fieldErrors.Price = 'Price is required';
        } else if (parseFloat(value) < 0) {
          fieldErrors.Price = 'Price cannot be negative';
        } else {
          delete fieldErrors.Price;
        }
        break;
      case 'Quantity':
        if (!value || value === '') {
          fieldErrors.Quantity = 'Quantity is required';
        } else if (parseInt(value) < 0) {
          fieldErrors.Quantity = 'Quantity cannot be negative';
        } else if (!Number.isInteger(parseFloat(value))) {
          fieldErrors.Quantity = 'Quantity must be a whole number';
        } else {
          delete fieldErrors.Quantity;
        }
        break;
      case 'Description':
        if (!value.trim()) {
          fieldErrors.Description = 'Description is required';
        } else if (value.trim().length < 10) {
          fieldErrors.Description = 'Description must be at least 10 characters';
        } else {
          delete fieldErrors.Description;
        }
        break;
      case 'Contact':
        if (!value.trim()) {
          fieldErrors.Contact = 'Contact is required';
        } else {
          const contactRegex = /^\d+$/;
          if (!contactRegex.test(value.trim())) {
            fieldErrors.Contact = 'Only numbers can be added to contact number.';
          } else {
            delete fieldErrors.Contact;
          }
        }
        break;
      case 'image':
        if (value && value.trim() && !value.startsWith('data:image')) {
          fieldErrors.image = 'Please upload a valid image file';
        } else {
          delete fieldErrors.image;
        }
        break;
      default:
        break;
    }
    
    setErrors(fieldErrors);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    
    // Validate field on change if it was already touched
    if (touched[name]) {
      validateField(name, value);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png'];
      if (!allowedTypes.includes(file.type)) {
        setErrors({ ...errors, image: 'Please upload a JPG or PNG image' });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors({ ...errors, image: 'Image size must be less than 5MB' });
        return;
      }

      // Convert file to base64
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result;
        setFormData({ ...formData, image: base64String });
        setImagePreview(base64String);
        // Clear error if exists
        const newErrors = { ...errors };
        delete newErrors.image;
        setErrors(newErrors);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched({ ...touched, [name]: true });
    validateField(name, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Mark all fields as touched for validation display
    const allTouched = {
      ProductName: true,
      Price: true,
      Quantity: true,
      Description: true,
      Contact: true,
      image: true,
      ProductType: true,
    };
    setTouched(allTouched);
    
    if (!validateForm()) {
      setError('Please fix the errors in the form before submitting');
      return;
    }

    setIsSubmitting(true);
    try {
      let response;
      const dataToSend = {
        ...formData,
        ownerId: formData.ownerId || user?.id, // Ensure ownerId is set
      };
      
      // Verify ownerId exists
      if (!dataToSend.ownerId) {
        setError('User ID is required. Please ensure you are logged in.');
        setIsSubmitting(false);
        return;
      }
      
      if (editingProduct) {
        response = await axios.put(`http://localhost:5001/api/products/${editingProduct._id}`, dataToSend);
      } else {
        response = await axios.post('http://localhost:5001/api/products', dataToSend);
      }
      
      // Call fetchProducts with userId if it's a function
      if (typeof fetchProducts === 'function') {
        try {
          const userId = dataToSend.ownerId;
          await fetchProducts(userId);
        } catch (err) {
          console.log('Note: fetchProducts may need user context');
        }
      }
      
      // If onProductCreated callback is provided, pass the new/updated product
      if (onProductCreated) {
        onProductCreated(response.data);
      } else {
        setModalOpen(false);
        setEditingProduct(null); // Reset editing state
      }
    } catch (error) {
      console.error('Error saving product:', error);
      setError(error.response?.data?.message || 'Error saving product. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 backdrop-blur-sm"
      >
        <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Header with gradient */}
            <div className="relative bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 px-8 py-6">
              <div className="absolute top-0 right-0 w-32 h-32 bg-green-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>

              <div className="relative flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">
                    {editingProduct ? "Edit Product" : "Add New Product"}
                  </h2>
                  <p className="text-emerald-100">
                    {editingProduct ? "Update your product details" : "Share your product with the campus community"}
                  </p>
                </div>
                <button
                  onClick={() => setModalOpen(false)}
                  className="text-white hover:bg-white hover:bg-opacity-20 rounded-full p-2 transition-all duration-200"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="px-8 py-8 max-h-[70vh] overflow-y-auto">
              {error && (
                <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg">
                  <div className="flex items-center">
                    <svg className="h-5 w-5 text-red-500 mr-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <p className="text-red-700 font-medium">{error}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Basic Information Section */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
                  <div className="flex items-center mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mr-3">
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Basic Information</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Product Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          name="ProductName"
                          value={formData.ProductName}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          className={`w-full px-4 py-3 pl-12 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 ${
                            touched.ProductName && errors.ProductName
                              ? 'border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50'
                              : 'border-gray-200 focus:border-green-500 focus:ring-green-100 bg-white'
                          }`}
                          placeholder="Enter your product name"
                        />
                        <div className="absolute left-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                          </svg>
                        </div>
                      </div>
                      {touched.ProductName && errors.ProductName && (
                        <p className="mt-2 text-sm text-red-600 flex items-center">
                          <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          {errors.ProductName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          name="ProductType"
                          value={formData.ProductType}
                          onChange={handleChange}
                          required
                          className="w-full px-4 py-3 pl-12 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 bg-white transition-all duration-200 appearance-none"
                        >
                          <option value="Books & Stationery">📚 Books & Stationery</option>
                          <option value="Electronics">💻 Electronics</option>
                          <option value="Clothing">👕 Clothing</option>
                          <option value="Furniture">🪑 Furniture</option>
                          <option value="Sport Items">⚽ Sport Items</option>
                          <option value="Music Instruments">🎵 Music Instruments</option>
                          <option value="Handmade Creations">🎨 Handmade Creations</option>
                          <option value="Other">📦 Other</option>
                        </select>
                        <div className="absolute left-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                        </div>
                        <div className="absolute right-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Price (LKR) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          name="Price"
                          value={formData.Price}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          min="0"
                          step="0.01"
                          className={`w-full px-4 py-3 pl-12 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 ${
                            touched.Price && errors.Price
                              ? 'border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50'
                              : 'border-gray-200 focus:border-green-500 focus:ring-green-100 bg-white'
                          }`}
                          placeholder="0.00"
                        />
                        <div className="absolute left-3 top-3.5">
                          <span className="text-gray-500 font-semibold">Rs</span>
                        </div>
                      </div>
                      {touched.Price && errors.Price && (
                        <p className="mt-2 text-sm text-red-600 flex items-center">
                          <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          {errors.Price}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description Section */}
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-2xl p-6 border border-emerald-100">
                  <div className="flex items-center mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-full flex items-center justify-center mr-3">
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Product Description</h3>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Detailed Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="Description"
                      value={formData.Description}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      required
                      rows="4"
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 ${
                        touched.Description && errors.Description
                          ? 'border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50'
                          : 'border-gray-200 focus:border-emerald-500 focus:ring-emerald-100 bg-white'
                      }`}
                      placeholder="Describe your product in detail. Include condition, features, and any other relevant information..."
                    />
                    {touched.Description && errors.Description && (
                      <p className="mt-2 text-sm text-red-600 flex items-center">
                        <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.Description}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-gray-500">
                      {formData.Description.length}/500 characters (minimum 10)
                    </p>
                  </div>
                </div>

                {/* Image Upload Section */}
                <div className="bg-gradient-to-br from-teal-50 to-green-50 rounded-2xl p-6 border border-teal-100">
                  <div className="flex items-center mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-green-600 rounded-full flex items-center justify-center mr-3">
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Product Images</h3>
                  </div>

                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-green-400 transition-colors duration-200 bg-white">
                      <div className="flex flex-col items-center">
                        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <div className="text-center">
                          <p className="text-lg font-medium text-gray-900 mb-1">Upload Product Image</p>
                          <p className="text-sm text-gray-500 mb-4">PNG, JPG up to 5MB</p>
                          <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200">
                            <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                            </svg>
                            Choose File
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              onChange={handleImageUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {touched.image && errors.image && (
                      <p className="text-sm text-red-600 flex items-center">
                        <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        {errors.image}
                      </p>
                    )}

                    {imagePreview && (
                      <div className="bg-white rounded-xl p-4 border border-gray-200">
                        <p className="text-sm font-medium text-gray-700 mb-3">Image Preview</p>
                        <img
                          src={imagePreview}
                          alt="Product preview"
                          className="w-full h-48 object-cover rounded-lg shadow-sm"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact & Quantity Section */}
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
                  <div className="flex items-center mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mr-3">
                      <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-bold text-gray-800">Contact & Availability</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Quantity <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          name="Quantity"
                          value={formData.Quantity}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          min="0"
                          className={`w-full px-4 py-3 pl-12 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 ${
                            touched.Quantity && errors.Quantity
                              ? 'border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50'
                              : 'border-gray-200 focus:border-green-500 focus:ring-green-100 bg-white'
                          }`}
                          placeholder="Available quantity"
                        />
                        <div className="absolute left-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                          </svg>
                        </div>
                      </div>
                      {touched.Quantity && errors.Quantity && (
                        <p className="mt-2 text-sm text-red-600 flex items-center">
                          <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          {errors.Quantity}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Contact Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="tel"
                          name="Contact"
                          value={formData.Contact}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          required
                          className={`w-full px-4 py-3 pl-12 border-2 rounded-xl focus:outline-none focus:ring-4 transition-all duration-200 ${
                            touched.Contact && errors.Contact
                              ? 'border-red-300 focus:border-red-500 focus:ring-red-100 bg-red-50'
                              : 'border-gray-200 focus:border-green-500 focus:ring-green-100 bg-white'
                          }`}
                          placeholder="07XXXXXXXX"
                        />
                        <div className="absolute left-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                        </div>
                      </div>
                      {touched.Contact && errors.Contact && (
                        <p className="mt-2 text-sm text-red-600 flex items-center">
                          <svg className="h-4 w-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                          </svg>
                          {errors.Contact}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Status <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <select
                          name="status"
                          value={formData.status}
                          onChange={handleChange}
                          className="w-full px-4 py-3 pl-12 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 bg-white transition-all duration-200 appearance-none"
                        >
                          <option value="Available">Available</option>
                          <option value="Sold">Sold</option>
                          <option value="Reserved">Reserved</option>
                        </select>
                        <div className="absolute left-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div className="absolute right-3 top-3.5">
                          <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all duration-200 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center"
                  >
                    {isSubmitting ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {editingProduct ? 'Updating...' : 'Creating...'}
                      </>
                    ) : (
                      <>
                        <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                        </svg>
                        {editingProduct ? 'Update Product' : 'Create Product'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ProductFormModal;
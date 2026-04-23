import { useEffect, useMemo, useState } from "react";
import { useUserStore } from "../store/userStore";
import { useBuyRequestStore } from "../store/buyRequestStore";
import { normalizeProductStatus, getProductStatusLabel } from "../utils/productStatus";

const BuyNow = ({ onNavigate, product }) => {
  const { user, userId } = useUserStore();
  const createBuyRequest = useBuyRequestStore((s) => s.createBuyRequest);

  const normalizedStatus = useMemo(() => normalizeProductStatus(product), [product]);

  const [form, setForm] = useState({
    name: user?.name || "",
    studentId: "",
    department: "",
    dayType: "Weekday",
    requestedQuantity: 1,
    reason: "",
    contactNumber: "",
    preferredPickupTime: "",
    preferredPickupLocation: "",
    paymentMethod: "Cash",
  });

  const [touched, setTouched] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!product?._id) {
      setError("No product selected. Please pick a product and click Buy Now.");
    }
  }, [product]);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.studentId.trim()) errs.studentId = "Student ID is required";
    if (!form.department.trim()) errs.department = "Department is required";
    if (!String(form.contactNumber).trim()) errs.contactNumber = "Contact number is required";
    if (!/^\d{7,15}$/.test(String(form.contactNumber).trim())) errs.contactNumber = "Enter 7-15 digits";
    if (!form.reason.trim() || form.reason.trim().length < 10) errs.reason = "Please describe what you want (min 10 characters)";
    if (!form.requestedQuantity || Number(form.requestedQuantity) < 1) errs.requestedQuantity = "Quantity must be at least 1";
    if (product?.Quantity != null && Number(form.requestedQuantity) > Number(product.Quantity)) {
      errs.requestedQuantity = "Requested quantity is more than available stock";
    }
    return errs;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const errs = validate();
    setTouched({
      name: true,
      studentId: true,
      department: true,
      dayType: true,
      requestedQuantity: true,
      reason: true,
      contactNumber: true,
      preferredPickupTime: true,
      preferredPickupLocation: true,
      paymentMethod: true,
    });

    if (Object.keys(errs).length) {
      setError(Object.values(errs)[0]);
      return;
    }

    const payload = {
      productId: product._id,
      buyerUserId: user?.id || userId || undefined,
      buyerName: form.name.trim(),
      studentId: form.studentId.trim(),
      department: form.department.trim(),
      dayType: form.dayType,
      contactNumber: String(form.contactNumber).trim(),
      requestedQuantity: Number(form.requestedQuantity),
      reason: form.reason.trim(),
      preferredPickupTime: form.preferredPickupTime || "",
      preferredPickupLocation: form.preferredPickupLocation.trim(),
      paymentMethod: form.paymentMethod,
    };

    setIsSubmitting(true);
    try {
      await createBuyRequest(payload);
      setSuccess("Request submitted. The seller has been notified.");
      setTimeout(() => onNavigate?.("products"), 900);
    } catch (err) {
      setError(err.message || "Failed to submit request");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-green-50">

      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Buy Request Form</h1>
            <p className="text-gray-600">Fill this to send your request to the seller.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.("products")}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-semibold"
          >
            Back
          </button>
        </div>

        {/* Product summary */}
        {product?._id && (
          <div className="bg-white rounded-xl shadow-lg p-8 mb-6">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-sm text-gray-500 mb-1">Product</p>
                <h2 className="text-2xl font-bold text-gray-800">{product.ProductName}</h2>
                <p className="text-gray-600">{product.ProductType}</p>
                <div className="mt-3 flex flex-wrap gap-2 items-center">
                  <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 font-semibold">
                    Rs. {product.Price}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-semibold">
                    {getProductStatusLabel(normalizedStatus)}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 font-semibold">
                    Stock: {product.Quantity ?? "-"}
                  </span>
                </div>
              </div>
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.ProductName}
                  className="w-32 h-32 object-cover rounded-xl border-4 border-green-100 shadow-sm"
                />
              ) : null}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-lg p-6">
          {(error || success) && (
            <div
              className={`mb-4 p-3 rounded-lg text-sm font-semibold ${
                success ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"
              }`}
            >
              {success || error}
            </div>
          )}

          <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
              <input
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Your name"
              />
              {touched.name && !form.name.trim() && <p className="text-sm text-red-600 mt-1">Name is required</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Student ID *</label>
              <input
                value={form.studentId}
                onChange={(e) => setField("studentId", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, studentId: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Ex: IT2021XXX"
              />
              {touched.studentId && !form.studentId.trim() && <p className="text-sm text-red-600 mt-1">Student ID is required</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Department *</label>
              <input
                value={form.department}
                onChange={(e) => setField("department", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, department: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Ex: Computing / Business / Engineering"
              />
              {touched.department && !form.department.trim() && <p className="text-sm text-red-600 mt-1">Department is required</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Weekday / Weekend</label>
              <select
                value={form.dayType}
                onChange={(e) => setField("dayType", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
              >
                <option value="Weekday">Weekday</option>
                <option value="Weekend">Weekend</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Requested Quantity *</label>
              <input
                type="number"
                min="1"
                value={form.requestedQuantity}
                onChange={(e) => setField("requestedQuantity", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, requestedQuantity: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Contact Number *</label>
              <input
                value={form.contactNumber}
                onChange={(e) => setField("contactNumber", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, contactNumber: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Digits only"
              />
              {touched.contactNumber && !/^\d{7,15}$/.test(String(form.contactNumber).trim()) && (
                <p className="text-sm text-red-600 mt-1">Enter a valid contact number (7-15 digits)</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Describe what you want to take *</label>
              <textarea
                rows="4"
                value={form.reason}
                onChange={(e) => setField("reason", e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, reason: true }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Ex: I want to buy this item and can pickup today. Please confirm availability."
              />
              {touched.reason && form.reason.trim().length < 10 && (
                <p className="text-sm text-red-600 mt-1">Please enter at least 10 characters</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Preferred Pickup Time (optional)</label>
              <input
                type="datetime-local"
                value={form.preferredPickupTime}
                onChange={(e) => setField("preferredPickupTime", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Preferred Pickup Location (optional)</label>
              <input
                value={form.preferredPickupLocation}
                onChange={(e) => setField("preferredPickupLocation", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                placeholder="Ex: Main gate / Library"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1">Payment Method (recommended)</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setField("paymentMethod", e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate?.("products")}
                className="px-5 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!product?._id || isSubmitting}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold disabled:opacity-50"
              >
                {isSubmitting ? "Submitting…" : "Submit Request"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BuyNow;


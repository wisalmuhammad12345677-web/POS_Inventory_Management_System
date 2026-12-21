
import { useEffect, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Receipt,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import api from "../services/api";
import ReceiptPreview from "../components/ReceiptPreview";

function POS() {
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [taxRate, setTaxRate] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [search, setSearch] = useState("");
  const [customer, setCustomer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [discount, setDiscount] = useState(0);
  const [amountTendered, setAmountTendered] = useState("");

  const loadCheckoutData = async () => {
    try {
      const [productResult, customerResult, settingsResult] = await Promise.all([
        api.get("/products/index.php"),
        api.get("/customers/index.php"),
        api.get("/settings/index.php"),
      ]);
      if (!productResult.data.success || !customerResult.data.success || !settingsResult.data.success) throw new Error("Could not load checkout data.");
      setProducts((productResult.data.products || []).map((product) => ({ ...product, id: Number(product.id), price: Number(product.price), stock: Number(product.stock), category: product.category_name || "Uncategorized" })));
      setCustomers(customerResult.data.customers || []);
      setTaxRate(Number(settingsResult.data.data?.tax_rate || 0));
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not load checkout data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCheckoutData(); }, []);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
      if (existing.quantity >= product.stock) {
        toast.error("Not enough stock available");
        return;
      }

      setCart((prev) =>
        prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      setCart((prev) => [...prev, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id, change) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;

          const product = products.find((p) => p.id === id);
          const newQuantity = item.quantity + change;

          if (newQuantity > product.stock) {
            toast.error("Not enough stock available");
            return item;
          }

          return { ...item, quantity: newQuantity };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const validDiscount = Math.min(
    100,
    Math.max(0, Number(discount) || 0)
  );
  const discountAmount = Math.round((subtotal * validDiscount) / 100 * 100) / 100;
  const tax = Math.round((subtotal - discountAmount) * (taxRate / 100) * 100) / 100;
  const total = Math.round((subtotal - discountAmount + tax) * 100) / 100;

  const completeSale = async () => {
    if (cart.length === 0) {
      toast.error("Please add products to the cart");
      return;
    }
    const paid = paymentMethod === "Cash" && amountTendered !== "" ? Number(amountTendered) : total;
    if (!Number.isFinite(paid) || paid < total) {
      toast.error("Amount paid must be at least the sale total.");
      return;
    }

    try {
      setSaving(true);
      const response = await api.post("/sales/index.php", {
        customer_id: customer || null,
        payment_method: paymentMethod,
        discount: discountAmount,
        tax,
        amount_paid: paid,
        status: "Completed",
        items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })),
      });
      if (!response.data.success) throw new Error(response.data.message || "Sale could not be completed.");
      toast.success(`Sale #${response.data.data.sale_id} completed.`);
      setCart([]);
      setCustomer("");
      setDiscount(0);
      setAmountTendered("");
      await loadCheckoutData();
      try {
        const receiptResponse = await api.get("/sales/receipt.php", { params: { id: response.data.data.sale_id } });
        if (!receiptResponse.data.success) throw new Error(receiptResponse.data.message || "Receipt could not be loaded.");
        setReceipt(receiptResponse.data.receipt);
      } catch (receiptError) {
        toast.error(receiptError.response?.data?.message || "Sale saved, but receipt could not be loaded.");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Sale could not be completed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />

      <div>
        <h1 className="text-2xl font-bold text-slate-800">POS Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Select products and create a customer bill.
        </p>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        {/* Product Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-slate-800">
            Select Products
          </h2>

          <div className="relative mb-5">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-400 hover:shadow-sm"
              >
                <div className="mb-3 flex h-24 items-center justify-center rounded-lg bg-blue-50">
                  <ShoppingCart size={35} className="text-blue-500" />
                </div>

                <h3 className="font-semibold text-slate-800">
                  {product.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {product.category}
                </p>
                <p className="mt-2 font-bold text-blue-600">
                  Rs. {product.price.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Stock: {product.stock}
                </p>

                <button
                  onClick={() => addToCart(product)}
                  disabled={product.stock === 0}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <Plus size={16} /> Add to Cart
                </button>
              </div>
            ))}

            {filteredProducts.length === 0 && (
              <p className="col-span-full py-8 text-center text-slate-500">
                No products found.
              </p>
            )}
          </div>
        </div>

        {/* Cart Section */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              Current Order
            </h2>
            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
              {cart.reduce((sum, item) => sum + item.quantity, 0)} Items
            </span>
          </div>

          <label className="mb-2 block text-sm font-medium text-slate-700">
            Customer Name (Optional)
          </label>
          <select
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            className="mb-5 w-full rounded-lg border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500"
          >
            <option value="">Walk-in Customer</option>
            {customers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>

          <div className="max-h-72 space-y-4 overflow-y-auto">
            {cart.map((item) => (
              <div
                key={item.id}
                className="border-b border-slate-100 pb-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-slate-800">
                      {item.name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Rs. {item.price.toLocaleString()} each
                    </p>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.id, -1)}
                      className="rounded-md border p-1 hover:bg-slate-50"
                    >
                      <Minus size={15} />
                    </button>

                    <span className="font-semibold">{item.quantity}</span>

                    <button
                      onClick={() => updateQuantity(item.id, 1)}
                      className="rounded-md border p-1 hover:bg-slate-50"
                    >
                      <Plus size={15} />
                    </button>
                  </div>

                  <p className="font-semibold text-slate-800">
                    Rs. {(item.price * item.quantity).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}

            {cart.length === 0 && (
              <div className="py-10 text-center text-slate-400">
                <ShoppingCart size={35} className="mx-auto mb-2" />
                <p>Your cart is empty</p>
                <p className="text-xs">Add products to start an order.</p>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Subtotal</span>
              <span>Rs. {subtotal.toLocaleString()}</span>
            </div>

            <div>
              <label className="mb-1 block text-sm text-slate-500">
                Discount (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>

            {paymentMethod === "Cash" && (
              <div>
                <label className="mb-1 block text-sm text-slate-500">Amount Paid</label>
                <input
                  type="number"
                  min={total}
                  step="0.01"
                  value={amountTendered}
                  onChange={(e) => setAmountTendered(e.target.value)}
                  placeholder={total.toFixed(2)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-blue-500"
                />
                <p className="mt-1 text-xs text-slate-500">Leave blank to record exact payment. Change: Rs. {Math.max(0, Number(amountTendered || total) - total).toFixed(2)}</p>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Discount Amount</span>
              <span>Rs. {discountAmount.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Tax ({taxRate}%)</span>
              <span>Rs. {tax.toLocaleString()}</span>
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <span className="font-bold text-slate-800">Total</span>
              <span className="text-xl font-bold text-blue-600">
                Rs. {total.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Payment Method
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setPaymentMethod("Cash")}
                className={`flex items-center justify-center gap-2 rounded-lg border p-2 text-sm ${
                  paymentMethod === "Cash"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <Banknote size={17} /> Cash
              </button>

              <button
                onClick={() => setPaymentMethod("Card")}
                className={`flex items-center justify-center gap-2 rounded-lg border p-2 text-sm ${
                  paymentMethod === "Card"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                <CreditCard size={17} /> Card
              </button>
            </div>
          </div>

          <button
            onClick={completeSale}
            disabled={saving || loading || cart.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Receipt size={18} /> {saving ? "Processing..." : "Complete Sale"}
          </button>
        </div>
      </div>
      <ReceiptPreview receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

export default POS;

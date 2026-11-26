import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useCart, FREE_SHIPPING_THRESHOLD } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { useAuth } from '../context/AuthContext';
import { GoldenDivider } from '../components/ui/GoldenDivider';
import { openBoldCheckout, isBoldConfigured, generateBoldCheckoutUrl, redirectToBold } from '../lib/bold';
import {
  ShoppingBag, Trash2, Plus, Minus, ArrowRight, Truck, CheckCircle2,
  Building, CreditCard, Banknote, ShieldCheck, ArrowLeft, Zap, ExternalLink,
  AlertTriangle, RefreshCw
} from 'lucide-react';

export const Cart: React.FC = () => {
  const {
    items,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
    shippingCost,
    total,
    isFreeShipping,
    amountNeededForFreeShipping,
    freeShippingProgress
  } = useCart();

  const { createOrder, validateCoupon, updateOrderPaymentStatus, orders } = useProducts();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOpeningBold, setIsOpeningBold] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<any>(null);
  const [boldPaymentFeedback, setBoldPaymentFeedback] = useState<'approved' | 'rejected' | null>(null);
  const [boldPaymentUrl, setBoldPaymentUrl] = useState<string>('');

  // Pre-generate direct Bold payment URL whenever an order is created or active
  useEffect(() => {
    if (createdOrder && (createdOrder.payment_method === 'bold' || createdOrder.payment_gateway === 'bold')) {
      generateBoldCheckoutUrl({
        orderId: createdOrder.order_ref || createdOrder.id,
        amount: createdOrder.total_amount,
        description: `Montezzi · Pedido ${createdOrder.order_ref || createdOrder.id}`
      }).then(url => {
        setBoldPaymentUrl(url);
      }).catch(err => {
        console.error('Error generating direct Bold URL:', err);
      });
    }
  }, [createdOrder]);

  // Coupon State
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null);

  // Checkout form state (conforme a ARQUITECTURA_BASE_DE_DATOS_ECOMMERCE_SUPABASE.md)
  const [formData, setFormData] = useState({
    customer_name: user?.full_name || '',
    customer_email: user?.email || '',
    customer_phone: '',
    customer_document_type: 'NIT' as 'NIT' | 'CC' | 'CE',
    customer_document_id: '',
    customer_tag: 'Arquitecto' as 'Arquitecto' | 'Mayorista' | 'VIP' | 'General',
    shipping_address: '',
    city: 'Medellín',
    department: 'Antioquia',
    carrier: 'Servientrega',
    notes: '',
    payment_method: 'bold' as 'bold' | 'transferencia' | 'tarjeta' | 'efectivo_showroom'
  });

  // Handle Bold payment redirection returns
  useEffect(() => {
    const boldOrderId = searchParams.get('bold-order-id');
    const boldStatus = searchParams.get('bold-tx-status');

    if (boldOrderId) {
      const found = orders.find(o => o.order_ref === boldOrderId || o.id === boldOrderId);
      if (found) {
        if (boldStatus === 'approved') {
          updateOrderPaymentStatus(found.id, 'acreditado', 'bold');
          setCreatedOrder({
            ...found,
            payment_status: 'acreditado',
            payment_gateway: 'bold',
            status: 'aprobado'
          });
          setBoldPaymentFeedback('approved');
        } else if (boldStatus === 'rejected') {
          updateOrderPaymentStatus(found.id, 'rechazado', 'bold');
          setCreatedOrder({
            ...found,
            payment_status: 'rechazado',
            payment_gateway: 'bold'
          });
          setBoldPaymentFeedback('rejected');
        } else {
          setCreatedOrder(found);
        }
        setStep('success');
      }
    }
  }, [searchParams, orders, updateOrderPaymentStatus]);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    setCouponSuccess(null);
    if (!couponCode.trim()) return;

    const res = validateCoupon(couponCode, subtotal);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setCouponDiscount(res.discount);
      setCouponSuccess(`Cupón ${res.coupon.code} aplicado: -$${res.discount.toLocaleString('es-CO')} COP`);
    } else {
      setAppliedCoupon(null);
      setCouponDiscount(0);
      setCouponError(res.error || 'Cupón no válido');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
    setCouponCode('');
    setCouponSuccess(null);
    setCouponError(null);
  };

  const finalTotal = Math.max(0, subtotal - couponDiscount) + shippingCost;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLaunchBold = async (targetOrder?: any) => {
    const ord = targetOrder || createdOrder;
    if (!ord) return;
    setIsOpeningBold(true);
    try {
      await redirectToBold({
        orderId: ord.order_ref || ord.id,
        amount: ord.total_amount,
        description: `Montezzi · Pedido ${ord.order_ref || ord.id}`,
        redirectionUrl: `${window.location.origin}/carrito?bold-order-id=${encodeURIComponent(ord.order_ref || ord.id)}`
      });
    } catch (err: any) {
      console.error('Error redirecting to Bold checkout:', err);
      alert('Error al redirigir a Bold: ' + (err?.message || 'Intenta de nuevo'));
    } finally {
      setIsOpeningBold(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setIsSubmitting(true);
    try {
      const orderRef = `DT-${Math.floor(100000 + Math.random() * 900000)}`;
      const isBold = formData.payment_method === 'bold' || formData.payment_method === 'tarjeta';
      const order = await createOrder({
        order_ref: orderRef,
        user_id: user?.user_id,
        customer_name: formData.customer_name,
        customer_email: formData.customer_email,
        customer_phone: formData.customer_phone,
        customer_tag: formData.customer_tag,
        customer_document_type: formData.customer_document_type,
        customer_document_id: formData.customer_document_id || undefined,
        shipping_address: formData.shipping_address,
        city: formData.city,
        department: formData.department,
        carrier: formData.carrier,
        notes: formData.notes,
        subtotal_amount: subtotal,
        discount: couponDiscount,
        shipping_cost: shippingCost,
        total_amount: finalTotal,
        deposit_amount: finalTotal,
        pending_balance: 0,
        status: 'pendiente',
        items_count: items.reduce((s, i) => s + i.quantity, 0),
        items: [...items],
        payment_method: formData.payment_method,
        payment_gateway: isBold ? 'bold' : 'manual_transfer',
        payment_status: 'pendiente_verificacion'
      });

      setCreatedOrder(order);
      clearCart();
      setStep('success');

      // If user selected Bold, redirect to Bold checkout URL immediately
      if (isBold) {
        try {
          const directUrl = await generateBoldCheckoutUrl({
            orderId: order.order_ref || order.id,
            amount: finalTotal,
            description: `Montezzi · Pedido ${order.order_ref || order.id}`
          });
          setBoldPaymentUrl(directUrl);
          window.location.href = directUrl;
          return;
        } catch (bErr) {
          console.warn('Bold automatic launch notice:', bErr);
        }
      }
    } catch (err) {
      console.error('Error creating order:', err);
      alert('Hubo un error al procesar el pedido. Por favor intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'success' && createdOrder) {
    const isBoldOrder = createdOrder.payment_method === 'bold' || createdOrder.payment_gateway === 'bold';
    const isAccredited = createdOrder.payment_status === 'acreditado';

    return (
      <div className="py-20 max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-8 bg-white">
        <div className={`w-20 h-20 rounded-full border flex items-center justify-center mx-auto shadow-md ${
          isAccredited
            ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
            : 'bg-white border-black/20 text-black'
        }`}>
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-3">
          <span className="text-xs font-mono tracking-widest text-black/60 uppercase font-bold">
            Orden Confirmada: {createdOrder.order_ref || createdOrder.id}
          </span>
          <h1 className="font-sans text-2xl sm:text-3xl lg:text-4xl text-obsidian uppercase font-bold tracking-wider">
            {isAccredited ? '¡Pago Recibido y Orden Confirmada!' : 'Gracias por elegir Montezzi'}
          </h1>
          <p className="text-sm text-obsidian/70 font-sans max-w-lg mx-auto">
            {isAccredited
              ? 'Hemos confirmado la acreditación de tu pago a través de Bold. Tu pedido pasa a alistamiento y despacho con factura electrónica.'
              : 'Hemos registrado tu pedido exitosamente. Por favor verifica las instrucciones de pago a continuación.'}
          </p>
        </div>

        {/* Dynamic Payment Feedback Alerts */}
        {boldPaymentFeedback === 'approved' && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-sans max-w-md mx-auto flex items-start gap-3 text-left">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">¡Transacción Aprobada por Bold!</strong>
              <span>Tu pago ha sido acreditado en línea de forma segura. Se ha emitido la confirmación a tu correo.</span>
            </div>
          </div>
        )}

        {boldPaymentFeedback === 'rejected' && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 text-xs font-sans max-w-md mx-auto flex items-start gap-3 text-left">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Transacción no completada en Bold</strong>
              <span>La entidad bancaria o pasarela declinó el intento. Puedes reintentar con el botón de pago oficial o pagar vía transferencia bancaria.</span>
            </div>
          </div>
        )}

        {/* Bold Checkout Action Box (if not yet accredited) */}
        {isBoldOrder && !isAccredited && (
          <div className="max-w-md mx-auto p-6 border-2 border-black/15 rounded-2xl bg-[#FAFAFA] space-y-4 shadow-sm text-left">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121316] text-[#C89D54] font-mono text-[11px] font-bold tracking-wider uppercase">
                <Zap className="w-3.5 h-3.5 fill-[#C89D54]" /> Pasarela Bold Oficial
              </span>
              <span className="text-[10px] text-obsidian/50 font-sans font-medium">Acreditación Inmediata</span>
            </div>

            <p className="text-xs text-obsidian/80 font-sans leading-relaxed">
              Para pagar tu orden mediante <strong>PSE</strong> (cualquier banco de Colombia), <strong>Tarjetas de Crédito / Débito</strong>, <strong>Nequi</strong> o <strong>Daviplata</strong>, haz clic en el siguiente botón:
            </p>

            <a
              href={boldPaymentUrl || '#'}
              onClick={(e) => {
                if (!boldPaymentUrl) {
                  e.preventDefault();
                  handleLaunchBold(createdOrder);
                }
              }}
              className="w-full py-4 px-6 bg-[#121316] hover:bg-black text-white font-sans font-bold text-xs uppercase tracking-[0.16em] rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-lg cursor-pointer text-center group"
            >
              {isOpeningBold ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#C89D54]" />
                  <span>Redirigiendo a Bold...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-[#C89D54] text-[#C89D54] shrink-0 group-hover:scale-110 transition-transform" />
                  <span>Pagar ${createdOrder.total_amount.toLocaleString('es-CO')} COP con Bold</span>
                  <ExternalLink className="w-3.5 h-3.5 text-white/70 ml-1 shrink-0" />
                </>
              )}
            </a>

            <div className="flex items-center justify-between text-[10px] text-obsidian/50 pt-2 border-t border-black/[0.06] font-sans">
              <span>Pagos protegidos por Bold.co</span>
              <span>Cifrado TLS 256-bit</span>
            </div>
          </div>
        )}

        {/* Order Summary Card */}
        <div className="glass-card rounded-2xl p-6 text-left space-y-4 max-w-md mx-auto border border-[#EAE7E1]">
          <div className="flex justify-between text-xs pb-3 border-b border-black/[0.06]">
            <span className="text-obsidian/60">Destinatario:</span>
            <span className="text-obsidian font-medium">{createdOrder.customer_name}</span>
          </div>
          <div className="flex justify-between text-xs pb-3 border-b border-black/[0.06]">
            <span className="text-obsidian/60">Destino:</span>
            <span className="text-obsidian font-medium">{createdOrder.city}, {createdOrder.department}</span>
          </div>
          <div className="flex justify-between text-xs pb-3 border-b border-black/[0.06]">
            <span className="text-obsidian/60">Método de pago:</span>
            <span className="text-obsidian font-semibold capitalize">
              {createdOrder.payment_method === 'bold'
                ? 'Bold · Pagos en Línea (PSE, Tarjetas, Nequi)'
                : createdOrder.payment_method.replace('_', ' ')}
            </span>
          </div>
          <div className="flex justify-between text-xs pb-3 border-b border-black/[0.06] items-center">
            <span className="text-obsidian/60">Estado de pago:</span>
            <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
              isAccredited
                ? 'bg-emerald-100 text-emerald-800'
                : createdOrder.payment_status === 'rechazado'
                ? 'bg-rose-100 text-rose-800'
                : 'bg-amber-100 text-amber-800'
            }`}>
              {isAccredited
                ? '✓ Acreditado'
                : createdOrder.payment_status === 'rechazado'
                ? 'Rechazado'
                : 'Pendiente de Pago'}
            </span>
          </div>
          <div className="flex justify-between text-sm pt-2 font-semibold">
            <span className="text-obsidian">Total:</span>
            <span className="text-black font-mono font-bold">${createdOrder.total_amount.toLocaleString('es-CO')} COP</span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/catalogo"
            className="w-full sm:w-auto px-8 py-3.5 bg-black text-white text-xs font-bold uppercase tracking-widest hover:bg-black/85 transition-all shadow-sm"
          >
            Seguir Explorando el Catálogo
          </Link>
          <Link
            to="/admin"
            className="w-full sm:w-auto px-8 py-3.5 bg-white border border-black/20 text-obsidian text-xs uppercase tracking-widest hover:border-black transition-all"
          >
            Ver Pedido en Panel Administrativo
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0 && step === 'cart') {
    return (
      <div className="py-24 max-w-3xl mx-auto px-4 text-center space-y-6 bg-white">
        <div className="w-16 h-16 rounded-full border border-black/15 bg-white flex items-center justify-center mx-auto text-black shadow-xs">
          <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
        </div>
        <h1 className="font-sans text-2xl sm:text-3xl text-obsidian uppercase font-bold tracking-wider">Tu bolsa está vacía</h1>
        <p className="text-xs text-obsidian/60 font-sans max-w-md mx-auto">
          Explora nuestro catálogo de 112 herrajes arquitectónicos de lujo para iniciar tu pedido.
        </p>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-black text-white text-xs font-bold uppercase tracking-widest shadow-sm hover:bg-black/85 transition-all"
        >
          <span>Ir al Catálogo</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 bg-white">
      {/* Title & Navigation */}
      <div className="space-y-2 pb-6 border-b border-black/[0.08]">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-obsidian/50 font-sans">
          <Link to="/" className="hover:text-black">Inicio</Link>
          <span>/</span>
          <span className="text-black font-semibold">Bolsa de Compra & Despacho</span>
        </div>
        <h1 className="font-sans text-2xl sm:text-3xl lg:text-4xl text-obsidian uppercase font-bold tracking-wider">
          {step === 'cart' ? 'Revisión de tu Selección' : 'Datos de Envío y Facturación'}
        </h1>
      </div>

      {/* Free Shipping Alert Banner with Reinforced Glassmorphism */}
      <div className="p-5 glass-panel rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-white/80 shadow-lg">
        <div className="flex items-center gap-3">
          <Truck className="w-5 h-5 text-black shrink-0" />
          <div className="text-xs">
            {isFreeShipping ? (
              <p className="text-black font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Tu orden califica para Envío Gratuito Nacional.
              </p>
            ) : (
              <p className="text-obsidian/80 font-sans">
                Agrega <strong className="text-black font-mono font-bold">${amountNeededForFreeShipping.toLocaleString('es-CO')} COP</strong> adicionales para desbloquear <strong className="text-black font-bold">Envío Gratis</strong> en toda Colombia.
              </p>
            )}
          </div>
        </div>

        <div className="w-full sm:w-48 bg-black/[0.08] h-2 rounded-full overflow-hidden shrink-0">
          <div
            className="bg-black h-full transition-all duration-500"
            style={{ width: `${freeShippingProgress}%` }}
          />
        </div>
      </div>

      {/* Main Grid: Cart Items or Checkout Form + Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
        {/* Left Column (2 cols): Items table or Checkout Form */}
        <div className="lg:col-span-2 space-y-6">
          {step === 'cart' ? (
            <div className="glass-card rounded-xl overflow-hidden border border-white/80 shadow-lg">
              <div className="px-6 py-3.5 bg-black/[0.03] border-b border-black/[0.08] text-xs uppercase tracking-widest text-black font-bold flex justify-between">
                <span>Producto / Referencia</span>
                <span className="hidden sm:inline">Subtotal</span>
              </div>

              <div className="divide-y divide-black/[0.06]">
                {items.map(item => (
                  <div key={item.product_id} className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
                    <div className="flex items-center gap-4">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded-sm border border-black/[0.06] bg-[#FAFAFA] shrink-0"
                      />
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono tracking-widest text-black/60 uppercase font-bold">
                          {item.code}
                        </span>
                        <h3 className="font-sans text-sm uppercase font-bold text-obsidian">
                          {item.name}
                        </h3>
                        <p className="text-xs text-black font-mono font-semibold">
                          ${item.price.toLocaleString('es-CO')} COP
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto sm:gap-6 pt-2 sm:pt-0 border-t sm:border-0 border-black/[0.06]">
                      {/* Quantity buttons */}
                      <div className="flex items-center border border-black/15 rounded-sm bg-white">
                        <button
                          onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                          className="p-1.5 hover:bg-black/5 text-obsidian/70 hover:text-obsidian"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-mono text-obsidian font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                          className="p-1.5 hover:bg-black/5 text-obsidian/70 hover:text-obsidian"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono text-sm text-black font-bold">
                        ${item.subtotal.toLocaleString('es-CO')} COP
                      </span>

                      <button
                        onClick={() => removeItem(item.product_id)}
                        className="text-obsidian/40 hover:text-red-500 transition-colors p-1"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-black/[0.02] border-t border-black/[0.08] flex justify-between items-center text-xs">
                <button
                  onClick={clearCart}
                  className="text-obsidian/50 hover:text-red-500 transition-colors"
                >
                  Vaciar toda la bolsa
                </button>
                <Link to="/catalogo" className="text-black font-bold hover:underline">
                  + Continuar agregando productos
                </Link>
              </div>
            </div>
          ) : (
            /* Checkout Form with Reinforced Glassmorphism */
            <form onSubmit={handleSubmitOrder} id="checkout-form" className="glass-card p-6 sm:p-8 rounded-xl space-y-6 border border-white/80 shadow-lg">
              <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
                <h3 className="font-sans text-base uppercase font-bold text-obsidian tracking-wider">Dirección y Destino de Envío</h3>
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="text-xs text-black font-bold hover:underline flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Modificar productos
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Nombre Completo / Razón Social *</label>
                  <input
                    type="text"
                    required
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleInputChange}
                    placeholder="Ej: Arq. María Camila Gómez · Estudio Arquitectura"
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  />
                </div>

                {/* Fiscal ID & Client Classification (DIAN compliant) */}
                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Documento Fiscal (Facturación DIAN) *</label>
                  <div className="flex gap-2">
                    <select
                      name="customer_document_type"
                      value={formData.customer_document_type}
                      onChange={handleInputChange}
                      className="w-24 bg-white border border-black/15 px-2 py-2.5 text-obsidian focus:border-black focus:outline-none uppercase rounded-xs font-mono"
                    >
                      <option value="NIT">NIT</option>
                      <option value="CC">C.C.</option>
                      <option value="CE">C.E.</option>
                    </select>
                    <input
                      type="text"
                      required
                      name="customer_document_id"
                      value={formData.customer_document_id}
                      onChange={handleInputChange}
                      placeholder="901.458.921-3"
                      className="flex-1 bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Tipo de Comprador / Clasificación</label>
                  <select
                    name="customer_tag"
                    value={formData.customer_tag}
                    onChange={handleInputChange}
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  >
                    <option value="Arquitecto">Arquitecto / Diseñador de Interiores</option>
                    <option value="Mayorista">Taller / Ebanistería / Mayorista</option>
                    <option value="VIP">Cliente Corporativo / VIP</option>
                    <option value="General">Cliente Particular</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Correo Electrónico (Para Factura Legal) *</label>
                  <input
                    type="email"
                    required
                    name="customer_email"
                    value={formData.customer_email}
                    onChange={handleInputChange}
                    placeholder="facturacion@estudio.co"
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Teléfono / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    name="customer_phone"
                    value={formData.customer_phone}
                    onChange={handleInputChange}
                    placeholder="+57 300 000 0000"
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Ciudad de Entrega *</label>
                  <select
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none uppercase rounded-xs"
                  >
                    <option value="Medellín">Medellín (Entrega estimada: 1 día hábil)</option>
                    <option value="Bogotá D.C.">Bogotá D.C. (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Cali">Cali (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Barranquilla">Barranquilla (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Bucaramanga">Bucaramanga (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Pereira">Pereira (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Cartagena">Cartagena (Entrega estimada: 2-3 días hábiles)</option>
                    <option value="Otra Ciudad de Colombia">Otra Ciudad de Colombia (2-3 días hábiles)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Transportadora / Operador Logístico</label>
                  <select
                    name="carrier"
                    value={formData.carrier}
                    onChange={handleInputChange}
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  >
                    <option value="Servientrega">Servientrega Logística</option>
                    <option value="Coordinadora">Coordinadora Mercantil</option>
                    <option value="Envía">Envía Colvanes</option>
                    <option value="Propio">Transporte Especial Montezzi</option>
                    <option value="Retiro en Showroom">Retiro en Showroom Medellín (Sin costo)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Departamento *</label>
                  <input
                    type="text"
                    required
                    name="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    placeholder="Antioquia, Cundinamarca, etc."
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Dirección Completa de Despacho *</label>
                  <input
                    type="text"
                    required
                    name="shipping_address"
                    value={formData.shipping_address}
                    onChange={handleInputChange}
                    placeholder="Calle / Carrera, Número, Edificio, Apto u Oficina"
                    className="w-full bg-white border border-black/15 px-3 py-2.5 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-obsidian/70 tracking-wider uppercase font-semibold">Instrucciones Especiales de Entrega</label>
                  <textarea
                    rows={2}
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Indicaciones para el transportador o recepción en portería..."
                    className="w-full bg-white border border-black/15 px-3 py-2 text-obsidian focus:border-black focus:outline-none rounded-xs"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-3 pt-4 border-t border-black/[0.08]">
                <div className="flex items-center justify-between">
                  <h4 className="font-sans text-sm uppercase font-bold text-obsidian tracking-wider">Método de Pago Preferido</h4>
                  <span className="text-[11px] font-mono text-[#059669] font-bold bg-[#ECFDF5] px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-[#A7F3D0]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Pasarela Bold Activa
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'bold',
                      label: 'Bold · Pagos en Línea',
                      icon: Zap,
                      desc: 'PSE, Tarjetas, Nequi, Daviplata',
                      tag: 'Recomendado'
                    },
                    {
                      id: 'transferencia',
                      label: 'Transferencia Bancaria',
                      icon: Building,
                      desc: 'Bancolombia / Nequi directo'
                    },
                    {
                      id: 'efectivo_showroom',
                      label: 'Pago en Showroom',
                      icon: Banknote,
                      desc: 'Medellín (Efectivo / Datáfono)'
                    },
                  ].map(m => (
                    <label
                      key={m.id}
                      className={`p-3.5 border rounded-xl cursor-pointer transition-all flex flex-col justify-between relative ${
                        formData.payment_method === m.id
                          ? 'border-black bg-black/[0.04] shadow-sm'
                          : 'border-black/[0.08] bg-white hover:border-black/30'
                      }`}
                    >
                      {m.tag && (
                        <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded-md bg-[#121316] text-[#C89D54] font-mono text-[9px] font-bold uppercase tracking-wider">
                          {m.tag}
                        </span>
                      )}
                      <div className="flex items-center justify-between mb-2">
                        <m.icon className={`w-4 h-4 ${formData.payment_method === m.id ? 'text-black' : 'text-obsidian/60'}`} />
                        <input
                          type="radio"
                          name="payment_method"
                          value={m.id}
                          checked={formData.payment_method === m.id}
                          onChange={handleInputChange}
                          className="accent-black"
                        />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-obsidian block">{m.label}</span>
                        <span className="text-[10px] text-obsidian/60 font-sans leading-tight block mt-0.5">{m.desc}</span>
                      </div>
                    </label>
                  ))}
                </div>

                {formData.payment_method === 'bold' && (
                  <div className="p-3.5 bg-[#FAF9F7] border border-[#EAE7E1] rounded-xl text-[11px] text-[#71717A] flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-[#B68A48] shrink-0 mt-0.5 fill-[#B68A48]" />
                    <div>
                      <strong className="text-[#18181B] font-semibold block">Pagos protegidos por Bold.co</strong>
                      <span>Acepta transferencias bancarias por <strong>PSE</strong> (cualquier banco de Colombia), <strong>Tarjetas de Crédito y Débito</strong> (Visa, Mastercard, Amex, Diners) y billeteras <strong>Nequi</strong> y <strong>Daviplata</strong> con confirmación inmediata.</span>
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Right Column: Order Summary Box with Reinforced Glassmorphism */}
        <div className="glass-card p-7 rounded-xl space-y-6 border border-white/80 shadow-lg">
          <h3 className="font-sans text-base uppercase font-bold text-obsidian pb-4 border-b border-black/[0.08] tracking-wider">
            Resumen del Pedido
          </h3>

          <div className="space-y-3 text-xs font-sans">
            <div className="flex justify-between text-obsidian/70">
              <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} piezas)</span>
              <span className="font-mono text-obsidian font-semibold">${subtotal.toLocaleString('es-CO')} COP</span>
            </div>

            {/* Coupon Discount Item */}
            {couponDiscount > 0 && appliedCoupon && (
              <div className="flex justify-between text-emerald-700 bg-emerald-50 px-2.5 py-1.5 rounded-xs border border-emerald-200">
                <span className="flex items-center gap-1 font-semibold">
                  Cupón ({appliedCoupon.code})
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-red-500 hover:text-red-700 text-[10px] ml-1 underline"
                  >
                    quitar
                  </button>
                </span>
                <span className="font-mono font-bold">-${couponDiscount.toLocaleString('es-CO')} COP</span>
              </div>
            )}

            <div className="flex justify-between text-obsidian/70">
              <span>Envío ({formData.city === 'Medellín' ? 'Medellín 1 día' : 'Nacional'})</span>
              <span className="font-mono">
                {shippingCost === 0 ? (
                  <span className="text-black font-bold">GRATIS</span>
                ) : (
                  `$${shippingCost.toLocaleString('es-CO')} COP`
                )}
              </span>
            </div>

            <div className="pt-3 border-t border-black/[0.08] flex justify-between text-base font-semibold text-obsidian">
              <span className="font-sans text-xs uppercase tracking-wider font-bold">Total Liquidado</span>
              <span className="font-mono text-black font-bold text-lg">
                ${finalTotal.toLocaleString('es-CO')} COP
              </span>
            </div>
          </div>

          {/* Coupon Code Input */}
          <div className="pt-3 border-t border-black/[0.08] space-y-2">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="Código de cupón (Ej: BIENVENIDO10)"
                value={couponCode}
                onChange={e => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 bg-white border border-black/15 px-3 py-2 text-xs font-mono uppercase rounded-xs focus:border-black focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xs hover:bg-black/85 transition-all shadow-xs"
              >
                Aplicar
              </button>
            </form>
            {couponError && (
              <p className="text-[11px] text-red-600 font-sans">{couponError}</p>
            )}
            {couponSuccess && (
              <p className="text-[11px] text-emerald-700 font-sans font-medium">{couponSuccess}</p>
            )}
          </div>

          <div className="space-y-3 pt-2">
            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-4 bg-black text-white font-sans font-bold text-xs uppercase tracking-[0.2em] hover:bg-black/85 transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <span>Continuar a Datos de Envío</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={isSubmitting}
                className="w-full py-4 bg-black text-white font-sans font-bold text-xs uppercase tracking-[0.2em] hover:bg-black/85 transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Generando Orden...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Confirmar Orden de Compra</span>
                  </>
                )}
              </button>
            )}

            <p className="text-[11px] text-obsidian/50 text-center font-sans">
              Transacción protegida. Montezzi nunca solicitará contraseñas ni datos sensibles de seguridad.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

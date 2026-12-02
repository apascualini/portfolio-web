import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { api } from '../api/client';
import type { CheckoutResponse } from '../types/store';
import {
  ARGENTINA_PROVINCES,
  formatARS,
} from '../utils/formatters';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkoutSchema, type CheckoutFormValues } from '../schemas/storeSchemas';

interface ShippingOption {
  carrierName: string;
  serviceType: string;
  serviceLabel: string;
  price: number;
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal } = useCart();
  const { customer, loading: authLoading } = useCustomerAuth();

  const [serverError, setServerError] = useState<string | null>(null);
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<ShippingOption | null>(null);
  const [quotingShipping, setQuotingShipping] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    mode: 'onTouched',
    defaultValues: {
      customerFullName: '',
      customerEmail: '',
      customerPhone: '',
      dniOrCuit: '',
      taxCondition: 'Consumidor Final',
      province: 'Ciudad Autónoma de Buenos Aires',
      city: '',
      postalCode: '',
      street: '',
      streetNumber: '',
      floorApartment: '',
    },
  });

  const watchedPostalCode = watch('postalCode');
  const watchedProvince = watch('province');

  // Redirigir si no está logueado y autocompletar datos
  useEffect(() => {
    if (!authLoading && !customer) {
      navigate('/login?redirect=/checkout', { replace: true });
    } else if (customer) {
      setValue('customerEmail', customer.email);
      setValue('customerFullName', customer.fullName);
    }
  }, [customer, authLoading, navigate, setValue]);

  const watchedCity = watch('city');

  useEffect(() => {
    const digits = (watchedPostalCode || '').replace(/\D/g, '');
    if (digits.length !== 4 || !watchedCity || watchedCity.trim().length < 2 || items.length === 0) {
      setShippingOptions([]);
      setSelectedShipping(null);
      return;
    }

    const timer = setTimeout(() => {
      setQuotingShipping(true);
      api
        .post<ShippingOption[]>('/api/shipping/quote', {
          postalCode: digits,
          city: watchedCity.trim(),
          province: watchedProvince,
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        })
        .then((res) => {
          setShippingOptions(res.data);
          setSelectedShipping(res.data[0] || null);
        })
        .catch(() => {})
        .finally(() => setQuotingShipping(false));
    }, 450);

    return () => clearTimeout(timer);
  }, [watchedPostalCode, watchedCity, watchedProvince, items]);

  const shippingCost = selectedShipping?.price ?? 0;

  const onSubmit = async (data: CheckoutFormValues) => {
    setServerError(null);
    if (items.length === 0) {
      setServerError('Tu carrito está vacío.');
      return;
    }

    try {
      sessionStorage.setItem('last_checkout_email', data.customerEmail);

      const { data: res } = await api.post<CheckoutResponse>('/api/checkout', {
        ...data,
        shippingCost,
        items: items.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
        })),
      });

      window.location.href = res.checkoutUrl;
    } catch (err: any) {
      setServerError(err.message || 'No se pudo iniciar el pago con Mercado Pago.');
    }
  };

  if (authLoading || !customer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verificando cuenta...
      </div>
    );
  }

  const inputClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-rose-400 focus:ring-rose-500'
        : 'border-slate-300 focus:ring-indigo-500'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            ← Volver a la tienda
          </Link>
          <span className="text-xs font-medium text-slate-500">🔒 Pago seguro con Mercado Pago</span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            {serverError && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {serverError}
              </div>
            )}

            {/* 1. Datos de Facturación */}
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-slate-900">1. Datos de Facturación y Contacto</h2>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre y Apellido</label>
                <input
                  {...register('customerFullName')}
                  className={inputClass(!!errors.customerFullName)}
                  placeholder="Ej: Juan Pérez"
                />
                {errors.customerFullName && (
                  <p className="text-xs text-rose-600 mt-1">{errors.customerFullName.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email (verificado)</label>
                  <input
                    {...register('customerEmail')}
                    readOnly
                    className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-600 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono / WhatsApp</label>
                  <input
                    {...register('customerPhone')}
                    className={inputClass(!!errors.customerPhone)}
                    placeholder="11 5555-4444"
                  />
                  {errors.customerPhone && (
                    <p className="text-xs text-rose-600 mt-1">{errors.customerPhone.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">DNI o CUIT/CUIL</label>
                  <input
                    {...register('dniOrCuit')}
                    className={inputClass(!!errors.dniOrCuit)}
                    placeholder="Sin puntos ni guiones"
                  />
                  {errors.dniOrCuit && (
                    <p className="text-xs text-rose-600 mt-1">{errors.dniOrCuit.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Condición frente al IVA</label>
                  <select {...register('taxCondition')} className={inputClass(!!errors.taxCondition)}>
                    <option value="Consumidor Final">Consumidor Final</option>
                    <option value="Monotributista">Monotributista</option>
                    <option value="Responsable Inscripto">Responsable Inscripto</option>
                  </select>
                </div>
              </div>
            </section>

            {/* 2. Dirección de Envío */}
            <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-slate-900">2. Dirección de Envío</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Provincia</label>
                  <select {...register('province')} className={inputClass(!!errors.province)}>
                    {ARGENTINA_PROVINCES.map((prov) => (
                      <option key={prov} value={prov}>
                        {prov}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Localidad / Barrio</label>
                  <input
                    {...register('city')}
                    className={inputClass(!!errors.city)}
                    placeholder="Ej: Villa del Parque"
                  />
                  {errors.city && <p className="text-xs text-rose-600 mt-1">{errors.city.message}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Calle</label>
                  <input
                    {...register('street')}
                    className={inputClass(!!errors.street)}
                    placeholder="Nombre de la calle"
                  />
                  {errors.street && <p className="text-xs text-rose-600 mt-1">{errors.street.message}</p>}
                </div>

                 <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Altura</label>
                  <input
                    {...register('streetNumber')}
                    className={inputClass(!!errors.streetNumber)}
                    placeholder="1234"
                  />
                  {errors.streetNumber && (
                    <p className="text-xs text-rose-600 mt-1">{errors.streetNumber.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Piso / Depto</label>
                  <input
                    {...register('floorApartment')}
                    className={inputClass()}
                    placeholder="Opcional"
                  />
                </div>
              </div>

              <div className="sm:w-1/2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Código Postal</label>
                <input
                  {...register('postalCode')}
                  className={inputClass(!!errors.postalCode)}
                  placeholder="Ej: 1417"
                />
                {errors.postalCode && (
                  <p className="text-xs text-rose-600 mt-1">{errors.postalCode.message}</p>
                )}
              </div>

              {quotingShipping && (
                <p className="text-xs text-indigo-600 animate-pulse">Cotizando opciones de envío...</p>
              )}

              {!quotingShipping && shippingOptions.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold text-slate-700">Elegí el método de envío:</p>
                  {shippingOptions.map((opt, idx) => (
                    <label
                      key={idx}
                      className={`flex items-center justify-between p-3 rounded-xl border text-sm cursor-pointer transition ${
                        selectedShipping?.serviceLabel === opt.serviceLabel
                          ? 'border-indigo-600 bg-indigo-50/50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="shippingOption"
                          checked={selectedShipping?.serviceLabel === opt.serviceLabel}
                          onChange={() => setSelectedShipping(opt)}
                        />
                        <span className="text-slate-800 font-medium">{opt.serviceLabel}</span>
                      </div>
                      <span className="font-bold text-slate-900">{formatARS(opt.price)}</span>
                    </label>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Resumen Derecho */}
          <aside className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs sticky top-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Resumen de Compra</h3>

            <ul className="divide-y divide-slate-100 mb-4 max-h-64 overflow-y-auto">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="py-2.5 flex justify-between text-sm">
                  <span className="text-slate-700">
                    {quantity}x {product.name}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatARS(product.price * quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatARS(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Envío ({watchedProvince})</span>
                <span>{selectedShipping ? formatARS(shippingCost) : 'Ingresá tu CP'}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span>{formatARS(subtotal + shippingCost)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || items.length === 0 || !selectedShipping}
              className="mt-6 w-full py-3.5 px-4 bg-[#009ee3] hover:bg-[#008ed0] disabled:opacity-50 text-white font-bold rounded-xl shadow-sm transition cursor-pointer"
            >
              {isSubmitting ? 'Redirigiendo a Mercado Pago...' : 'Pagar con Mercado Pago'}
            </button>
          </aside>
        </form>
      </div>
    </div>
  );
}
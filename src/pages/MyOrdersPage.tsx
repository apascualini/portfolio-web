import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useCustomerAuth } from '../context/CustomerAuthContext';
import type { OrderDetail } from '../types/store';
import { formatARS } from '../utils/formatters';

const STATUS_LABELS: Record<string, { label: string; style: string }> = {
  Approved: { label: 'Pago aprobado', style: 'bg-emerald-100 text-emerald-800' },
  Preparing: { label: 'En preparación', style: 'bg-amber-100 text-amber-800' },
  Shipped: { label: 'Despachado', style: 'bg-sky-100 text-sky-800' },
  Delivered: { label: 'Entregado', style: 'bg-slate-200 text-slate-800' },
  Pending: { label: 'Pendiente de pago', style: 'bg-yellow-50 text-yellow-700 border border-yellow-200' },
  Rejected: { label: 'Pago rechazado', style: 'bg-rose-100 text-rose-800' },
  Cancelled: { label: 'Cancelado', style: 'bg-rose-100 text-rose-800' },
};

export function MyOrdersPage() {
  const navigate = useNavigate();
  const { customer, loading: authLoading } = useCustomerAuth();
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !customer) {
      navigate('/login?redirect=/mis-pedidos', { replace: true });
      return;
    }

    if (customer) {
      apiFetch<OrderDetail[]>('/api/orders/my-orders')
        .then(setOrders)
        .catch((err) => setError(err.message || 'No se pudieron cargar tus compras.'))
        .finally(() => setLoading(false));
    }
  }, [customer, authLoading, navigate]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Cargando tus compras...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Mis Compras</h1>
            <p className="text-sm text-slate-500 mt-0.5">{customer?.email}</p>
          </div>
          <Link
            to="/"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            ← Volver a la tienda
          </Link>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm mb-6">
            {error}
          </div>
        )}

        {!error && orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
            <p className="text-slate-500">Todavía no realizaste ninguna compra con esta cuenta.</p>
            <Link
              to="/"
              className="inline-block px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition"
            >
              Explorar productos
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const badge = STATUS_LABELS[order.status] || {
                label: order.status,
                style: 'bg-slate-100 text-slate-700',
              };

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
                >
                  {/* Cabecera del Pedido */}
                  <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-bold text-slate-900">Pedido #{order.id}</span>
                      <span className="text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString('es-AR', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${badge.style}`}>
                      {badge.label}
                    </span>
                  </div>

                  {/* Productos */}
                  <div className="p-6 space-y-4">
                    <ul className="divide-y divide-slate-100 text-sm">
                      {order.items.map((item) => (
                        <li key={item.productId} className="py-2 flex justify-between">
                          <span className="text-slate-700">
                            <strong className="text-slate-900">{item.quantity}x</strong> {item.productName}
                          </span>
                          <span className="font-medium text-slate-900">
                            {formatARS(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Pie con Dirección y Total */}
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
                      <div>
                        <span className="font-semibold text-slate-700">Envío a:</span>{' '}
                        {order.street} {order.streetNumber}
                        {order.floorApartment && ` (${order.floorApartment})`}, CP {order.postalCode},{' '}
                        {order.city}, {order.province}
                      </div>

                      <div className="text-right text-sm">
                        <span className="text-slate-500 mr-2">
                          Envío: {formatARS(order.shippingCost)} |
                        </span>
                        <span className="font-bold text-slate-900 text-base">
                          Total: {formatARS(order.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

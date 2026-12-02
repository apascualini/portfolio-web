import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '../api/client';
import { adminLoginSchema, type AdminLoginValues } from '../schemas/storeSchemas';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    mode: 'onTouched',
  });

  const onSubmit = async (data: AdminLoginValues) => {
    setServerError(null);
    try {
      await api.post('/api/auth/login', data);
      navigate('/admin');
    } catch (err: any) {
      setServerError(err.message || 'Credenciales inválidas.');
    }
  };

  const inputClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-rose-400 focus:ring-rose-500'
        : 'border-slate-300 focus:ring-indigo-500'
    }`;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
      <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="text-center mb-6">
          <span className="text-3xl">🔐</span>
          <h1 className="text-xl font-bold text-slate-900 mt-2">Acceso Administrador</h1>
          <p className="text-xs text-slate-500 mt-1">Ingresá para gestionar productos y pedidos</p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              placeholder="admin@tutienda.com"
              {...register('email')}
              className={inputClass(!!errors.email)}
            />
            {errors.email && (
              <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className={inputClass(!!errors.password)}
            />
            {errors.password && (
              <p className="text-xs text-rose-600 mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
          >
            {isSubmitting ? 'Ingresando...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-slate-500 hover:text-indigo-600">
            ← Volver a la tienda pública
          </Link>
        </div>
      </div>
    </div>
  );
}

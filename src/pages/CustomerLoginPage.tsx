import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { api } from '../api/client';
import { type CustomerUser, useCustomerAuth } from '../context/CustomerAuthContext';
import {
  sendOtpSchema,
  type SendOtpValues,
  verifyOtpSchema,
  type VerifyOtpValues,
} from '../schemas/storeSchemas';

export function CustomerLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';
  const { setCustomer } = useCustomerAuth();

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [verifiedEmail, setVerifiedEmail] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Formulario 1: Nombre y Email
  const emailForm = useForm<SendOtpValues>({
    resolver: zodResolver(sendOtpSchema),
    mode: 'onTouched',
    defaultValues: { fullName: '', email: '' },
  });

  // Formulario 2: Código OTP de 6 dígitos
  const otpForm = useForm<VerifyOtpValues>({
    resolver: zodResolver(verifyOtpSchema),
    mode: 'onChange',
    defaultValues: { code: '' },
  });

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse.credential) return;
    setServerError(null);
    setGoogleLoading(true);

    try {
      const { data } = await api.post<CustomerUser>('/api/customer-auth/google', {
        idToken: credentialResponse.credential,
      });
      setCustomer(data);
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setServerError(err.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const onSendOtp = async (data: SendOtpValues) => {
    setServerError(null);
    setInfo(null);

    try {
      await api.post('/api/customer-auth/send-otp', data);
      setVerifiedEmail(data.email);
      setStep('otp');
      setInfo(`Enviamos un código de 6 dígitos a ${data.email}. Revisá tu bandeja o spam.`);
    } catch (err: any) {
      setServerError(err.message || 'No se pudo enviar el código.');
    }
  };

  const onVerifyOtp = async (data: VerifyOtpValues) => {
    setServerError(null);

    try {
      const { data: user } = await api.post<CustomerUser>('/api/customer-auth/verify-otp', {
        email: verifiedEmail,
        code: data.code,
      });
      setCustomer(user);
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setServerError(err.message || 'Código inválido o expirado.');
    }
  };

  const inputClass = (hasError?: boolean) =>
    `w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-rose-400 focus:ring-rose-500'
        : 'border-slate-300 focus:ring-indigo-500'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Ingresá para continuar</h1>
          <p className="text-sm text-slate-500 mt-1">
            Validá tu cuenta para proteger tu compra y seguir tu envío
          </p>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {serverError}
          </div>
        )}

        {info && (
          <div className="mb-4 p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-medium">
            {info}
          </div>
        )}

        {/* Botón Oficial de Google */}
        <div className="flex justify-center">
          {googleLoading ? (
            <p className="text-xs text-slate-500 py-2">Conectando con Google...</p>
          ) : (
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setServerError('Error al conectar con Google.')}
              useOneTap={false}
              shape="pill"
              text="continue_with"
              width="320"
            />
          )}
        </div>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-slate-400 font-medium">O ingresá con tu email</span>
          </div>
        </div>

        {step === 'email' ? (
          <form onSubmit={emailForm.handleSubmit(onSendOtp)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre y Apellido
              </label>
              <input
                placeholder="Ej: María Gómez"
                {...emailForm.register('fullName')}
                className={inputClass(!!emailForm.formState.errors.fullName)}
              />
              {emailForm.formState.errors.fullName && (
                <p className="text-xs text-rose-600 mt-1">
                  {emailForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Correo electrónico
              </label>
              <input
                type="email"
                placeholder="tu@email.com"
                {...emailForm.register('email')}
                className={inputClass(!!emailForm.formState.errors.email)}
              />
              {emailForm.formState.errors.email && (
                <p className="text-xs text-rose-600 mt-1">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={emailForm.formState.isSubmitting}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
            >
              {emailForm.formState.isSubmitting ? 'Enviando código...' : 'Enviar código de verificación'}
            </button>
          </form>
        ) : (
          <form onSubmit={otpForm.handleSubmit(onVerifyOtp)} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Código de 6 dígitos enviado a {verifiedEmail}
              </label>
              <input
                maxLength={6}
                inputMode="numeric"
                placeholder="000000"
                {...otpForm.register('code', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '');
                  },
                })}
                className={`${inputClass(!!otpForm.formState.errors.code)} text-center text-xl tracking-[0.5em] font-bold`}
              />
              {otpForm.formState.errors.code && (
                <p className="text-xs text-rose-600 mt-1">
                  {otpForm.formState.errors.code.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={otpForm.formState.isSubmitting || !otpForm.formState.isValid}
              className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
            >
              {otpForm.formState.isSubmitting ? 'Verificando...' : 'Verificar e ingresar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('email');
                otpForm.reset();
                setInfo(null);
                setServerError(null);
              }}
              className="w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              ← Cambiar email o reenviar código
            </button>
          </form>
        )}

        <div className="mt-6 text-center border-t border-slate-100 pt-4">
          <Link to="/" className="text-xs text-slate-500 hover:text-indigo-600">
            ← Volver al catálogo
          </Link>
        </div>
      </div>
    </div>
  );
}

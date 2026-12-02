import { z } from 'zod';

export const checkoutSchema = z.object({
  customerFullName: z
    .string()
    .trim()
    .min(3, 'Ingresá tu nombre y apellido completo'),
  customerEmail: z
    .string()
    .trim()
    .email('Ingresá un correo electrónico válido'),
  customerPhone: z
    .string()
    .trim()
    .min(8, 'Ingresá un teléfono o WhatsApp válido'),
  dniOrCuit: z
    .string()
    .trim()
    .refine((val) => {
      const clean = val.replace(/[-\s.]/g, '');
      return /^\d{7,8}$/.test(clean) || /^\d{11}$/.test(clean);
    }, 'Ingresá un DNI (7-8 dígitos) o CUIT/CUIL (11 dígitos) válido'),
  taxCondition: z.enum(['Consumidor Final', 'Monotributista', 'Responsable Inscripto']),
  province: z.string().min(1, 'Seleccioná una provincia'),
  city: z.string().trim().min(2, 'Ingresá tu localidad o barrio'),
  postalCode: z
    .string()
    .trim()
    .refine((val) => {
      const clean = val.toUpperCase();
      return /^\d{4}$/.test(clean) || /^[A-Z]\d{4}[A-Z]{3}$/.test(clean);
    }, 'Ingresá un Código Postal válido (ej: 1417 o C1417ABC)'),
  street: z.string().trim().min(2, 'Ingresá el nombre de la calle'),
  streetNumber: z.string().trim().min(1, 'Ingresá la altura'),
  floorApartment: z.string().trim().optional(),
});

export type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Ingresá un email válido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

export type AdminLoginValues = z.infer<typeof adminLoginSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es obligatorio'),
  categoryId: z.number().min(1, 'Seleccioná una categoría'),
  price: z.number().positive('El precio debe ser mayor a 0'),
  stock: z.number().int().min(0, 'El stock no puede ser negativo'),
  description: z.string().trim().optional(),
  imageUrl: z.string().optional(),
  isActive: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'El nombre de la categoría es obligatorio'),
  slug: z
    .string()
    .trim()
    .min(2, 'El slug es obligatorio')
    .regex(/^[a-z0-9-]+$/, 'Solo minúsculas, números y guiones (ej: zapatillas-urbanas)'),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const sendOtpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Ingresá tu nombre y apellido'),
  email: z
    .string()
    .trim()
    .email('Ingresá un correo electrónico válido'),
});

export type SendOtpValues = z.infer<typeof sendOtpSchema>;

export const verifyOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'El código debe tener exactamente 6 números'),
});

export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>;
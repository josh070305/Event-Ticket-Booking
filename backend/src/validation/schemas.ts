import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Valid email is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .email('Valid email is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(1, 'Password is required'),
});

const dateTimeSchema = z
  .string({ required_error: 'Date and time is required' })
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Valid dateTime is required');

export const createEventSchema = z.object({
  code: z.string({ required_error: 'Code is required' }).trim().min(1, 'Code is required'),
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required'),
  venue: z.string({ required_error: 'Venue is required' }).trim().min(1, 'Venue is required'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(1, 'Category is required'),
  dateTime: dateTimeSchema,
  price: z
    .number({
      required_error: 'Price is required',
      invalid_type_error: 'Price must be a number',
    })
    .finite('Price must be a finite number')
    .nonnegative('Price must be 0 or greater'),
  seatsAvailable: z
    .number({
      required_error: 'Seats available is required',
      invalid_type_error: 'Seats available must be a number',
    })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available must be 0 or greater'),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

const emptyToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalQueryString = z.preprocess(emptyToUndefined, z.string().trim().optional());

const optionalQueryDate = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Valid date filter is required')
    .optional()
);

const optionalQueryPrice = z.preprocess(
  (value) => (value === undefined || (typeof value === 'string' && value.trim() === '') ? undefined : Number(value)),
  z
    .number({ invalid_type_error: 'Price filter must be a valid number' })
    .finite('Price filter must be a finite number')
    .nonnegative('Price filter must be 0 or greater')
    .optional()
);

export const searchEventsSchema = z.object({
  name: optionalQueryString,
  venue: optionalQueryString,
  category: optionalQueryString,
  from: optionalQueryDate,
  to: optionalQueryDate,
  minPrice: optionalQueryPrice,
  maxPrice: optionalQueryPrice,
});

export const bookEventSchema = z.object({
  tickets: z
    .number({
      required_error: 'Tickets is required',
      invalid_type_error: 'Tickets must be a whole number',
    })
    .int('Tickets must be a whole number')
    .min(1, 'Tickets must be at least 1'),
});

export const addSeatsSchema = z.object({
  seats: z
    .number({
      required_error: 'Seats is required',
      invalid_type_error: 'Seats must be a whole number',
    })
    .int('Seats must be a whole number')
    .min(1, 'Seats must be at least 1'),
});

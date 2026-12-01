import { useQuery } from '@tanstack/react-query';
import { api, type BookQuery } from '../lib/api';

export const useHome = () => useQuery({ queryKey: ['home'], queryFn: api.home, staleTime: 60_000 });
export const useBooks = (q: BookQuery) => useQuery({ queryKey: ['books', q], queryFn: () => api.books(q), placeholderData: (p) => p });
export const useBook = (slug?: string) => useQuery({ queryKey: ['book', slug], queryFn: () => api.book(slug!), enabled: !!slug });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: api.categories, staleTime: 300_000 });
export const useAuthors = () => useQuery({ queryKey: ['authors'], queryFn: api.authors, staleTime: 300_000 });
export const useShippingConfig = () => useQuery({ queryKey: ['shipping'], queryFn: api.publicSettings, staleTime: 300_000, select: (d) => d.shipping });

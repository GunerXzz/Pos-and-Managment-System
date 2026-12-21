import { useApi } from './useApi'

export type QuoteStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'CONVERTED' | 'CANCELLED'

export interface QuoteItemRecord {
  id?: number
  product_id: number | null
  product_code: string
  name: string
  unit: string
  quantity: number
  price: number
  discount: number
  discountType: 'percent' | 'fixed'
  net_line_total: number
}

export interface QuoteRecord {
  id: number
  reference_no: string
  status: QuoteStatus
  customer_name: string
  customer_phone: string
  customer_address: string
  valid_until: string | null
  notes: string
  exchange_rate: number
  subtotal: number
  itemDiscounts: number
  globalDiscount: number
  globalDiscountType: 'percent' | 'fixed'
  total: number
  totalKHR: number
  created_by_id: number | null
  created_by: string
  converted_sale_id: number | null
  createdAt: string
  updatedAt: string
  items: QuoteItemRecord[]
}

export const useQuotes = () => {
  const api = useApi()
  const quotes = useState<QuoteRecord[]>('pos_quotes_list', () => [])
  const pendingPosQuote = useState<QuoteRecord | null>('pos_pending_quote_handoff', () => null)

  const fetchQuotes = async () => {
    const list = await api.get<QuoteRecord[]>('/quotes')
    quotes.value = list
    return list
  }

  const fetchQuote = async (id: number | string) => {
    return await api.get<QuoteRecord>(`/quotes/${id}`)
  }

  const createQuote = async (payload: {
    items: Array<{
      product_id?: number
      product_code?: string
      name?: string
      unit?: string
      quantity: number
      price?: number
      discount?: number
      discountType?: 'percent' | 'fixed'
    }>
    customer_name?: string
    customer_phone?: string
    customer_address?: string
    valid_until?: string
    notes?: string
    global_discount?: number
    global_discount_type?: 'percent' | 'fixed'
  }) => {
    const created = await api.post<QuoteRecord>('/quotes', payload)
    quotes.value = [created, ...quotes.value]
    return created
  }

  const updateQuoteStatus = async (
    id: number,
    status: QuoteStatus,
    convertedSaleId?: number
  ) => {
    const updated = await api.patch<QuoteRecord>(`/quotes/${id}/status`, {
      status,
      ...(convertedSaleId !== undefined ? { converted_sale_id: convertedSaleId } : {})
    })
    const idx = quotes.value.findIndex((q) => q.id === id)
    if (idx >= 0) quotes.value[idx] = updated
    return updated
  }

  const deleteQuote = async (id: number) => {
    await api.delete(`/quotes/${id}`)
    quotes.value = quotes.value.filter((q) => q.id !== id)
  }

  return {
    quotes,
    pendingPosQuote,
    fetchQuotes,
    fetchQuote,
    createQuote,
    updateQuoteStatus,
    deleteQuote
  }
}

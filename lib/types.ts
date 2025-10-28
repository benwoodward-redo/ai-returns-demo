// Shared types for the customer return portal

export interface TestOrder {
  orderNumber: string
  customerName?: string
  customerEmail?: string
  customerAddress?: {
    street: string
    city: string
    state: string
    zip: string
    country: string
  }
  deliveredDate: string
  productName?: string
  productType: string
  productTags: string[]
  productCollections: string[]
  sku: string
  price: number
  paymentMethod: 'credit_card' | 'debit_card' | 'paypal' | 'gift_card' | 'store_credit'
}

export interface PortalUISettings {
  logoUrl?: string
  loginBackgroundUrl?: string
  loginHeading?: string
  loginSubheading?: string
  loginHeadingFontSize?: string
  loginSubheadingFontSize?: string
  backToStoreButtonColor?: string
  returnPolicyUrl?: string
}


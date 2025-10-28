import { Node, Edge } from '@xyflow/react'
import { TestOrder, PortalUISettings } from './types'

// Simple demo order that always passes all checks
export const demoOrder: TestOrder = {
  orderNumber: 'ORD-2025-001',

  customerName: 'Missy Crook',
  customerEmail: 'missycrook@gmail.com',
  customerAddress: {
    street: '215 Joseph Lane',
    city: 'Bremen',
    state: 'Georgia',
    zip: '30110',
    country: 'United States'
  },
  deliveredDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 days ago
  productName: 'Power Bra®',
  productType: 'apparel',
  productTags: ['activewear', 'support'],
  productCollections: ['forme-essentials'],
  sku: 'POWER-BRA-ECR-M',
  price: 145.96,
  paymentMethod: 'credit_card'
}

// Simple flow with eligibility check, return reason, and approval
export const demoFlowNodes: Node[] = [
  {
    id: 'node_1',
    type: 'return_claim',
    position: { x: 0, y: 0 },
    data: {
      label: 'Return Claim',
      description: 'Start of return process',
      type: 'return_claim'
    }
  },
  {
    id: 'node_2',
    type: 'condition',
    position: { x: 0, y: 100 },
    data: {
      label: 'Time Window Check',
      description: 'Check if return is within allowed time window',
      type: 'condition',
      config: {
        conditionType: 'time_window',
        value: 30 // 30 days
      }
    }
  },
  {
    id: 'node_3',
    type: 'multiple_choice',
    position: { x: 0, y: 200 },
    data: {
      label: 'Eligibility Check',
      description: 'Please confirm your item meets these requirements',
      type: 'multiple_choice',
      config: {
        prompt: 'Is the item unworn with tags still attached?',
        options: [
          {
            text: 'Yes, item is in original condition',
            nextStep: 'node_4'
          },
          {
            text: 'No, item has been worn or tags removed',
            nextStep: 'node_6'
          }
        ]
      }
    }
  },
  {
    id: 'node_4',
    type: 'return_reason',
    position: { x: 0, y: 300 },
    data: {
      label: 'Return Reason',
      description: 'Please select why you\'re returning this item',
      type: 'return_reason',
      config: {
        reasons: [
          {
            text: 'Too small',
            requiresPhoto: false,
            requiresDescription: false,
            nextStep: 'node_9'
          },
          {
            text: 'Too large',
            requiresPhoto: false,
            requiresDescription: false,
            nextStep: 'node_9'
          },
          {
            text: 'Wrong color',
            requiresPhoto: false,
            requiresDescription: false,
            nextStep: 'node_9'
          },
          {
            text: 'Damaged or defective',
            requiresPhoto: false,
            requiresDescription: false,
            nextStep: 'node_9'
          },
          {
            text: 'Changed my mind',
            requiresPhoto: false,
            requiresDescription: false,
            nextStep: 'node_9'
          },
          {
            text: 'Other',
            requiresPhoto: false,
            requiresDescription: true,
            nextStep: 'node_9'
          }
        ]
      }
    }
  },
  {
    id: 'node_9',
    type: 'product_exchange_recommendation',
    position: { x: 0, y: 400 },
    data: {
      label: 'Product Exchange Recommendation',
      description: 'You might like these instead',
      type: 'product_exchange_recommendation',
      config: {
        currentProduct: {
          name: 'Power Bra®',
          price: 145.96,
          color: 'Ecru',
          size: 'M'
        },
        recommendedProduct: {
          name: 'Revive Bra®',
          description: 'Our highest-support posture-correcting bra. Enhanced alignment and stronger support for those needing robust support and all-day comfort.',
          originalPrice: 188.00,
          discountedPrice: 42.04,
          imageUrl: '/Revive_Bra_-_Ecru.webp',
          colors: [
            { name: 'Jade', code: '#4A9B7F', disabled: false },
            { name: 'Cloud+', code: '#F5F5F5', disabled: false },
            { name: 'Obsidian', code: '#1F1F1F', disabled: false },
            { name: 'Rosé', code: '#E4A4A4', disabled: false },
            { name: 'Ecru', code: '#F5F0E6', disabled: false },
            { name: 'Stone', code: '#C4B5A0', disabled: false },
            { name: 'Sage', code: '#9AA899', disabled: true }
          ],
          sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
        },
        alternativeProducts: [
          { imageUrl: '/CollagenPowerBra-Eclipse-1.webp', name: 'Collagen Power Bra' },
          { imageUrl: '/SHOT_49_Anni_Forme_011725_3232_RT_edit_V2.webp', name: 'Alternative 2' },
          { imageUrl: '/SHOT_49_Anni_Forme_011725_3237_RT_edit_V2.webp', name: 'Alternative 3' }
        ],
        nextStep: 'node_5'
      }
    }
  },
  {
    id: 'node_5',
    type: 'return',
    position: { x: 0, y: 400 },
    data: {
      label: 'Return Approved',
      description: 'Your return has been approved',
      type: 'return',
      config: {
        returnOptions: [
          {
            type: 'refund',
            label: 'Refund to Original Payment',
            enabled: true,
            adjustmentAmount: 0,
            adjustmentType: 'flat'
          },
          {
            type: 'exchange',
            label: 'Exchange for Another Item',
            enabled: true,
            adjustmentAmount: 15,
            adjustmentType: 'percent'
          },
          {
            type: 'store_credit',
            label: 'Store Credit',
            enabled: true,
            adjustmentAmount: 10,
            adjustmentType: 'percent'
          }
        ]
      }
    }
  },
  {
    id: 'node_6',
    type: 'reject',
    position: { x: 200, y: 300 },
    data: {
      label: 'Return Not Eligible',
      description: 'Sorry, items must be unworn with tags attached to be eligible for return.',
      type: 'reject'
    }
  },
  {
    id: 'node_7',
    type: 'input',
    position: { x: 0, y: 450 },
    data: {
      label: 'Upload Photo',
      description: 'Please upload a photo showing the damage or defect',
      type: 'input',
      config: {
        answerType: 'image',
        required: true
      }
    }
  },
  {
    id: 'node_8',
    type: 'input',
    position: { x: 0, y: 550 },
    data: {
      label: 'Describe the Issue',
      description: 'Please provide details about the damage or defect',
      type: 'input',
      config: {
        answerType: 'text',
        required: true
      }
    }
  }
]

export const demoFlowEdges: Edge[] = [
  // Return claim to time window check
  {
    id: 'edge_1',
    source: 'node_1',
    target: 'node_2',
    label: ''
  },
  // Time window check to eligibility (within window)
  {
    id: 'edge_2',
    source: 'node_2',
    target: 'node_3',
    label: 'Yes'
  },
  // Time window check to reject (expired)
  {
    id: 'edge_3',
    source: 'node_2',
    target: 'node_6',
    label: 'No'
  },
  // Eligibility check to return reason (eligible)
  {
    id: 'edge_4',
    source: 'node_3',
    target: 'node_4',
    label: 'Yes, item is in original condition'
  },
  // Eligibility check to reject (not eligible)
  {
    id: 'edge_5',
    source: 'node_3',
    target: 'node_6',
    label: 'No, item has been worn or tags removed'
  },
  // Return reason to product recommendation (all non-damaged reasons)
  {
    id: 'edge_6',
    source: 'node_4',
    target: 'node_9',
    label: 'Too small'
  },
  {
    id: 'edge_7',
    source: 'node_4',
    target: 'node_9',
    label: 'Too large'
  },
  {
    id: 'edge_8',
    source: 'node_4',
    target: 'node_9',
    label: 'Wrong color'
  },
  {
    id: 'edge_9',
    source: 'node_4',
    target: 'node_9',
    label: 'Changed my mind'
  },
  {
    id: 'edge_10',
    source: 'node_4',
    target: 'node_9',
    label: 'Other'
  },
  {
    id: 'edge_11',
    source: 'node_4',
    target: 'node_9',
    label: 'Damaged or defective'
  },
  // Product recommendation to approved
  {
    id: 'edge_14',
    source: 'node_9',
    target: 'node_5',
    label: ''
  },
  // Photo upload to description
  {
    id: 'edge_12',
    source: 'node_7',
    target: 'node_8',
    label: ''
  },
  // Description to approved
  {
    id: 'edge_13',
    source: 'node_8',
    target: 'node_5',
    label: ''
  }
]

// Demo portal UI settings
export const demoPortalSettings: PortalUISettings = {
  logoUrl: '/forme_r__logo.svg',
  loginHeading: 'Welcome Back',
  loginSubheading: 'Start your return by entering your order details',
  loginHeadingFontSize: '32',
  loginSubheadingFontSize: '16',
  backToStoreButtonColor: '#000000',
  returnPolicyUrl: 'https://example.com/return-policy'
}


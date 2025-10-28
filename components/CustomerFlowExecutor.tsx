"use client"

import React, { useState, useEffect, useRef } from 'react'
import { Node, Edge } from '@xyflow/react'
import { TestOrder, PortalUISettings } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface CustomerFlowExecutorProps {
  flowNodes: Node[]
  flowEdges: Edge[]
  orderData: TestOrder
  portalUISettings: PortalUISettings
  onClose: () => void
  deviceMode?: 'desktop' | 'mobile'
}

type FlowView = 'login' | 'order-details' | 'item-selection' | 'item-preview' | 'flow-modal' | 'method-selection' | 'item-summary' | 'address-confirmation' | 'review' | 'confirmation'

export default function CustomerFlowExecutor({
  flowNodes,
  flowEdges,
  orderData,
  portalUISettings,
  onClose,
  deviceMode = 'desktop'
}: CustomerFlowExecutorProps) {
  const engagementStartRef = useRef<number | null>(null)
  const [startNodeId, setStartNodeId] = useState<string | null>(null)
  const [showCustomerView, setShowCustomerView] = useState(false)
  const [currentView, setCurrentView] = useState<FlowView>('order-details')
  const [isPageTransitioning, setIsPageTransitioning] = useState(false)
  const [currentNodeId, setCurrentNodeId] = useState<string | null>(null)
  const [flowHistory, setFlowHistory] = useState<string[]>([])
  const [collectedData, setCollectedData] = useState<Record<string, any>>({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedMethod, setSelectedMethod] = useState<'refund' | 'store_credit' | 'exchange' | null>(null)
  const [refundBannerDismissed, setRefundBannerDismissed] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [isItemSelected, setIsItemSelected] = useState(false)
  const [rejectionNode, setRejectionNode] = useState<Node | null>(null)
  const [selectedMultipleChoiceOption, setSelectedMultipleChoiceOption] = useState<string | null>(null)
  const [selectedEligibilityOption, setSelectedEligibilityOption] = useState<string | null>(null)
  const [selectedReturnReason, setSelectedReturnReason] = useState<string | null>(null)
  const [photoUploaded, setPhotoUploaded] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false }))
  const [selectedUpsellProduct, setSelectedUpsellProduct] = useState<any>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [addedProducts, setAddedProducts] = useState<Array<{ product: any; size: string; price: number }>>([])
  
  // Product exchange recommendation states
  const [selectedExchangeColor, setSelectedExchangeColor] = useState<string | null>(null)
  const [selectedExchangeSize, setSelectedExchangeSize] = useState<string | null>(null)
  const [generatedDescription, setGeneratedDescription] = useState<string | null>(null)
  const [isLoadingDescription, setIsLoadingDescription] = useState(false)
  
  // Address states
  const [isEditingReturnAddress, setIsEditingReturnAddress] = useState(false)
  const [isEditingShippingAddress, setIsEditingShippingAddress] = useState(false)
  const [returnAddress, setReturnAddress] = useState({
    name: 'John Doe',
    street: '123 Main Street',
    city: 'San Francisco, CA 94102',
    country: 'United States'
  })
  const [shippingAddress, setShippingAddress] = useState({
    name: 'John Doe',
    street: '123 Main Street',
    city: 'San Francisco, CA 94102',
    country: 'United States'
  })
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false)
  const [showDebugOutput, setShowDebugOutput] = useState(false)
  
  // Login page states
  const [loginEmailOrZip, setLoginEmailOrZip] = useState('demo@example.com')
  const [loginOrderOrTracking, setLoginOrderOrTracking] = useState('12345')

  // Helper function to change view with loading animation
  const navigateToView = (newView: FlowView) => {
    setIsPageTransitioning(true)
    setTimeout(() => {
      setCurrentView(newView)
      setIsPageTransitioning(false)
    }, 300) // 300ms loading animation
  }

  // Update current time every second for mobile status bar
  useEffect(() => {
    if (deviceMode === 'mobile') {
      const timer = setInterval(() => {
        setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false }))
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [deviceMode])

  // Flow initialization happens when evaluateAllInitialConditions is called from item selection

  // Don't auto-initialize the flow - wait for user to select items and click Continue
  // The flow will start when evaluateAllInitialConditions is called from item selection

  // Reset selected options when node changes
  useEffect(() => {
    setSelectedMultipleChoiceOption(null)
    setSelectedEligibilityOption(null)
    setSelectedReturnReason(null)
    setPhotoUploaded(false)
    setSelectedExchangeColor(null)
    setSelectedExchangeSize(null)
    setGeneratedDescription(null)
    setIsLoadingDescription(false)
  }, [currentNodeId])

  // Reset refund banner when method changes
  useEffect(() => {
    setRefundBannerDismissed(false)
  }, [selectedMethod])

  // Fetch AI-generated description for product exchange recommendation with streaming
  const hasFetchedForNode = useRef<string | null>(null)
  
  useEffect(() => {
    const currentNode = flowNodes.find(n => n.id === currentNodeId)
    
    // Skip if not the right node type or already fetched for this node
    if (currentNode?.type !== 'product_exchange_recommendation') {
      return
    }
    
    // Use a unique key combining node ID and return reason to prevent duplicate fetches
    const fetchKey = `${currentNodeId}-${collectedData.returnReason || 'none'}`
    if (hasFetchedForNode.current === fetchKey) {
      console.log('Already fetched for this combination, skipping')
      return
    }
    
    console.log('✅ Starting AI description fetch for:', fetchKey)
    hasFetchedForNode.current = fetchKey
    
    const config = (currentNode.data?.config || {}) as any
    const currentProduct = config.currentProduct
    const returnReason = collectedData.returnReason || 'not specified'
    
    setIsLoadingDescription(true)
    setGeneratedDescription('')
    
    const abortController = new AbortController()
    
    const processStream = async () => {
      try {
        console.log('Fetching recommendation with:', { 
          productName: currentProduct?.name || 'Power Bra®',
          returnReason
        })
        
        const response = await fetch('/api/generate-recommendation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            productName: currentProduct?.name || 'Power Bra®',
            returnReason
          }),
          signal: abortController.signal
        })
        
        if (!response.ok) throw new Error('Failed to fetch')
        
        const reader = response.body?.getReader()
        const decoder = new TextDecoder()
        let fullText = ''
        
        if (reader) {
          // Hide loading spinner as soon as we start receiving data
          setIsLoadingDescription(false)
          
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            
            const chunk = decoder.decode(value)
            const lines = chunk.split('\n').filter(line => line.trim() !== '')
            
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6))
                  if (data.token) {
                    fullText += data.token
                    setGeneratedDescription(fullText)
                    // Small delay for typewriter effect
                    await new Promise(resolve => setTimeout(resolve, 20))
                  }
                } catch (e) {
                  // Skip invalid JSON
                }
              }
            }
          }
        } else {
          setIsLoadingDescription(false)
        }
      } catch (error: any) {
        if (error.name === 'AbortError') return
        console.error('Error fetching description:', error)
        const recommendedProduct = config.recommendedProduct
        setGeneratedDescription(recommendedProduct?.description || 'Our highest-support posture-correcting bra.')
        setIsLoadingDescription(false)
      }
    }
    
    processStream()
    
    return () => {
      abortController.abort()
    }
  }, [currentNodeId, collectedData.returnReason])

  // Auto-skip nodes that don't require user interaction
  useEffect(() => {
    if (currentNodeId) {
      const currentNode = flowNodes.find(n => n.id === currentNodeId)
      if (!currentNode) return
      
      // Automatically skip return_claim nodes
      if (currentNode.type === 'return_claim') {
        setTimeout(() => handleNavigateNext(), 100)
      }
      
      // Automatically evaluate and skip condition nodes (except eligibility)
      if (currentNode.type === 'condition') {
        const config = (currentNode.data?.config as any) || {}
        
        // Eligibility conditions are interactive - don't auto-skip
        if (config.conditionType === 'eligibility') {
          return
        }
        
        // Auto-evaluate other conditions
        const result = evaluateCondition(currentNode)
        if (result !== null) {
          const choice = result ? 'Yes' : 'No'
          setTimeout(() => handleNavigateNext(choice), 100)
        }
      }
    }
  }, [currentNodeId])

  // Find the start node (node with no incoming edges)
  const findStartNode = (): Node | null => {
    const startNode = flowNodes.find(node =>
      !flowEdges.some(edge => edge.target === node.id)
    )
    return startNode || null
  }

  // Evaluate all conditions from start and return result
  const evaluateAllInitialConditions = (): { shouldReject: boolean; rejectNode: Node | null } => {
    const startNode = findStartNode()
    if (!startNode) {
      return { shouldReject: false, rejectNode: null }
    }
    
    // If the start node is return_claim, skip to its next node
    let currentNode = startNode
    if (startNode.type === 'return_claim') {
      const nextEdge = flowEdges.find(edge => edge.source === startNode.id)
      if (nextEdge) {
        const nextNode = flowNodes.find(n => n.id === nextEdge.target)
        if (nextNode) {
          currentNode = nextNode
        }
      }
    }
    
    let stepCount = 0
    
    while (currentNode && stepCount < 20) { // Add safety limit
      stepCount++
      // If we hit a non-condition node, stop evaluating
      if (currentNode.type !== 'condition') {
        break
      }
      
      const config = (currentNode.data?.config as any) || {}
      
      // Skip eligibility conditions (those are user-interactive)
      if (config.conditionType === 'eligibility') {
        break
      }
      
      // Evaluate the condition
      const result = evaluateCondition(currentNode)
      
      if (result === null) {
        break
      }
      
      // Find the next edge based on result
      const edgeLabel = result ? 'Yes' : 'No'
      const nextEdge = flowEdges.find(edge =>
        edge.source === currentNode.id && edge.label === edgeLabel
      )
      
      if (!nextEdge) {
        break
      }
      
      const nextNode = flowNodes.find(n => n.id === nextEdge.target)
      if (!nextNode) {
        break
      }
      
      // If we hit a reject node, return it
      if (nextNode.type === 'reject') {
        return { shouldReject: true, rejectNode: nextNode }
      }
      
      currentNode = nextNode
    }
    
    return { shouldReject: false, rejectNode: null }
  }

  // Automatically evaluate condition nodes and find first interactive node
  const evaluateConditionsAndFindFirstInteractive = (startNode: Node): Node | null => {
    let currentNode = startNode
    
    while (currentNode && currentNode.type === 'condition') {
      const config = (currentNode.data?.config as any) || {}
      
      // If this is an eligibility condition, it's interactive - stop here
      if (config.conditionType === 'eligibility') {
        return currentNode
      }
      
      // Evaluate the condition
      const result = evaluateCondition(currentNode)
      
      // If evaluation returned null (shouldn't happen here, but safety check)
      if (result === null) {
        return currentNode
      }
      
      // Find the edge based on result
      const nextEdge = flowEdges.find(edge =>
        edge.source === currentNode.id && edge.label === (result ? 'Yes' : 'No')
      )
      
      if (!nextEdge) break
      
      const nextNode = flowNodes.find(n => n.id === nextEdge.target)
      if (!nextNode) break
      
      // If we hit a reject node, handle it
      if (nextNode.type === 'reject') {
        return nextNode
      }
      
      currentNode = nextNode
    }
    
    return currentNode
  }

  // Evaluate a condition node based on order data
  const evaluateCondition = (node: Node): boolean | null => {
    const config = (node.data?.config as any) || {}

    switch (config.conditionType) {
      case 'eligibility':
        // Eligibility nodes are user-interactive - don't auto-evaluate
        // They will be rendered with Yes/No buttons for the customer to answer
        return null // Return null to indicate this needs user interaction

      case 'fulfillment_within_days':
      case 'time_window':
        const daysSinceDelivery = Math.floor(
          (Date.now() - new Date(orderData.deliveredDate).getTime()) / (1000 * 60 * 60 * 24)
        )
        const isWithinWindow = daysSinceDelivery <= (config.value || 30)
        return isWithinWindow

      case 'product_tags':
        // YES = has excluded tag (reject), NO = doesn't have excluded tag (continue)
        const hasExcludedTag = config.tags?.some((tag: string) => 
          orderData.productTags.some(orderTag => orderTag.toLowerCase() === tag.toLowerCase())
        )
        return hasExcludedTag

      case 'product_type':
        // YES = is excluded type (reject), NO = not excluded type (continue)
        const isExcludedType = config.types?.some((type: string) => 
          type.toLowerCase() === orderData.productType.toLowerCase()
        )
        return isExcludedType

      case 'collections':
        // YES = in excluded collection (reject), NO = not in excluded collection (continue)
        const isInExcludedCollection = orderData.productCollections.some(col => 
          col.toLowerCase() === config.collection?.toLowerCase()
        )
        return isInExcludedCollection

      case 'sku':
        // YES = matches excluded SKU (reject), NO = doesn't match (continue)
        const isExcludedSKU = config.patterns?.some((pattern: string) => 
          orderData.sku.toLowerCase() === pattern.toLowerCase()
        )
        return isExcludedSKU

      default:
        return true
    }
  }

  // Navigate to next node based on user choice
  const handleNavigateNext = (choice?: string) => {
    if (!currentNodeId) return

    const currentNode = flowNodes.find(n => n.id === currentNodeId)
    if (!currentNode) return

    // Find all edges from current node
    const outgoingEdges = flowEdges.filter(edge => edge.source === currentNodeId)

    // Find the matching edge
    let matchingEdge
    if (choice) {
      // User made a choice - find edge with matching label
      matchingEdge = outgoingEdges.find(edge => edge.label === choice)
    } else {
      // Automatic transition - find edge with no label, or just take the first edge
      matchingEdge = outgoingEdges.find(edge => !edge.label || edge.label === '') || outgoingEdges[0]
    }

    if (!matchingEdge) {
      console.error('❌ No edge found for choice:', choice, 'Available edges:', outgoingEdges)
      return
    }

    const nextNode = flowNodes.find(n => n.id === matchingEdge.target)
    if (!nextNode) {
      console.error('No next node found')
      return
    }

    // Check if we've reached the return node (end of modal flow)
    if (nextNode.type === 'return') {
      // Close modal and show bonus selection
      setIsModalOpen(false)
      navigateToView('method-selection')
      return
    }

    // Check if we've reached a reject node
    if (nextNode.type === 'reject') {
      setCurrentNodeId(nextNode.id)
      setFlowHistory(prev => [...prev, nextNode.id])
      return
    }

    // Continue to next node
    setCurrentNodeId(nextNode.id)
    setFlowHistory(prev => [...prev, nextNode.id])
  }

  // Render current node based on type
  const renderCurrentNode = () => {
    if (!currentNodeId) return <div className="flex items-center justify-center h-full w-full min-h-[400px]">Loading...</div>
    
    const currentNode = flowNodes.find(n => n.id === currentNodeId)
    if (!currentNode) return <div className="flex items-center justify-center h-full w-full min-h-[400px]">Node not found</div>
    
    const nodeType = currentNode.type
    const nodeData = currentNode.data || {}
    const config = nodeData.config || {}
    
    switch (nodeType) {
      case 'multiple_choice':
        return renderMultipleChoiceNode(currentNode, config)
      
      case 'return_reason':
        return renderReturnReasonNode(currentNode, config)
      
      case 'product_exchange_recommendation':
        return renderProductExchangeRecommendationNode(currentNode, config)
      
      case 'input':
        return renderInputNode(currentNode, config)
      
      case 'reject':
        return renderRejectNode(currentNode, nodeData)
      
      case 'return_claim':
        // Auto-skip return_claim nodes (handled by useEffect)
        return (
          <div className="flex items-center justify-center h-full w-full min-h-[400px]">
            <p className="text-gray-600">Processing...</p>
          </div>
        )
      
      case 'condition':
        // Auto-evaluate condition nodes (handled by useEffect)
        // Note: Eligibility is now handled as multiple_choice type
        return (
          <div className="flex items-center justify-center h-full w-full min-h-[400px]">
            <div className="flex flex-col items-center gap-4">
              <svg className="animate-spin h-8 w-8 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <p className="text-gray-600">Evaluating condition...</p>
            </div>
          </div>
        )
      
      case 'manual_review':
        return renderManualReviewNode(currentNode, nodeData)
      
      default:
        return (
          <div className="text-center p-8">
            <p className="text-gray-600 mb-4">Node type: {nodeType}</p>
            <Button onClick={() => handleNavigateNext()}>Continue</Button>
          </div>
        )
    }
  }

  // Render multiple choice node (eligibility)
  const renderMultipleChoiceNode = (node: Node, config: any) => {
    const options = config.options || []
    // Use config.prompt first, then fallback to config.description, then node.data.description
    const promptText = config.prompt || config.description || node.data.description
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
            {/* Item Display */}
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg w-12 h-12 flex-shrink-0 overflow-hidden bg-gray-100">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-sm font-medium text-gray-900">Power Bra®</p>
                  <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
                </div>
              </div>
            </div>

            {/* Question and Options */}
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900">{(node.data as any).label}</h2>
                {promptText && (
                  <p className="text-xs text-gray-600 mt-2">{promptText}</p>
                )}
              </div>

              <div className="flex flex-col gap-2">
                {options.map((option: any, index: number) => (
                  <label
                    key={index}
                    className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center pt-0.5">
                      <input
                        type="radio"
                        name="multiple-choice"
                        checked={selectedMultipleChoiceOption === option.text}
                        onChange={() => setSelectedMultipleChoiceOption(option.text)}
                        className="sr-only"
                      />
                      <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        selectedMultipleChoiceOption === option.text ? 'border-gray-900' : 'border-gray-300'
                      }`}>
                        {selectedMultipleChoiceOption === option.text && (
                          <span className="w-2 h-2 rounded-full bg-gray-900"></span>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 flex-1">{option.text}</p>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className={`flex gap-3 ${flowHistory.length > 1 ? '' : 'justify-end'}`}>
              {flowHistory.length > 1 && (
                <button
                  onClick={() => {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }}
                  className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
                >
                  Previous
                </button>
              )}
              <button
                onClick={() => {
                  if (selectedMultipleChoiceOption) {
                    handleNavigateNext(selectedMultipleChoiceOption)
                  }
                }}
                disabled={!selectedMultipleChoiceOption}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  selectedMultipleChoiceOption
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }
    
    // Desktop layout
    return (
      <div className="flex flex-col p-8">
        {/* Item Display */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <div className="rounded-lg w-16 h-16 flex-shrink-0 overflow-hidden bg-gray-100">
              <img 
                src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                alt="Power Bra®"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-base font-medium text-gray-900">Power Bra®</p>
              <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
            </div>
          </div>
        </div>

        {/* Question and Options */}
        <div className="flex-1 flex flex-col gap-8 mb-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{(node.data as any).label}</h2>
            {promptText && (
              <p className="text-sm text-gray-600 mt-2">{promptText}</p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {options.map((option: any, index: number) => (
              <label
                key={index}
                className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center pt-0.5">
                  <input
                    type="radio"
                    name="multiple-choice"
                    checked={selectedMultipleChoiceOption === option.text}
                    onChange={() => setSelectedMultipleChoiceOption(option.text)}
                    className="sr-only"
                  />
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedMultipleChoiceOption === option.text ? 'border-gray-900' : 'border-gray-300'
                  }`}>
                    {selectedMultipleChoiceOption === option.text && (
                      <span className="w-2.5 h-2.5 rounded-full bg-gray-900"></span>
                    )}
                  </span>
                </div>
                <p className="text-sm text-gray-600 flex-1">{option.text}</p>
              </label>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-8">
          <div className={`flex items-center gap-4 ${flowHistory.length > 1 ? 'justify-between' : 'justify-end'}`}>
            {flowHistory.length > 1 && (
              <button
                onClick={() => {
                  const previousNodeId = flowHistory[flowHistory.length - 2]
                  setCurrentNodeId(previousNodeId)
                  setFlowHistory(prev => prev.slice(0, -1))
                }}
                className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-2.5 text-sm"
              >
                Previous
              </button>
            )}
            <button
              onClick={() => {
                if (selectedMultipleChoiceOption) {
                  handleNavigateNext(selectedMultipleChoiceOption)
                }
              }}
              disabled={!selectedMultipleChoiceOption}
              className={`rounded-lg font-medium px-6 py-2.5 text-sm ${
                selectedMultipleChoiceOption
                  ? 'bg-gray-900 text-white hover:bg-gray-800'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render return reason node
  // Helper function to format return reason text to natural language
  const formatReturnReasonText = (text: string) => {
    if (!text) return text
    
    // Replace underscores with spaces
    let formatted = text.replace(/_/g, ' ')
    
    // Capitalize first letter of each word (title case)
    formatted = formatted.replace(/\b\w/g, (char) => char.toUpperCase())
    
    return formatted
  }

  const renderReturnReasonNode = (node: Node, config: any) => {
    const reasons = config.reasons || []
    // Use config.prompt first, then fallback to config.description, then node.data.description
    const promptText = config.prompt || config.description || node.data.description
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
        {/* Item Display */}
        <div className="mb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg flex-shrink-0 overflow-hidden bg-gray-100 w-12 h-12">
              <img 
                src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                alt="Power Bra®"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="font-medium text-gray-900 text-base">Power Bra®</p>
              <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
            </div>
          </div>
        </div>

        {/* Question and Options */}
        <div className="flex-1 flex flex-col mb-8 gap-4">
          <div>
            <h2 className="font-semibold text-gray-900 text-base">{(node.data as any).label || 'Why are you returning this item?'}</h2>
            {promptText && (
              <p className="text-sm text-gray-600 mt-2">{promptText}</p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {reasons.map((reasonObj: any, index: number) => {
              const reasonText = reasonObj.text || reasonObj.reason
              const formattedText = formatReturnReasonText(reasonText)
              return (
                <label
                  key={index}
                  className="flex items-start border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors gap-3 p-3"
                >
                  <div className="flex items-center pt-0.5">
                    <input
                      type="radio"
                      name="return-reason"
                      checked={selectedReturnReason === reasonText}
                      onChange={() => setSelectedReturnReason(reasonText)}
                      className="sr-only"
                    />
                    <span className={`rounded-full border-2 flex items-center justify-center w-4 h-4 ${
                      selectedReturnReason === reasonText ? 'border-gray-900' : 'border-gray-300'
                    }`}>
                      {selectedReturnReason === reasonText && (
                        <span className="rounded-full bg-gray-900 w-2 h-2"></span>
                      )}
                    </span>
                  </div>
                  <p className="text-gray-600 flex-1 text-sm">{formattedText}</p>
                </label>
              )
            })}
          </div>
        </div>

          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className={`flex gap-3 ${flowHistory.length > 1 ? '' : 'justify-end'}`}>
              {flowHistory.length > 1 && (
                <button
                  onClick={() => {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }}
                  className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
                >
                  Previous
                </button>
              )}
              <button
                onClick={() => {
                  if (selectedReturnReason) {
                    setCollectedData(prev => ({ ...prev, returnReason: selectedReturnReason }))
                    handleNavigateNext(selectedReturnReason)
                  }
                }}
                disabled={!selectedReturnReason}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  selectedReturnReason
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="flex flex-col max-w-2xl mx-auto h-full p-8 gap-8">
        {/* Item Display */}
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 w-16 h-16">
            <img 
              src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
              alt="Power Bra®"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-base font-medium text-gray-900">Power Bra®</p>
            <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
          </div>
        </div>

        {/* Question and Options */}
        <div className="flex flex-col flex-1 gap-8 overflow-y-auto">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{(node.data as any).label || 'Why are you returning this item?'}</h2>
            {promptText && (
              <p className="text-gray-600 mt-2">{promptText}</p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            {reasons.map((reasonObj: any, index: number) => {
              const reasonText = reasonObj.text || reasonObj.reason
              const formattedText = formatReturnReasonText(reasonText)
              return (
                <label
                  key={index}
                  className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center pt-0.5">
                    <input
                      type="radio"
                      name="return-reason"
                      checked={selectedReturnReason === reasonText}
                      onChange={() => setSelectedReturnReason(reasonText)}
                      className="sr-only"
                    />
                    <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      selectedReturnReason === reasonText ? 'border-gray-900' : 'border-gray-300'
                    }`}>
                      {selectedReturnReason === reasonText && (
                        <span className="w-2.5 h-2.5 rounded-full bg-gray-900"></span>
                      )}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 flex-1">{formattedText}</p>
                </label>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-8">
          <div className={`flex items-center gap-4 ${flowHistory.length > 1 ? 'justify-between' : 'justify-end'}`}>
            {flowHistory.length > 1 && (
              <button
                onClick={() => {
                  const previousNodeId = flowHistory[flowHistory.length - 2]
                  setCurrentNodeId(previousNodeId)
                  setFlowHistory(prev => prev.slice(0, -1))
                }}
                className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-2.5 text-sm"
              >
                Previous
              </button>
            )}
            <button
              onClick={() => {
                if (selectedReturnReason) {
                  setCollectedData(prev => ({ ...prev, returnReason: selectedReturnReason }))
                  handleNavigateNext(selectedReturnReason)
                }
              }}
              disabled={!selectedReturnReason}
              className={`rounded-lg font-medium px-6 py-2.5 text-sm ${
                selectedReturnReason
                  ? 'bg-gray-900 text-white hover:bg-gray-800'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render product exchange recommendation node
  const renderProductExchangeRecommendationNode = (node: Node, config: any) => {
    const { currentProduct, recommendedProduct, alternativeProducts } = config
    
    // Initialize default selections if not set
    if (!selectedExchangeColor && recommendedProduct?.colors) {
      const defaultColor = recommendedProduct.colors.find((c: any) => c.name === currentProduct?.color)
      setSelectedExchangeColor(defaultColor?.name || recommendedProduct.colors.find((c: any) => !c.disabled)?.name || null)
    }
    if (!selectedExchangeSize && currentProduct?.size) {
      setSelectedExchangeSize(currentProduct.size)
    }
    
    const displayDescription = generatedDescription || recommendedProduct?.description || 'Our highest-support posture-correcting bra. Enhanced alignment and stronger support for those needing robust support and all-day comfort.'
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Fixed Header with Product Info */}
          <div className="flex-shrink-0 border-b border-gray-200 p-4 bg-white">
            <div>
              <p className="font-medium text-gray-900 text-sm">{currentProduct?.name || 'Power Bra®'}</p>
              <p className="text-xs text-gray-600">${currentProduct?.price?.toFixed(2) || '145.96'}</p>
              <p className="text-xs text-gray-500">{currentProduct?.color || 'Ecru'} / {currentProduct?.size || 'M'}</p>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
            {/* Main Heading */}
            <h2 className="text-base font-semibold text-gray-900 mb-2">You might like these instead</h2>
            
            {/* Recommended Product */}
            {isLoadingDescription ? (
              <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
                <svg className="animate-spin h-3 w-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Personalizing...</span>
              </div>
            ) : (
              <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                {displayDescription}
              </p>
            )}
            
            <div className="flex gap-3 mb-4">
              {/* Product Image */}
              <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                <img 
                  src={recommendedProduct?.imageUrl || '/Revive_Bra_-_Ecru.webp'} 
                  alt={recommendedProduct?.name || 'Revive Bra®'}
                  className="w-full h-full object-cover"
                />
              </div>
              
              {/* Product Details */}
              <div className="flex-1">
                <p className="font-medium text-gray-900 text-sm mb-1">{recommendedProduct?.name || 'Revive Bra®'}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 line-through">${recommendedProduct?.originalPrice?.toFixed(2) || '188.00'}</span>
                  <span className="text-base font-semibold text-gray-900">${recommendedProduct?.discountedPrice?.toFixed(2) || '42.04'}</span>
                </div>
              </div>
            </div>
            
            {/* Color Options */}
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-700 mb-2">Color</p>
              <div className="flex flex-wrap gap-2">
                {(recommendedProduct?.colors || []).map((color: any, index: number) => (
                  <button
                    key={index}
                    onClick={() => !color.disabled && setSelectedExchangeColor(color.name)}
                    disabled={color.disabled}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-all ${
                      selectedExchangeColor === color.name
                        ? 'bg-gray-900 text-white border-gray-900'
                        : color.disabled
                        ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-gray-900'
                    }`}
                  >
                    {color.name}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Size Options */}
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-700 mb-2">Size</p>
              <div className="flex flex-wrap gap-2">
                {(recommendedProduct?.sizes || []).map((size: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => setSelectedExchangeSize(size)}
                    className={`px-3 py-1.5 text-xs font-medium rounded border transition-all ${
                      selectedExchangeSize === size
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-700 border-gray-300 hover:border-gray-900'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Alternative Products */}
            {alternativeProducts && alternativeProducts.length > 0 && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-3">Or, exchange for other popular picks</p>
                <div className="flex gap-3 overflow-x-auto">
                  {alternativeProducts.map((product: any, index: number) => (
                    <div key={index} className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden bg-gray-100">
                      <img 
                        src={product.imageUrl} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Fixed Footer - Mobile */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
            <div className="flex gap-3">
              {flowHistory.length > 1 && (
                <button
                  onClick={() => {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }}
                  className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
                >
                  Previous
                </button>
              )}
              <button
                onClick={() => {
                  setCollectedData(prev => ({ 
                    ...prev, 
                    exchangeRecommendation: 'declined' 
                  }))
                  handleNavigateNext()
                }}
                className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
              >
                No thanks
              </button>
              <button
                onClick={() => {
                  if (selectedExchangeColor && selectedExchangeSize) {
                    setCollectedData(prev => ({ 
                      ...prev, 
                      exchangeRecommendation: 'accepted',
                      exchangeProduct: recommendedProduct?.name,
                      exchangeColor: selectedExchangeColor,
                      exchangeSize: selectedExchangeSize,
                      returnMethod: 'exchange'
                    }))
                    // Skip return method page and go directly to address confirmation
                    navigateToView('address-confirmation')
                    setIsModalOpen(false)
                  }
                }}
                disabled={!selectedExchangeColor || !selectedExchangeSize}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  selectedExchangeColor && selectedExchangeSize
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="flex flex-col max-w-3xl mx-auto h-full">
        {/* Header with Current Product Info */}
        <div className="flex-shrink-0 p-8 pb-4 border-b border-gray-200 bg-white">
          <div>
            <p className="font-medium text-gray-900">{currentProduct?.name || 'Power Bra®'}</p>
            <p className="text-sm text-gray-600">${currentProduct?.price?.toFixed(2) || '145.96'} • {currentProduct?.color || 'Ecru'} / {currentProduct?.size || 'M'}</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">You might like these instead</h2>
          
          {/* Recommended Product */}
          {isLoadingDescription ? (
            <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
              <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Personalizing...</span>
            </div>
          ) : (
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              {displayDescription}
            </p>
          )}
          
          <div className="flex gap-6 mb-6">
            {/* Product Image */}
            <div className="flex-shrink-0 w-32 h-32 rounded-lg overflow-hidden bg-gray-100">
              <img 
                src={recommendedProduct?.imageUrl || '/Revive_Bra_-_Ecru.webp'} 
                alt={recommendedProduct?.name || 'Revive Bra®'}
                className="w-full h-full object-cover"
              />
            </div>
            
            {/* Product Details */}
            <div className="flex-1">
              <p className="text-lg font-medium text-gray-900 mb-2">{recommendedProduct?.name || 'Revive Bra®'}</p>
              <div className="flex items-center gap-3 mb-4">
                <span className="text-sm text-gray-400 line-through">${recommendedProduct?.originalPrice?.toFixed(2) || '188.00'}</span>
                <span className="text-2xl font-semibold text-gray-900">${recommendedProduct?.discountedPrice?.toFixed(2) || '42.04'}</span>
              </div>
              
              {/* Color Options */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-700 mb-2">Color</p>
                <div className="flex flex-wrap gap-2">
                  {(recommendedProduct?.colors || []).map((color: any, index: number) => (
                    <button
                      key={index}
                      onClick={() => !color.disabled && setSelectedExchangeColor(color.name)}
                      disabled={color.disabled}
                      className={`px-4 py-2 text-sm font-medium rounded border transition-all ${
                        selectedExchangeColor === color.name
                          ? 'bg-gray-900 text-white border-gray-900'
                          : color.disabled
                          ? 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-gray-900'
                      }`}
                    >
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Size Options */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Size</p>
                <div className="flex flex-wrap gap-2">
                  {(recommendedProduct?.sizes || []).map((size: string, index: number) => (
                    <button
                      key={index}
                      onClick={() => setSelectedExchangeSize(size)}
                      className={`px-4 py-2 text-sm font-medium rounded border transition-all ${
                        selectedExchangeSize === size
                          ? 'bg-gray-900 text-white border-gray-900'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-gray-900'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          {/* Alternative Products */}
          {alternativeProducts && alternativeProducts.length > 0 && (
            <div className="mb-4">
              <p className="text-base font-medium text-gray-700 mb-3">Or, exchange for other popular picks</p>
              <div className="flex gap-4 overflow-x-auto pb-2">
                {alternativeProducts.map((product: any, index: number) => (
                  <div key={index} className="flex-shrink-0 w-32 h-32 rounded-lg overflow-hidden bg-gray-100">
                    <img 
                      src={product.imageUrl} 
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Fixed Footer - Desktop */}
        <div className="flex-shrink-0 border-t border-gray-200 bg-white px-8 py-6 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
          <div className="flex items-center gap-4 justify-between">
            {flowHistory.length > 1 && (
              <button
                onClick={() => {
                  const previousNodeId = flowHistory[flowHistory.length - 2]
                  setCurrentNodeId(previousNodeId)
                  setFlowHistory(prev => prev.slice(0, -1))
                }}
                className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-2.5 text-sm"
              >
                Previous
              </button>
            )}
            <div className="flex gap-3 ml-auto">
              <button
                onClick={() => {
                  setCollectedData(prev => ({ 
                    ...prev, 
                    exchangeRecommendation: 'declined' 
                  }))
                  handleNavigateNext()
                }}
                className="text-gray-600 hover:text-gray-900 font-medium px-6 py-2.5 text-sm"
              >
                No thanks
              </button>
              <button
                onClick={() => {
                  if (selectedExchangeColor && selectedExchangeSize) {
                    setCollectedData(prev => ({ 
                      ...prev, 
                      exchangeRecommendation: 'accepted',
                      exchangeProduct: recommendedProduct?.name,
                      exchangeColor: selectedExchangeColor,
                      exchangeSize: selectedExchangeSize,
                      returnMethod: 'exchange'
                    }))
                    // Skip return method page and go directly to address confirmation
                    navigateToView('address-confirmation')
                    setIsModalOpen(false)
                  }
                }}
                disabled={!selectedExchangeColor || !selectedExchangeSize}
                className={`rounded-lg font-medium px-6 py-2.5 text-sm ${
                  selectedExchangeColor && selectedExchangeSize
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Render input node (photo/text)
  const renderInputNode = (node: Node, config: any) => {
    const isPhoto = config.answerType === 'image'
    const isOptional = !config.required
    // Get both prompt and description separately
    const promptText = config.prompt || node.data.description
    const descriptionText = config.description
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                {((node.data as any).label || '')?.replace(/\s*\(Optional\)\s*$/i, '')}
              </h2>
              {isOptional && (
                <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600 rounded-full">
                  Optional
                </span>
              )}
            </div>
            {promptText && (
              <p className="text-sm text-gray-600 mb-4">{promptText}</p>
            )}
            {descriptionText && (
              <p className="text-xs text-gray-500 mb-4">{descriptionText}</p>
            )}
            
            {isPhoto ? (
              photoUploaded ? (
                <div className="border-2 border-green-300 bg-green-50 rounded-lg text-center p-4 mb-4">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium text-green-900">Photo uploaded successfully</span>
                  </div>
                  <p className="text-xs text-green-700 mb-4">sample_product_photo.jpg (2.4 MB)</p>
                  <button
                    onClick={() => setPhotoUploaded(false)}
                    className="text-xs text-green-700 hover:text-green-800 underline"
                  >
                    Upload a different photo
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPhotoUploaded(true)}
                  className="w-full border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-gray-400 hover:bg-gray-50 transition-colors cursor-pointer p-6 mb-4"
                >
                  <svg className="w-8 h-8 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-sm text-gray-600 mb-2">Click to upload photos</p>
                  <p className="text-xs text-gray-500">or drag and drop</p>
                </button>
              )
            ) : (
              <Textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={config.placeholder || "Enter details..."}
                className="min-h-[120px] text-sm mb-4"
              />
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (flowHistory.length > 1) {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }
                }}
                className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => {
                  setCollectedData(prev => ({ ...prev, [node.id]: inputValue || 'uploaded' }))
                  setInputValue('')
                  setPhotoUploaded(false)
                  handleNavigateNext()
                }}
                disabled={isPhoto ? !photoUploaded : (config.required && !inputValue)}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  (isPhoto ? !photoUploaded : (config.required && !inputValue))
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                    : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                {isOptional && (isPhoto ? !photoUploaded : !inputValue) ? 'Skip' : 'Continue'}
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="p-8">
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-2xl font-semibold text-gray-900">
            {((node.data as any).label || '')?.replace(/\s*\(Optional\)\s*$/i, '')}
          </h2>
          {isOptional && (
            <span className="px-3 py-1 text-sm font-medium bg-gray-100 text-gray-600 rounded-full">
              Optional
            </span>
          )}
        </div>
        {promptText && (
          <p className="text-gray-600 mb-6">{promptText}</p>
        )}
        {descriptionText && (
          <p className="text-sm text-gray-500 mb-6">{descriptionText}</p>
        )}
        
        {isPhoto ? (
          photoUploaded ? (
            <div className="border-2 border-green-300 bg-green-50 rounded-lg text-center p-8 mb-6">
              <div className="flex items-center justify-center gap-3 mb-3">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-lg font-medium text-green-900">Photo uploaded successfully</span>
              </div>
              <p className="text-sm text-green-700 mb-4">sample_product_photo.jpg (2.4 MB)</p>
              <button
                onClick={() => setPhotoUploaded(false)}
                className="text-sm text-green-700 hover:text-green-800 underline"
              >
                Upload a different photo
              </button>
            </div>
          ) : (
            <button
              onClick={() => setPhotoUploaded(true)}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg text-center hover:border-gray-400 hover:bg-gray-50 transition-colors cursor-pointer p-12 mb-6"
            >
              <svg className="w-12 h-12 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-600 mb-2">Click to upload photos</p>
              <p className="text-xs text-gray-500">or drag and drop</p>
            </button>
          )
        ) : (
          <Textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={config.placeholder || "Enter details..."}
            className="min-h-[120px] mb-6"
          />
        )}
        
        <div className="flex justify-between items-center mt-6 gap-4">
          <button
            onClick={() => {
              if (flowHistory.length > 1) {
                const previousNodeId = flowHistory[flowHistory.length - 2]
                setCurrentNodeId(previousNodeId)
                setFlowHistory(prev => prev.slice(0, -1))
              }
            }}
            className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-3"
          >
            Previous page
          </button>
          <button
            onClick={() => {
              setCollectedData(prev => ({ ...prev, [node.id]: inputValue || 'uploaded' }))
              setInputValue('')
              setPhotoUploaded(false)
              handleNavigateNext()
            }}
            disabled={isPhoto ? !photoUploaded : (config.required && !inputValue)}
            className={`rounded-lg font-medium px-6 py-3 ${
              (isPhoto ? !photoUploaded : (config.required && !inputValue))
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                : 'bg-gray-900 text-white hover:bg-gray-800'
            }`}
          >
            {isOptional && (isPhoto ? !photoUploaded : !inputValue) ? 'Skip' : 'Continue'}
          </button>
        </div>
      </div>
    )
  }

  // Render reject node
  const renderRejectNode = (node: Node, nodeData: any) => {
    // Check if rejection was due to an automatic exclusion (no user choice)
    const isAutomaticRejection = () => {
      if (flowHistory.length < 2) return false
      
      const previousNodeId = flowHistory[flowHistory.length - 2]
      const previousNode = flowNodes.find(n => n.id === previousNodeId)
      
      if (!previousNode || previousNode.type !== 'condition') return false
      
      const conditionType = (previousNode.data?.config as any)?.conditionType
      // These are automatic exclusions based on order data - user can't change them
      const automaticConditions = ['product_tags', 'collections', 'product_type', 'sku', 'time_window', 'fulfillment_within_days']
      
      return automaticConditions.includes(conditionType)
    }
    
    const canGoBack = flowHistory.length > 1 && !isAutomaticRejection()
    
    return (
      <div className={`flex flex-col w-full ${deviceMode === 'mobile' ? 'gap-4 p-4' : 'gap-6 p-8'}`}>
        {/* Item Display */}
        <div className={`flex items-start ${deviceMode === 'mobile' ? 'gap-3' : 'gap-4'}`}>
          <div className={`rounded-lg flex-shrink-0 overflow-hidden bg-gray-100 ${deviceMode === 'mobile' ? 'w-12 h-12' : 'w-16 h-16'}`}>
            <img 
              src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
              alt="Power Bra®"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className={`font-medium text-gray-900 text-sm`}>{orderData.productName || 'Power Bra®'}</p>
            <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / S</p>
          </div>
        </div>

        {/* Warning Icon and Message */}
        <div className={`flex flex-col ${deviceMode === 'mobile' ? 'gap-3' : 'gap-4'}`}>
          <div className={`bg-orange-100 rounded-full flex items-center justify-center ${deviceMode === 'mobile' ? 'w-10 h-10' : 'w-12 h-12'}`}>
            <svg className={deviceMode === 'mobile' ? 'w-5 h-5 text-orange-600' : 'w-6 h-6 text-orange-600'} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8V12M12 16H12.01M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" />
            </svg>
          </div>
          <div className="flex flex-col gap-1">
            <p className={`font-semibold text-gray-900 ${deviceMode === 'mobile' ? 'text-base' : 'text-lg'}`}>{nodeData.label || 'Item cannot be returned'}</p>
            <p className={`text-gray-600 text-sm`}>{nodeData.description || 'Items in this condition are not eligible for returns.'}</p>
          </div>
        </div>

        {/* Footer */}
        <div className={`flex flex-col border-t border-gray-200 ${deviceMode === 'mobile' ? 'gap-4 pt-4' : 'gap-6 pt-8'}`}>
          <div className={`flex justify-between items-center gap-4`}>
            {canGoBack ? (
              <button
                onClick={() => {
                  const previousNodeId = flowHistory[flowHistory.length - 2]
                  setCurrentNodeId(previousNodeId)
                  setFlowHistory(prev => prev.slice(0, -1))
                }}
                className={`border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium ${deviceMode === 'mobile' ? 'px-4 py-2.5 text-sm' : 'px-6 py-2.5 text-sm'}`}
              >
                Previous
              </button>
            ) : (
              <button
                disabled
                className={`border border-gray-300 rounded-lg text-gray-400 bg-gray-50 cursor-not-allowed font-medium ${deviceMode === 'mobile' ? 'px-4 py-2.5 text-sm' : 'px-6 py-2.5 text-sm'}`}
              >
                Previous
              </button>
            )}
            <button
              onClick={() => {
                setIsModalOpen(false)
                navigateToView('order-details')
              }}
              className={`bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium ${deviceMode === 'mobile' ? 'px-4 py-2.5 text-sm' : 'px-6 py-2.5 text-sm'}`}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render eligibility condition node (interactive Yes/No)
  const renderEligibilityConditionNode = (node: Node, config: any) => {
    const requirement = config.requirement || node.data.description || ''
    
    // If there's no actual requirement text, auto-pass this node
    if (!requirement || requirement === 'Eligibility Requirement') {
      console.log('⚠️ Empty eligibility requirement detected, auto-passing...')
      // Auto-navigate to the next node on "Yes" path
      setTimeout(() => handleNavigateNext('Yes'), 0)
      return (
        <div className="flex items-center justify-center h-full w-full min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            <p className="text-gray-600">Checking eligibility...</p>
          </div>
        </div>
      )
    }
    
    const options = [
      { text: 'Yes' },
      { text: 'No' }
    ]
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
        {/* Item Display */}
        <div className={deviceMode === 'mobile' ? 'mb-4' : 'mb-8'}>
          <div className={`flex items-center ${deviceMode === 'mobile' ? 'gap-3' : 'gap-4'}`}>
            <div className={`rounded-lg flex-shrink-0 overflow-hidden bg-gray-100 ${deviceMode === 'mobile' ? 'w-12 h-12' : 'w-16 h-16'}`}>
              <img 
                src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                alt="Power Bra®"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className={`font-medium text-gray-900 text-base`}>Power Bra®</p>
              <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
            </div>
          </div>
        </div>

        {/* Question and Options */}
        <div className={`flex-1 flex flex-col mb-8 ${deviceMode === 'mobile' ? 'gap-4' : 'gap-8'}`}>
          <div>
            <h2 className={`font-semibold text-gray-900 ${deviceMode === 'mobile' ? 'text-base' : 'text-lg'}`}>{node.data.label || requirement}</h2>
          </div>

          <div className={`flex flex-col gap-3`}>
            {options.map((option, index) => (
              <label
                key={index}
                className={`flex items-start border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${deviceMode === 'mobile' ? 'gap-3 p-3' : 'gap-4 p-4'}`}
              >
                <div className="flex items-center pt-0.5">
                  <input
                    type="radio"
                    name="eligibility-choice"
                    checked={selectedEligibilityOption === option.text}
                    onChange={() => setSelectedEligibilityOption(option.text)}
                    className="sr-only"
                  />
                  <span className={`rounded-full border-2 flex items-center justify-center ${deviceMode === 'mobile' ? 'w-4 h-4' : 'w-5 h-5'} ${
                    selectedEligibilityOption === option.text ? 'border-gray-900' : 'border-gray-300'
                  }`}>
                    {selectedEligibilityOption === option.text && (
                      <span className={`rounded-full bg-gray-900 ${deviceMode === 'mobile' ? 'w-2 h-2' : 'w-2.5 h-2.5'}`}></span>
                    )}
                  </span>
                </div>
                <p className={`text-gray-600 flex-1 text-sm`}>{option.text}</p>
              </label>
            ))}
          </div>
        </div>

          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className={`flex gap-3 ${flowHistory.length > 1 ? '' : 'justify-end'}`}>
              {flowHistory.length > 1 && (
                <button
                  onClick={() => {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }}
                  className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
                >
                  Previous
                </button>
              )}
              <button
                onClick={() => {
                  if (selectedEligibilityOption) {
                    handleNavigateNext(selectedEligibilityOption)
                  }
                }}
                disabled={!selectedEligibilityOption}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  selectedEligibilityOption
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="flex flex-col p-8">
        {/* Item Display */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <div className="rounded-lg w-16 h-16 flex-shrink-0 overflow-hidden bg-gray-100">
              <img 
                src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                alt="Power Bra®"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center">
              <p className="text-base font-medium text-gray-900">Power Bra®</p>
              <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
            </div>
          </div>
        </div>

        {/* Question and Options */}
        <div className="flex-1 flex flex-col gap-8 mb-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{node.data.label || requirement}</h2>
          </div>

          <div className="flex flex-col gap-3">
            {options.map((option, index) => (
              <label
                key={index}
                className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center pt-0.5">
                  <input
                    type="radio"
                    name="eligibility-choice"
                    checked={selectedEligibilityOption === option.text}
                    onChange={() => setSelectedEligibilityOption(option.text)}
                    className="sr-only"
                  />
                  <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedEligibilityOption === option.text ? 'border-gray-900' : 'border-gray-300'
                  }`}>
                    {selectedEligibilityOption === option.text && (
                      <span className="w-2.5 h-2.5 rounded-full bg-gray-900"></span>
                    )}
                  </span>
                </div>
                <p className="text-sm text-gray-600 flex-1">{option.text}</p>
              </label>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 pt-8">
          <div className={`flex items-center gap-4 ${flowHistory.length > 1 ? 'justify-between' : 'justify-end'}`}>
            {flowHistory.length > 1 && (
              <button
                onClick={() => {
                  const previousNodeId = flowHistory[flowHistory.length - 2]
                  setCurrentNodeId(previousNodeId)
                  setFlowHistory(prev => prev.slice(0, -1))
                }}
                className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-2.5 text-sm"
              >
                Previous
              </button>
            )}
            <button
              onClick={() => {
                if (selectedEligibilityOption) {
                  handleNavigateNext(selectedEligibilityOption)
                }
              }}
              disabled={!selectedEligibilityOption}
              className={`rounded-lg font-medium px-6 py-2.5 text-sm ${
                selectedEligibilityOption
                  ? 'bg-gray-900 text-white hover:bg-gray-800'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Render manual review node
  const renderManualReviewNode = (node: Node, nodeData: any) => {
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-3 py-4">
            <div className="text-center mb-6">
              <div className="bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 w-12 h-12">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="font-semibold text-gray-900 mb-3 text-lg">Manual Review Required</h2>
              <p className="text-gray-600 text-sm">After submitting your return claim, our team will review your order and get back to you shortly.</p>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className={`flex gap-3 ${flowHistory.length > 1 ? '' : 'justify-end'}`}>
              {flowHistory.length > 1 && (
                <button
                  onClick={() => {
                    const previousNodeId = flowHistory[flowHistory.length - 2]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(prev => prev.slice(0, -1))
                  }}
                  className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
                >
                  Previous page
                </button>
              )}
              <button
                onClick={() => handleNavigateNext()}
                className="flex-1 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium px-4 py-2.5 text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop version
    return (
      <div className="p-8">
        <div className="text-center mb-8">
          <div className="bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 w-16 h-16">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="font-semibold text-gray-900 mb-3 text-2xl">Manual Review Required</h2>
          <p className="text-gray-600">After submitting your return claim, our team will review your order and get back to you shortly.</p>
        </div>
        
        <div className="flex justify-between items-center mt-6 gap-4">
          <button
            onClick={() => {
              // Go back to previous node in history
              if (flowHistory.length > 1) {
                const previousNodeId = flowHistory[flowHistory.length - 2]
                setCurrentNodeId(previousNodeId)
                setFlowHistory(prev => prev.slice(0, -1))
              }
            }}
            className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-3"
          >
            Previous page
          </button>
          <button
            onClick={() => handleNavigateNext()}
            className="bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium px-6 py-3"
          >
            Continue
          </button>
        </div>
      </div>
    )
  }

  // Order Details View
  const renderLogin = () => {
    return (
      <React.Fragment>
        {/* MOBILE LAYOUT */}
        {deviceMode === 'mobile' && (
          <div 
            className="mobile-container h-full w-full flex flex-col overflow-hidden bg-cover bg-center relative"
            style={portalUISettings.loginBackgroundUrl ? { backgroundImage: `url(${portalUISettings.loginBackgroundUrl})` } : { backgroundColor: 'white' }}
          >
            {/* iPhone Status Bar Area */}
            <div className="flex-shrink-0 bg-gray-900 pt-2 pb-1 px-6 relative z-10">
              <div className="flex justify-between items-start">
                {/* Time - Left Side */}
                <div className="flex-1 flex items-center">
                  <span className="text-sm font-semibold text-white">{currentTime}</span>
                </div>
                
                {/* Dynamic Island - Center */}
                <div className="flex-shrink-0 mx-4">
                  <div className="w-28 h-6 bg-black rounded-full border border-gray-700" 
                       style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)' }} />
                </div>
                
                {/* Status Icons - Right Side */}
                <div className="flex-1 flex items-center justify-end gap-1 text-white">
                  <svg className="w-4 h-3" fill="currentColor" viewBox="0 0 16 12">
                    <path d="M1.5 4.5h1v3h-1v-3zm2 1.5h1v1.5h-1V6zm2-1.5h1v3h-1v-3zm2 .5h1v2.5h-1V5zm2-1.5h1v4h-1v-4z"/>
                  </svg>
                  <svg className="w-6 h-3" fill="currentColor" viewBox="0 0 24 12">
                    <rect x="0" y="3" width="18" height="6" rx="2"/>
                    <rect x="19" y="4" width="2" height="4" rx="1"/>
                    <rect x="21" y="5" width="3" height="2"/>
                  </svg>
                </div>
              </div>
            </div>
            
            {/* Back to Store Button - Top Left */}
            <div className="px-6 pt-4 pb-2 absolute top-12 left-0 z-20">
              <button 
                className="flex items-center gap-2 transition-opacity hover:opacity-70"
                style={{ color: portalUISettings.backToStoreButtonColor || '#6b7280' }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                <span className="text-sm font-medium">Back to store</span>
              </button>
            </div>
            
            {/* Content */}
            <div 
              className="flex-1 overflow-y-auto px-3 py-6 flex items-center justify-center relative"
            >
              {/* Pillbox Container */}
              <div 
                className="w-full max-w-md bg-white shadow-lg border border-gray-200 px-6 py-4"
                style={{ borderRadius: '10px' }}
              >
                {/* Logo */}
                <div className="flex justify-center mb-4">
                  {portalUISettings.logoUrl && (
                    <img src={portalUISettings.logoUrl} alt="Store Logo" className="h-14 object-contain" />
                  )}
                </div>
                
                {/* Header */}
                <div className="text-center mb-5">
                  <h1 
                    className="text-lg font-bold text-gray-900 mb-0.5"
                    style={portalUISettings.loginHeadingFontSize ? { fontSize: `${portalUISettings.loginHeadingFontSize}px` } : {}}
                  >
                    {portalUISettings.loginHeading || 'Start your return'}
                  </h1>
                  <p 
                    className="text-xs text-gray-600"
                    style={portalUISettings.loginSubheadingFontSize ? { fontSize: `${portalUISettings.loginSubheadingFontSize}px` } : {}}
                  >
                    {portalUISettings.loginSubheading || 'Enter your email or zip and order or tracking number to login'}
                  </p>
                </div>
                
                {/* Form Fields */}
                <div className="space-y-3 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Email or Zip code</label>
                    <Input
                      type="text"
                      value={loginEmailOrZip}
                      onChange={(e) => setLoginEmailOrZip(e.target.value)}
                      placeholder="email@example.com or 12345"
                      className="w-full h-9 text-sm"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Order # or Tracking #</label>
                    <Input
                      type="text"
                      value={loginOrderOrTracking}
                      onChange={(e) => setLoginOrderOrTracking(e.target.value)}
                      placeholder="Order number or tracking number"
                      className="w-full h-9 text-sm"
                    />
                  </div>
                  
                  <Button
                    onClick={() => navigateToView('order-details')}
                    className="w-full bg-gray-900 hover:bg-gray-800 text-white py-2.5 text-sm"
                  >
                    Search
                  </Button>
                </div>
                
                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-4 bg-white text-gray-500">or</span>
                  </div>
                </div>
                
                {/* Social Login Buttons */}
                <div className="space-y-2.5 mb-5">
                  <Button
                    variant="outline"
                    className="w-full py-2.5 border-gray-300 hover:bg-gray-50 text-sm"
                    onClick={() => navigateToView('order-details')}
                  >
                    <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Sign in with Google
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full py-2.5 border-gray-300 hover:bg-gray-50 text-sm"
                    onClick={() => navigateToView('order-details')}
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Sign in with Email
                  </Button>
                </div>
                
                {/* Policy Button */}
                {portalUISettings.returnPolicyUrl && (
                  <div className="pt-3 border-t border-gray-200">
                    <Button
                      variant="ghost"
                      className="w-full text-gray-700 hover:text-gray-900 text-sm py-2"
                      onClick={() => {
                        if (portalUISettings.returnPolicyUrl) {
                          window.open(portalUISettings.returnPolicyUrl, '_blank')
                        }
                      }}
                    >
                      Return Policy
                    </Button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Safari Browser UI - Medium Dark Theme */}
            <div className="flex-shrink-0 bg-gray-700 px-4 pt-1.5 pb-1" style={{ borderTop: '0.5px solid rgba(0,0,0,0.2)' }}>
              {/* Address Bar */}
              <div className="bg-gray-500 rounded-lg px-4 py-2 mb-1.5 flex items-center justify-between gap-2 shadow-sm">
                <span className="text-xs text-gray-100 flex-1 text-center">example-store.com</span>
                <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              
              {/* Navigation Buttons */}
              <div className="flex items-center justify-around pb-1">
                {/* Back */}
                <button className="p-1">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                {/* Forward */}
                <button className="p-1">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                
                {/* Share */}
                <button className="p-1">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </button>
                
                {/* Bookmarks */}
                <button className="p-1">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </button>
                
                {/* Tabs */}
                <button className="p-1 relative">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} />
                    <rect x="7" y="7" width="10" height="10" rx="1" strokeWidth={2} />
                  </svg>
                </button>
              </div>
            </div>
            
            {/* iPhone Home Indicator */}
            <div className="flex-shrink-0 bg-gray-700 py-1.5 flex justify-center">
              <div className="w-32 h-1 bg-gray-800 rounded-full opacity-60" />
            </div>
          </div>
        )}
        
        {/* DESKTOP LAYOUT */}
        {deviceMode === 'desktop' && (
          <div 
            className="h-full w-full flex items-center justify-center p-8 relative bg-cover bg-center"
            style={portalUISettings.loginBackgroundUrl ? { backgroundImage: `url(${portalUISettings.loginBackgroundUrl})` } : { backgroundColor: '#f9fafb' }}
          >
            {/* Back to Store Button - Top Left */}
            <button 
              className="absolute top-8 left-8 flex items-center gap-2 transition-opacity hover:opacity-70"
              style={{ color: portalUISettings.backToStoreButtonColor || '#6b7280' }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span className="text-base font-medium">Back to store</span>
            </button>
            
            {/* Pillbox Container */}
            <div 
              className="w-full max-w-md bg-white shadow-xl border border-gray-200 px-10 py-6"
              style={{ borderRadius: '10px' }}
            >
              {/* Logo */}
              <div className="flex justify-center mb-8">
                {portalUISettings.logoUrl && (
                  <img src={portalUISettings.logoUrl} alt="Store Logo" className="h-20 object-contain" />
                )}
              </div>
              
              {/* Header */}
              <div className="text-center mb-8">
                <h1 
                  className="text-2xl font-bold text-gray-900 mb-1"
                  style={portalUISettings.loginHeadingFontSize ? { fontSize: `${portalUISettings.loginHeadingFontSize}px` } : {}}
                >
                  {portalUISettings.loginHeading || 'Start your return'}
                </h1>
                <p 
                  className="text-sm text-gray-600"
                  style={portalUISettings.loginSubheadingFontSize ? { fontSize: `${portalUISettings.loginSubheadingFontSize}px` } : {}}
                >
                  {portalUISettings.loginSubheading || 'Enter your email or zip and order or tracking number to login'}
                </p>
              </div>
              
              {/* Form Fields */}
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email or Zip code</label>
                  <Input
                    type="text"
                    value={loginEmailOrZip}
                    onChange={(e) => setLoginEmailOrZip(e.target.value)}
                    placeholder="email@example.com or 12345"
                    className="w-full"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Order # or Tracking #</label>
                  <Input
                    type="text"
                    value={loginOrderOrTracking}
                    onChange={(e) => setLoginOrderOrTracking(e.target.value)}
                    placeholder="Order number or tracking number"
                    className="w-full"
                  />
                </div>
                
                <Button
                  onClick={() => navigateToView('order-details')}
                  className="w-full bg-gray-900 hover:bg-gray-800 text-white py-3"
                >
                  Search
                </Button>
              </div>
              
              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">or</span>
                </div>
              </div>
              
              {/* Social Login Buttons */}
              <div className="space-y-3 mb-8">
                <Button
                  variant="outline"
                  className="w-full py-3 border-gray-300 hover:bg-gray-50"
                  onClick={() => navigateToView('order-details')}
                >
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Sign in with Google
                </Button>
                
                <Button
                  variant="outline"
                  className="w-full py-3 border-gray-300 hover:bg-gray-50"
                  onClick={() => navigateToView('order-details')}
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  Sign in with Email
                </Button>
              </div>
              
              {/* Policy Button */}
              {portalUISettings.returnPolicyUrl && (
                <div className="pt-4 border-t border-gray-200">
                  <Button
                    variant="ghost"
                    className="w-full text-gray-700 hover:text-gray-900"
                    onClick={() => {
                      if (portalUISettings.returnPolicyUrl) {
                        window.open(portalUISettings.returnPolicyUrl, '_blank')
                      }
                    }}
                  >
                    Return Policy
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </React.Fragment>
    )
  }

  const renderOrderDetails = () => {
    const orderDate = orderData.deliveredDate 
      ? new Date(orderData.deliveredDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Oct 1, 2025'
    
    const subtotal = orderData.price || 49.99
    const tax = 0 // No tax applied
    const shipping = 0.00
    const total = subtotal + tax + shipping
    
    return (
      <React.Fragment>
        {/* MOBILE LAYOUT - Single column, simplified */}
        {deviceMode === 'mobile' && (
        <div className="mobile-container h-full w-full bg-white flex flex-col overflow-hidden">
          {/* iPhone Status Bar Area */}
          <div className="flex-shrink-0 bg-white pt-2 pb-1 px-6 relative z-10">
            <div className="flex justify-between items-start">
              {/* Time - Left Side */}
              <div className="flex-1 flex items-center">
                <span className="text-sm font-semibold text-black">{currentTime}</span>
              </div>
              
              {/* Dynamic Island - Center */}
              <div className="flex-shrink-0 mx-4">
                <div className="w-28 h-6 bg-black rounded-full border border-gray-300" 
                     style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)' }} />
              </div>
              
              {/* Status Icons - Right Side */}
              <div className="flex-1 flex items-center justify-end gap-1 text-black">
                <svg className="w-4 h-3" fill="currentColor" viewBox="0 0 16 12">
                  <path d="M1.5 4.5h1v3h-1v-3zm2 1.5h1v1.5h-1V6zm2-1.5h1v3h-1v-3zm2 .5h1v2.5h-1V5zm2-1.5h1v4h-1v-4z"/>
                </svg>
                <svg className="w-6 h-3" fill="currentColor" viewBox="0 0 24 12">
                  <rect x="0" y="3" width="18" height="6" rx="2"/>
                  <rect x="19" y="4" width="2" height="4" rx="1"/>
                  <rect x="21" y="5" width="3" height="2"/>
                </svg>
              </div>
            </div>
          </div>
          
          {/* Header with Logo and Account Menu */}
          <div className="flex-shrink-0 bg-white border-b border-gray-200 px-3 py-2 relative">
            <div className="flex items-center justify-between">
              {/* Logo */}
              <div className="flex-1"></div>
              <div className="flex-1 flex justify-center">
                {portalUISettings.logoUrl ? (
                  <img src={portalUISettings.logoUrl} alt="Store Logo" className="h-8 object-contain" />
                ) : (
                  <span className="text-sm font-semibold text-gray-900">YOUR LOGO</span>
                )}
              </div>
              
              {/* Account Icon */}
              <div className="flex-1 flex justify-end relative">
                <button 
                  onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
                  className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </button>
                
                {/* Dropdown Menu */}
                {isAccountDropdownOpen && (
                  <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                    <button 
                      onClick={() => {
                        setIsAccountDropdownOpen(false)
                        // Handle navigation
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      My orders
                    </button>
                    <button 
                      onClick={() => {
                        setIsAccountDropdownOpen(false)
                        // Handle navigation
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      My account
                    </button>
                    <button 
                      onClick={() => {
                        setIsAccountDropdownOpen(false)
                        // Handle logout
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Content Area */}
          <div className="flex-1 bg-white overflow-hidden relative">
            <div className="h-full overflow-y-auto px-3 py-4">
              {/* Mobile Header */}
              <div className="mb-4">
              <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
                <button onClick={onClose} className="hover:text-gray-900">Home</button>
                <span>›</span>
                <span className="font-medium text-gray-900">Order #{orderData.orderNumber || '10001'}</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900 mb-1">Order Details</h1>
              <p className="text-sm text-gray-600">{orderDate} · 1 item</p>
            </div>

            {/* Mobile Product Card */}
            <div className="bg-gray-50 rounded-xl p-4 mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-green-700 bg-green-50 px-2 py-1 rounded">Delivered</span>
                <button className="text-xs text-gray-600 underline">Track</button>
              </div>
              <div className="flex gap-3">
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 text-sm mb-1">{orderData.productName || 'Power Bra®'}</h3>
                  <p className="text-xs text-gray-600 mb-1">Color: Ecru · Qty: 1</p>
                  <p className="text-sm font-semibold text-gray-900">${subtotal.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {/* Mobile Order Summary */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <h2 className="font-semibold text-gray-900 mb-3 text-sm">Order Summary</h2>
              <div className="space-y-2 text-sm mb-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="text-gray-900">${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping</span>
                  <span className="text-gray-900">${shipping.toFixed(2)}</span>
                </div>
              </div>
              <div className="pt-3 border-t border-gray-200 flex justify-between font-semibold">
                <span className="text-gray-900">Total</span>
                <span className="text-gray-900">${total.toFixed(2)}</span>
              </div>
            </div>

            {/* Mobile Action Buttons */}
            <div className="mb-4">
              <button 
                onClick={() => navigateToView('item-selection')}
                className="w-full px-4 py-3 bg-gray-900 text-white rounded-lg font-medium text-sm hover:bg-gray-800 flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Return or Exchange
              </button>
            </div>

            {/* Mobile Delivery & Contact Info */}
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-semibold text-gray-900 mb-1">Delivery Address</p>
                <p className="text-gray-600 leading-relaxed">
                  {orderData.customerName || 'John Doe'}<br/>
                  215 Joseph Lane<br/>
                  Bremen, Georgia 30110
                </p>
              </div>
              <div>
                <p className="font-semibold text-gray-900 mb-1">Contact</p>
                <p className="text-gray-600">{orderData.customerEmail || 'customer@example.com'}</p>
              </div>
              <div>
                <p className="font-semibold text-gray-900 mb-1">Payment</p>
                <p className="text-gray-600">Credit Card · ${total.toFixed(2)}</p>
              </div>
            </div>

            {/* Mobile Footer */}
            <div className="mt-6 pt-4 border-t border-gray-200 text-center">
              <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900 underline">
                View all orders
              </button>
            </div>
            </div>
          </div>
          
          {/* Safari Browser UI - Medium Dark Theme */}
          <div className="flex-shrink-0 bg-gray-700 px-3 pt-1 pb-0.5" style={{ borderTop: '0.5px solid rgba(0,0,0,0.2)' }}>
            {/* Address Bar */}
            <div className="bg-gray-500 rounded-lg px-4 py-2 mb-1.5 flex items-center justify-between gap-2 shadow-sm">
              <span className="text-xs text-gray-100 flex-1 text-center">example-store.com</span>
              <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            
            {/* Navigation Buttons */}
            <div className="flex items-center justify-around pb-1">
              {/* Back */}
              <button className="p-1">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              
              {/* Forward */}
              <button className="p-1">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              
              {/* Share */}
              <button className="p-1">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                </svg>
              </button>
              
              {/* Bookmarks */}
              <button className="p-1">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </button>
              
              {/* Tabs */}
              <button className="p-1 relative">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} />
                  <rect x="7" y="7" width="10" height="10" rx="1" strokeWidth={2} />
                </svg>
              </button>
            </div>
          </div>
          
          {/* iPhone Home Indicator */}
          <div className="flex-shrink-0 bg-gray-700 py-1 flex justify-center">
            <div className="w-32 h-0.5 bg-gray-800 rounded-full opacity-60" />
          </div>
        </div>
        )}

        {/* DESKTOP LAYOUT - Two column, detailed */}
        {deviceMode === 'desktop' && (
        <div className="h-full w-full flex flex-col bg-white overflow-hidden">
          {renderDesktopHeader()}
          
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto min-h-0">
          <div className="w-full max-w-6xl mx-auto p-8">
            {/* Desktop Breadcrumb */}
            <div className="flex items-center gap-2 mb-8 text-sm">
              <button onClick={onClose} className="text-gray-500 hover:text-gray-900">Home</button>
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span className="font-semibold text-gray-900">Order Details</span>
            </div>

            {/* Desktop Header */}
            <div className="flex justify-between items-start mb-6">
              <h1 className="text-3xl font-bold text-gray-900">Order number: #{orderData.orderNumber || '10001'}</h1>
              <button 
                onClick={() => navigateToView('item-selection')}
                className="px-4 py-2 text-sm border border-gray-900 rounded-lg text-gray-900 hover:bg-gray-50 flex items-center gap-2 font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Start exchange or return
              </button>
            </div>

            {/* Desktop Order Metadata */}
            <div className="flex gap-8 mb-8 text-sm">
              <div>
                <dt className="text-gray-600 mb-1">Order date</dt>
                <dd className="font-medium text-gray-900">{orderDate}</dd>
              </div>
              <div>
                <dt className="text-gray-600 mb-1">Total # of items</dt>
                <dd className="font-medium text-gray-900">1</dd>
              </div>
            </div>

            {/* Desktop Two Column Layout */}
            <div className="grid grid-cols-2 gap-6">
              {/* Left Column - Order Items */}
              <div className="flex flex-col gap-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  {/* Package Status */}
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <p className="text-xl font-bold text-gray-900">Delivered</p>
                      <p className="text-sm text-gray-600">Package 1 of 1</p>
                    </div>
                    <button className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800">
                      Track package
                    </button>
                  </div>

                  {/* Product Item */}
                  <div className="flex gap-4 pt-6 border-t border-gray-200">
                    <div className="w-20 h-20 rounded-lg flex-shrink-0 overflow-hidden bg-gray-100">
                      <img 
                        src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                        alt="Power Bra®"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 mb-2">{orderData.productName || 'Power Bra®'}</div>
                      <div className="text-xs text-gray-600 space-y-1">
                        <div>Color: Ecru</div>
                        <div>Quantity: 1</div>
                      </div>
                      <div className="text-sm font-medium text-gray-900 mt-2">${subtotal.toFixed(2)}</div>
                    </div>
                  </div>

                  {/* Delivery Method */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <p className="font-semibold text-gray-900 mb-1">Delivery Method</p>
                    <p className="text-sm text-gray-600">Economy</p>
                  </div>
                </div>

                <div className="text-center">
                  <button 
                    onClick={onClose}
                    className="text-gray-600 hover:text-gray-900 text-sm underline"
                  >
                    See all orders
                  </button>
                </div>
              </div>

              {/* Right Column - Summary & Details */}
              <div className="flex flex-col gap-6">
                {/* Order Summary */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="text-gray-900">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Taxes</span>
                      <span className="text-gray-900">${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Shipping</span>
                      <span className="text-gray-900">${shipping.toFixed(2)}</span>
                    </div>
                    <hr className="border-gray-200" />
                    <div className="flex justify-between font-semibold text-base">
                      <span className="text-gray-900">Total</span>
                      <span className="text-gray-900">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Order Details */}
                <div className="bg-white border border-gray-200 rounded-2xl p-6">
                  <div className="space-y-6">
                    {/* Contact Information */}
                    <div>
                      <p className="font-semibold text-gray-900 mb-2">Contact information</p>
                      <p className="text-sm text-gray-600">{orderData.customerEmail || 'customer@example.com'}</p>
                    </div>

                    {/* Shipping Address */}
                    <div>
                      <p className="font-semibold text-gray-900 mb-2">Shipping address</p>
                      <div className="text-sm text-gray-600 space-y-0.5">
                        <div>{orderData.customerName || 'John Doe'}</div>
                        <div>215 Joseph Lane</div>
                        <div>Bremen, Georgia 30110</div>
                        <div>United States</div>
                      </div>
                    </div>

                    {/* Shipping Method */}
                    <div>
                      <p className="font-semibold text-gray-900 mb-2">Shipping method</p>
                      <p className="text-sm text-gray-600">Economy</p>
                    </div>

                    {/* Payment Method */}
                    <div>
                      <p className="font-semibold text-gray-900 mb-2">Payment method</p>
                      <p className="text-sm text-gray-600">
                        <span>Credit Card - </span>
                        <span className="font-semibold">${total.toFixed(2)}</span>
                      </p>
                    </div>

                    {/* Billing Address */}
                    <div>
                      <p className="font-semibold text-gray-900 mb-2">Billing address</p>
                      <div className="text-sm text-gray-600 space-y-0.5">
                        <div>{orderData.customerName || 'John Doe'}</div>
                        <div>215 Joseph Lane</div>
                        <div>Bremen, Georgia 30110</div>
                        <div>United States</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
        )}
      </React.Fragment>
    )
  }

  // Item Selection View
  const renderItemSelection = () => {
    const orderDate = orderData.deliveredDate 
      ? new Date(orderData.deliveredDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Oct 1, 2025'
    
    const subtotal = orderData.price || 49.99
    
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
          {/* Back Button */}
          <div className={deviceMode === 'mobile' ? 'mb-4' : 'mb-8'}>
            <button 
              onClick={() => navigateToView('order-details')}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <svg className={deviceMode === 'mobile' ? 'w-5 h-5' : 'w-6 h-6'} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
              </svg>
            </button>
          </div>

          {/* Header */}
          <div className={`text-center ${deviceMode === 'mobile' ? 'mb-6' : 'mb-12'}`}>
            <h1 className={`font-bold text-gray-900 mb-2 ${deviceMode === 'mobile' ? 'text-lg' : 'text-2xl'}`}>Select items to return</h1>
            <p className={deviceMode === 'mobile' ? 'text-sm text-gray-600' : 'text-gray-600'}>Choose the items that you wish to return or exchange.</p>
          </div>

          {/* Order Info */}
          <div className={deviceMode === 'mobile' ? 'mb-4' : 'mb-8'}>
            <p className={`font-semibold text-gray-900 ${deviceMode === 'mobile' ? 'text-base' : 'text-lg'}`}>Order number: #{orderData.orderNumber || '10001'}</p>
            <p className="text-sm text-gray-600">{orderDate}</p>
          </div>

          {/* Item List */}
          <div className={`space-y-0 ${deviceMode === 'mobile' ? 'mb-6' : 'mb-12'}`}>
            {/* Single Product Item */}
            <label className={`flex items-center p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 gap-6`}>
              <input
                type="checkbox"
                checked={isItemSelected}
                onChange={(e) => setIsItemSelected(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-gray-900 focus:ring-gray-900 cursor-pointer"
                style={{ accentColor: isItemSelected ? '#000' : undefined }}
              />
              
              <div className={`flex items-center justify-between flex-1 gap-4`}>
                <div className={`flex items-center ${deviceMode === 'mobile' ? 'gap-3' : 'gap-4'}`}>
                  {/* Product Image */}
                  <div className={`rounded-lg flex-shrink-0 overflow-hidden bg-gray-100 ${deviceMode === 'mobile' ? 'w-16 h-16' : 'w-20 h-20'}`}>
                    <img 
                      src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                      alt="Power Bra®"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  {/* Product Details */}
                  <div>
                    <p className={`font-medium text-gray-900 mb-1 ${deviceMode === 'mobile' ? 'text-sm' : ''}`}>{orderData.productName || 'Power Bra®'}</p>
                    <p className="text-xs text-gray-600">Color: Ecru</p>
                  </div>
                </div>
                
                {/* Price */}
                <div className={`font-medium text-gray-900 text-sm`}>
                  ${subtotal.toFixed(2)}
                </div>
              </div>
            </label>
          </div>

          </div>

          {/* Sticky Footer with Action Buttons */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-4">
            <div className="flex gap-3">
              <button
                onClick={() => navigateToView('order-details')}
                className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => {
                  if (isItemSelected) {
                    console.log('📋 Evaluating return eligibility conditions...')
                    const { shouldReject, rejectNode } = evaluateAllInitialConditions()
                    
                    if (shouldReject && rejectNode) {
                      console.log('❌ Order rejected:', rejectNode.data?.label)
                      setCurrentNodeId(rejectNode.id)
                      setFlowHistory([rejectNode.id])
                      navigateToView('flow-modal')
                      setIsModalOpen(true)
                    } else {
                      console.log('✓ All conditions passed - showing item preview')
                      navigateToView('item-preview')
                    }
                  }
                }}
                disabled={!isItemSelected}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  isItemSelected 
                    ? 'bg-gray-900 text-white hover:bg-gray-800' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="h-full w-full bg-white flex justify-center overflow-y-auto">
        <div className="w-full max-w-2xl p-20">
          {/* Back Button */}
          <div className="mb-8">
            <button 
              onClick={() => navigateToView('order-details')}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
              </svg>
            </button>
          </div>

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Select items to return</h1>
            <p className="text-gray-600">Choose the items that you wish to return or exchange.</p>
          </div>

          {/* Order Info */}
          <div className="mb-8">
            <p className="text-lg font-semibold text-gray-900">Order number: #{orderData.orderNumber || '10001'}</p>
            <p className="text-sm text-gray-600">{orderDate}</p>
          </div>

          {/* Item List */}
          <div className="space-y-0 mb-12">
            {/* Single Product Item */}
            <label className="flex items-center gap-6 p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50">
              <input
                type="checkbox"
                checked={isItemSelected}
                onChange={(e) => setIsItemSelected(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-gray-900 focus:ring-gray-900 cursor-pointer"
                style={{ accentColor: isItemSelected ? '#000' : undefined }}
              />
              
              <div className="flex items-center justify-between flex-1 gap-4">
                <div className="flex items-center gap-4">
                  {/* Product Image */}
                  <div className="rounded-lg w-20 h-20 flex-shrink-0 overflow-hidden bg-gray-100">
                    <img 
                      src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                      alt="Power Bra®"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  
                  {/* Product Details */}
                  <div>
                    <p className="font-medium text-gray-900 mb-1">{orderData.productName || 'Power Bra®'}</p>
                    <p className="text-xs text-gray-600">Color: Ecru</p>
                  </div>
                </div>
                
                {/* Price */}
                <div className="text-sm font-medium text-gray-900">
                  ${subtotal.toFixed(2)}
                </div>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center gap-4">
            <button
              onClick={() => navigateToView('order-details')}
              className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-3"
            >
              Previous page
            </button>
            <button
              onClick={() => {
                if (isItemSelected) {
                  console.log('📋 Evaluating return eligibility conditions...')
                  const { shouldReject, rejectNode } = evaluateAllInitialConditions()
                  
                  if (shouldReject && rejectNode) {
                    console.log('❌ Order rejected:', rejectNode.data?.label)
                    setCurrentNodeId(rejectNode.id)
                    setFlowHistory([rejectNode.id])
                    navigateToView('flow-modal')
                    setIsModalOpen(true)
                  } else {
                    console.log('✓ All conditions passed - showing item preview')
                    navigateToView('item-preview')
                  }
                }
              }}
              disabled={!isItemSelected}
              className={`rounded-lg font-medium px-6 py-3 ${
                isItemSelected 
                  ? 'bg-gray-900 text-white hover:bg-gray-800' 
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Item Preview View
  const renderItemPreview = () => {
    console.log('🔍 renderItemPreview - deviceMode:', deviceMode)
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            {/* Back Button */}
            <div className="mb-4">
              <button 
                onClick={() => navigateToView('order-details')}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
                </svg>
              </button>
            </div>

            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="text-lg font-bold text-gray-900 mb-2">Return details</h1>
              <p className="text-sm text-gray-600">Add the return details for each item.</p>
            </div>

            {/* Item Card with Add Details Button */}
            <div className="mb-6">
              <div className="border border-gray-200 rounded-xl p-4">
                {/* Item Info */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="rounded-lg w-16 h-16 flex-shrink-0 overflow-hidden bg-gray-100">
                    <img 
                      src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                      alt="Power Bra®"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <p className="text-sm font-medium text-gray-900 mb-1">Power Bra®</p>
                    <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
                  </div>
                </div>

                {/* Add Details Button */}
                <button
                  onClick={() => {
                    console.log('🔄 Starting interactive flow...')
                    const startNode = findStartNode()
                    if (startNode) {
                      const firstInteractiveNode = evaluateConditionsAndFindFirstInteractive(startNode)
                      if (firstInteractiveNode) {
                        console.log('→ First interactive node:', firstInteractiveNode.data?.label)
                        setCurrentNodeId(firstInteractiveNode.id)
                        setFlowHistory([firstInteractiveNode.id])
                        setIsModalOpen(true)
                        navigateToView('flow-modal')
                      }
                    }
                  }}
                  className="w-full bg-gray-900 text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-gray-800 transition-colors"
                >
                  Add details
                </button>
              </div>
            </div>
          </div>

          {/* Sticky Footer with Action Buttons */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-4">
            <div className="flex gap-3">
              <button
                onClick={() => navigateToView('order-details')}
                className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
              >
                Previous page
              </button>
              <button
                disabled
                className="flex-1 rounded-lg font-medium bg-gray-300 text-gray-500 cursor-not-allowed px-4 py-2.5 text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="h-full w-full bg-white flex justify-center overflow-y-auto">
        <div className="w-full max-w-2xl px-8 py-20">
          {/* Back Button */}
          <div className="mb-8">
            <button 
              onClick={() => navigateToView('order-details')}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
              </svg>
            </button>
          </div>

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Return details</h1>
            <p className="text-gray-600">Add the return details for each item.</p>
          </div>

          {/* Item Card with Add Details Button */}
          <div className="mb-8">
            <div className="flex items-center gap-8 border border-gray-200 rounded-xl p-6">
              {/* Item Info */}
              <div className="flex items-center gap-6 flex-1">
                <div className="rounded-lg w-20 h-20 flex-shrink-0 overflow-hidden bg-gray-100">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center">
                  <p className="text-base font-medium text-gray-900 mb-1">Power Bra®</p>
                  <p className="text-xs text-gray-600">${orderData.price.toFixed(2)} / Color: Ecru</p>
                </div>
              </div>

              {/* Add Details Button */}
              <button
                onClick={() => {
                  console.log('🔄 Starting interactive flow...')
                  const startNode = findStartNode()
                  if (startNode) {
                    const firstInteractiveNode = evaluateConditionsAndFindFirstInteractive(startNode)
                    if (firstInteractiveNode) {
                      console.log('→ First interactive node:', firstInteractiveNode.data?.label)
                      setCurrentNodeId(firstInteractiveNode.id)
                      setFlowHistory([firstInteractiveNode.id])
                      setIsModalOpen(true)
                      navigateToView('flow-modal')
                    }
                  }
                }}
                className="bg-gray-900 text-white rounded-lg px-6 py-2.5 text-sm font-medium hover:bg-gray-800 transition-colors flex-shrink-0"
              >
                Add details
              </button>
            </div>
          </div>

          {/* Divider */}
          <hr className="border-gray-200 my-12" />

          {/* Action Buttons */}
          <div className="flex justify-between items-center gap-4">
            <button
              onClick={() => navigateToView('order-details')}
              className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-3"
            >
              Previous page
            </button>
            <button
              disabled
              className="rounded-lg font-medium bg-gray-300 text-gray-500 cursor-not-allowed px-6 py-3"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Bonus Selection View
  const renderBonusSelection = () => {
    // Find the return node to get actual bonus values
    const returnNode = flowNodes.find(n => n.type === 'return')
    const returnOptions = (returnNode?.data as any)?.config?.returnOptions || []
    
    // Find exchange option with bonus
    const exchangeOption = returnOptions.find((opt: any) => opt.type === 'exchange' && opt.adjustmentAmount > 0)
    
    if (!exchangeOption) {
      // No exchange bonus, skip to method selection
      navigateToView('method-selection')
      return null
    }
    
    const exchangeBonus = exchangeOption.adjustmentAmount
    const isPercent = exchangeOption.adjustmentType === 'percent'
    // No tax applied
    const regularValue = orderData.price
    const bonusValue = isPercent 
      ? regularValue * (1 + exchangeBonus / 100)
      : regularValue + exchangeBonus
    
    return (
      <div className="flex items-center justify-center min-h-full p-8 bg-gray-50">
        <div className="w-full max-w-2xl bg-white rounded-lg p-8 border border-gray-200">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Choose Your Return Option</h2>
          <p className="text-gray-600 mb-8">Select how you'd like to receive your return value</p>
          
          {/* Exchange Option with Bonus */}
          <div className="mb-6">
            <button
              onClick={() => {
                setSelectedMethod('exchange')
                setCollectedData(prev => ({ ...prev, method: 'exchange' }))
                navigateToView('item-summary')
              }}
              className="w-full p-6 border-2 border-gray-200 rounded-lg hover:border-gray-900 transition-all text-left relative overflow-hidden"
            >
              <div className="absolute top-4 right-4 bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">
                +{exchangeBonus}{isPercent ? '%' : '$'} Bonus
              </div>
              <div className="mb-2">
                <span className="text-lg font-semibold text-gray-900">Exchange</span>
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">${bonusValue.toFixed(2)}</div>
              <p className="text-sm text-gray-600">
                Get {exchangeBonus}{isPercent ? '%' : '$'} more value to shop with
              </p>
            </button>
          </div>
          
          {/* Continue Without Bonus */}
          <button
            onClick={() => navigateToView('method-selection')}
            className="w-full text-center text-gray-600 hover:text-gray-900 text-sm underline"
          >
            Continue without bonus
          </button>
        </div>
      </div>
    )
  }

  // Method Selection View (Refund vs Store Credit with Upsells)
  const renderMethodSelection = () => {
    // Find the return node to get actual bonus values
    const returnNode = flowNodes.find(n => n.type === 'return')
    const returnOptions = (returnNode?.data as any)?.config?.returnOptions || []
    
    // Find exchange, store credit and refund options
    const exchangeOption = returnOptions.find((opt: any) => opt.type === 'exchange')
    const storeCreditOption = returnOptions.find((opt: any) => opt.type === 'store_credit')
    const refundOption = returnOptions.find((opt: any) => opt.type === 'refund')
    
    // No tax applied
    const regularValue = orderData.price
    
    // Calculate exchange value with bonus
    const exchangeBonus = exchangeOption?.adjustmentAmount || 0
    const isExchangePercent = exchangeOption?.adjustmentType === 'percent'
    const exchangeValue = isExchangePercent
      ? orderData.price * (1 + exchangeBonus / 100)
      : orderData.price + exchangeBonus
    
    // Calculate store credit value with bonus
    const storeCreditBonus = storeCreditOption?.adjustmentAmount || 0
    const isStoreCreditPercent = storeCreditOption?.adjustmentType === 'percent'
    const storeCreditValue = isStoreCreditPercent
      ? orderData.price * (1 + storeCreditBonus / 100)
      : orderData.price + storeCreditBonus
    
    // Calculate refund value with fee
    const refundFee = refundOption?.adjustmentAmount || 0
    const isRefundPercent = refundOption?.adjustmentType === 'percent'
    const refundValue = isRefundPercent
      ? orderData.price * (1 - refundFee / 100)
      : orderData.price - refundFee
    
    // Determine active discount based on selected method
    const activeDiscountValue = selectedMethod === 'exchange' 
      ? exchangeValue 
      : selectedMethod === 'store_credit' 
        ? storeCreditValue 
        : 0
    
    // For the "Shop now with" display, prioritize exchange if available
    const shopNowValue = exchangeOption ? exchangeValue : storeCreditValue
    const shopNowBonus = exchangeOption ? exchangeBonus : storeCreditBonus
    
    // Demo upsell products
    const upsellProducts = [
      { name: 'Ava And Ever Basic Super Soft Long Sleeve Top', price: 24.99, image: 'https://cdn.shopify.com/s/files/1/0725/0424/6587/files/20390623-02-FT-XL.jpg?v=1747711251' },
      { name: 'Nike - Phoenix T-Shirt', price: 39.00, image: 'https://cdn.shopify.com/s/files/1/0725/0424/6587/files/20381248-01-BK-XL.jpg?v=1747711287' },
      { name: 'Net Rib Swim Dress', price: 109.99, image: 'https://cdn.shopify.com/s/files/1/0725/0424/6587/files/net_ribs_swim_dress.jpg?v=1753458744' },
      { name: 'Seaside Knit Midi Dress', price: 88.00, image: 'https://cdn.shopify.com/s/files/1/0725/0424/6587/products/ScreenShot2023-02-21at1.08.15PM.png?v=1677010539' }
    ]
    
    // Has shop now option (exchange or store credit)?
    const hasShopNow = exchangeOption || storeCreditOption
    
    // Ensure we have at least some options to display
    if (!exchangeOption && !storeCreditOption && !refundOption) {
      console.error('⚠️ No return options found! Cannot render method selection.')
      return (
        <div className="h-full w-full flex items-center justify-center bg-gray-50">
          <div className="text-center p-8">
            <p className="text-gray-600 mb-4">No return methods configured</p>
            <button
              onClick={() => navigateToView('item-preview')}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
            >
              Go Back
            </button>
          </div>
        </div>
      )
    }
    
    // Mobile version with sticky footer
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto bg-white p-4">
            <div className="w-full">
              {/* Back Button */}
              <div className="mb-3">
                <button 
                  onClick={() => navigateToView('order-details')}
                  className="flex items-center text-gray-600 hover:text-gray-900"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="flex flex-col gap-4">
                  {/* Header */}
                  <div className="flex flex-col gap-4 px-2">
                    <div className="text-center">
                      <h1 className="font-bold text-gray-900 mb-1 text-base">Select your return method</h1>
                      <p className="text-gray-600 text-xs">Pick the method that works best for your return.</p>
                    </div>
                  </div>

                  {/* Return Method Options */}
                  <div className="flex flex-col gap-2">
                    {/* Exchange Card */}
                    {exchangeOption && (
                      <div 
                        onClick={() => {
                          setSelectedMethod('exchange')
                          setCollectedData({ ...collectedData, returnMethod: 'exchange' })
                        }}
                        className={`flex-1 border-2 rounded-lg cursor-pointer transition-colors p-3 ${
                          selectedMethod === 'exchange' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                        }`}
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex justify-between items-start">
                            <div className="text-gray-400 w-5 h-5">
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M2 2H3.30616C3.55218 2 3.67519 2 3.77418 2.04524C3.86142 2.08511 3.93535 2.14922 3.98715 2.22995C4.04593 2.32154 4.06333 2.44332 4.09812 2.68686L4.57143 6M4.57143 6L5.62332 13.7314C5.75681 14.7125 5.82355 15.2031 6.0581 15.5723C6.26478 15.8977 6.56108 16.1564 6.91135 16.3174C7.30886 16.5 7.80394 16.5 8.79411 16.5H17.352C18.2945 16.5 18.7658 16.5 19.151 16.3304C19.4905 16.1809 19.7818 15.9398 19.9923 15.6342C20.2309 15.2876 20.3191 14.8247 20.4955 13.8988L21.8191 6.94969C21.8812 6.62381 21.9122 6.46087 21.8672 6.3335C21.8278 6.22177 21.7499 6.12768 21.6475 6.06802C21.5308 6 21.365 6 21.0332 6H4.57143ZM10 21C10 21.5523 9.55228 22 9 22C8.44772 22 8 21.5523 8 21C8 20.4477 8.44772 20 9 20C9.55228 20 10 20.4477 10 21ZM18 21C18 21.5523 17.5523 22 17 22C16.4477 22 16 21.5523 16 21C16 20.4477 16.4477 20 17 20C17.5523 20 18 20.4477 18 21Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                            <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                              selectedMethod === 'exchange' ? 'border-gray-900' : 'border-gray-300'
                            }`}>
                              {selectedMethod === 'exchange' && (
                                <div className="w-3 h-3 rounded-full bg-gray-900" />
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-gray-700 text-sm">Shop now</p>
                              {exchangeBonus > 0 && (
                                <span className="px-2 py-0.5 bg-green-100 text-green-800 text-[10px] font-medium rounded">
                                  {isExchangePercent ? `${exchangeBonus}%` : `$${exchangeBonus}`} bonus
                                </span>
                              )}
                            </div>
                            <p className="text-gray-500 text-xs">${exchangeValue.toFixed(2)} to shop now</p>
                          </div>
                          
                          {/* Selected Products */}
                          {addedProducts.length > 0 && selectedMethod === 'exchange' && (
                            <div className="mt-2 pt-3 border-t border-gray-200">
                              <p className="text-xs font-medium text-gray-700 mb-2">Selected products:</p>
                              <div className="space-y-2">
                                {addedProducts.map((item, idx) => (
                                  <div key={idx} className="flex justify-between items-center text-xs">
                                    <div className="flex-1">
                                      <p className="text-gray-900 font-medium line-clamp-1">{item.product.name}</p>
                                      <p className="text-gray-500 text-[10px]">Size: {item.size}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <p className="text-gray-900 font-medium">${item.price.toFixed(2)}</p>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setAddedProducts(addedProducts.filter((_, i) => i !== idx))
                                        }}
                                        className="text-gray-400 hover:text-gray-600"
                                      >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                                {addedProducts.length > 0 && (
                                  <div className="pt-2 border-t border-gray-200 space-y-1">
                                    <div className="flex justify-between items-center text-xs">
                                      <p className="text-gray-700">Subtotal</p>
                                      <p className="text-gray-900 font-medium">${addedProducts.reduce((sum, item) => sum + item.product.price, 0).toFixed(2)}</p>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                      <p className="text-gray-700">Exchange credit</p>
                                      <p className="text-green-600 font-medium">-${exchangeValue.toFixed(2)}</p>
                                    </div>
                                    <div className="flex justify-between items-center text-xs pt-1 border-t border-gray-200">
                                      <p className="text-gray-900 font-semibold">Total to pay</p>
                                      <p className="text-gray-900 font-semibold">${Math.max(0, addedProducts.reduce((sum, item) => sum + item.product.price, 0) - exchangeValue).toFixed(2)}</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Store Credit Card */}
                    {storeCreditOption && (
                      <div 
                        onClick={() => {
                          setSelectedMethod('store_credit')
                          setCollectedData({ ...collectedData, returnMethod: 'store_credit' })
                        }}
                        className={`flex-1 border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                          selectedMethod === 'store_credit' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                        }`}
                      >
                        <div className="flex flex-col gap-6">
                          <div className="flex justify-between items-start">
                            <div className="text-gray-400">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M14.6663 6.66732H1.33301M1.33301 5.46732L1.33301 10.534C1.33301 11.2807 1.33301 11.6541 1.47833 11.9393C1.60616 12.1902 1.81014 12.3942 2.06102 12.522C2.34624 12.6673 2.7196 12.6673 3.46634 12.6673L12.533 12.6673C13.2797 12.6673 13.6531 12.6673 13.9383 12.522C14.1892 12.3942 14.3932 12.1902 14.521 11.9393C14.6663 11.6541 14.6663 11.2807 14.6663 10.534V5.46732C14.6663 4.72058 14.6663 4.34721 14.521 4.062C14.3932 3.81112 14.1892 3.60714 13.9383 3.47931C13.6531 3.33399 13.2797 3.33399 12.533 3.33399L3.46634 3.33398C2.7196 3.33398 2.34624 3.33398 2.06102 3.47931C1.81014 3.60714 1.60616 3.81111 1.47833 4.062C1.33301 4.34721 1.33301 4.72058 1.33301 5.46732Z" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                            <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                              selectedMethod === 'store_credit' ? 'border-gray-900' : 'border-gray-300'
                            }`}>
                              {selectedMethod === 'store_credit' && (
                                <div className="w-3 h-3 rounded-full bg-gray-900" />
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <p className="text-base font-semibold text-gray-700">Store credit</p>
                              {storeCreditBonus > 0 && (
                                <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded">
                                  {isStoreCreditPercent ? `${storeCreditBonus}%` : `$${storeCreditBonus}`} bonus
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">${storeCreditValue.toFixed(2)} to shop later</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Refund Card */}
                    {refundOption && (
                      <div 
                        onClick={() => {
                          setSelectedMethod('refund')
                          setCollectedData({ ...collectedData, returnMethod: 'refund' })
                        }}
                        className={`flex-1 border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                          selectedMethod === 'refund' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                        }`}
                      >
                        <div className="flex flex-col gap-6">
                          <div className="flex justify-between items-start">
                            <div className="text-gray-400">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M1.33301 9.33333C1.33301 9.33333 1.41389 9.8995 3.75703 12.2426C6.10018 14.5858 9.89917 14.5858 12.2423 12.2426C13.0725 11.4125 13.6085 10.3995 13.8505 9.33333M1.33301 9.33333V13.3333M1.33301 9.33333H5.33301M14.6663 6.66667C14.6663 6.66667 14.5855 6.10051 12.2423 3.75736C9.89917 1.41421 6.10018 1.41421 3.75703 3.75736C2.92685 4.58754 2.3908 5.60048 2.14889 6.66667M14.6663 6.66667V2.66667M14.6663 6.66667H10.6663" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                            <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                              selectedMethod === 'refund' ? 'border-gray-900' : 'border-gray-300'
                            }`}>
                              {selectedMethod === 'refund' && (
                                <div className="w-3 h-3 rounded-full bg-gray-900" />
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <p className="text-base font-semibold text-gray-700">Refund</p>
                              {refundFee > 0 && (
                                <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded">
                                  {isRefundPercent ? `${refundFee}%` : `$${refundFee}`} Fee
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">${refundValue.toFixed(2)} back to you</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Shop Now Section (Product Recommendations) */}
                  {hasShopNow && (
                    <div className="flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        {upsellProducts.map((product, i) => {
                          const effectiveCost = activeDiscountValue > 0 
                            ? Math.max(0, product.price - activeDiscountValue)
                            : product.price
                          const showDiscount = activeDiscountValue > 0
                          
                          return (
                            <div 
                              key={i}
                              onClick={() => setSelectedUpsellProduct({ ...product, effectiveCost })}
                              className="flex flex-col cursor-pointer hover:opacity-80 transition-opacity gap-1"
                            >
                              <div className="relative w-full aspect-square border-2 border-transparent overflow-hidden rounded">
                                <img 
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover object-top rounded"
                                />
                              </div>
                              <div className="flex flex-col gap-0">
                                <p className="font-medium text-gray-900 line-clamp-2 text-[10px]">{product.name}</p>
                                <div className="flex mt-0.5 gap-0.5">
                                  {showDiscount ? (
                                    <>
                                      <p className="font-medium text-gray-900 text-[10px]">${effectiveCost.toFixed(2)}</p>
                                      <p className="text-gray-500 line-through text-[10px]">${product.price.toFixed(2)}</p>
                                    </>
                                  ) : (
                                    <p className="font-medium text-gray-900 text-[10px]">${product.price.toFixed(2)}</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

              </div>
            </div>
          </div>

          {/* Refund Info Banner (Mobile - Sticky above footer) */}
          {selectedMethod === 'refund' && !refundBannerDismissed && (
            <div className="flex-shrink-0 bg-gray-50 border-t border-gray-200 px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
                <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                  <p className="text-xs font-semibold text-gray-700">
                    Choosing a refund requires you to pay for return shipping.
                  </p>
                  <p className="text-xs text-gray-600">
                    If you purchased coverage, return shipping is free.
                  </p>
                </div>
                <button 
                  onClick={() => setRefundBannerDismissed(true)}
                  className="p-1 hover:bg-gray-100 rounded flex-shrink-0"
                >
                  <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.7071 6.70711C19.0976 6.31658 19.0976 5.68342 18.7071 5.29289C18.3166 4.90237 17.6834 4.90237 17.2929 5.29289L12 10.5858L6.70711 5.29289C6.31658 4.90237 5.68342 4.90237 5.29289 5.29289C4.90237 5.68342 4.90237 6.31658 5.29289 6.70711L10.5858 12L5.29289 17.2929C4.90237 17.6834 4.90237 18.3166 5.29289 18.7071C5.68342 19.0976 6.31658 19.0976 6.70711 18.7071L12 13.4142L17.2929 18.7071C17.6834 19.0976 18.3166 19.0976 18.7071 18.7071C19.0976 18.3166 19.0976 17.6834 18.7071 17.2929L13.4142 12L18.7071 6.70711Z"/>
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className="flex gap-3">
              <button
                onClick={() => {
                  if (flowHistory.length > 0) {
                    const previousNodeId = flowHistory[flowHistory.length - 1]
                    setCurrentNodeId(previousNodeId)
                    setFlowHistory(flowHistory.slice(0, -1))
                    setIsModalOpen(true)
                    navigateToView('flow-modal')
                  } else {
                    navigateToView('item-preview')
                  }
                }}
                className="flex-1 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-4 py-2.5 text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => navigateToView('item-summary')}
                disabled={!selectedMethod}
                className={`flex-1 rounded-lg font-medium px-4 py-2.5 text-sm ${
                  selectedMethod 
                    ? 'bg-gray-900 text-white hover:bg-gray-800' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue
              </button>
            </div>
          </div>

          {/* Product Selection Modal - Mobile Version */}
          {selectedUpsellProduct && (
            <div 
              className="absolute inset-0 flex items-center justify-center z-50 p-4" 
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            >
              <div className="bg-white rounded-lg shadow-xl w-full max-w-[355px] p-6">
                {/* Close Button */}
                <div className="flex justify-between items-start mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Select Size</h2>
                  <button
                    onClick={() => {
                      setSelectedUpsellProduct(null)
                      setSelectedSize(null)
                    }}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                {/* Product Info */}
                <div className="flex gap-3 mb-4">
                  <img 
                    src={selectedUpsellProduct.image}
                    alt={selectedUpsellProduct.name}
                    className="w-20 h-20 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 mb-2">{selectedUpsellProduct.name}</p>
                    <p className="text-xl font-bold text-gray-900">${selectedUpsellProduct.effectiveCost.toFixed(2)}</p>
                    {selectedUpsellProduct.effectiveCost < selectedUpsellProduct.price && (
                      <p className="text-sm text-gray-500 line-through">${selectedUpsellProduct.price.toFixed(2)}</p>
                    )}
                  </div>
                </div>
                
                {/* Size Selection */}
                <div className="mb-4">
                  <p className="text-xs font-medium text-gray-700 mb-3">Select a size:</p>
                  <div className="grid grid-cols-4 gap-2">
                    {['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map((size) => (
                      <button
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`py-1.5 px-2 text-xs border-2 rounded-lg font-medium transition-colors ${
                          selectedSize === size
                            ? 'border-gray-900 bg-gray-900 text-white'
                            : 'border-gray-300 text-gray-700 hover:border-gray-900'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Add to Cart Button */}
                <button
                  onClick={() => {
                    if (selectedSize) {
                      setAddedProducts([...addedProducts, {
                        product: selectedUpsellProduct,
                        size: selectedSize,
                        price: selectedUpsellProduct.price
                      }])
                      // Auto-select exchange method if no method is selected
                      if (!selectedMethod) {
                        setSelectedMethod('exchange')
                        setCollectedData({ ...collectedData, returnMethod: 'exchange' })
                      }
                      setSelectedUpsellProduct(null)
                      setSelectedSize(null)
                    }
                  }}
                  disabled={!selectedSize}
                  className={`w-full py-2.5 text-xs rounded-lg font-medium ${
                    selectedSize
                      ? 'bg-gray-900 text-white hover:bg-gray-800'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  Select
                </button>
              </div>
            </div>
          )}
        </div>
      )
    }

    // Desktop version
    return (
      <div className="h-full w-full bg-gray-50 flex justify-center items-center overflow-y-auto p-8">
        <div className="w-full max-w-6xl bg-white rounded-lg shadow-lg p-8">
          {/* Back Button */}
          <div className="mb-4">
            <button 
              onClick={() => navigateToView('order-details')}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="flex flex-col gap-6">
              {/* Header */}
              <div className="flex flex-col gap-6 px-12">
                <div className="text-center">
                  <h1 className="font-bold text-gray-900 mb-1 text-xl">Select your return method</h1>
                  <p className="text-gray-600 text-sm">Pick the method that works best for your return.</p>
                </div>

                {/* Shop Now Section (always visible if exchange or store credit exists) */}
                {hasShopNow && (
                  <div className="flex flex-col gap-3">
                    {/* Shop now with value - only show if a method with discount is selected */}
                    {activeDiscountValue > 0 && (
                      <div className="flex justify-center items-center gap-2">
                        <p className="text-gray-600 font-medium text-sm">Shop now with</p>
                        <p className="font-bold text-gray-900">${activeDiscountValue.toFixed(2)}</p>
                      </div>
                    )}
                    
                    {/* Product Grid */}
                    <div className={`grid grid-cols-4 gap-2`}>
                      {upsellProducts.map((product, i) => {
                        const effectiveCost = activeDiscountValue > 0 
                          ? Math.max(0, product.price - activeDiscountValue)
                          : product.price
                        const showDiscount = activeDiscountValue > 0
                        
                        return (
                          <div 
                            key={i} 
                            onClick={() => {
                              setSelectedUpsellProduct({ ...product, effectiveCost })
                              setSelectedSize(null)
                            }}
                            className={`flex flex-col cursor-pointer hover:opacity-80 transition-opacity gap-2`}
                          >
                            <div className={`relative w-full aspect-square border-2 border-transparent overflow-hidden rounded-lg`}>
                              <img 
                                src={product.image}
                                alt={product.name}
                                className={`w-full h-full object-cover object-top rounded-lg`}
                              />
                            </div>
                            <div className="flex flex-col gap-0">
                              <p className={`font-medium text-gray-900 line-clamp-2 text-xs`}>{product.name}</p>
                              <div className={`flex mt-0.5 gap-1`}>
                                {showDiscount ? (
                                  <>
                                    <p className={`font-medium text-gray-400 line-through pt-px text-xs`}>${product.price.toFixed(2)}</p>
                                    <p className={`font-medium text-gray-900 text-xs`}>${effectiveCost.toFixed(2)}</p>
                                  </>
                                ) : (
                                  <p className={`font-medium text-gray-900 text-xs`}>${product.price.toFixed(2)}</p>
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Return Method Options */}
                <div className={`flex gap-6`}>
                  {/* Exchange Option */}
                  {exchangeOption && (
                    <div 
                      onClick={() => {
                        setSelectedMethod('exchange')
                        setCollectedData(prev => ({ ...prev, method: 'exchange' }))
                      }}
                      className={`flex-1 border-2 rounded-lg cursor-pointer transition-colors p-4 ${
                        selectedMethod === 'exchange' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                      }`}
                    >
                      <div className="flex flex-col gap-6">
                        <div className="flex justify-between items-start">
                          <div className="text-gray-400">
                            <svg width='24' height='24' viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M2 2H3.30616C3.55218 2 3.67519 2 3.77418 2.04524C3.86142 2.08511 3.93535 2.14922 3.98715 2.22995C4.04593 2.32154 4.06333 2.44332 4.09812 2.68686L4.57143 6M4.57143 6L5.62332 13.7314C5.75681 14.7125 5.82355 15.2031 6.0581 15.5723C6.26478 15.8977 6.56108 16.1564 6.91135 16.3174C7.30886 16.5 7.80394 16.5 8.79411 16.5H17.352C18.2945 16.5 18.7658 16.5 19.151 16.3304C19.4905 16.1809 19.7818 15.9398 19.9923 15.6342C20.2309 15.2876 20.3191 14.8247 20.4955 13.8988L21.8191 6.94969C21.8812 6.62381 21.9122 6.46087 21.8672 6.3335C21.8278 6.22177 21.7499 6.12768 21.6475 6.06802C21.5308 6 21.365 6 21.0332 6H4.57143ZM10 21C10 21.5523 9.55228 22 9 22C8.44772 22 8 21.5523 8 21C8 20.4477 8.44772 20 9 20C9.55228 20 10 20.4477 10 21ZM18 21C18 21.5523 17.5523 22 17 22C16.4477 22 16 21.5523 16 21C16 20.4477 16.4477 20 17 20C17.5523 20 18 20.4477 18 21Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                            selectedMethod === 'exchange' ? 'border-gray-900 bg-white' : 'border-gray-300'
                          }`}>
                            {selectedMethod === 'exchange' && (
                              <div className="w-2.5 h-2.5 bg-gray-900 rounded-full"></div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <p className={`font-semibold text-gray-700 text-base`}>Shop now</p>
                            {exchangeBonus > 0 && (
                              <span className={`bg-green-100 text-green-800 font-medium rounded px-2 py-0.5 text-xs`}>
                                {isExchangePercent ? `${exchangeBonus}%` : `$${exchangeBonus}`} bonus
                              </span>
                            )}
                          </div>
                          <p className={`text-gray-500 text-sm`}>${exchangeValue.toFixed(2)} to shop now</p>
                          {addedProducts.length > 0 && selectedMethod === 'exchange' && (
                            <div className="mt-2 pt-2 border-t border-gray-200">
                              <p className="text-xs font-medium text-gray-700 mb-1">Selected products:</p>
                              {addedProducts.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center text-xs text-gray-600 py-1 group">
                                  <span className="flex-1">{item.product.name} - {item.size}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium">${item.product.price.toFixed(2)}</span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setAddedProducts(addedProducts.filter((_, i) => i !== idx))
                                      }}
                                      className="text-gray-400 hover:text-red-600 transition-colors"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>
                              ))}
                              <div className="mt-2 pt-2 border-t border-gray-200 space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-600">Subtotal:</span>
                                  <span className="font-medium text-gray-900">${addedProducts.reduce((sum, item) => sum + item.product.price, 0).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xs">
                                  <span className="text-green-700">Exchange credit:</span>
                                  <span className="font-medium text-green-700">-${exchangeValue.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xs pt-1 border-t border-gray-200">
                                  <span className="font-semibold text-gray-900">Total to pay:</span>
                                  <span className="font-bold text-gray-900">${Math.max(0, addedProducts.reduce((sum, item) => sum + item.product.price, 0) - exchangeValue).toFixed(2)}</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Store Credit Option */}
                  {storeCreditOption && (
                    <div 
                      onClick={() => {
                        setSelectedMethod('store_credit')
                        setCollectedData(prev => ({ ...prev, method: 'store_credit' }))
                      }}
                      className={`flex-1 border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                        selectedMethod === 'store_credit' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                      }`}
                    >
                      <div className="flex flex-col gap-6">
                        <div className="flex justify-between items-start">
                          <div className="text-gray-400">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M14.6663 6.66732H1.33301M1.33301 5.46732L1.33301 10.534C1.33301 11.2807 1.33301 11.6541 1.47833 11.9393C1.60616 12.1902 1.81014 12.3942 2.06102 12.522C2.34624 12.6673 2.7196 12.6673 3.46634 12.6673L12.533 12.6673C13.2797 12.6673 13.6531 12.6673 13.9383 12.522C14.1892 12.3942 14.3932 12.1902 14.521 11.9393C14.6663 11.6541 14.6663 11.2807 14.6663 10.534V5.46732C14.6663 4.72058 14.6663 4.34721 14.521 4.062C14.3932 3.81112 14.1892 3.60714 13.9383 3.47931C13.6531 3.33399 13.2797 3.33399 12.533 3.33399L3.46634 3.33398C2.7196 3.33398 2.34624 3.33398 2.06102 3.47931C1.81014 3.60714 1.60616 3.81111 1.47833 4.062C1.33301 4.34721 1.33301 4.72058 1.33301 5.46732Z" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                            selectedMethod === 'store_credit' ? 'border-gray-900 bg-white' : 'border-gray-300'
                          }`}>
                            {selectedMethod === 'store_credit' && (
                              <div className="w-2.5 h-2.5 bg-gray-900 rounded-full"></div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <p className="text-base font-semibold text-gray-700">Store credit</p>
                            {storeCreditBonus > 0 && (
                              <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded">
                                {isStoreCreditPercent ? `${storeCreditBonus}%` : `$${storeCreditBonus}`} bonus
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500">${storeCreditValue.toFixed(2)} to shop later</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Refund Option */}
                  {refundOption && (
                    <div 
                      onClick={() => {
                        setSelectedMethod('refund')
                        setCollectedData(prev => ({ ...prev, method: 'refund' }))
                      }}
                      className={`flex-1 border-2 rounded-lg p-4 cursor-pointer transition-colors ${
                        selectedMethod === 'refund' ? 'border-gray-900' : 'border-gray-200 hover:border-gray-900'
                      }`}
                    >
                      <div className="flex flex-col gap-6">
                        <div className="flex justify-between items-start">
                          <div className="text-gray-400">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M1.33301 9.33333C1.33301 9.33333 1.41389 9.8995 3.75703 12.2426C6.10018 14.5858 9.89917 14.5858 12.2423 12.2426C13.0725 11.4125 13.6085 10.3995 13.8505 9.33333M1.33301 9.33333V13.3333M1.33301 9.33333H5.33301M14.6663 6.66667C14.6663 6.66667 14.5855 6.10051 12.2423 3.75736C9.89917 1.41421 6.10018 1.41421 3.75703 3.75736C2.92685 4.58754 2.3908 5.60048 2.14889 6.66667M14.6663 6.66667V2.66667M14.6663 6.66667H10.6663" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </div>
                          <div className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                            selectedMethod === 'refund' ? 'border-gray-900 bg-white' : 'border-gray-300'
                          }`}>
                            {selectedMethod === 'refund' && (
                              <div className="w-2.5 h-2.5 bg-gray-900 rounded-full"></div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <p className="text-base font-semibold text-gray-700">Refund</p>
                            {refundFee > 0 && (
                              <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs font-medium rounded">
                                {isRefundPercent ? `${refundFee}%` : `$${refundFee}`} Fee
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500">${refundValue.toFixed(2)} back to you</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Info Banner (shown if refund is selected) */}
                {selectedMethod === 'refund' && (
                  <div className="relative flex items-center gap-6 bg-gray-50 border border-gray-200 p-6 rounded-xl">
                    <button 
                      onClick={() => setSelectedMethod(null)}
                      className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded"
                    >
                      <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.7071 6.70711C19.0976 6.31658 19.0976 5.68342 18.7071 5.29289C18.3166 4.90237 17.6834 4.90237 17.2929 5.29289L12 10.5858L6.70711 5.29289C6.31658 4.90237 5.68342 4.90237 5.29289 5.29289C4.90237 5.68342 4.90237 6.31658 5.29289 6.70711L10.5858 12L5.29289 17.2929C4.90237 17.6834 4.90237 18.3166 5.29289 18.7071C5.68342 19.0976 6.31658 19.0976 6.70711 18.7071L12 13.4142L17.2929 18.7071C17.6834 19.0976 18.3166 19.0976 18.7071 18.7071C19.0976 18.3166 19.0976 17.6834 18.7071 17.2929L13.4142 12L18.7071 6.70711Z"/>
                        </svg>
                      </button>
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-semibold text-gray-700">
                          Choosing a refund requires you to pay for return shipping.
                        </p>
                        <p className="text-xs text-gray-600">
                          If you purchased coverage, return shipping is free.
                        </p>
                      </div>
                    </div>
                  )}
              </div>

              {/* Footer Buttons */}
              <div className={`flex flex-col gap-3`}>
                <hr className="border-gray-200" />
                <div className={`flex justify-between items-center pt-4 gap-4`}>
                  <button
                    onClick={() => {
                      if (flowHistory.length > 0) {
                        // Go back to the previous node in the flow
                        const previousNodeId = flowHistory[flowHistory.length - 1]
                        setCurrentNodeId(previousNodeId)
                        setFlowHistory(flowHistory.slice(0, -1))
                        setIsModalOpen(true)
                        navigateToView('flow-modal')
                      } else {
                        navigateToView('item-preview')
                      }
                    }}
                    className="border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium px-6 py-2.5 text-sm"
                  >
                    Previous page
                  </button>
                  <button
                    onClick={() => navigateToView('item-summary')}
                    disabled={!selectedMethod}
                    className={`rounded-lg font-medium px-6 py-2.5 text-sm ${
                      selectedMethod 
                        ? 'bg-gray-900 text-white hover:bg-gray-800' 
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Continue
                  </button>
                </div>
              </div>
            </div>
            
            {/* Product Selection Modal - Desktop Version */}
            {selectedUpsellProduct && (
              <div 
                className="fixed inset-0 flex items-center justify-center z-50 p-4" 
                style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
              >
                <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
                  {/* Close Button */}
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="font-bold text-gray-900 text-xl">Select Size</h2>
                    <button
                      onClick={() => {
                        setSelectedUpsellProduct(null)
                        setSelectedSize(null)
                      }}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  
                  {/* Product Info */}
                  <div className="flex gap-3 mb-6">
                    <img 
                      src={selectedUpsellProduct.image}
                      alt={selectedUpsellProduct.name}
                      className="w-24 h-24 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">{selectedUpsellProduct.name}</p>
                      <p className="font-bold text-gray-900 text-2xl">${selectedUpsellProduct.effectiveCost.toFixed(2)}</p>
                      {selectedUpsellProduct.effectiveCost < selectedUpsellProduct.price && (
                        <p className="text-sm text-gray-500 line-through">${selectedUpsellProduct.price.toFixed(2)}</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Size Selection */}
                  <div className="mb-6">
                    <p className="font-medium text-gray-700 mb-3 text-sm">Select a size:</p>
                    <div className="grid grid-cols-4 gap-2">
                      {['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`py-2 px-3 text-sm border-2 rounded-lg font-medium transition-colors ${
                            selectedSize === size
                              ? 'border-gray-900 bg-gray-900 text-white'
                              : 'border-gray-300 text-gray-700 hover:border-gray-900'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Add to Cart Button */}
                  <button
                    onClick={() => {
                      if (selectedSize) {
                        setAddedProducts([...addedProducts, {
                          product: selectedUpsellProduct,
                          size: selectedSize,
                          price: selectedUpsellProduct.price
                        }])
                        // Auto-select exchange method if no method is selected
                        if (!selectedMethod) {
                          setSelectedMethod('exchange')
                          setCollectedData({ ...collectedData, returnMethod: 'exchange' })
                        }
                        setSelectedUpsellProduct(null)
                        setSelectedSize(null)
                      }
                    }}
                    disabled={!selectedSize}
                    className={`w-full py-3 text-sm rounded-lg font-medium ${
                      selectedSize
                        ? 'bg-gray-900 text-white hover:bg-gray-800'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    Select
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
    )
  }


  // Item Summary View (intermediary page after completing flow)
  const renderItemSummary = () => {
    const getMethodLabel = () => {
      switch (selectedMethod) {
        case 'exchange':
          return 'Variant exchange'
        case 'store_credit':
          return 'Store credit'
        case 'refund':
          return 'Refund'
        default:
          return 'Return'
      }
    }

    const restartFlow = () => {
      // Reset all flow state and restart from item preview
      setCurrentNodeId(null)
      setFlowHistory([])
      setCollectedData({})
      setSelectedMultipleChoiceOption(null)
      setSelectedEligibilityOption(null)
      setSelectedReturnReason(null)
      setInputValue('')
      setPhotoUploaded(false)
      navigateToView('item-preview')
    }

    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            {/* Back Button */}
            <button
              onClick={() => navigateToView('item-preview')}
              className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
              </svg>
            </button>

            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="text-lg font-bold text-gray-900 mb-2">Return details</h1>
              <p className="text-sm text-gray-600">Add the return details for each item.</p>
            </div>

            {/* Item Card with Tags */}
            <div className="border border-gray-200 rounded-xl p-4 mb-6">
              {/* Item Info */}
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-gray-100">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center flex-1">
                  <p className="text-sm font-medium text-gray-900 mb-1">Power Bra®</p>
                  <p className="text-xs text-gray-600 mb-2">${orderData.price.toFixed(2)} / Color: Ecru</p>
                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Ready for return
                    </span>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {getMethodLabel()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Edit Button */}
              <button
                onClick={restartFlow}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Sticky Footer with Buttons */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-4">
            <div className="flex gap-3">
              <button
                onClick={() => navigateToView('method-selection')}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => navigateToView('address-confirmation')}
                className="flex-1 px-4 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="h-full w-full overflow-y-auto bg-white flex justify-center">
        <div className="w-full max-w-2xl p-12">
          {/* Back Button */}
          <button
            onClick={() => navigateToView('item-preview')}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
            </svg>
          </button>

          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-xl font-bold text-gray-900 mb-2">Return details</h1>
            <p className="text-gray-600">Add the return details for each item.</p>
          </div>

          {/* Item Card with Tags */}
          <div className="border border-gray-200 rounded-xl p-6 mb-12">
            <div className="flex items-center gap-6">
              {/* Item Info */}
              <div className="flex items-start gap-4 flex-1">
                <div className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-gray-100">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col justify-center flex-1">
                  <p className="text-base font-medium text-gray-900 mb-1">Power Bra®</p>
                  <p className="text-xs text-gray-600 mb-2">${orderData.price.toFixed(2)} / Color: Ecru</p>
                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Ready for return
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {getMethodLabel()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Edit Button */}
              <button
                onClick={restartFlow}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => navigateToView('method-selection')}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => navigateToView('address-confirmation')}
                className="px-6 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Address Confirmation View
  const renderAddressConfirmation = () => {
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
          {/* Back Button */}
          <button
            onClick={() => navigateToView('item-summary')}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
            </svg>
          </button>

          {/* Content Container */}
          <div className="flex flex-col gap-12 mb-12">
            {/* Header */}
            <div className="text-center">
              <h1 className="text-xl font-bold text-gray-900 mb-2">Confirm address</h1>
              <p className="text-gray-600">Make sure the information below is correct.</p>
            </div>

            {/* Address Cards */}
            <div className="flex flex-col gap-4">
              {/* Returning From Address */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <p className="text-sm font-semibold text-gray-900">Returning items from:</p>
                  {isEditingReturnAddress ? (
                    <button 
                      onClick={() => setIsEditingReturnAddress(false)}
                      className="px-4 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-xs"
                    >
                      Save
                    </button>
                  ) : (
                    <button 
                      onClick={() => setIsEditingReturnAddress(true)}
                      className="px-4 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-xs"
                    >
                      Edit
                    </button>
                  )}
                </div>
                
                {isEditingReturnAddress ? (
                  <div className="flex flex-col gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Full name</label>
                      <input
                        type="text"
                        value={returnAddress.name}
                        onChange={(e) => setReturnAddress({ ...returnAddress, name: e.target.value })}
                        placeholder="John Doe"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Street address</label>
                      <input
                        type="text"
                        value={returnAddress.street}
                        onChange={(e) => setReturnAddress({ ...returnAddress, street: e.target.value })}
                        placeholder="123 Main Street"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">City, State ZIP</label>
                      <input
                        type="text"
                        value={returnAddress.city}
                        onChange={(e) => setReturnAddress({ ...returnAddress, city: e.target.value })}
                        placeholder="San Francisco, CA 94102"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                      <input
                        type="text"
                        value={returnAddress.country}
                        onChange={(e) => setReturnAddress({ ...returnAddress, country: e.target.value })}
                        placeholder="United States"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-gray-600">{returnAddress.name}</p>
                    <p className="text-sm text-gray-600">{returnAddress.street}</p>
                    <p className="text-sm text-gray-600">{returnAddress.city}</p>
                    <p className="text-sm text-gray-600">{returnAddress.country}</p>
                  </div>
                )}
              </div>

              {/* Shipping To Address (for exchanges) */}
              {selectedMethod === 'exchange' && (
                <div className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <p className="text-sm font-semibold text-gray-900">Shipping new items to:</p>
                    {isEditingShippingAddress ? (
                      <button 
                        onClick={() => setIsEditingShippingAddress(false)}
                        className="px-4 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-xs"
                      >
                        Save
                      </button>
                    ) : (
                      <button 
                        onClick={() => setIsEditingShippingAddress(true)}
                        className="px-4 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-xs"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                  
                  {isEditingShippingAddress ? (
                    <div className="flex flex-col gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Full name</label>
                        <input
                          type="text"
                          value={shippingAddress.name}
                          onChange={(e) => setShippingAddress({ ...shippingAddress, name: e.target.value })}
                          placeholder="John Doe"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Street address</label>
                        <input
                          type="text"
                          value={shippingAddress.street}
                          onChange={(e) => setShippingAddress({ ...shippingAddress, street: e.target.value })}
                          placeholder="123 Main Street"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">City, State ZIP</label>
                        <input
                          type="text"
                          value={shippingAddress.city}
                          onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                          placeholder="San Francisco, CA 94102"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                        <input
                          type="text"
                          value={shippingAddress.country}
                          onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                          placeholder="United States"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <p className="text-sm text-gray-600">{shippingAddress.name}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.street}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.city}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.country}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-3 py-3">
            <div className="flex gap-3">
              <button
                onClick={() => navigateToView('item-summary')}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => navigateToView('review')}
                className="flex-1 px-4 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )
    }

    // Desktop layout
    return (
      <div className="h-full w-full overflow-y-auto bg-white flex justify-center">
        <div className="w-full max-w-2xl p-12">
          {/* Back Button */}
          <button
            onClick={() => navigateToView('item-summary')}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 12H5M5 12l7 7m-7-7l7-7" />
            </svg>
          </button>

          {/* Content Container */}
          <div className="flex flex-col gap-12 mb-12">
            {/* Header */}
            <div className="text-center">
              <h1 className="text-xl font-bold text-gray-900 mb-2">Confirm address</h1>
              <p className="text-gray-600">Make sure the information below is correct.</p>
            </div>

            {/* Address Cards */}
            <div className="flex flex-col gap-4">
              {/* Returning From Address */}
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-start justify-between mb-4">
                  <p className="text-sm font-semibold text-gray-900">Returning items from:</p>
                  {isEditingReturnAddress ? (
                    <button 
                      onClick={() => setIsEditingReturnAddress(false)}
                      className="px-4 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-xs"
                    >
                      Save
                    </button>
                  ) : (
                    <button 
                      onClick={() => setIsEditingReturnAddress(true)}
                      className="px-4 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-xs"
                    >
                      Edit
                    </button>
                  )}
                </div>
                
                {isEditingReturnAddress ? (
                  <div className="flex flex-col gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Full name</label>
                      <input
                        type="text"
                        value={returnAddress.name}
                        onChange={(e) => setReturnAddress({...returnAddress, name: e.target.value})}
                        placeholder="John Doe"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Street address</label>
                      <input
                        type="text"
                        value={returnAddress.street}
                        onChange={(e) => setReturnAddress({...returnAddress, street: e.target.value})}
                        placeholder="123 Main Street"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">City, State ZIP</label>
                      <input
                        type="text"
                        value={returnAddress.city}
                        onChange={(e) => setReturnAddress({...returnAddress, city: e.target.value})}
                        placeholder="San Francisco, CA 94102"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                      <input
                        type="text"
                        value={returnAddress.country}
                        onChange={(e) => setReturnAddress({...returnAddress, country: e.target.value})}
                        placeholder="United States"
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-gray-600">{returnAddress.name}</p>
                    <p className="text-sm text-gray-600">{returnAddress.street}</p>
                    <p className="text-sm text-gray-600">{returnAddress.city}</p>
                    <p className="text-sm text-gray-600">{returnAddress.country}</p>
                  </div>
                )}
              </div>

              {/* Shipping To Address */}
              {selectedMethod === 'exchange' && (
                <div className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <p className="text-sm font-semibold text-gray-900">Shipping new items to:</p>
                    {isEditingShippingAddress ? (
                      <button 
                        onClick={() => setIsEditingShippingAddress(false)}
                        className="px-4 py-1.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-xs"
                      >
                        Save
                      </button>
                    ) : (
                      <button 
                        onClick={() => setIsEditingShippingAddress(true)}
                        className="px-4 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-xs"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                  
                  {isEditingShippingAddress ? (
                    <div className="flex flex-col gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Full name</label>
                        <input
                          type="text"
                          value={shippingAddress.name}
                          onChange={(e) => setShippingAddress({...shippingAddress, name: e.target.value})}
                          placeholder="John Doe"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Street address</label>
                        <input
                          type="text"
                          value={shippingAddress.street}
                          onChange={(e) => setShippingAddress({...shippingAddress, street: e.target.value})}
                          placeholder="123 Main Street"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">City, State ZIP</label>
                        <input
                          type="text"
                          value={shippingAddress.city}
                          onChange={(e) => setShippingAddress({...shippingAddress, city: e.target.value})}
                          placeholder="San Francisco, CA 94102"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Country</label>
                        <input
                          type="text"
                          value={shippingAddress.country}
                          onChange={(e) => setShippingAddress({...shippingAddress, country: e.target.value})}
                          placeholder="United States"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <p className="text-sm text-gray-600">{shippingAddress.name}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.street}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.city}</p>
                      <p className="text-sm text-gray-600">{shippingAddress.country}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-6 border-t border-gray-200">
            <div className="flex items-center justify-between gap-4">
              <button
                onClick={() => navigateToView('item-summary')}
                className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium text-sm"
              >
                Previous page
              </button>
              <button
                onClick={() => navigateToView('review')}
                className="px-6 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Review View
  const renderReview = () => {
    // Get actual bonus amounts from return node configuration
    const returnNode = flowNodes.find(n => n.type === 'return')
    const returnOptions = (returnNode?.data as any)?.config?.returnOptions || []
    
    // Check if manual review was in the flow
    const hasManualReview = flowNodes.some(n => n.type === 'manual_review')
    
    // No tax applied
    const regularValue = orderData.price
    
    // Calculate return value and new order value
    const exchangeOption = returnOptions.find((opt: any) => opt.type === 'exchange')
    const bonus = exchangeOption?.adjustmentAmount || 0
    const isPercent = exchangeOption?.adjustmentType === 'percent'
    const returnValue = isPercent 
      ? regularValue * (1 + bonus / 100)
      : regularValue + bonus
    
    // Calculate total cost of selected upsell products
    const upsellProductsTotal = addedProducts.reduce((sum, product) => sum + product.price, 0)
    
    // New order value is just the upsell products (not including the base return value)
    const newOrderValue = upsellProductsTotal
    
    // Subtotal is new order value minus return value (amount owed or credit remaining)
    // Never show negative if return value covers it - just show 0
    const subtotal = Math.max(0, newOrderValue - returnValue)
    
    const getMethodLabel = () => {
      switch (selectedMethod) {
        case 'exchange': return 'Variant exchange'
        case 'store_credit': return 'Store credit'
        case 'refund': return 'Refund'
        default: return 'Exchange'
      }
    }
    
    // Mobile version with sticky footer
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            {/* Back Button */}
            <button
              onClick={() => navigateToView('address-confirmation')}
              className="mb-4 text-gray-600 hover:text-gray-900"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Header */}
            <h1 className="text-xl font-semibold text-gray-900 mb-6">Review your return</h1>

            {/* What you're returning */}
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">What you're returning</h2>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-lg flex-shrink-0 overflow-hidden bg-gray-100">
                  <img 
                    src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                    alt="Power Bra®"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-900">Power Bra®</p>
                      <p className="text-xs text-gray-600 mt-1">Size: S</p>
                      <span className="inline-block mt-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-medium rounded-full">
                        {getMethodLabel()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900">${orderData.price.toFixed(2)}</p>
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-gray-500">The amounts listed below are estimates and may change upon processing if packages have been used or open.</p>
            </div>

            {/* Your new items */}
            {selectedMethod === 'exchange' && addedProducts.length > 0 && (
              <div className="mb-6">
                <h2 className="text-sm font-semibold text-gray-900 mb-3">Your new items</h2>
                <div className="space-y-3">
                  {addedProducts.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="relative w-12 h-12 flex-shrink-0">
                        <img 
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover object-top rounded-lg border border-gray-200"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                            <p className="text-xs text-gray-600 mt-1">Size: {item.size}</p>
                          </div>
                          <p className="text-sm font-medium text-gray-900">${item.price.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Shipping information */}
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Shipping information</h2>
              <div className="space-y-3">
                <div className="border border-gray-200 rounded-lg p-3">
                  <p className="text-xs font-semibold text-gray-900 mb-2">Returning items from:</p>
                  <div className="text-xs text-gray-600 space-y-0.5">
                    <p>{returnAddress.name}</p>
                    <p>{returnAddress.street}</p>
                    <p>{returnAddress.city}</p>
                    <p>{returnAddress.country}</p>
                  </div>
                </div>
                {selectedMethod === 'exchange' && (
                  <div className="border border-gray-200 rounded-lg p-3">
                    <p className="text-xs font-semibold text-gray-900 mb-2">Shipping new items to:</p>
                    <p className="text-xs text-gray-600">Same as returning items from.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Shipment method */}
            <div className="mb-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-2">Shipment method</h2>
              <p className="text-sm font-medium text-gray-700">Box and ship it back to us</p>
              <p className="text-xs text-gray-500 mt-1">Print a shipping label and bring it to a carrier</p>
            </div>

            {/* Summary */}
            <div className="border-t border-gray-200 pt-6">
              <h2 className="text-base font-semibold text-gray-900 mb-4">Summary</h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-medium text-gray-700">Return value</p>
                  <p className="text-sm text-gray-600">${returnValue.toFixed(2)}</p>
                </div>
                
                {selectedMethod === 'exchange' && addedProducts.length > 0 && (
                  <>
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-medium text-gray-700">New order</p>
                      {addedProducts.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-start pl-3">
                          <p className="text-xs text-gray-600 line-clamp-1 flex-1">{item.product.name}</p>
                          <p className="text-xs text-gray-600 flex-shrink-0 ml-2">${item.price.toFixed(2)}</p>
                        </div>
                      ))}
                      <div className="flex justify-between items-center border-t border-gray-200 pt-2">
                        <p className="text-sm font-medium text-gray-700">Total new items</p>
                        <p className="text-sm text-gray-600">${newOrderValue.toFixed(2)}</p>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-200 pt-3">
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-700">Subtotal</p>
                        <p className="text-sm font-semibold text-gray-900">${subtotal.toFixed(2)}</p>
                      </div>
                    </div>

                    {hasManualReview && subtotal > 0 && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                        <div className="flex gap-2">
                          <svg className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <div className="text-xs text-blue-900">
                            <p className="font-semibold mb-0.5">Payment Authorization Required</p>
                            <p className="leading-snug">If approved, we'll charge the credit card on file ${subtotal.toFixed(2)}. If not approved, no charges will appear.</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Exchange type */}
                    <div className="border-t border-gray-200 pt-3">
                      <p className="text-xs text-gray-500 leading-snug">
                        Your return will be processed as a standard exchange. Ship your return before new items are sent.
                      </p>
                    </div>

                    {/* Payment method */}
                    {(subtotal > 0 || (selectedMethod === 'exchange' && addedProducts.length === 0)) && (
                      <div className="border-t border-gray-200 pt-3">
                        <h3 className="text-sm font-semibold text-gray-900 mb-2">Payment method</h3>
                        <div className="border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-5 bg-gradient-to-r from-blue-600 to-blue-400 rounded flex items-center justify-center">
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 4v8h16V8H4zm2 2h8v2H6v-2z" />
                                </svg>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-gray-900">•••• •••• •••• 4242</p>
                                <p className="text-[10px] text-gray-500">Exp 12/25</p>
                              </div>
                            </div>
                            <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">Change</button>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {subtotal > 0 
                            ? `You'll be charged $${subtotal.toFixed(2)} after your return is processed.`
                            : (selectedMethod as any) === 'refund'
                              ? `Your refund of $${returnValue.toFixed(2)} will be credited to this card.`
                              : 'Your exchange will be processed using this card if additional payment is needed.'
                          }
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white px-4 py-4" style={{ minHeight: 'auto', maxHeight: 'fit-content' }}>
            <button
              onClick={() => navigateToView('confirmation')}
              className="w-full px-6 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
            >
              Submit return
            </button>
          </div>
        </div>
      )
    }

    // Desktop version
    return (
      <div className="h-full w-full overflow-y-auto bg-white flex flex-col">
        {/* Main Content - Two Column Layout */}
        <div className="flex-1 flex justify-center px-12 pt-8 pb-12">
          <div className="flex gap-28 w-full max-w-[1400px]">
            {/* Left Column - Review Details */}
            <div className="flex-1 min-w-[600px]">
              {/* Header with Back Button */}
              <div className="flex items-center gap-8 mb-8">
                <button
                  onClick={() => navigateToView('address-confirmation')}
                  className="text-gray-600 hover:text-gray-900"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <h1 className="text-2xl font-semibold text-gray-900">Review your return</h1>
              </div>

              <div className="pl-24 max-w-[649px]">
                {/* What you're returning */}
                <div className="border-b border-gray-200 py-6">
                  <h2 className="text-base font-semibold text-gray-900 mb-4">What you're returning</h2>
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-14 h-14 rounded-lg flex-shrink-0 overflow-hidden bg-gray-100">
                      <img 
                        src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                        alt="Power Bra®"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{orderData.productName || 'Power Bra®'}</p>
                          <p className="text-xs text-gray-600 mt-1">Size: S</p>
                          <div className="flex gap-2 mt-2">
                            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                              {getMethodLabel()}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm font-medium text-gray-900">${regularValue.toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    The amounts listed below are estimates and may change upon processing if packages have been used or open.
                  </p>
                </div>

                {/* Your new items (for exchange) */}
                {selectedMethod === 'exchange' && addedProducts.length > 0 && (
                  <div className="border-b border-gray-200 py-6">
                    <h2 className="text-base font-semibold text-gray-900 mb-4">Your new items</h2>
                    <div className="space-y-4">
                      {addedProducts.map((item, index) => (
                        <div key={index} className="flex items-start gap-3">
                          <div className="relative w-14 h-14 flex-shrink-0">
                            <img 
                              src={item.product.image} 
                              alt={item.product.name}
                              className="w-full h-full object-cover object-top rounded-lg border border-gray-200"
                            />
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.product.name}</p>
                                <p className="text-xs text-gray-600 mt-1">Size: {item.size}</p>
                              </div>
                              <p className="text-sm font-medium text-gray-900">${item.price.toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Shipping information */}
                <div className="border-b border-gray-200 py-6">
                  <h2 className="text-base font-semibold text-gray-900 mb-4">Shipping information</h2>
                  <div className="flex gap-3">
                    <div className="flex-1 border border-gray-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-900 mb-2">Returning items from:</p>
                      <div className="text-xs text-gray-600 space-y-0.5">
                        <p>Ben Woodward</p>
                        <p>426 East Brewster Drive</p>
                        <p>Draper, Utah 84020</p>
                        <p>United States</p>
                      </div>
                    </div>
                    {selectedMethod === 'exchange' && (
                      <div className="flex-1 border border-gray-200 rounded-lg p-3">
                        <p className="text-xs font-semibold text-gray-900 mb-2">Shipping new items to:</p>
                        <p className="text-xs text-gray-600">Same as returning items from.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Shipment method */}
                <div className="border-b border-gray-200 py-6">
                  <h2 className="text-base font-semibold text-gray-900 mb-3">Shipment method</h2>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Box and ship it back to us</p>
                    <p className="text-xs text-gray-500 mt-1">Print a shipping label and bring it to a carrier</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Summary Sidebar */}
            <div className="w-[375px] flex-shrink-0">
              <div className="border border-gray-200 rounded-xl p-6 sticky top-12">
                <div className="flex flex-col gap-4">
                  <h2 className="text-base font-semibold text-gray-900">Summary</h2>
                  
                  {/* Return value section */}
                  <div className="flex justify-between items-center">
                    <button className="flex items-center gap-1 px-0 text-sm font-medium text-gray-700 hover:text-gray-900">
                      Return value
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    <p className="text-sm text-gray-600">${returnValue.toFixed(2)}</p>
                  </div>

                  {/* New order section (for exchange) */}
                  {selectedMethod === 'exchange' && addedProducts.length > 0 && (
                    <>
                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium text-gray-700">New order</p>
                        {addedProducts.map((item, index) => (
                          <div key={index} className="flex justify-between items-start pl-3">
                            <p className="text-xs text-gray-600 line-clamp-1">{item.product.name}</p>
                            <p className="text-xs text-gray-600 flex-shrink-0 ml-2">${item.price.toFixed(2)}</p>
                          </div>
                        ))}
                        <div className="flex justify-between items-center border-t border-gray-200 pt-2 mt-1">
                          <p className="text-sm font-medium text-gray-700">Total new items</p>
                          <p className="text-sm text-gray-600">${upsellProductsTotal.toFixed(2)}</p>
                        </div>
                      </div>

                      <hr className="border-gray-200" />

                      {/* Subtotal (only for exchange with products) */}
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-700">Subtotal</p>
                        <p className="text-sm font-semibold text-gray-900">${subtotal.toFixed(2)}</p>
                      </div>
                    </>
                  )}
                  
                  {/* Manual review notice */}
                  {hasManualReview && selectedMethod === 'exchange' && addedProducts.length > 0 && subtotal > 0 && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <div className="flex gap-2">
                        <svg className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="text-xs text-blue-900">
                          <p className="font-semibold mb-0.5">Payment Authorization Required</p>
                          <p className="leading-snug">If approved, we'll charge the credit card on file ${Math.abs(subtotal).toFixed(2)}. If not approved, no charges will appear.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment section */}
                {((subtotal > 0 && (selectedMethod === 'exchange' || selectedMethod === 'refund')) || selectedMethod === 'refund') && (
                  <>
                    <hr className="border-gray-200 my-4" />
                    <div className="flex flex-col gap-3">
                      <h3 className="text-sm font-semibold text-gray-900">Payment method</h3>
                      <div className="border border-gray-200 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-6 bg-gradient-to-r from-blue-600 to-blue-400 rounded flex items-center justify-center">
                              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 4v8h16V8H4zm2 2h8v2H6v-2z"/>
                              </svg>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-900">•••• •••• •••• 4242</p>
                              <p className="text-xs text-gray-500">Exp 12/25</p>
                            </div>
                          </div>
                          <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                            Change
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">
                        {subtotal > 0 
                          ? `You'll be charged $${subtotal.toFixed(2)} after your return is processed.`
                          : selectedMethod === 'refund'
                          ? `Your refund of $${returnValue.toFixed(2)} will be credited to this card.`
                          : `Your exchange will be processed using this card if additional payment is needed.`
                        }
                      </p>
                    </div>
                  </>
                )}

                {/* Submit button */}
                <div className="flex mt-4">
                  <button
                    onClick={() => navigateToView('confirmation')}
                    className="flex-1 px-6 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-medium text-sm"
                  >
                    Submit return
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Confirmation View - Orders List
  const renderConfirmation = () => {
    // Mobile version
    if (deviceMode === 'mobile') {
      return (
        <div className="h-full w-full flex flex-col">
          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6 bg-white">
            {/* Header */}
            <div className="mb-6">
              <h1 className="text-xl font-semibold text-gray-900 mb-1">Orders</h1>
              <p className="text-xs text-gray-500">Start a return, or file a claim</p>
            </div>

            {/* Search Input */}
            <div className="mb-4 relative">
              <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search orders..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-gray-900"
              />
            </div>

            {/* Filter and Results */}
            <div className="flex items-center justify-between mb-4">
              <button className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-900 hover:bg-gray-50 flex items-center gap-1">
                Last 6 months
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <p className="text-xs text-gray-500">
                <span className="font-semibold text-gray-900">1</span> result
              </p>
            </div>

            {/* Order Card */}
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Order Header */}
              <div className="bg-gray-50 p-4">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-semibold text-gray-900">Order #{orderData.orderNumber || '10297'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1 text-xs text-gray-600 mb-3">
                  <span>Online Store</span>
                  <svg className="w-0.5 h-0.5" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="12" r="8" />
                  </svg>
                  <span>Oct 1, 2025</span>
                </div>
                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => navigateToView('order-details')}
                    className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-800"
                  >
                    Start a return
                  </button>
                </div>
              </div>

              {/* Order Item */}
              <div className="bg-white p-4 border-t border-gray-200">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-14 h-14 rounded-lg flex-shrink-0 overflow-hidden bg-gray-100">
                    <img 
                      src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                      alt="Power Bra®"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-medium text-gray-900">Power Bra®</p>
                        <p className="text-xs text-gray-500 mt-0.5">Size: S • Qty: 1</p>
                      </div>
                      <p className="text-sm font-medium text-gray-900">$29.99</p>
                    </div>
                  </div>
                </div>

                {/* Return Status Banner */}
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-start gap-2">
                  <svg className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-gray-900 mb-0.5">Return in progress</p>
                    <p className="text-xs text-gray-600 mb-1">Your return is waiting to be processed.</p>
                    <button className="text-xs text-blue-600 underline hover:no-underline font-medium">
                      View return details
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }

    // Desktop version
    return (
      <div className="h-full w-full overflow-y-auto bg-white flex justify-center p-4">
        <div className="w-full max-w-3xl my-12 mx-4 flex flex-col gap-12">
          {/* Header */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <p className="text-2xl font-semibold text-gray-900">Orders</p>
            </div>
            <p className="text-sm text-gray-600">Start a return, or file a claim</p>
          </div>

          {/* Filters Row */}
          <div className="flex justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              {/* Time Filter Dropdown */}
              <button className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-medium text-gray-900 hover:bg-gray-50 flex items-center gap-2">
                Last 6 months
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <p className="text-xs text-gray-600">
                Showing <span className="font-semibold">1 results</span>
              </p>
            </div>
            
            {/* Search Input */}
            <div className="relative">
              <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search orders..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          {/* Order Card */}
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            {/* Order Header */}
            <div className="bg-gray-50 p-8 flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <p className="text-lg font-semibold text-gray-900">Order #{orderData.orderNumber || '10297'}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigateToView('order-details')}
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-medium hover:bg-gray-800"
                  >
                    Start a return
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>Online Store</span>
                <svg className="w-1 h-1" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="8" />
                </svg>
                <span>Ordered: Oct 1, 2025</span>
                <svg className="w-1 h-1" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="8" />
                </svg>
                <button className="text-gray-900 underline hover:no-underline">View order details</button>
              </div>
            </div>

            {/* Table Header */}
            <div className="flex items-center border-t border-b border-gray-200 bg-white">
              <div className="flex-1 px-8 py-3">
                <p className="text-sm text-gray-600">Item</p>
              </div>
              <div className="w-24 py-3">
                <p className="text-sm text-gray-600">Quantity</p>
              </div>
              <div className="w-24 py-3">
                <p className="text-sm text-gray-600">Price</p>
              </div>
            </div>

            {/* Item Row with Return In Progress Status */}
            <div className="border-b border-gray-200">
              <div className="flex items-center">
                <div className="flex-1 px-8 py-4">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-lg flex-shrink-0 overflow-hidden bg-gray-100">
                      <img 
                        src="/Power_Bra_-_Ecru_abd1257a-e303-4a38-92a0-a15a3a423808.webp" 
                        alt="Power Bra®"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex flex-col justify-center">
                      <p className="text-sm font-medium text-gray-900">{orderData.productName || 'Power Bra®'}</p>
                      <p className="text-xs text-gray-600">S</p>
                    </div>
                  </div>
                </div>
                <div className="w-24 py-4">
                  <p className="text-sm text-gray-600">1</p>
                </div>
                <div className="w-24 py-4">
                  <p className="text-sm text-gray-600">${orderData.price.toFixed(2)}</p>
                </div>
              </div>
              
              {/* Status Banner */}
              <div className="bg-white px-8 py-4 flex items-start gap-3">
                <svg className="w-6 h-6 text-orange-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-semibold text-gray-900">Return in progress</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm text-gray-600">Your return is waiting to be processed.</p>
                    <button className="text-sm text-blue-600 underline hover:no-underline">View return details</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Flow Modal
  const renderFlowModal = () => {
    const currentNode = flowNodes.find(n => n.id === currentNodeId)
    const isRejectNode = currentNode?.type === 'reject'
    
    if (deviceMode === 'mobile') {
      // Mobile: Display within the phone frame (no separate overlay)
      return (
        <div className="h-full w-full flex flex-col bg-white">
          {/* Node content - nodes handle their own scrolling and sticky footers */}
          {renderCurrentNode()}
        </div>
      )
    }
    
    // Desktop: Modal
    return (
      <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50">
        <div className="relative w-[600px] h-[80vh] bg-white rounded-lg shadow-2xl overflow-hidden flex flex-col">
          {/* Close button */}
          <button
            onClick={() => {
              setIsModalOpen(false)
              // If on reject node, go back to order details, otherwise go to item preview
              navigateToView(isRejectNode ? 'order-details' : 'item-preview')
            }}
            className="absolute top-4 right-4 z-10 text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          {/* Modal content - let the node handle its own scrolling */}
          <div className="flex-1 overflow-hidden">
            {renderCurrentNode()}
          </div>
        </div>
      </div>
    )
  }

  // Desktop header component
  const renderDesktopHeader = () => (
    <div className="flex-shrink-0 bg-white border-b border-gray-200">
      <div className="flex items-center max-w-6xl mx-auto relative px-12 py-4">
        {/* Empty space for balance */}
        <div className="flex-1"></div>
        
        {/* Logo - Center */}
        <div className="absolute left-1/2 transform -translate-x-1/2">
          {portalUISettings.logoUrl ? (
            <img src={portalUISettings.logoUrl} alt="Store Logo" className="h-10 object-contain" />
          ) : (
            <span className="text-base font-semibold text-gray-900">YOUR LOGO</span>
          )}
        </div>
        
        {/* Account Section - Right */}
        <div className="flex-1 flex justify-end relative">
          <button 
            onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
            className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{orderData.customerName || 'John Doe'}</p>
              <p className="text-xs text-gray-500">{orderData.customerEmail || 'john.doe@example.com'}</p>
            </div>
            <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <svg 
              className={`w-4 h-4 text-gray-700 transition-transform ${isAccountDropdownOpen ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {/* Dropdown Menu */}
          {isAccountDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              <button 
                onClick={() => {
                  setIsAccountDropdownOpen(false)
                  // Handle navigation
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-t-lg"
              >
                My orders
              </button>
              <button 
                onClick={() => {
                  setIsAccountDropdownOpen(false)
                  // Handle navigation
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                My account
              </button>
              <button 
                onClick={() => {
                  setIsAccountDropdownOpen(false)
                  // Handle logout
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-b-lg"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  // Wrapper for desktop views with header
  const renderDesktopWrapper = (content: React.ReactNode) => {
    if (deviceMode !== 'desktop') return content
    
    return (
      <div className="h-full w-full flex flex-col bg-white overflow-hidden">
        {renderDesktopHeader()}
        <div className="flex-1 overflow-y-auto min-h-0">
          {content}
        </div>
      </div>
    )
  }

  // Wrapper for mobile views with iPhone frame
  const renderMobileWrapper = (content: React.ReactNode) => {
    if (deviceMode !== 'mobile') return content
    
    return (
      <div className="mobile-container h-full w-full bg-white flex flex-col overflow-hidden">
        {/* iPhone Status Bar Area */}
        <div className="flex-shrink-0 bg-white pt-2 pb-1 px-6 relative z-10">
          <div className="flex justify-between items-start">
            {/* Time - Left Side */}
            <div className="flex-1 flex items-center">
              <span className="text-sm font-semibold text-black">{currentTime}</span>
            </div>
            
            {/* Dynamic Island - Center */}
            <div className="flex-shrink-0 mx-4">
              <div className="w-28 h-6 bg-black rounded-full border border-gray-300" 
                   style={{ boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)' }} />
            </div>
            
            {/* Status Icons - Right Side */}
            <div className="flex-1 flex items-center justify-end gap-1 text-black">
              <svg className="w-4 h-3" fill="currentColor" viewBox="0 0 16 12">
                <path d="M1.5 4.5h1v3h-1v-3zm2 1.5h1v1.5h-1V6zm2-1.5h1v3h-1v-3zm2 .5h1v2.5h-1V5zm2-1.5h1v4h-1v-4z"/>
              </svg>
              <svg className="w-6 h-3" fill="currentColor" viewBox="0 0 24 12">
                <rect x="0" y="3" width="18" height="6" rx="2"/>
                <rect x="19" y="4" width="2" height="4" rx="1"/>
                <rect x="21" y="5" width="3" height="2"/>
              </svg>
            </div>
          </div>
        </div>
        
        {/* Header with Logo and Account Menu */}
        <div className="flex-shrink-0 bg-white border-b border-gray-200 px-3 py-2 relative">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex-1"></div>
            <div className="flex-1 flex justify-center">
              {portalUISettings.logoUrl ? (
                <img src={portalUISettings.logoUrl} alt="Store Logo" className="h-8 object-contain" />
              ) : (
                <span className="text-sm font-semibold text-gray-900">YOUR LOGO</span>
              )}
            </div>
            
            {/* Account Icon */}
            <div className="flex-1 flex justify-end relative">
              <button 
                onClick={() => setIsAccountDropdownOpen(!isAccountDropdownOpen)}
                className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
              >
                <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </button>
              
              {/* Dropdown Menu */}
              {isAccountDropdownOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <button 
                    onClick={() => {
                      setIsAccountDropdownOpen(false)
                      // Handle navigation
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    My orders
                  </button>
                  <button 
                    onClick={() => {
                      setIsAccountDropdownOpen(false)
                      // Handle logout
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Content Area */}
        <div className="flex-1 bg-white overflow-hidden relative">
          {content}
        </div>
        
        {/* Safari Browser UI - Medium Dark Theme */}
        <div className="flex-shrink-0 bg-gray-700 px-3 pt-1 pb-0.5" style={{ borderTop: '0.5px solid rgba(0,0,0,0.2)' }}>
          {/* Address Bar */}
          <div className="bg-gray-500 rounded-lg px-4 py-2 mb-1.5 flex items-center justify-between gap-2 shadow-sm">
            <span className="text-xs text-gray-100 flex-1 text-center">example-store.com</span>
            <svg className="w-4 h-4 text-gray-300 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          
          {/* Navigation Buttons */}
          <div className="flex items-center justify-around pb-1">
            {/* Back */}
            <button className="p-1">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            
            {/* Forward */}
            <button className="p-1">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            
            {/* Share */}
            <button className="p-1">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
            </button>
            
            {/* Bookmarks */}
            <button className="p-1">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </button>
            
            {/* Tabs */}
            <button className="p-1 relative">
              <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} />
                <rect x="7" y="7" width="10" height="10" rx="1" strokeWidth={2} />
              </svg>
            </button>
          </div>
        </div>
        
        {/* iPhone Home Indicator */}
        <div className="flex-shrink-0 bg-gray-700 py-1 flex justify-center">
          <div className="w-32 h-0.5 bg-gray-800 rounded-full opacity-60" />
        </div>
      </div>
    )
  }

  // Loading spinner component
  const renderLoadingSpinner = () => (
    <div className="flex items-center justify-center h-full w-full bg-white">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
    </div>
  )

  // Main render
  return (
    <div className="h-full w-full">
      {isPageTransitioning ? (
        deviceMode === 'mobile' ? renderMobileWrapper(renderLoadingSpinner()) : renderDesktopWrapper(renderLoadingSpinner())
      ) : (
        <>
          {currentView === 'login' && (deviceMode === 'mobile' ? renderLogin() : renderLogin())}
          {currentView === 'order-details' && renderOrderDetails()}
          {currentView === 'item-selection' && (deviceMode === 'mobile' ? renderMobileWrapper(renderItemSelection()) : renderDesktopWrapper(renderItemSelection()))}
          {currentView === 'item-preview' && (deviceMode === 'mobile' ? renderMobileWrapper(renderItemPreview()) : renderDesktopWrapper(renderItemPreview()))}
          {currentView === 'method-selection' && (deviceMode === 'mobile' ? renderMobileWrapper(renderMethodSelection()) : renderDesktopWrapper(renderMethodSelection()))}
          {currentView === 'item-summary' && (deviceMode === 'mobile' ? renderMobileWrapper(renderItemSummary()) : renderDesktopWrapper(renderItemSummary()))}
          {currentView === 'address-confirmation' && (deviceMode === 'mobile' ? renderMobileWrapper(renderAddressConfirmation()) : renderDesktopWrapper(renderAddressConfirmation()))}
          {currentView === 'review' && (deviceMode === 'mobile' ? renderMobileWrapper(renderReview()) : renderDesktopWrapper(renderReview()))}
          {currentView === 'confirmation' && (deviceMode === 'mobile' ? renderMobileWrapper(renderConfirmation()) : renderDesktopWrapper(renderConfirmation()))}
          {isModalOpen && (deviceMode === 'mobile' ? renderMobileWrapper(renderFlowModal()) : renderDesktopWrapper(renderFlowModal()))}
        </>
      )}
    </div>
  )
}


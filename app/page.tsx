"use client"

import { useState } from 'react'
import CustomerFlowExecutor from '@/components/CustomerFlowExecutor'
import { demoOrder, demoFlowNodes, demoFlowEdges, demoPortalSettings } from '@/lib/demo-data'
import { Button } from '@/components/ui/button'

export default function Home() {
  const [isPortalOpen, setIsPortalOpen] = useState(false)
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop')
  const [isHeaderVisible, setIsHeaderVisible] = useState(true)

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {!isPortalOpen ? (
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Customer Return Portal Demo
            </h1>
            <p className="text-lg text-gray-600 mb-8">
              This is a safe, isolated demo of the customer return portal. All data is pre-configured to pass checks successfully.
            </p>
            
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">Demo Features</h2>
              <ul className="text-left space-y-3 text-gray-700 mb-6">
                <li className="flex items-start gap-2">
                  <svg className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Simple Eligibility Check:</strong> Item condition verification</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Return Reasons:</strong> Multiple options with conditional photo/description requirements</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Return Methods:</strong> Refund, Exchange (+15%), or Store Credit (+10%)</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Device Views:</strong> Test on desktop or mobile device simulation</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span><strong>Pre-configured Data:</strong> Order is set to pass all validation checks</span>
                </li>
              </ul>

              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Choose View Mode</h3>
                <div className="flex gap-4 mb-6 justify-center">
                  <button
                    onClick={() => setDeviceMode('desktop')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all ${
                      deviceMode === 'desktop'
                        ? 'bg-gray-900 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <svg className="w-5 h-5 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Desktop View
                  </button>
                  <button
                    onClick={() => setDeviceMode('mobile')}
                    className={`px-6 py-3 rounded-lg font-medium transition-all ${
                      deviceMode === 'mobile'
                        ? 'bg-gray-900 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <svg className="w-5 h-5 inline-block mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    Mobile View
                  </button>
                </div>

                <Button
                  onClick={() => setIsPortalOpen(true)}
                  className="w-full max-w-md mx-auto bg-gradient-to-r from-gray-800 to-gray-900 hover:from-gray-900 hover:to-black text-white font-semibold py-4 text-lg shadow-xl"
                >
                  Launch Return Portal
                  <svg className="w-5 h-5 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Button>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-left">
              <h3 className="text-lg font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Demo Information
              </h3>
              <p className="text-blue-800 text-sm">
                <strong>Order Number:</strong> {demoOrder.orderNumber}<br />
                <strong>Product:</strong> {demoOrder.productName} (${demoOrder.price})<br />
                <strong>Delivered:</strong> {demoOrder.deliveredDate} (within return window)<br />
                <strong>Demo Credentials:</strong> Use any email/order number to login
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="min-h-screen flex flex-col relative">
          {/* Header with slide animation */}
          <div 
            className={`bg-white border-b border-gray-200 px-6 py-4 relative z-10 transition-transform duration-300 ease-in-out ${
              isHeaderVisible ? 'translate-y-0' : '-translate-y-full'
            }`}
          >
            <div className="max-w-[1920px] mx-auto flex items-center justify-between">
              <button
                onClick={() => setIsPortalOpen(false)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-gray-700 font-medium shadow-sm"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back to Demo Info
              </button>
              <div className="flex items-center gap-4">
                {/* Device Mode Toggle */}
                <div className="flex gap-2 bg-gray-100 rounded-lg p-1">
                  <button
                    onClick={() => setDeviceMode('desktop')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium text-sm transition-all ${
                      deviceMode === 'desktop'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Desktop
                  </button>
                  <button
                    onClick={() => setDeviceMode('mobile')}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium text-sm transition-all ${
                      deviceMode === 'mobile'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                    Mobile
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Tab to toggle header visibility */}
          <button
            onClick={() => setIsHeaderVisible(!isHeaderVisible)}
            className={`fixed left-1/2 -translate-x-1/2 z-[5] bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 ease-in-out rounded-b-md px-3 py-1 ${
              isHeaderVisible ? 'top-[73px]' : 'top-0'
            }`}
            title={isHeaderVisible ? 'Hide header' : 'Show header'}
          >
            <svg 
              className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-300 ${
                isHeaderVisible ? 'rotate-180' : ''
              }`} 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Portal Content */}
          <div className={`flex-1 flex flex-col ${deviceMode === 'mobile' ? 'bg-gray-50 items-center justify-center p-4' : 'bg-white'}`}>
            {deviceMode === 'mobile' ? (
              <div 
                className="max-w-[375px] mx-auto shadow-2xl border-8 border-gray-900 rounded-[2.5rem]"
                style={{
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.05), 0 0 80px rgba(0,0,0,0.2)',
                  maxHeight: 'min(844px, 95vh)'
                }}
              >
                <div className="h-[844px] overflow-hidden rounded-[2rem]">
                  <CustomerFlowExecutor
                    flowNodes={demoFlowNodes}
                    flowEdges={demoFlowEdges}
                    orderData={demoOrder}
                    portalUISettings={demoPortalSettings}
                    onClose={() => setIsPortalOpen(false)}
                    deviceMode={deviceMode}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 w-full">
                <CustomerFlowExecutor
                  flowNodes={demoFlowNodes}
                  flowEdges={demoFlowEdges}
                  orderData={demoOrder}
                  portalUISettings={demoPortalSettings}
                  onClose={() => setIsPortalOpen(false)}
                  deviceMode={deviceMode}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  )
}

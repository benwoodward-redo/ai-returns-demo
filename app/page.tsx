"use client"

import { useState } from 'react'
import CustomerFlowExecutor from '@/components/CustomerFlowExecutor'
import { demoOrder, demoFlowNodes, demoFlowEdges, demoPortalSettings } from '@/lib/demo-data'
import { Button } from '@/components/ui/button'

export default function Home() {
  const [isPortalOpen, setIsPortalOpen] = useState(true)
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
        <div className="h-screen flex flex-col relative overflow-hidden">
          {/* Device Mode Toggle - Fixed Top Right Overlay */}
          <div className="fixed top-6 right-6 z-[100]">
            <div className="bg-[#e5e5e5] border border-[#d6d6d6] rounded-md flex gap-1 p-1">
              <button
                onClick={() => setDeviceMode('mobile')}
                className={`flex items-center justify-center px-3 py-1 rounded transition-all ${
                  deviceMode === 'mobile'
                    ? 'bg-white shadow-sm'
                    : 'bg-transparent hover:bg-gray-200/50'
                }`}
                title="Mobile view"
              >
                <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <line x1="12" y1="18" x2="12.01" y2="18" />
                </svg>
              </button>
              <button
                onClick={() => setDeviceMode('desktop')}
                className={`flex items-center justify-center px-3 py-1 rounded transition-all ${
                  deviceMode === 'desktop'
                    ? 'bg-white shadow-sm'
                    : 'bg-transparent hover:bg-gray-200/50'
                }`}
                title="Desktop view"
              >
                <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
              </button>
            </div>
          </div>
          
          {/* Portal Content */}
          <div className={`flex-1 flex flex-col overflow-hidden ${deviceMode === 'mobile' ? 'bg-gray-50 items-center justify-center p-4' : 'bg-white'}`}>
            {deviceMode === 'mobile' ? (
              <div 
                className="w-[375px] mx-auto shadow-2xl border-[6px] border-gray-900 rounded-[2.5rem] overflow-hidden"
                style={{
                  boxShadow: '0 0 0 1px rgba(0,0,0,0.05), 0 0 80px rgba(0,0,0,0.2)',
                  height: '812px'
                }}
              >
                <div className="h-full w-[363px] overflow-hidden flex">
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
              <div className="flex-1 w-full h-full overflow-hidden">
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

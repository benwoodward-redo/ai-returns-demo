# Customer Return Portal Demo

This is a safe, isolated demo of the customer return portal from the onboarding sequence. It allows you to experiment with the return flow outside of the main repository.

## Features

- ✅ **Complete Customer Portal** - The same portal that opens when you press "Launch Return Portal" in the testing step
- ✅ **Desktop & Mobile Views** - Test the experience on both device types
- ✅ **Simple Demo Flow** - Pre-configured with easy-to-understand eligibility requirements and return reasons
- ✅ **Always Passes** - Demo data is configured to successfully pass all validation checks
- ✅ **Safe to Experiment** - Completely isolated from the main onboarding repo

## Demo Flow

The portal includes:

1. **Login Page** - Simple order lookup (any credentials work in demo)
2. **Order Details** - View order information
3. **Item Selection** - Select items to return
4. **Eligibility Check** - "Is the item unworn with tags still attached?"
5. **Return Reason Selection** - Choose from 6 common reasons:
   - Too small
   - Too large
   - Wrong color
   - Damaged or defective (requires photo + description)
   - Changed my mind
   - Other (requires description)
6. **Return Method Selection** - Choose between:
   - Refund to original payment
   - Exchange (+15% bonus)
   - Store Credit (+10% bonus)
7. **Address Confirmation** - Verify return shipping address
8. **Review & Confirmation** - Complete the return request

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Demo Data

The demo uses pre-configured data that will always pass validation:

- **Order Number:** ORD-2025-001
- **Product:** Classic Comfort T-Shirt ($49.99)
- **Delivered:** 5 days ago (within 30-day return window)
- **Product Type:** apparel (not excluded)
- **Tags:** cotton, casual (not excluded)
- **Collections:** summer-collection (not excluded)

## Device Modes

### Desktop View
Full-width responsive layout showing the complete portal experience.

### Mobile View
iPhone-sized viewport (375px × 844px) with mobile-optimized UI including:
- Status bar with time and battery
- Mobile navigation patterns
- Touch-friendly buttons and inputs
- Scrollable content areas

## Customization

You can easily modify the demo by editing these files:

- **`lib/demo-data.ts`** - Update order data, flow nodes, and portal settings
- **`app/page.tsx`** - Modify the landing page and launch experience
- **`components/CustomerFlowExecutor.tsx`** - Customize the portal logic (advanced)

## Technology Stack

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **@xyflow/react** - Flow graph library for node/edge management
- **Radix UI** - Accessible UI components

## Project Structure

```
customer-return-portal-demo/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main demo page
│   └── globals.css         # Global styles
├── components/
│   ├── CustomerFlowExecutor.tsx  # Main portal component
│   └── ui/                       # UI components
│       ├── button.tsx
│       ├── input.tsx
│       └── textarea.tsx
├── lib/
│   ├── demo-data.ts        # Demo flow & order data
│   ├── types.ts            # TypeScript types
│   └── utils.ts            # Utility functions
├── package.json
├── tsconfig.json
└── tailwind.config.ts
```

## Tips for Experimentation

1. **Try Different Paths:**
   - Answer "No" to eligibility to see rejection flow
   - Select "Damaged or defective" to see photo/description requirements
   - Try different return methods to see bonus calculations

2. **Test Both Views:**
   - Desktop for full experience
   - Mobile for touch-optimized interface

3. **Modify Demo Data:**
   - Change product prices to see value calculations
   - Add more return reasons in `lib/demo-data.ts`
   - Adjust time window in the flow nodes

4. **Safe Environment:**
   - No backend connections
   - No data persistence
   - Refresh page to reset completely

## Need Help?

This demo is designed to be self-contained and easy to understand. If you want to:

- Add new flow steps
- Change validation logic
- Customize the UI

Start by exploring `lib/demo-data.ts` for the flow structure and `components/CustomerFlowExecutor.tsx` for the execution logic.

## License

This is a demo project for internal use.

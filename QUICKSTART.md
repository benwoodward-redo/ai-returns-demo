# Quick Start Guide

Get the customer return portal demo running in 2 minutes!

## Installation & Setup

```bash
# Navigate to the demo directory
cd /Users/benjaminwoodward/Documents/customer-return-portal-demo

# Start the development server
npm run dev
```

Open your browser to [http://localhost:3000](http://localhost:3000)

## Using the Demo

### Step 1: Choose Your View Mode
- Click **Desktop View** for full-width experience
- Click **Mobile View** for iPhone simulation (375px × 844px)

### Step 2: Launch the Portal
- Click the "Launch Return Portal" button

### Step 3: Navigate the Return Flow

**Login Page:**
- Enter any email and order number (demo accepts anything)
- Click "Continue"

**Order Details:**
- Review the demo order
- Click "Continue to Return"

**Item Selection:**
- Select the item to return
- Click "Continue"

**Eligibility Check:**
- Choose "Yes, item is in original condition" to proceed
- Or choose "No" to see the rejection flow

**Return Reason:**
- Select any reason (each has different requirements):
  - Most reasons → proceed directly to method selection
  - "Damaged or defective" → requires photo + description
  - "Other" → requires description only

**Return Method:**
- **Refund** - Money back to original payment
- **Exchange (+15%)** - $49.99 becomes $57.49
- **Store Credit (+10%)** - $49.99 becomes $54.99

**Address Confirmation:**
- Review and confirm shipping address
- Edit if needed

**Review & Submit:**
- Review your return request
- Click "Submit Return Request"

**Confirmation:**
- See success screen with next steps
- Return ID and instructions provided

## Tips

### Test Different Scenarios

1. **Rejection Flow:**
   - Choose "No" on eligibility to see rejection screen

2. **Photo/Description Required:**
   - Select "Damaged or defective" as return reason
   - Upload a photo
   - Add description
   - Continue to approval

3. **Bonus Calculations:**
   - Compare value differences between Refund, Store Credit, and Exchange

### Switch Between Views

- Click "Back to Demo Info" at top-left
- Change device mode
- Launch again to see the experience on different screen sizes

## Common Issues

**Port already in use?**
```bash
# Kill the process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
npm run dev -- -p 3001
```

**Build errors?**
```bash
# Clear cache and reinstall
rm -rf .next node_modules
npm install
npm run dev
```

**Module not found?**
- Make sure you're in the correct directory
- Verify all files are present with `ls -la`

## Next Steps

Want to customize the demo?

1. **Edit Flow:** Modify `lib/demo-data.ts`
   - Add/remove return reasons
   - Change eligibility questions
   - Adjust time windows

2. **Change Order Data:** Update `demoOrder` object
   - Different product name/price
   - Change delivery date
   - Modify tags/collections

3. **Customize UI:** Edit `components/CustomerFlowExecutor.tsx`
   - Change colors
   - Modify text
   - Add new features

## Production Build

To create an optimized production build:

```bash
npm run build
npm start
```

The app will be available at [http://localhost:3000](http://localhost:3000)

## Questions?

Refer to the main [README.md](./README.md) for:
- Complete feature list
- Technology stack details
- Project structure
- Customization guides

---

**Ready to start?** Run `npm run dev` and visit [http://localhost:3000](http://localhost:3000) 🚀


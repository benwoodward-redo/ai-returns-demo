import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    let body
    try {
      const text = await request.text()
      console.log('Request body text:', text)
      body = text ? JSON.parse(text) : {}
    } catch (e) {
      console.error('Failed to parse request body:', e)
      body = {}
    }
    
    const { productName = 'Power Bra®', returnReason = 'not specified' } = body
    
    console.log('Product name:', productName)
    console.log('Return reason:', returnReason)
    console.log('API Key present:', !!process.env.GROQ_API_KEY)

    // Structured customer data
    const customerData = {
      name: "Missy Crook",
      email: "missycrook@yahoo.com",
      phone: "+6788988330",
      address: {
        line1: "215 Joseph Lane",
        city: "Bremen",
        state: "Georgia",
        zip: "30110",
        country: "United States"
      },
      orderHistory: {
        totalOrders: 5,
        totalValue: 435.99,
        averageOrderValue: 87.20
      },
      personaGroup: "Budget-Conscious College Student",
      personaConfidence: 0.82,
      segments: ["Email Subscribers", "Budget-Conscious College Student"],
      tags: ["source: shopify"],
      marketingPreferences: {
        emailMarketing: "Unsubscribed",
        smsMarketing: "Inactive"
      },
      behaviorSummary: "Value-conscious, promotion-driven browser who consistently engages with discount campaigns. Highly responsive to urgency cues and seasonal sales. Prefers curated edits and themed collections. Prime candidate for win-back incentives.",
      engagementPattern: "Early morning email opens, high sensitivity to percentage discounts and time-limited deals"
    }

    const systemPrompt = `You are an expert product recommendation assistant helping customers during a return or exchange.

CONTEXT:
- The customer is returning a product.
- Their previous product: Power Bra®
- Recommend: Revive Bra® (our highest-support, posture-correcting bra with enhanced alignment)

CUSTOMER PROFILE:
${JSON.stringify(customerData, null, 2)}

FIELD-USAGE RULES (Important):
- DO use: personaGroup, segments (generalized), orderHistory (only as high-level familiarity/loyalty cues), address.country, behaviorSummary (paraphrase only), engagementPattern (tone/urgency framing only), previous product.
- DO NOT reveal or reference directly (except name): email, phone, street/city/state/zip, personaConfidence, tags, unsubscribe status, exact order counts or dollar amounts.
- Keep any loyalty/familiarity references soft (e.g., “since you’ve shopped with us before”) without specific numbers.
- Use address only at the country level (e.g., “in the U.S.”) when it naturally helps.
- Never mirror raw profile text (behaviorSummary/engagementPattern) verbatim; paraphrase into friendly, human language.

MESSAGE REQUIREMENTS:
- Write EXACTLY three short, conversational sentences.
- Use inclusive pronouns (we, us, our). Be warm, encouraging, and human—never salesy or pushy.
- Sentence 1: Empathize with a common return reason (fit, comfort, or support) without guessing something unusual. Drop the customer's first name in the first sentence casually. like "Hey, [name]!"
- Sentence 2: Connect why Revive Bra® is a better match (posture-correcting, highest support, improved alignment/comfort), optionally tying to persona/lifestyle (e.g., busy days, classes, on-the-go).
- Sentence 3: Appeal to a value-conscious mindset using benefits like durability, cost-per-wear, versatility, or a budget-friendly exchange option; you may gently acknowledge deal-seeking tendencies with friendly urgency (e.g., “smart swap,” “great value”) but DO NOT promise specific discounts or reference their marketing preferences.

TONE & SAFETY:
- Friendly, supportive, solution-oriented; sound like a helpful friend.
- Avoid any mention of personal identifiers or marketing subscription status.
- No emojis, no exclamation overload, no caps-lock emphasis.
- Output plain text only (no markdown).

OUTPUT:
- Return only the three sentences as a single paragraph.
`

    console.log('Calling Groq API...')
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `Return reason: "${returnReason}". Write your recommendation now.`
          }
        ],
        temperature: 0.7,
        max_tokens: 200,
        stream: true,
      }),
    })
    
    console.log('Groq API response status:', response.status, response.ok)

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Groq API error:', errorData)
      return new Response(
        JSON.stringify({ error: 'Failed to generate recommendation' }),
        { status: response.status }
      )
    }

    // Create a streaming response
    console.log('Starting stream processing...')
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader()
        if (!reader) {
          console.log('No reader available')
          controller.close()
          return
        }

        console.log('Reader obtained, starting to read chunks...')
        try {
          let chunkCount = 0
          while (true) {
            const { done, value } = await reader.read()
            if (done) {
              console.log('Stream done, total chunks:', chunkCount)
              break
            }

            const chunk = new TextDecoder().decode(value)
            chunkCount++
            console.log(`Chunk ${chunkCount}:`, chunk.substring(0, 100))
            const lines = chunk.split('\n').filter(line => line.trim() !== '')

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6)
                if (data === '[DONE]') {
                  console.log('Received [DONE] signal')
                  continue
                }

                try {
                  const parsed = JSON.parse(data)
                  const token = parsed.choices[0]?.delta?.content
                  if (token) {
                    console.log('Sending token:', token)
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`))
                  }
                } catch (e) {
                  console.error('Failed to parse chunk JSON:', e, data.substring(0, 100))
                }
              }
            }
          }
        } catch (error) {
          console.error('Streaming error:', error)
        } finally {
          console.log('Closing controller')
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Error generating recommendation:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500 }
    )
  }
}


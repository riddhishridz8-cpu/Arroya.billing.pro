import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, PaymentMethod } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MAGIC_ENTRY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    type: { 
      type: Type.STRING, 
      enum: ["sale", "expense"],
      description: "Whether the entry is a sale or an expense" 
    },
    customerName: { 
      type: Type.STRING, 
      description: "Name of the customer (only for sales)" 
    },
    expenseName: { 
      type: Type.STRING, 
      description: "Name or category of the expense (only for expenses)" 
    },
    amount: { 
      type: Type.NUMBER, 
      description: "The cost/amount (for expenses)" 
    },
    paymentMethod: { 
      type: Type.STRING, 
      enum: ["Cash", "GPay"],
      description: "Payment method used" 
    },
    items: {
      type: Type.ARRAY,
      description: "List of items in the sale (only for sales)",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          price: { type: Type.NUMBER },
          quantity: { type: Type.NUMBER }
        },
        required: ["name", "price", "quantity"]
      }
    }
  },
  required: ["type", "paymentMethod"]
};

export async function analyzeBusiness(stats: any, recentTransactions: Transaction[]) {
  try {
    const prompt = `
      You are a senior financial consultant. Analyze the following business data for Arroya Billing Pro.
      
      Current Stats:
      - Cash in Hand: ₹${stats.cashBalance}
      - Bank Balance: ₹${stats.bankBalance}
      - Today's Sales: ₹${stats.todaySales}
      - Monthly Sales: ₹${stats.monthSales}
      - Monthly Expenses: ₹${stats.monthExpenses}
      
      Recent Transactions:
      ${JSON.stringify(recentTransactions.slice(0, 10), null, 2)}
      
      Provide a concise 3-4 sentence summary of the business health and 2 actionable tips to improve profit or reduce leakage.
      Keep it professional, encouraging, and brief. Return in Markdown.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "You are the Arroya AI Business Consultant. You provide sharp, concise financial advice.",
        temperature: 0.7,
      },
    });

    return response.text || "I couldn't analyze the data right now. Please try again later.";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "AI Analysis is currently unavailable. Please check your configuration.";
  }
}

export async function parseMagicEntry(input: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Parse this transaction: "${input}"`,
      config: {
        systemInstruction: "Extract transaction details into a structured JSON. Default payment to GPay if not specified. Use 'sale' for income and 'expense' for costs.",
        responseMimeType: "application/json",
        responseSchema: MAGIC_ENTRY_SCHEMA,
      },
    });

    if (response.text) {
      return JSON.parse(response.text);
    }
    throw new Error("Empty response from AI");
  } catch (error) {
    console.error("Magic Entry Error:", error);
    throw error;
  }
}

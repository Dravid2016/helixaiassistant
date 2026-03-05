import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("GEMINI_API_KEY is required for MCP server");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

const server = new Server(
  {
    name: "helix-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * List available tools.
 * Exposes Gemini's core capabilities as MCP tools.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "generate_text",
        description: "Generate text using Gemini AI",
        inputSchema: {
          type: "object",
          properties: {
            prompt: {
              type: "string",
              description: "The prompt to generate text from",
            },
            model: {
              type: "string",
              description: "Gemini model to use (default: gemini-3-flash-preview)",
              default: "gemini-3-flash-preview",
            },
          },
          required: ["prompt"],
        },
      },
      {
        name: "analyze_image",
        description: "Analyze an image using Gemini Vision",
        inputSchema: {
          type: "object",
          properties: {
            prompt: {
              type: "string",
              description: "Question or instruction about the image",
            },
            imageBase64: {
              type: "string",
              description: "Base64 encoded image data",
            },
            mimeType: {
              type: "string",
              description: "MIME type of the image (e.g., image/png)",
              default: "image/png",
            },
          },
          required: ["prompt", "imageBase64"],
        },
      },
    ],
  };
});

/**
 * Handle tool calls.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "generate_text") {
      const { prompt, model = "gemini-3-flash-preview" } = args as { prompt: string; model?: string };
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });
      return {
        content: [{ type: "text", text: response.text || "No response generated" }],
      };
    }

    if (name === "analyze_image") {
      const { prompt, imageBase64, mimeType = "image/png" } = args as { prompt: string; imageBase64: string; mimeType?: string };
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { data: imageBase64, mimeType } },
          ],
        },
      });
      return {
        content: [{ type: "text", text: response.text || "No analysis generated" }],
      };
    }

    throw new Error(`Tool not found: ${name}`);
  } catch (error: any) {
    return {
      content: [{ type: "text", text: `Error: ${error.message}` }],
      isError: true,
    };
  }
});

/**
 * Start the server using stdio transport.
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Helix MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in MCP server:", error);
  process.exit(1);
});

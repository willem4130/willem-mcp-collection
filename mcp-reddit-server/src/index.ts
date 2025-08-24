#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

// Create server instance
const server = new Server(
  {
    name: "reddit-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Helper function to make Reddit API requests
async function fetchRedditData(url: string) {
  const headers = {
    'User-Agent': 'RedditMCP/1.0 (MCP Server for Claude Code)'
  };
  
  const response = await fetch(url, { headers });
  
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Subreddit not found or is private");
    } else if (response.status === 429) {
      throw new Error("Rate limit exceeded. Please wait before making more requests");
    } else {
      throw new Error(`Reddit API error: ${response.status}`);
    }
  }
  
  return response.json();
}

// Helper function to format time ago
function formatTimeAgo(utcTimestamp: number): string {
  const now = Date.now() / 1000;
  const secondsAgo = now - utcTimestamp;
  
  if (secondsAgo < 60) return 'just now';
  if (secondsAgo < 3600) return `${Math.floor(secondsAgo / 60)}m ago`;
  if (secondsAgo < 86400) return `${Math.floor(secondsAgo / 3600)}h ago`;
  return `${Math.floor(secondsAgo / 86400)}d ago`;
}

// Helper function to check if post is within 72 hours
function isWithin72Hours(utcTimestamp: number): boolean {
  const now = Date.now() / 1000;
  const hoursAgo = (now - utcTimestamp) / 3600;
  return hoursAgo <= 72;
}

// Register available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_popular_subreddits",
        description: "Get a list of popular subreddits from Reddit",
        inputSchema: {
          type: "object",
          properties: {
            limit: {
              type: "number",
              description: "Number of subreddits to fetch (1-25, default 10)",
              minimum: 1,
              maximum: 25
            }
          }
        }
      },
      {
        name: "get_subreddit_posts",
        description: "Get posts from a specific subreddit with filtering options",
        inputSchema: {
          type: "object",
          properties: {
            subreddit: {
              type: "string",
              description: "Name of the subreddit (without 'r/' prefix)"
            },
            sort: {
              type: "string",
              enum: ["hot", "top"],
              description: "How to sort posts (default: hot)"
            },
            time_filter: {
              type: "string", 
              enum: ["day", "week"],
              description: "Time filter for posts - 'week' approximates 72 hours (default: week)"
            },
            limit: {
              type: "number",
              description: "Number of posts to fetch (1-25, default 10)",
              minimum: 1,
              maximum: 25
            }
          },
          required: ["subreddit"]
        }
      }
    ]
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "get_popular_subreddits": {
        const schema = z.object({
          limit: z.number().min(1).max(25).optional().default(10)
        });
        const { limit } = schema.parse(args);

        const url = `https://www.reddit.com/subreddits/popular.json?limit=${limit}`;
        const data = await fetchRedditData(url);

        const subreddits = data.data.children.map((item: any) => {
          const subreddit = item.data;
          return {
            name: subreddit.display_name,
            subscribers: subreddit.subscribers,
            description: subreddit.public_description || subreddit.description || 'No description available'
          };
        });

        let result = "🔥 **Popular Subreddits**\\n\\n";
        subreddits.forEach((sub: any, index: number) => {
          const subscriberCount = sub.subscribers ? 
            (sub.subscribers >= 1000000 ? 
              `${(sub.subscribers / 1000000).toFixed(1)}M` : 
              `${Math.floor(sub.subscribers / 1000)}K`) : 
            'Unknown';
          
          result += `**${index + 1}. r/${sub.name}** (${subscriberCount} members)\\n`;
          result += `${sub.description.slice(0, 100)}${sub.description.length > 100 ? '...' : ''}\\n\\n`;
        });

        return {
          content: [
            {
              type: "text",
              text: result
            }
          ]
        };
      }

      case "get_subreddit_posts": {
        const schema = z.object({
          subreddit: z.string().min(1),
          sort: z.enum(["hot", "top"]).optional().default("hot"),
          time_filter: z.enum(["day", "week"]).optional().default("week"),
          limit: z.number().min(1).max(25).optional().default(10)
        });
        const { subreddit, sort, time_filter, limit } = schema.parse(args);

        let url = `https://www.reddit.com/r/${subreddit}/${sort}.json?limit=${limit}`;
        if (sort === "top") {
          url += `&t=${time_filter}`;
        }

        const data = await fetchRedditData(url);
        let posts = data.data.children.map((item: any) => item.data);

        // Filter for 72 hours if using week filter
        if (time_filter === "week") {
          posts = posts.filter((post: any) => isWithin72Hours(post.created_utc));
        }

        if (posts.length === 0) {
          return {
            content: [
              {
                type: "text", 
                text: `📭 **No posts found** in r/${subreddit} matching your criteria\\n\\nTry a different time filter or subreddit.`
              }
            ]
          };
        }

        let result = `📰 **Posts from r/${subreddit}** (${sort === "hot" ? "Hot" : "Top"})\\n\\n`;
        
        posts.slice(0, limit).forEach((post: any, index: number) => {
          const timeAgo = formatTimeAgo(post.created_utc);
          const scoreEmoji = post.score > 1000 ? "🔥" : post.score > 100 ? "⬆️" : "👍";
          
          result += `**${index + 1}. ${post.title}**\\n`;
          result += `${scoreEmoji} ${post.score} points • 💬 ${post.num_comments} comments • ⏰ ${timeAgo}\\n`;
          
          // Add post body if it's a text post
          if (post.selftext && post.selftext.length > 0) {
            const bodyPreview = post.selftext.slice(0, 200);
            result += `📝 ${bodyPreview}${post.selftext.length > 200 ? '...' : ''}\\n`;
          }
          
          // Add external URL if it's a link post
          if (post.url && !post.url.includes('reddit.com') && !post.is_self) {
            result += `🔗 ${post.url}\\n`;
          }
          
          // Add Reddit permalink
          result += `💬 https://reddit.com${post.permalink}\\n\\n`;
        });

        return {
          content: [
            {
              type: "text",
              text: result
            }
          ]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    let cleanMessage = "An unexpected error occurred";

    if (error instanceof Error) {
      if (error.message.includes("fetch")) {
        cleanMessage = "Failed to connect to Reddit. Please check your internet connection";
      } else if (error.message.includes("not found")) {
        cleanMessage = error.message;
      } else if (error.message.includes("rate limit")) {
        cleanMessage = error.message;
      } else if (error.message.includes("Expected")) {
        cleanMessage = "Invalid parameters provided. Please check your input";
      } else {
        cleanMessage = error.message;
      }
    }

    return {
      content: [
        {
          type: "text",
          text: `❌ **Error**\\n${cleanMessage}`
        }
      ],
      isError: true
    };
  }
});

// Server startup
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Reddit MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
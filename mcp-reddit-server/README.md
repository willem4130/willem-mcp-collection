# Reddit MCP Server 🔥

A Model Context Protocol (MCP) server that provides access to Reddit's public API, allowing you to fetch popular subreddits and posts through Claude Code.

## 📋 Overview

This MCP server gives you two main capabilities:
- **Discover Popular Subreddits**: Get a list of trending subreddits with subscriber counts
- **Fetch Subreddit Posts**: Retrieve recent posts from any public subreddit with smart filtering

## 🚀 Installation

### Using NPM (Recommended)

1. **Install the package globally:**
   ```bash
   npm install -g mcp-reddit-server
   ```

2. **Add to Claude Code:**
   ```bash
   claude mcp add reddit-server npx -s user mcp-reddit-server
   ```

3. **Restart Claude Code:**
   - Press `Ctrl+C` twice to stop Claude Code
   - Run `claude --continue` to restart with the new MCP server

### Local Development

1. **Clone and build:**
   ```bash
   git clone <your-repo-url>
   cd mcp-reddit-server
   npm install
   npm run build
   ```

2. **Test with MCP Inspector:**
   ```bash
   npm run inspector
   ```

## 🛠️ Available Tools

### 1. `get_popular_subreddits`

Get a list of popular/trending subreddits from Reddit.

**Parameters:**
- `limit` (optional): Number of subreddits to fetch (1-25, default: 10)

**Example:**
```
Get 5 popular subreddits
```

### 2. `get_subreddit_posts`

Fetch posts from a specific subreddit with filtering options.

**Parameters:**
- `subreddit` (required): Subreddit name (without 'r/' prefix)
- `sort` (optional): "hot" or "top" (default: "hot")  
- `time_filter` (optional): "day" or "week" (default: "week")
- `limit` (optional): Number of posts (1-25, default: 10)

**Examples:**
```
Get hot posts from r/programming
Get top posts from r/technology in the last week
Show me 15 posts from r/python sorted by hot
```

## 📊 Features

### ✨ Smart Time Filtering
- **~72 Hour Window**: Uses "week" filter and post-processes to show content from roughly the last 72 hours
- **Flexible Options**: Choose "day" for 24 hours or "week" for 7 days

### 🎨 Beautiful Formatting
- **Rich Display**: Posts show with emojis, scores, comment counts, and timestamps
- **Content Preview**: Text posts include body previews (200 chars)
- **Links Included**: External URLs and Reddit permalinks provided
- **Smart Scoring**: Different emojis for different score ranges (🔥 for 1000+, ⬆️ for 100+)

### 🛡️ Robust Error Handling
- **Rate Limiting**: Respects Reddit's 60 requests/minute limit
- **Private Subreddits**: Graceful handling of inaccessible content
- **Network Issues**: Clear error messages for connection problems
- **Input Validation**: Comprehensive parameter checking

## 🔧 Technical Details

### API Endpoints Used
- `https://www.reddit.com/subreddits/popular.json` - Popular subreddits
- `https://www.reddit.com/r/{subreddit}/{sort}.json` - Subreddit posts

### Requirements
- **Node.js**: Version 18.0.0 or higher
- **Internet Connection**: Required for Reddit API access
- **No Authentication**: Uses Reddit's public JSON endpoints

### Rate Limits
- **60 requests per minute** maximum
- **25 posts maximum** per request
- Automatic error handling for rate limit exceeded

## 💡 Usage Tips

1. **Subreddit Names**: Use the subreddit name without the "r/" prefix
   - ✅ Correct: `programming`  
   - ❌ Wrong: `r/programming`

2. **Time Filtering**: For approximately 72 hours of content, use:
   - `time_filter: "week"` (default) - Shows last week, filtered to ~72 hours
   - `time_filter: "day"` - Shows last 24 hours only

3. **Popular Content**: Use `sort: "top"` with time filters for highly-rated posts

4. **Discovery**: Start with `get_popular_subreddits` to find interesting communities

## 🐛 Troubleshooting

### "Subreddit not found or is private"
- Check spelling of subreddit name
- Subreddit might be private, quarantined, or banned
- Try a different subreddit

### "Rate limit exceeded"  
- Wait a minute before making more requests
- Reddit limits to 60 requests per minute

### "Failed to connect to Reddit"
- Check your internet connection
- Reddit might be experiencing downtime
- Try again in a few minutes

### Server won't start
- Ensure Node.js 18+ is installed: `node --version`
- Rebuild the project: `npm run build`
- Check for TypeScript errors in build output

## 🔒 Privacy & Security

- **Public Data Only**: Accesses only publicly available Reddit content
- **No Authentication**: No Reddit account or API keys required  
- **No User Data**: Cannot access private messages, user profiles, or personal information
- **Read-Only**: Cannot post, vote, or modify any Reddit content

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and test: `npm run inspector`
4. Build and verify: `npm run build`
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For issues, questions, or contributions, please visit the GitHub repository or create an issue.

---

**Enjoy exploring Reddit through Claude Code!** 🚀
# Codeforces Telegram Bot 🤖

A feature-rich Telegram bot for competitive programmers using Codeforces. Get random problems by rating or tags, track upcoming contests, check user statistics, and build practice ladders.

## Features ✨

- **📝 Smart Problem Selection**
  - Get problems by exact rating or rating range
  - Filter by tags (dp, graphs, greedy, etc.)
  - Generate practice ladders with 5 problems

- **📅 Contest Tracking**
  - View upcoming Div 1/2/3 contests
  - See all scheduled contests
  - Time-until-start countdown

- **👤 User Statistics**
  - Check any user's rating and rank
  - View max rating and achievements
  - Direct profile links

- **🎯 Additional Features**
  - List all available problem tags
  - Bot statistics and problem distribution
  - Response caching for better performance
  - Clean HTML formatting with emojis

## Commands 📚

### Problem Commands

| Command | Description | Examples |
|---------|-------------|----------|
| `/question [rating]` | Get a problem by rating | `/q 1400`<br>`/q 1200-1600`<br>`/q random` |
| `/random [tag]` | Get a problem by tag | `/r dp`<br>`/r graphs` |
| `/ladder [rating]` | Get 5 problems for practice | `/l 1500` |
| `/tags` | List all available tags | `/tags` |

### Contest Commands

| Command | Description | Example |
|---------|-------------|---------|
| `/contest` | Show upcoming Div 1/2/3 contests | `/c` |
| `/contest all` | Show all upcoming contests | `/c all` |

### User Commands

| Command | Description | Example |
|---------|-------------|---------|
| `/user [handle]` | Get user information | `/u tourist`<br>`/u Benq` |

### Other Commands

| Command | Description |
|---------|-------------|
| `/help` | Show all commands |
| `/stats` | Show bot statistics |
| `/start` | Start the bot |

**Tip:** All commands support short forms: `/q`, `/c`, `/u`, `/r`, `/l`

## Setup 🚀

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- A Telegram account
- [Vercel account](https://vercel.com/) (for deployment)

### 1. Create Your Bot

1. Open Telegram and search for [@BotFather](https://t.me/BotFather)
2. Send `/newbot` and follow the instructions
3. Choose a name and username for your bot
4. Copy the **bot token** (looks like `123456789:ABCdefGHIjklMNOpqrsTUVwxyz`)

### 2. Clone and Install

```bash
# Clone the repository
git clone <your-repo-url>
cd codeforces-telegram-bot

# Install dependencies
npm install
```

### 3. Configure Environment

```bash
# Copy the example env file
cp .env.example .env

# Edit .env and add your bot token
# BOT_TOKEN=your_bot_token_here
```

### 4. Deploy to Vercel

```bash
# Install Vercel CLI (if you haven't)
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod
```

During deployment, Vercel will ask you to add environment variables. Add your `BOT_TOKEN`.

### 5. Set Webhook

After deployment, you'll get a URL like `https://your-bot.vercel.app`. Set the webhook:

```bash
# Replace with your values
curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=<YOUR_VERCEL_URL>"
```

Example:
```bash
curl -X POST "https://api.telegram.org/bot123456789:ABCdef/setWebhook?url=https://your-bot.vercel.app"
```

### 6. Test Your Bot

Open Telegram, search for your bot, and send `/start`!

## Local Development 💻

```bash
# Run locally with Vercel dev server
npm run dev

# Your bot will be available at http://localhost:3000
```

For local testing, you'll need to use a tool like [ngrok](https://ngrok.com/) to expose your localhost to the internet, then set the webhook to the ngrok URL.

## Project Structure 📁

```
codeforces-telegram-bot/
├── index.js              # Main bot logic
├── package.json          # Dependencies
├── vercel.json          # Vercel configuration
├── .env.example         # Environment template
├── .gitignore           # Git ignore rules
└── README.md            # This file
```

## How It Works 🔧

1. **Webhook**: Telegram sends updates to your Vercel serverless function
2. **Command Parsing**: The bot parses commands and extracts arguments
3. **API Calls**: Fetches data from Codeforces API (with caching)
4. **Response**: Sends formatted messages back to the user

### Caching

The bot caches Codeforces API responses for 5 minutes to reduce API calls and improve response time. This is especially important since Codeforces rate-limits API requests.

## Customization 🎨

### Change Cache Duration

Edit the `CACHE_TTL` constant in `index.js`:

```javascript
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes
```

### Add New Commands

Add a new case in the switch statement:

```javascript
case "/mycommand":
  await handleMyCommand(chatId, args);
  break;
```

Then implement the handler function:

```javascript
async function handleMyCommand(chatId, args) {
  await sendMessage(chatId, "Hello from my command!");
}
```

### Modify Response Format

Edit the message templates in handler functions. The bot uses HTML formatting:

- `<b>Bold</b>` for **bold text**
- `<i>Italic</i>` for *italic text*
- `<a href="url">Link</a>` for links
- Emojis are directly inserted

## Troubleshooting 🔍

### Bot doesn't respond

1. Check that the webhook is set correctly:
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
   ```

2. Check Vercel logs:
   ```bash
   vercel logs
   ```

### "Unknown command" error

- Make sure you're using the correct command syntax
- Commands are case-sensitive
- Use `/help` to see all available commands

### Problems not loading

- Check if Codeforces API is accessible
- The bot caches data for 5 minutes, try again after cache expires
- Check Vercel function logs for errors

### Rate Limiting

If you're hitting Codeforces API limits:
- Increase `CACHE_TTL` to cache data longer
- The bot already caches responses to minimize API calls

## API Reference 📖

This bot uses the official [Codeforces API](https://codeforces.com/apiHelp):

- `problemset.problems` - Get all problems
- `contest.list` - Get all contests
- `user.info` - Get user information
- `user.rating` - Get user rating history

## Contributing 🤝

Contributions are welcome! Here are some ideas:

- [ ] Add daily/weekly problem recommendations
- [ ] Problem difficulty analysis based on solve count
- [ ] Virtual contest generation
- [ ] Friend comparison features
- [ ] Problem solve tracking
- [ ] Telegram inline mode support

## License 📄

MIT License - feel free to use this bot for your own purposes!

## Credits 🙏

- Built with [Node.js](https://nodejs.org/) and [axios](https://axios-http.com/)
- Deployed on [Vercel](https://vercel.com/)
- Data from [Codeforces API](https://codeforces.com/api/help)
- Telegram Bot API via [@BotFather](https://t.me/BotFather)

---

Made with ❤️ for the competitive programming community

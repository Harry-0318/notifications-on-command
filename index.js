import axios from "axios";

// API Endpoints
const CF_PROBLEMS_API = "https://codeforces.com/api/problemset.problems";
const CF_CONTEST_API = "https://codeforces.com/api/contest.list";
const CF_USER_INFO_API = "https://codeforces.com/api/user.info";
const CF_USER_RATING_API = "https://codeforces.com/api/user.rating";

// Cache to reduce API calls
const cache = {
  problems: { data: null, timestamp: 0 },
  contests: { data: null, timestamp: 0 }
};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Codeforces Bot is running");
  }

  const message = req.body.message;
  if (!message || !message.text) {
    return res.status(200).end();
  }

  const chatId = message.chat.id;
  const text = message.text.trim();
  
  // Parse command (handles /help@botname)
  const [command, ...args] = text.split(" ");
  const baseCommand = command.split("@")[0];

  try {
    switch (baseCommand) {
      case "/start":
        await sendMessage(chatId, getStartMessage());
        break;

      case "/help":
        await sendMessage(chatId, getHelpMessage());
        break;

      case "/question":
      case "/q":
        await handleQuestion(chatId, args);
        break;

      case "/contest":
      case "/c":
        await handleContest(chatId, args);
        break;

      case "/user":
      case "/u":
        await handleUser(chatId, args);
        break;

      case "/random":
      case "/r":
        await handleRandom(chatId, args);
        break;

      case "/ladder":
      case "/l":
        await handleLadder(chatId, args);
        break;

      case "/tags":
      case "/t":
        await handleTags(chatId, args);
        break;

      case "/stats":
        await handleStats(chatId);
        break;

      default:
        await sendMessage(
          chatId,
          "❓ Unknown command. Use /help to see all available commands."
        );
    }

    return res.status(200).end();
  } catch (err) {
    console.error("Error:", err.message);
    await sendMessage(
      chatId,
      "⚠️ Something went wrong. Please try again later."
    );
    return res.status(500).end();
  }
}

// ============================================================================
// TELEGRAM API
// ============================================================================

async function sendMessage(chatId, text, options = {}) {
  try {
    await axios.post(
      `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
      {
        chat_id: chatId,
        text: text,
        parse_mode: options.parseMode || "HTML",
        disable_web_page_preview: options.disablePreview || true,
        ...options
      }
    );
  } catch (err) {
    console.error("Send message error:", err.response?.data || err.message);
    throw err;
  }
}

// ============================================================================
// CODEFORCES API WITH CACHING
// ============================================================================

async function getProblems() {
  const now = Date.now();
  if (cache.problems.data && now - cache.problems.timestamp < CACHE_TTL) {
    return cache.problems.data;
  }

  const response = await axios.get(CF_PROBLEMS_API);
  const problems = response.data.result.problems.filter(p => p.rating);
  
  cache.problems = { data: problems, timestamp: now };
  return problems;
}

async function getContests() {
  const now = Date.now();
  if (cache.contests.data && now - cache.contests.timestamp < CACHE_TTL) {
    return cache.contests.data;
  }

  const response = await axios.get(CF_CONTEST_API);
  const contests = response.data.result;
  
  cache.contests = { data: contests, timestamp: now };
  return contests;
}

async function getUserInfo(handle) {
  try {
    const response = await axios.get(CF_USER_INFO_API, {
      params: { handles: handle }
    });
    return response.data.result[0];
  } catch (err) {
    return null;
  }
}

async function getUserRating(handle) {
  try {
    const response = await axios.get(CF_USER_RATING_API, {
      params: { handle }
    });
    return response.data.result;
  } catch (err) {
    return null;
  }
}

// ============================================================================
// MESSAGES
// ============================================================================

function getStartMessage() {
  return `🎯 <b>Codeforces Bot</b>

Welcome to your competitive programming companion!

Get random problems, track contests, check user stats, and more.

Use /help to see all commands.`;
}

function getHelpMessage() {
  return `📚 <b>Available Commands</b>

<b>Problems:</b>
/question [rating] - Get a problem
  • /q - Random problem
  • /q 1200 - Problem with rating 1200
  • /q 1400-1600 - Problem in range
  
/random [tag] - Problem by tag (optional)
  • /r - Any random problem
  • /r dp - Dynamic programming
  • /r graphs - Graph problems
  
/ladder [rating] - 5 problems for practice
  • /l 1400 - Five 1400-rated problems

/tags - List all problem tags

<b>Contests:</b>
/contest - Upcoming contests
/contest all - All upcoming contests

<b>User Stats:</b>
/user [handle] - User info
  • /u tourist - Get user stats
  
<b>Other:</b>
/stats - Bot statistics
/help - Show this message

<i>Tip: You can use short forms like /q, /c, /u, /r, /l</i>`;
}

// ============================================================================
// COMMAND HANDLERS
// ============================================================================

async function handleQuestion(chatId, args) {
  const problems = await getProblems();
  
  let filtered = problems;
  
  if (args.length > 0) {
    const arg = args[0];
    
    if (arg === "random") {
      // Already all problems
    } else if (arg.includes("-")) {
      const [minStr, maxStr] = arg.split("-");
      const min = Number(minStr);
      const max = Number(maxStr);
      
      if (isNaN(min) || isNaN(max)) {
        return sendMessage(
          chatId,
          "❌ Invalid rating range. Use format: /q 1400-1600"
        );
      }
      
      filtered = problems.filter(p => p.rating >= min && p.rating <= max);
    } else {
      const rating = Number(arg);
      
      if (isNaN(rating)) {
        return sendMessage(
          chatId,
          "❌ Invalid rating. Use a number like /q 1200"
        );
      }
      
      filtered = problems.filter(p => p.rating === rating);
    }
  }
  // If no args, just use all problems (random)

  if (filtered.length === 0) {
    return sendMessage(
      chatId,
      "❌ No problems found for that rating range."
    );
  }

  const problem = filtered[Math.floor(Math.random() * filtered.length)];
  const link = `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;
  
  const tags = problem.tags.length > 0 
    ? problem.tags.slice(0, 5).map(t => `#${t.replace(/\s+/g, '_')}`).join(" ")
    : "No tags";

  const message = `📝 <b>${problem.name}</b>

⭐️ <b>Rating:</b> ${problem.rating}
🏷 <b>Tags:</b> ${tags}

🔗 <a href="${link}">Solve Problem</a>`;

  await sendMessage(chatId, message);
}

async function handleContest(chatId, args) {
  const contests = await getContests();
  
  const showAll = args.length > 0 && args[0].toLowerCase() === "all";
  
  const upcoming = contests
    .filter(c => c.phase === "BEFORE")
    .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);

  if (upcoming.length === 0) {
    return sendMessage(chatId, "📅 No upcoming contests scheduled.");
  }

  let filtered = upcoming;
  if (!showAll) {
    filtered = upcoming.filter(c =>
      c.name.toLowerCase().includes("div. 2") ||
      c.name.toLowerCase().includes("div. 3") ||
      c.name.toLowerCase().includes("div. 1")
    );
  }

  if (filtered.length === 0) {
    return sendMessage(
      chatId,
      "📅 No upcoming Div 1/2/3 contests. Use /contest all to see all contests."
    );
  }

  const contestList = filtered.slice(0, 5).map(contest => {
    const startTime = new Date(contest.startTimeSeconds * 1000);
    const now = new Date();
    const diff = startTime - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    let timeUntil = "";
    if (days > 0) {
      timeUntil = `in ${days} day${days > 1 ? 's' : ''}`;
    } else if (hours > 0) {
      timeUntil = `in ${hours} hour${hours > 1 ? 's' : ''}`;
    } else {
      timeUntil = "very soon";
    }
    
    return `🏆 <b>${contest.name}</b>
📅 ${startTime.toUTCString()}
⏰ Starts ${timeUntil}
🔗 <a href="https://codeforces.com/contest/${contest.id}">Contest Link</a>`;
  }).join("\n\n");

  const header = showAll 
    ? "📅 <b>Upcoming Contests (All):</b>\n\n"
    : "📅 <b>Upcoming Rated Contests:</b>\n\n";

  await sendMessage(chatId, header + contestList);
}

async function handleUser(chatId, args) {
  if (args.length === 0) {
    return sendMessage(
      chatId,
      "❌ Please provide a username. Example: /user tourist"
    );
  }

  const handle = args[0];
  const userInfo = await getUserInfo(handle);

  if (!userInfo) {
    return sendMessage(
      chatId,
      `❌ User "${handle}" not found. Check the handle and try again.`
    );
  }

  const rank = userInfo.rank || "Unrated";
  const maxRank = userInfo.maxRank || rank;
  const rating = userInfo.rating || "N/A";
  const maxRating = userInfo.maxRating || rating;
  
  const rankEmoji = getRankEmoji(rank);
  const country = userInfo.country ? `${userInfo.country}` : "Unknown";

  const message = `👤 <b>${userInfo.firstName || ""} ${userInfo.lastName || ""}</b>
🆔 Handle: ${handle}
${rankEmoji} Rank: ${rank}
⭐️ Rating: ${rating} (max: ${maxRating})
🏅 Max Rank: ${maxRank}
🌍 Country: ${country}

🔗 <a href="https://codeforces.com/profile/${handle}">View Profile</a>`;

  await sendMessage(chatId, message);
}

async function handleRandom(chatId, args) {
  const problems = await getProblems();
  
  // If no tag specified, just give a random problem
  if (args.length === 0) {
    const problem = problems[Math.floor(Math.random() * problems.length)];
    const link = `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;
    
    const tags = problem.tags.length > 0
      ? problem.tags.slice(0, 5).map(t => `#${t.replace(/\s+/g, '_')}`).join(" ")
      : "No tags";

    const message = `📝 <b>${problem.name}</b>

⭐️ <b>Rating:</b> ${problem.rating}
🏷 <b>Tags:</b> ${tags}

🔗 <a href="${link}">Solve Problem</a>

💡 <i>Tip: Use /random [tag] to filter by topic (e.g., /random dp)</i>`;

    return sendMessage(chatId, message);
  }

  const tag = args.join(" ").toLowerCase();
  
  const filtered = problems.filter(p =>
    p.tags.some(t => t.toLowerCase().includes(tag))
  );

  if (filtered.length === 0) {
    return sendMessage(
      chatId,
      `❌ No problems found with tag "${tag}". Use /tags to see available tags.`
    );
  }

  const problem = filtered[Math.floor(Math.random() * filtered.length)];
  const link = `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;
  
  const tags = problem.tags.slice(0, 5).map(t => `#${t.replace(/\s+/g, '_')}`).join(" ");

  const message = `📝 <b>${problem.name}</b>

⭐️ <b>Rating:</b> ${problem.rating}
🏷 <b>Tags:</b> ${tags}

🔗 <a href="${link}">Solve Problem</a>`;

  await sendMessage(chatId, message);
}

async function handleLadder(chatId, args) {
  if (args.length === 0) {
    return sendMessage(
      chatId,
      "❌ Please specify a rating. Example: /ladder 1400"
    );
  }

  const rating = Number(args[0]);
  
  if (isNaN(rating)) {
    return sendMessage(
      chatId,
      "❌ Invalid rating. Use a number like /ladder 1400"
    );
  }

  const problems = await getProblems();
  const filtered = problems.filter(p => p.rating === rating);

  if (filtered.length < 5) {
    return sendMessage(
      chatId,
      `❌ Not enough problems with rating ${rating}. Try a different rating.`
    );
  }

  // Shuffle and pick 5
  const shuffled = filtered.sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, 5);

  const problemList = selected.map((p, idx) => {
    const link = `https://codeforces.com/problemset/problem/${p.contestId}/${p.index}`;
    const tags = p.tags.slice(0, 3).join(", ");
    return `${idx + 1}. <a href="${link}">${p.name}</a> (${tags})`;
  }).join("\n");

  const message = `🪜 <b>Practice Ladder - Rating ${rating}</b>

${problemList}

Good luck! 💪`;

  await sendMessage(chatId, message);
}

async function handleTags(chatId, args) {
  const problems = await getProblems();
  
  const tagSet = new Set();
  problems.forEach(p => {
    p.tags.forEach(t => tagSet.add(t));
  });

  const tags = Array.from(tagSet).sort();
  
  // Group tags into chunks for better readability
  const chunked = [];
  for (let i = 0; i < tags.length; i += 3) {
    chunked.push(tags.slice(i, i + 3).join(", "));
  }
  
  const tagList = chunked.join("\n");

  const message = `🏷 <b>Available Problem Tags (${tags.length} total):</b>

${tagList}

<i>Use /random [tag] to get a problem with that tag.</i>
<i>Example: /random dp</i>`;

  await sendMessage(chatId, message);
}

async function handleStats(chatId) {
  const problems = await getProblems();
  const contests = await getContests();

  const ratingDist = {};
  problems.forEach(p => {
    const bucket = Math.floor(p.rating / 100) * 100;
    ratingDist[bucket] = (ratingDist[bucket] || 0) + 1;
  });

  const upcomingCount = contests.filter(c => c.phase === "BEFORE").length;

  const message = `📊 <b>Bot Statistics</b>

🔢 Total Problems: ${problems.length}
📅 Upcoming Contests: ${upcomingCount}

<b>Problems by Rating:</b>
${Object.keys(ratingDist)
  .sort((a, b) => a - b)
  .map(rating => `${rating}+: ${ratingDist[rating]}`)
  .join("\n")}`;

  await sendMessage(chatId, message);
}

// ============================================================================
// HELPERS
// ============================================================================

function getRankEmoji(rank) {
  const rankLower = rank.toLowerCase();
  
  if (rankLower.includes("legendary")) return "🏆";
  if (rankLower.includes("grandmaster")) return "🥇";
  if (rankLower.includes("master")) return "🥈";
  if (rankLower.includes("candidate")) return "🥉";
  if (rankLower.includes("expert")) return "💎";
  if (rankLower.includes("specialist")) return "💠";
  if (rankLower.includes("pupil")) return "🟢";
  if (rankLower.includes("newbie")) return "⚪️";
  
  return "🎯";
}
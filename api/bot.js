import axios from "axios";

const CF_PROBLEMS_API = "https://codeforces.com/api/problemset.problems";
const CF_CONTEST_API = "https://codeforces.com/api/contest.list";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(200).send("Bot running");
  }

  const message = req.body.message;
  if (!message || !message.text) {
    return res.status(200).end();
  }

  const chatId = message.chat.id;
  const text = message.text.trim();

  try {
    if (text.startsWith("/start")) {
      return send(chatId, startMessage());
    }

    if (text.startsWith("/help")) {
      return send(chatId, helpMessage());
    }

    if (text.startsWith("/question")) {
      return handleQuestion(chatId, text);
    }

    if (text.startsWith("/contest")) {
      return handleContest(chatId);
    }

    return send(chatId, "Unknown command. Use /help");

  } catch (err) {
    console.error(err);
    return send(chatId, "Something went wrong.");
  }
}

async function send(chatId, text) {
  await axios.post(
    `https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`,
    {
      chat_id: chatId,
      text: text
    }
  );
}

function startMessage() {
  return `Codeforces Bot Active.

Use /help to see commands.`;
}

function helpMessage() {
  return `
Available Commands:

/question
/question 1200
/question 1400-1600
/question random

/contest
/help
`;
}

async function handleQuestion(chatId, text) {
  const parts = text.split(" ");
  let min = null;
  let max = null;

  if (parts.length > 1) {
    const arg = parts[1];

    if (arg === "random") {
      min = null;
    } else if (arg.includes("-")) {
      const range = arg.split("-");
      min = Number(range[0]);
      max = Number(range[1]);
    } else {
      min = Number(arg);
      max = Number(arg);
    }
  }

  const response = await axios.get(CF_PROBLEMS_API);
  const problems = response.data.result.problems
    .filter(p => p.rating);

  let filtered = problems;

  if (min !== null) {
    filtered = problems.filter(
      p => p.rating >= min && p.rating <= max
    );
  }

  if (filtered.length === 0) {
    return send(chatId, "No problems found for that rating.");
  }

  const problem = filtered[Math.floor(Math.random() * filtered.length)];

  const link = `https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`;

  return send(
    chatId,
    `Problem: ${problem.name}
Rating: ${problem.rating}
Tags: ${problem.tags.join(", ")}

${link}`
  );
}

async function handleContest(chatId) {
  const response = await axios.get(CF_CONTEST_API);
  const contests = response.data.result;

  const upcoming = contests.find(c =>
    c.phase === "BEFORE" &&
    (c.name.toLowerCase().includes("div. 2") ||
     c.name.toLowerCase().includes("div. 3"))
  );

  if (!upcoming) {
    return send(chatId, "No upcoming Div2/Div3 contests found.");
  }

  const startTime = new Date(upcoming.startTimeSeconds * 1000);

  return send(
    chatId,
    `Next Contest:
${upcoming.name}
Starts at: ${startTime.toUTCString()}

https://codeforces.com/contest/${upcoming.id}`
  );
}
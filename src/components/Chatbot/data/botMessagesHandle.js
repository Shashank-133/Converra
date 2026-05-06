const userMessage = [
  ["hi", "hey", "hello", "hlo", "hi there", "hey there"],
  ["how are you", "how r u", "hw r u", "how are you doing", "how's it going", "how's life"],
  ["what are you doing", "what is going on", "what is up", "wud", "what's up", "what's happening", "ok"],
  ["how old are you"],
  ["bye", "good bye", "take care"],
  ["feedback", "report", "opinion", "rating", "thanks", "happy", "good", "fun", "wonderful", "fantastic", "cool", "very good", "awesome", "nice", "excellent"],
  ["bad", "help", "bored", "tired", "not good", "feeling down", "feeling low", "i am sad", "sad"],
];

const botReply = [
  ["Hello! 😊", "Hi! 👋", "Hey! 👍", "Hi there! 👋"],
  ["Fine... how are you? 😄", "Pretty well, how are you? 😊", "Fantastic, how are you? 🌟"],
  ["Getting better. There? 😄", "Somewhat okay! 😅", "Yeah fine!🏡"],
  ["I am always young. 👶"],
  ["Goodbye! 👋", "Farewell! 😊", "Please take care! 🌼"],
  ["Thanks! Try giving feedback on WhatsApp: <a class='font-semibold' href='https://wa.me/7353346164'>7353346164</a> 💬"],
  [
    "I'm really sorry to hear that you're feeling this way. It's important to talk to someone you trust about your feelings. ❤️",
    "You don't have to go through this alone. Reach out to friends, family, or a mental health professional for support. 🤗",
    "I'm here to listen and chat with you, but I'm not a replacement for professional help. Please consider seeking help from a therapist or counselor. 🙏",
  ],
];

const alternative = [
  "I am trying to figure this out, please give some time",
  "I didn't catch that. Could you please rephrase your question? 🤔",
  "I'm not sure I understand. 🤔",
  "Could you try asking a different query? 🤨",
];

function calculateSimilarity(str1, str2) {
  const len1 = str1.length;
  const len2 = str2.length;
  const short = len1 < len2 ? len1 : len2;
  const long = len1 > len2 ? len1 : len2;
  let matchCount = 0;
  for (let i = 0; i < short; i++) {
    if (str1[i] === str2[i]) matchCount++;
  }
  return matchCount / long;
}

function cleanInput(input) {
  return input
    .replace(/[^\w\s'"]/gi, "")
    .replace(/ a |i feel |whats|please /g, " ")
    .replace(/ please/g, "")
    .trim();
}

function isCommonWord(word) {
  const commonWords = ['why', 'who', 'how', 'what', 'please', 'a', 'an', 'the', 'is', 'are', 'am', 'I', 'you', 'he', 'she', 'we', 'they', 'it', 'and', 'but', 'or', 'not', 'in', 'on', 'your', 'my', 'their', 'his', 'her', 'its', 'our', 'with', 'without', 'at', 'by'];
  return commonWords.includes(word.toLowerCase());
}

function findCategoryIndex(word) {
  return botReply.findIndex(category => category.includes(word));
}

function getRandomResponseFromCategory(categoryIndex) {
  const responses = botReply[categoryIndex];
  return responses[Math.floor(Math.random() * responses.length)];
}

function getRandomAlternativeResponse() {
  return alternative[Math.floor(Math.random() * alternative.length)];
}

let userMessagesMap = new Map();
const storedUserMessagesMap = localStorage.getItem('userMessagesMap');
if (storedUserMessagesMap) {
  userMessagesMap = new Map(JSON.parse(storedUserMessagesMap));
} else {
  userMessage.forEach((messages, index) => {
    messages.forEach(message => {
      userMessagesMap.set(message.toLowerCase(), index);
    });
  });
  localStorage.setItem('userMessagesMap', JSON.stringify([...userMessagesMap]));
}

function findDirectMatch(text) {
  if (userMessagesMap.has(text)) {
    return getRandomResponseFromCategory(userMessagesMap.get(text));
  }
  return null;
}

export function findResponse(input) {
  let text = cleanInput(input);
  const directMatch = findDirectMatch(text);
  if (directMatch) return directMatch;
  const words = text.split(' ');
  for (const word of words) {
    if (isCommonWord(word)) continue;
    const categoryIndex = findCategoryIndex(word);
    if (categoryIndex !== -1) return getRandomResponseFromCategory(categoryIndex);
  }
  const SIMILARITY_THRESHOLD = 0.6;
  for (let i = 0; i < userMessage.length; i++) {
    const messageGroup = userMessage[i];
    for (const message of messageGroup) {
      if (calculateSimilarity(text, message) >= SIMILARITY_THRESHOLD) {
        return getRandomResponseFromCategory(i);
      }
    }
  }
  return getRandomAlternativeResponse();
}

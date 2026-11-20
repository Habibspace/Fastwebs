// The messages a freelancer can send with a website concept. Each is a finished starting point in one of four tones.
// A message is its body lines (one line each, no gap between them), one blank line, the call to action, then the link.

export type OutreachTone = "casual" | "curious" | "short" | "professional";

export interface OutreachMessage {
  id: string;
  tone: OutreachTone;
  body: string[];
  cta: string;
  recommended?: boolean;
}

export const OUTREACH_TONES: { id: OutreachTone; label: string }[] = [
  { id: "casual", label: "Casual & friendly" },
  { id: "curious", label: "Curious" },
  { id: "short", label: "Short" },
  { id: "professional", label: "Professional" },
];

export const OUTREACH_MESSAGES: OutreachMessage[] = [
  {
    id: "m1",
    tone: "casual",
    body: [
      "Hey man, I was checking out your business on Google and noticed you don't seem to have a website yet.",
      "I know this is a bit random, but I actually went ahead and made one for you.",
      "Thought you might like to see how your business could look online.",
    ],
    cta: "Take a look and let me know what you think 😊",
  },
  {
    id: "m2",
    tone: "casual",
    body: [
      "Hey! Came across your business while searching on Google. Saw that you guys don't have a website, so I thought I'd try something.",
      "I actually made a sample website for your business.",
    ],
    cta: "Would love for you to check it out and tell me what you think!",
  },
  {
    id: "m3",
    tone: "casual",
    body: [
      "Hey bro, hope you don't mind the random message!",
      "I found your business online and noticed you don't have a proper website yet. So I took the liberty of putting together one for you.",
    ],
    cta: "Here's a quick look. Let me know what you think! 😊",
  },
  {
    id: "m4",
    tone: "curious",
    recommended: true,
    body: [
      "Hey, I came across your business today and had an idea.",
      "I thought your brand would look really good with a proper website, so I actually put together a little something for you.",
      "Didn't want to just talk about it, thought I'd show you instead 😄",
    ],
    cta: "Have a look!",
  },
  {
    id: "m5",
    tone: "curious",
    body: [
      "Hey! I was looking at your business online and noticed something was missing — a website.",
      "So instead of just suggesting you get one, I decided to make a sample for you.",
    ],
    cta: "Here's what I came up with. Would love to hear your thoughts!",
  },
  {
    id: "m6",
    tone: "curious",
    body: [
      "Hey man, this might be a little unexpected, but I came across your business and decided to do something.",
      "I made a website concept for your brand just to show you what's possible.",
    ],
    cta: "No pressure at all, just take a look when you get a minute!",
  },
  {
    id: "m7",
    tone: "short",
    body: [
      "Hey! Just came across your business and noticed you don't have a website yet.",
      "I actually made a sample one for you. Thought I'd share it!",
    ],
    cta: "Check it out 😊",
  },
  {
    id: "m8",
    tone: "short",
    body: [
      "Hey bro! Found your business on Google and thought I'd put together a website concept for you.",
      "Didn't want to keep the idea to myself haha.",
    ],
    cta: "Take a look and tell me what you think!",
  },
  {
    id: "m9",
    tone: "short",
    body: ["Hey! Random question — have you ever thought about getting a website for your business?"],
    cta: "I actually made a sample one for you. Here's the link if you'd like to check it out!",
  },
  {
    id: "m10",
    tone: "professional",
    body: [
      "Hey! I came across your business while browsing Google and really liked what you guys are doing.",
      "I noticed you don't currently have a website, so I put together a website concept specifically for your business.",
    ],
    cta: "I'd love for you to take a look and let me know your thoughts.",
  },
  {
    id: "m11",
    tone: "professional",
    body: [
      "Hi! I was checking out your business and noticed there's an opportunity to build a stronger online presence for your brand.",
      "I went ahead and created a website concept to give you an idea of what it could look like.",
    ],
    cta: "Here's the preview. Would love to know what you think!",
  },
];

export const RECOMMENDED_MESSAGE_ID = OUTREACH_MESSAGES.find((m) => m.recommended)?.id ?? OUTREACH_MESSAGES[0].id;

/** The full message text with the concept's address on the last line. */
export function outreachText(message: OutreachMessage, link: string): string {
  return `${message.body.join("\n")}\n\n${message.cta}\n${link}`;
}

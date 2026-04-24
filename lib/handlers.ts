import { bot } from "./bot";
import { generateOnboardingResponse } from "./ai/agent";

interface ThreadState {
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }>;
}

bot.onNewMention(async (thread, message) => {
  await thread.subscribe();

  const userText = message.text ?? "";

  const welcomeMessages: Array<{ role: "user" | "assistant"; content: string }> = [
    { role: "user", content: userText || "Hi! I'm new to the team." },
  ];

  const response = await generateOnboardingResponse(welcomeMessages);

  await thread.setState({
    conversationHistory: [
      ...welcomeMessages,
      { role: "assistant", content: response },
    ],
  } satisfies ThreadState);

  await thread.post(response);
});

bot.onSubscribedMessage(async (thread, message) => {
  if (message.author?.isBot) return;

  const userText = message.text ?? "";
  if (!userText.trim()) return;

  const state = (await thread.state) as ThreadState | null;
  const history = state?.conversationHistory ?? [];

  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    ...history,
    { role: "user", content: userText },
  ];

  const response = await generateOnboardingResponse(messages);

  await thread.setState({
    conversationHistory: [
      ...messages,
      { role: "assistant", content: response },
    ],
  } satisfies ThreadState);

  await thread.post(response);
});

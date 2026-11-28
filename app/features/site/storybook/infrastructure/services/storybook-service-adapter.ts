import { mockLatency } from "~/shared/mock";
import { okResponse } from "~/shared/response-helpers";
import type { StorybookServicePort } from "../../ports/storybook.port";
import { buildCoverPrompt } from "../../domain/cover-prompts";
import { writeStories } from "../../domain/story-templates";
import { illustrateCoversHttp } from "./cover-illustrator-http";
import { submitStorybookHttp } from "./storybook-submission-http";

/** Writing stories takes a moment in real life too; long enough to see the "writing" state. */
const GENERATE_LATENCY_MS = 2400;

/**
 * The storybook service. Stories are written in the browser by the domain story writer
 * (domain/story-templates.ts; the server re-writes them the same way to check them). The
 * questionnaire email and the AI covers are REAL calls to our server
 * (server/api/storybook/submission.post.ts, covers.post.ts); covers only when switched on,
 * otherwise the drawn stand-ins stay. Ordering is the cart + Paystack (use-cart.ts, use-checkout.ts).
 */
export default function useStorybookServiceAdapter(): StorybookServicePort {
  const aiCovers = useAiCovers();
  return {
    submitStorybook: (input, photo) => submitStorybookHttp(input, photo),
    illustrateCovers: (input, photo) =>
      aiCovers ? illustrateCoversHttp(input, photo) : Promise.resolve(okResponse([])),
    generateBooks: (input) =>
      mockLatency(
        okResponse(
          writeStories(input).map(({ scene, ...book }) => ({
            ...book,
            coverPrompt: buildCoverPrompt(input, { title: book.title, scene }),
          })),
        ),
        GENERATE_LATENCY_MS,
      ),
  };
}

import { useStorybookMutationAdapter } from "../adapters/storybook-mutation-adapter";
import useStorybookApp from "../application/use-storybook-app";
import useStorybookServiceAdapter from "../infrastructure/services/storybook-service-adapter";

/** Composition root. THE SWAP POINT (e.g. a server-side story writer) is the service line below. */
export default function useStorybook() {
  const service = useStorybookServiceAdapter(); 
  return useStorybookApp({
    deps: {
      mutationPort: useStorybookMutationAdapter(service),
      submitStorybook: service.submitStorybook,
    },
  });
}

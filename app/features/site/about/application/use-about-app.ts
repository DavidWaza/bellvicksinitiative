import { readApiData } from "~/shared/response-helpers";
import { TODO_CONTENT } from "~/shared/todo-content";
import { hasTeam, TEAM_PLACEHOLDERS, type AboutLive } from "../domain/about-content";
import type { AboutQueryPort } from "../ports/about.port";

/** The About page's live parts. In development, an empty team shows "content needed" slots. */
export default function useAboutApp(options: {
  deps: { queryPort: AboutQueryPort };
  showPlaceholders: boolean;
}) {
  const query = options.deps.queryPort.useAboutQuery();
  const live = computed(() =>
    readApiData<AboutLive>(query.data.value, { team: [], registrationNumber: TODO_CONTENT }),
  );
  const team = computed(() =>
    live.value.team.length || !options.showPlaceholders ? live.value.team : TEAM_PLACEHOLDERS,
  );
  return {
    team,
    showTeam: computed(() => hasTeam(team.value, options.showPlaceholders)),
    registrationNumber: computed(() => live.value.registrationNumber),
    suspense: query.suspense,
  };
}

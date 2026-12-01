<template>
  <div>
    <AdPageHeader eyebrow="Content">
      People
      <template #lead>
        Testimonials (homepage) and the team (About page). Real people only, with their permission.
        Changes appear within about a minute.
      </template>
    </AdPageHeader>

    <section aria-labelledby="t-h" class="mb-10">
      <AdWhere
        page="Homepage"
        place="“What people say: Stories of hope”, near the bottom (up to three, in order)"
        to="/#testimonials-title"
      />
      <h2 id="t-h" class="font-display mt-2 mb-3 text-xl font-semibold text-forest-900">
        Testimonials
      </h2>
      <p v-if="testimonials.error.value" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">
        {{ testimonials.error.value.message }}
      </p>
      <p v-else-if="testimonials.isLoading.value" class="text-sm text-base-550">Loading…</p>
      <ul v-else role="list" class="grid gap-4 xl:grid-cols-2">
        <li v-for="t in testimonials.items.value" :key="t.id">
          <ad-content-people-testimonial
            :item="t"
            :saving="testimonials.saving.value"
            @save="(input, done) => run(() => testimonials.save(t.id, input), 'Saved', done)"
            @remove="confirmRemove(() => testimonials.remove(t.id))"
          />
        </li>
      </ul>
      <h3 class="mt-6 mb-2 text-sm font-bold text-base-600">Add a testimonial</h3>
      <ad-content-people-testimonial
        :saving="testimonials.saving.value"
        @save="(input, done) => run(() => testimonials.add(input), 'Testimonial added', done)"
      />
    </section>

    <section aria-labelledby="team-h">
      <AdWhere
        page="About page"
        place="“Our people”, once a team member is published"
        to="/about#team-title"
      />
      <h2 id="team-h" class="font-display mt-2 mb-3 text-xl font-semibold text-forest-900">
        The team
      </h2>
      <p v-if="team.error.value" role="alert" class="rounded-2xl bg-coral-50 p-4 text-sm">
        {{ team.error.value.message }}
      </p>
      <p v-else-if="team.isLoading.value" class="text-sm text-base-550">Loading…</p>
      <ul v-else role="list" class="grid gap-4 xl:grid-cols-2">
        <li v-for="m in team.items.value" :key="m.id">
          <ad-content-people-member
            :item="m"
            :saving="team.saving.value"
            @save="(input, done) => run(() => team.save(m.id, input), 'Saved', done)"
            @remove="confirmRemove(() => team.remove(m.id))"
          />
        </li>
      </ul>
      <h3 class="mt-6 mb-2 text-sm font-bold text-base-600">Add a team member</h3>
      <ad-content-people-member
        :saving="team.saving.value"
        @save="(input, done) => run(() => team.add(input), 'Team member added', done)"
      />
    </section>
  </div>
</template>

<script setup lang="ts">
const testimonials = useAdminPeople("testimonials");
const team = useAdminPeople("team");

async function run(fn: () => Promise<unknown>, title: string, done?: () => void) {
  try {
    await fn();
    done?.();
    push.success({ title, message: "" });
  } catch (e) {
    push.error({ title: "Couldn't save", message: e instanceof Error ? e.message : "" });
  }
}
function confirmRemove(fn: () => Promise<unknown>) {
  if (window.confirm("Remove this? It disappears from the website.")) void run(fn, "Removed");
}
</script>

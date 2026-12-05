<script lang="ts">
  import { withBase } from '#lib/paths.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  
  import { auth, tabStorage } from '#lib/auth/session.svelte.ts';
  import { afterLoginPath } from '#lib/auth/helpers.ts';

  let { children } = $props();

  // The auth pages style the page background through <body>.
  $effect(() => {
    document.body.classList.add('page-auth');
    return () => document.body.classList.remove('page-auth');
  });

  // Someone who is already signed in has no use for log in / sign up.
  $effect(() => {
    // The reset-password link signs the user in so they can set a new password.
    if (auth.loaded && auth.user && !auth.signingOut && !page.route.id?.endsWith('/reset-password')) {
      goto(withBase(afterLoginPath(page.url.searchParams.get('next'), tabStorage())), { replaceState: true });
    }
  });
</script>

{@render children()}

<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  type Props = Omit<HTMLInputAttributes, 'type' | 'class'> & {
    id: string;
    value: string;
    invalid?: boolean;
  };

  let { id, value = $bindable(), invalid = false, ...rest }: Props = $props();
  let shown = $state(false);
</script>

<div class="password-field">
  <input
    {...rest}
    {id}
    class="input"
    type={shown ? 'text' : 'password'}
    bind:value
    aria-invalid={invalid ? 'true' : undefined}
  />
  <button
    class="password-field__toggle"
    type="button"
    aria-controls={id}
    aria-pressed={shown}
    onclick={() => (shown = !shown)}
  >
    {shown ? 'Hide' : 'Show'}
  </button>
</div>

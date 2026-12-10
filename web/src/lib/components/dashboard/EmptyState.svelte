<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<section class="card dash-empty">
  <h2 class="dash-empty__title">Your Dashboard fills in as you trade</h2>
  <p class="text-muted">Add a trade by hand or import a broker file. Your results, equity curve and best setups show up here the moment you have closed trades.</p>
  <div class="dash-empty__actions">
    <a class="btn btn--primary" href={resolve('/(app)/app/add-trade')}>Add trade</a>
    <a class="btn btn--secondary" href={resolve('/(app)/app/import')}>Import trades</a>
  </div>
</section>

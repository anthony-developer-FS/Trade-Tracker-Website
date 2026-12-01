<script lang="ts">
  import { resolve } from '$app/paths';
  const year = new Date().getFullYear();
</script>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <span>&copy; {year} TradeLab</span>
    <ul class="site-footer__links">
      <li><a href={resolve('/(site)/privacy')}>Privacy policy</a></li>
      <li><a href={resolve('/(site)/terms')}>Terms of service</a></li>
      <li><a href={resolve('/(site)/contact')}>Contact</a></li>
    </ul>
  </div>
</footer>

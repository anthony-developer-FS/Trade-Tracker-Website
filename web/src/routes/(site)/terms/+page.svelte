<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<svelte:head>
  <title>Terms of service · TradeLab</title>
  <meta name="description" content="The terms that govern your use of TradeLab, including our not-financial-advice disclaimer and the arbitration agreement." />
</svelte:head>

<!--
  DRAFT. These terms are a starting template and must be reviewed by a lawyer
  before launch, especially the arbitration agreement (section 19), which must
  match the governing law and the arbitration provider chosen. Replace every
  [BRACKETED] placeholder (see docs/legal/README.md), then remove the
  .legal-notice block below.
-->
<div class="page-legal">
<div class="container">

    <div class="legal-heading">
      <h1 class="legal-heading__title">Terms of service</h1>
      <p class="legal-heading__meta">Effective [EFFECTIVE DATE] · Last updated [LAST UPDATED DATE]</p>
      <div class="legal-notice" role="note">
        <strong>Draft for legal review</strong>
        <span>These terms are a template and have not yet been reviewed by a lawyer. Remove this notice once they have been reviewed and every placeholder is filled in.</span>
      </div>
    </div>

    <div class="legal">
      <aside class="legal__toc" aria-label="Contents">
        <details class="legal__toc-details" open>
          <summary>Contents</summary>
          <p class="legal__toc-title">Contents</p>
          <ol>
            <li><a href="#agreement">Agreement to these terms</a></li>
            <li><a href="#eligibility">Eligibility</a></li>
            <li><a href="#service">The Service</a></li>
            <li><a href="#not-advice">Not financial advice</a></li>
            <li><a href="#accuracy">Your data and calculations</a></li>
            <li><a href="#accounts">Your account</a></li>
            <li><a href="#plans">Plans, limits and payment</a></li>
            <li><a href="#early-access">Early access features</a></li>
            <li><a href="#your-content">Your content</a></li>
            <li><a href="#acceptable-use">Acceptable use</a></li>
            <li><a href="#third-parties">Brokers and third parties</a></li>
            <li><a href="#our-ip">Our intellectual property</a></li>
            <li><a href="#copyright">Copyright complaints</a></li>
            <li><a href="#termination">Suspension and termination</a></li>
            <li><a href="#disclaimers">Disclaimers</a></li>
            <li><a href="#liability">Limitation of liability</a></li>
            <li><a href="#indemnity">Indemnification</a></li>
            <li><a href="#governing-law">Governing law</a></li>
            <li><a href="#arbitration">Arbitration and class action waiver</a></li>
            <li><a href="#eu-uk-consumers">EEA and UK consumers</a></li>
            <li><a href="#changes">Changes to these terms</a></li>
            <li><a href="#general">General</a></li>
            <li><a href="#contact">Contact us</a></li>
          </ol>
        </details>
      </aside>

      <article class="legal__body">

        <div class="legal-summary">
          <h2>Please read carefully</h2>
          <ul>
            <li>TradeLab is a record-keeping and analytics tool. <strong>It is not financial, investment, tax or legal advice</strong>, and we are not a broker or investment adviser.</li>
            <li>Trading involves substantial risk of loss. Past performance, including the statistics TradeLab shows you, does not guarantee future results.</li>
            <li>Section 19 contains an <strong>arbitration agreement and class action waiver</strong> that affects how disputes are resolved. You can opt out within 30 days of accepting these terms.</li>
          </ul>
        </div>

        <section id="agreement" aria-labelledby="agreement-title">
          <h2 id="agreement-title">1. Agreement to these terms</h2>
          <p>These Terms of Service ("Terms") are an agreement between you and [COMPANY LEGAL NAME] ("TradeLab", "we", "us" or "our") and govern your use of the TradeLab website, apps and related services (the "Service"). By creating an account, clicking to accept, or using the Service, you agree to these Terms and to our <a href={resolve('/(site)/privacy')}>Privacy policy</a>. If you don't agree, don't use the Service.</p>
          <p>If you use the Service on behalf of a company or other organization, you confirm that you have authority to bind it to these Terms, and "you" includes that organization.</p>
        </section>

        <section id="eligibility" aria-labelledby="eligibility-title">
          <h2 id="eligibility-title">2. Eligibility</h2>
          <p>You must be at least 18 years old, or the age of majority where you live if that is older, and able to form a binding contract. You may not use the Service if you are barred from doing so under applicable law, including if you are located in a country subject to comprehensive US sanctions or are on a US government restricted-party list.</p>
        </section>

        <section id="service" aria-labelledby="service-title">
          <h2 id="service-title">3. The Service</h2>
          <p>TradeLab helps you keep a record of your trades and understand your results. Depending on your plan and what we have released, the Service may include:</p>
          <ul>
            <li>logging trades in stocks, options, futures and crypto, by hand or fill by fill;</li>
            <li>importing trade history from files exported by brokers and platforms such as Charles Schwab, thinkorswim, Fidelity, Robinhood, Interactive Brokers, Webull, Tradovate and NinjaTrader;</li>
            <li>calculating P&amp;L, fees and statistics such as win rate, profit factor, expectancy and R-multiples, with equity curves, calendars and breakdowns;</li>
            <li>organizing trades into user-named lists, setups and tags;</li>
            <li>a trading journal with notes, ratings and chart screenshots; and</li>
            <li>secure accounts and file storage.</li>
          </ul>
          <p>We may add, change or remove features over time. We will give you reasonable notice before removing a feature that is a material part of a paid plan you have bought.</p>
          <p>TradeLab does not connect to your brokerage account, place or route orders, hold funds or assets, or provide market data for trading decisions.</p>
        </section>

        <section id="not-advice" aria-labelledby="not-advice-title">
          <h2 id="not-advice-title">4. Not financial advice</h2>
          <p class="legal-callout">TradeLab is a tool for recording and reviewing your own trading activity. Nothing in the Service is investment, financial, trading, tax, accounting or legal advice, or a recommendation or solicitation to buy, sell or hold any security, option, futures contract, cryptocurrency or other instrument.</p>
          <p>We are not a broker-dealer, investment adviser, commodity trading advisor, futures commission merchant or financial planner, and we are not registered with the U.S. Securities and Exchange Commission, the Commodity Futures Trading Commission, FINRA, the National Futures Association, or any similar regulator. Labels, statistics, rankings such as "best setup" or "costliest habit", and other insights in the Service describe what has happened in your own past data. They are not predictions or recommendations.</p>
          <p>Trading stocks, options, futures and cryptocurrencies involves substantial risk, and you can lose more than you invest, especially with options, futures and leverage. Past performance does not guarantee future results. You alone are responsible for your trading decisions, for complying with laws and broker rules that apply to you, and for your taxes. Consult a licensed professional before making financial decisions.</p>
        </section>

        <section id="accuracy" aria-labelledby="accuracy-title">
          <h2 id="accuracy-title">5. Your data and our calculations</h2>
          <p>TradeLab's results depend on the information you enter or import. Broker files vary, can change format without notice, and may be incomplete. Our importer, contract multipliers, futures point values, fee handling and P&amp;L calculations may contain errors.</p>
          <p>You are responsible for checking the accuracy of your records. TradeLab is not a substitute for your broker's official statements, trade confirmations or tax forms (such as Form 1099-B), and you should not rely on it for tax reporting, regulatory filings or legal purposes.</p>
        </section>

        <section id="accounts" aria-labelledby="accounts-title">
          <h2 id="accounts-title">6. Your account</h2>
          <p>You need an account to use most of the Service. Give us accurate information and keep it up to date. You are responsible for keeping your password safe and for everything that happens under your account. Tell us immediately at [CONTACT EMAIL] if you suspect unauthorized access. Each account is for one person; don't share it.</p>
          <p>Never enter your broker username or password into TradeLab. We will never ask for it.</p>
        </section>

        <section id="plans" aria-labelledby="plans-title">
          <h2 id="plans-title">7. Plans, limits and payment</h2>

          <h3>Free plan and limits</h3>
          <p>TradeLab is currently free during early access. Each plan has limits, such as the number of trade lists you can create (currently two on every plan). We may change the limits of the free plan at any time. If a change means you are over a limit, we won't delete your data, but you may not be able to add more until you are back within the limit or upgrade.</p>

          <h3>Paid plans</h3>
          <p>When paid plans launch, the features, limits and price of each plan will be shown before you buy. By subscribing, you authorize us and our payment processor, [PAYMENT PROCESSOR], to charge your payment method the price shown, plus any applicable taxes.</p>
          <p class="legal__caps">Paid subscriptions renew automatically at the end of each billing period (monthly or annually, as you choose) at the then-current price until you cancel. You can cancel at any time in your account settings, and cancellation takes effect at the end of the current billing period.</p>
          <p>We will remind you before an annual subscription renews, and we will tell you at least 30 days before any price increase takes effect, which you can avoid by cancelling. If we offer a free trial, we will tell you when it ends and what you will be charged, and you can cancel before then without being charged.</p>

          <h3>Refunds</h3>
          <p>Except where required by law or stated otherwise at purchase, payments are non-refundable and we don't provide refunds or credits for partial billing periods. If you are an EEA or UK consumer, see section 20 for your right to withdraw.</p>

          <h3>Downgrades</h3>
          <p>If you downgrade or your paid plan ends, your data stays in your account, but features and limits of the paid plan stop applying. For example, lists over the free plan's limit become read-only.</p>
        </section>

        <section id="early-access" aria-labelledby="early-access-title">
          <h2 id="early-access-title">8. Early access and beta features</h2>
          <p>Some features are labeled early access, beta or preview. They are provided for testing and feedback, may not work correctly, may change or be withdrawn, and are excluded from any service level commitment. Please keep your own copies of important records.</p>
        </section>

        <section id="your-content" aria-labelledby="your-content-title">
          <h2 id="your-content-title">9. Your content</h2>
          <p>"Your Content" means the trades, imported files, notes, screenshots, tags and other material you put into the Service. You keep all ownership rights in Your Content.</p>
          <p>You give us a worldwide, non-exclusive, royalty-free license to host, store, copy, process, transmit and display Your Content only as needed to provide, secure and improve the Service for you, and as described in our Privacy policy. This license ends when you delete Your Content or your account, except for copies in backups that are deleted on their normal schedule.</p>
          <p>You confirm that you have the rights needed to upload Your Content and that it doesn't violate the law or anyone's rights. You can export Your Content and delete it at any time.</p>
          <p><strong>Feedback.</strong> If you send us ideas or suggestions, we may use them without any obligation to you.</p>
        </section>

        <section id="acceptable-use" aria-labelledby="acceptable-use-title">
          <h2 id="acceptable-use-title">10. Acceptable use</h2>
          <p>You agree not to:</p>
          <ul>
            <li>break the law or help anyone else do so, including securities, commodities and anti-money-laundering laws;</li>
            <li>use the Service to give investment advice to others, run a signals service, or promote securities, unless you are properly licensed and comply with the law;</li>
            <li>upload malware, or content that is unlawful, infringing, or that you don't have the right to share;</li>
            <li>access or try to access another user's account or data, or probe, scan or test the vulnerability of the Service without our written permission;</li>
            <li>interfere with or overload the Service, or get around plan limits, rate limits or security measures;</li>
            <li>scrape, copy or resell the Service, or use automated means to access it except through features or APIs we provide;</li>
            <li>reverse engineer the Service, except where the law allows it despite this restriction; or</li>
            <li>use the Service to build a competing product.</li>
          </ul>
          <p>If you find a security issue, please report it responsibly to [CONTACT EMAIL].</p>
        </section>

        <section id="third-parties" aria-labelledby="third-parties-title">
          <h2 id="third-parties-title">11. Brokers and third-party services</h2>
          <p>TradeLab is independent. We are not affiliated with, endorsed by or sponsored by Charles Schwab, thinkorswim, Fidelity, Robinhood, Interactive Brokers, Webull, Tradovate, NinjaTrader, Google or any other company named in the Service. Their names and trademarks belong to them and are used only to identify file formats and services we work with.</p>
          <p>The Service may link to or rely on third-party services, such as sign-in providers and payment processors. Your use of them is governed by their own terms, and we aren't responsible for them.</p>
        </section>

        <section id="our-ip" aria-labelledby="our-ip-title">
          <h2 id="our-ip-title">12. Our intellectual property</h2>
          <p>The Service, including its software, design, text, graphics and the TradeLab name and logo, is owned by us or our licensors and protected by intellectual property laws. Subject to these Terms, we give you a limited, personal, non-exclusive, non-transferable, revocable license to use the Service for your own trading records. All rights not expressly granted are reserved.</p>
        </section>

        <section id="copyright" aria-labelledby="copyright-title">
          <h2 id="copyright-title">13. Copyright complaints</h2>
          <p>We respond to notices of alleged copyright infringement under the US Digital Millennium Copyright Act. Send notices to our designated agent at [DMCA AGENT NAME], [MAILING ADDRESS], [CONTACT EMAIL]. Your notice must include the information required by 17 U.S.C. § 512(c)(3). We may close the accounts of repeat infringers.</p>
        </section>

        <section id="termination" aria-labelledby="termination-title">
          <h2 id="termination-title">14. Suspension and termination</h2>
          <p>You can stop using the Service and delete your account at any time in settings.</p>
          <p>We may suspend or end your access if you materially or repeatedly break these Terms, if we must do so to comply with the law, or if your use creates a security or legal risk for us or others. Where reasonable, we will tell you first and give you a chance to fix the problem and to export Your Content. If we discontinue the Service entirely, we will give you at least 30 days' notice and refund any prepaid fees for the unused period.</p>
          <p>Sections that by their nature should survive termination will survive, including sections 4, 5, 9 (feedback), 12 and 15 through 23.</p>
        </section>

        <section id="disclaimers" aria-labelledby="disclaimers-title">
          <h2 id="disclaimers-title">15. Disclaimers</h2>
          <p class="legal__caps">The Service is provided "as is" and "as available". To the fullest extent permitted by law, we disclaim all warranties, express or implied, including warranties of merchantability, fitness for a particular purpose, title, non-infringement and accuracy. We do not warrant that the Service will be uninterrupted, secure or error-free, that calculations, imports or statistics will be accurate or complete, or that data will never be lost.</p>
          <p>Some jurisdictions don't allow the exclusion of certain warranties, so some of these exclusions may not apply to you.</p>
        </section>

        <section id="liability" aria-labelledby="liability-title">
          <h2 id="liability-title">16. Limitation of liability</h2>
          <p class="legal__caps">To the fullest extent permitted by law, TradeLab and its affiliates, officers, employees, agents and licensors will not be liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for any trading losses, lost profits, lost revenue, lost data, or loss of goodwill, arising out of or related to the Service or these Terms, whether based on contract, tort (including negligence), strict liability or any other theory, even if we have been told such damages are possible.</p>
          <p class="legal__caps">Our total liability for all claims arising out of or related to the Service or these Terms will not exceed the greater of (a) the amount you paid us for the Service in the 12 months before the event giving rise to the claim, or (b) one hundred US dollars (US $100).</p>
          <p>These limits apply even if a remedy fails of its essential purpose. They do not limit liability that cannot be limited by law, such as liability for fraud, gross negligence, willful misconduct, or death or personal injury caused by negligence.</p>
        </section>

        <section id="indemnity" aria-labelledby="indemnity-title">
          <h2 id="indemnity-title">17. Indemnification</h2>
          <p>To the extent permitted by law, you will defend, indemnify and hold harmless TradeLab and its affiliates, officers, employees and agents from any claims, losses, liabilities and expenses (including reasonable attorneys' fees) arising from Your Content, your misuse of the Service, or your violation of these Terms or of anyone's rights. This section does not apply to EEA or UK consumers.</p>
        </section>

        <section id="governing-law" aria-labelledby="governing-law-title">
          <h2 id="governing-law-title">18. Governing law and venue</h2>
          <p>These Terms are governed by the laws of [GOVERNING STATE/COUNTRY], without regard to its conflict of laws rules, and by the Federal Arbitration Act for section 19. Subject to section 19, any dispute not subject to arbitration will be brought only in the state or federal courts located in [COUNTY, STATE], and you and we consent to their jurisdiction.</p>
        </section>

        <section id="arbitration" aria-labelledby="arbitration-title">
          <h2 id="arbitration-title">19. Arbitration agreement and class action waiver</h2>
          <p class="legal-callout"><strong>Please read this section carefully.</strong> It requires you and us to resolve most disputes through individual binding arbitration instead of in court, and it waives the right to a jury trial and to participate in class actions. You can opt out as described below.</p>

          <h3>Informal resolution first</h3>
          <p>Before starting arbitration, the party with a claim must send a written notice describing the claim and the relief sought: you to [CONTACT EMAIL] and [MAILING ADDRESS], and we to the email address on your account. Both parties agree to try in good faith to resolve the dispute informally, including by a phone or video call if either asks, for 60 days after the notice is received. Time limits for bringing claims are paused during this period.</p>

          <h3>Agreement to arbitrate</h3>
          <p>If the dispute isn't resolved, you and TradeLab agree that any dispute, claim or controversy arising out of or relating to these Terms or the Service, including questions about whether a claim is arbitrable, will be resolved by binding individual arbitration administered by [ARBITRATION PROVIDER, e.g. the American Arbitration Association (AAA)] under its [ARBITRATION RULES, e.g. Consumer Arbitration Rules] in effect at the time. The arbitrator may award the same individual relief a court could, but only for the individual party seeking it.</p>

          <h3>Exceptions</h3>
          <p>Either party may instead (a) bring an individual claim in small claims court if it qualifies, or (b) seek an injunction in court for infringement or misuse of intellectual property.</p>

          <h3>Procedure and costs</h3>
          <p>The arbitration will be held by video, by phone, on written submissions, or in person in the county where you live, as you choose. We will pay all filing, administration and arbitrator fees for claims of US $10,000 or less unless the arbitrator finds your claim frivolous. For larger claims, fees are paid as the rules provide. Each party pays its own attorneys' fees unless the law or the rules allow the arbitrator to award them.</p>

          <h3 class="legal__caps">Class action and jury trial waiver</h3>
          <p class="legal__caps">You and TradeLab may bring claims against each other only in an individual capacity, and not as a plaintiff or class member in any purported class, collective, consolidated or representative proceeding. The arbitrator may not consolidate claims of more than one person. You and TradeLab waive the right to a trial by jury.</p>

          <h3>Mass filings</h3>
          <p>If 25 or more similar demands for arbitration are filed by or with the help of the same law firm or organization, they will be administered in batches of up to 25 under the provider's mass arbitration procedures, and the time limits for any claims in later batches are paused until they are heard.</p>

          <h3>30-day right to opt out</h3>
          <p>You can opt out of this arbitration agreement by emailing [CONTACT EMAIL] within 30 days of first accepting these Terms, with the subject "Arbitration opt-out" and your name and account email. Opting out does not affect any other part of these Terms.</p>

          <h3>Changes and severability</h3>
          <p>If we change this section, you may reject the change by emailing us within 30 days, and the version you last accepted will continue to apply. If the class action waiver is found unenforceable for a claim, that claim (and only that claim) must be brought in court, not arbitration. If any other part of this section is found unenforceable, the rest still applies.</p>

          <p>This section does not apply to you if you are a consumer in the EEA, UK or another place where pre-dispute arbitration agreements with consumers are not enforceable.</p>
        </section>

        <section id="eu-uk-consumers" aria-labelledby="eu-uk-consumers-title">
          <h2 id="eu-uk-consumers-title">20. EEA and UK consumers</h2>
          <p>If you are a consumer living in the EEA or the UK, nothing in these Terms limits your mandatory statutory rights. In particular:</p>
          <ul>
            <li>the laws of the country where you live apply where they give you more protection, and you may bring proceedings in your local courts;</li>
            <li>sections 16 and 17 apply only to the extent permitted by your local law, and we remain liable for losses that are a reasonably foreseeable consequence of our breach;</li>
            <li>you have the right to withdraw from a paid subscription within 14 days of purchase. If you ask us to start the Service during that period, we may deduct a proportionate amount for the time you used it; and</li>
            <li>you may use the online dispute resolution bodies available in your country.</li>
          </ul>
        </section>

        <section id="changes" aria-labelledby="changes-title">
          <h2 id="changes-title">21. Changes to these terms</h2>
          <p>We may update these Terms from time to time. If a change is material, we will notify you by email or in the app at least 30 days before it takes effect. If you keep using the Service after the change takes effect, you accept the new Terms. If you don't agree, you can stop using the Service and delete your account before then.</p>
        </section>

        <section id="general" aria-labelledby="general-title">
          <h2 id="general-title">22. General</h2>
          <ul>
            <li><strong>Entire agreement.</strong> These Terms and the Privacy policy are the entire agreement between you and us about the Service.</li>
            <li><strong>Assignment.</strong> You may not transfer these Terms without our consent. We may transfer them in connection with a merger, acquisition or sale of assets, with notice to you.</li>
            <li><strong>Severability and waiver.</strong> If any provision is found unenforceable, the rest remain in effect. Not enforcing a provision is not a waiver of it.</li>
            <li><strong>Force majeure.</strong> We are not responsible for delays or failures caused by events beyond our reasonable control.</li>
            <li><strong>Notices.</strong> We may send notices to the email on your account or show them in the Service. Send notices to us at [CONTACT EMAIL].</li>
            <li><strong>Export controls.</strong> You agree to comply with US and other applicable export control and sanctions laws.</li>
            <li><strong>California users.</strong> Under California Civil Code § 1789.3, you may report complaints to the Complaint Assistance Unit of the Division of Consumer Services of the California Department of Consumer Affairs, 1625 North Market Blvd., Suite N 112, Sacramento, CA 95834, or by phone at (800) 952-5210.</li>
            <li><strong>Language.</strong> These Terms are written in English. Any translation is for convenience only.</li>
          </ul>
        </section>

        <section id="contact" aria-labelledby="contact-title">
          <h2 id="contact-title">23. Contact us</h2>
          <p>[COMPANY LEGAL NAME]<br>
            [MAILING ADDRESS]<br>
            Email: [CONTACT EMAIL]</p>
          <p>You can also reach us through our <a href={resolve('/(site)/contact')}>contact form</a>.</p>
        </section>

      </article>
    </div>
  </div>
</div>

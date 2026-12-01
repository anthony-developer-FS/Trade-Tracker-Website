<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<svelte:head>
  <title>Privacy policy · TradeLab</title>
  <meta name="description" content="How TradeLab collects, uses, shares and protects your personal information, and the privacy rights you have." />
</svelte:head>

<!--
  DRAFT. This policy is a starting template and must be reviewed by a lawyer
  before launch. Replace every [BRACKETED] placeholder (see docs/legal/README.md),
  confirm each statement still matches how the product works, then remove the
  .legal-notice block below.
-->
<div class="page-legal">
<div class="container">

    <div class="legal-heading">
      <h1 class="legal-heading__title">Privacy policy</h1>
      <p class="legal-heading__meta">Effective [EFFECTIVE DATE] · Last updated [LAST UPDATED DATE]</p>
      <div class="legal-notice" role="note">
        <strong>Draft for legal review</strong>
        <span>This policy is a template and has not yet been reviewed by a lawyer. Remove this notice once it has been reviewed and every placeholder is filled in.</span>
      </div>
    </div>

    <div class="legal">
      <aside class="legal__toc" aria-label="Contents">
        <details class="legal__toc-details" open>
          <summary>Contents</summary>
          <p class="legal__toc-title">Contents</p>
          <ol>
            <li><a href="#who-we-are">Who we are</a></li>
            <li><a href="#information-we-collect">Information we collect</a></li>
            <li><a href="#how-we-use">How we use information</a></li>
            <li><a href="#legal-bases">Legal bases (EEA and UK)</a></li>
            <li><a href="#sharing">How we share information</a></li>
            <li><a href="#cookies">Cookies and local storage</a></li>
            <li><a href="#retention">How long we keep information</a></li>
            <li><a href="#security">Security</a></li>
            <li><a href="#your-rights">Your choices and rights</a></li>
            <li><a href="#eea-uk">EEA and UK residents</a></li>
            <li><a href="#us-states">US state privacy rights</a></li>
            <li><a href="#california">California notice</a></li>
            <li><a href="#transfers">International transfers</a></li>
            <li><a href="#children">Children's privacy</a></li>
            <li><a href="#changes">Changes to this policy</a></li>
            <li><a href="#contact">Contact us</a></li>
          </ol>
        </details>
      </aside>

      <article class="legal__body">

        <div class="legal-summary">
          <h2>The short version</h2>
          <ul>
            <li>Your trades, journal and screenshots are private to your account. We use them to run TradeLab for you and for nothing else.</li>
            <li>We never ask for your broker username or password and never connect to your brokerage account.</li>
            <li>We do not sell your personal information, share it for targeted advertising, or use it to train AI models.</li>
            <li>We don't use advertising or cross-site tracking cookies.</li>
            <li>You can export or delete your data, and you have the rights described below wherever you live.</li>
          </ul>
        </div>

        <section id="who-we-are" aria-labelledby="who-we-are-title">
          <h2 id="who-we-are-title">1. Who we are</h2>
          <p>TradeLab is a trading journal and analytics service operated by [COMPANY LEGAL NAME] ("TradeLab", "we", "us" or "our"), [ENTITY TYPE] organized under the laws of [JURISDICTION], with its address at [MAILING ADDRESS].</p>
          <p>This policy explains how we handle personal information when you visit our website, create an account, or use our apps and services (together, the "Service"). For the purposes of the EU and UK General Data Protection Regulation (GDPR), we are the controller of your personal information.</p>
          <p>This policy should be read together with our <a href={resolve('/(site)/terms')}>Terms of service</a>. If you have questions, contact us at [CONTACT EMAIL].</p>
        </section>

        <section id="information-we-collect" aria-labelledby="information-we-collect-title">
          <h2 id="information-we-collect-title">2. Information we collect</h2>

          <h3>Information you give us</h3>
          <ul>
            <li><strong>Account information.</strong> Your email address, a password (stored only as a secure hash by our authentication provider), and, if you choose, a display name, username, profile picture, time zone, base currency and display preferences. If you sign in with a third-party provider such as Google, we receive your name, email address and profile picture from that provider.</li>
            <li><strong>Trading records.</strong> The trades and fills you enter or import, such as the instrument (stock, option, futures contract or crypto pair), direction, quantity, prices, times, fees and commissions, and the P&amp;L we calculate from them.</li>
            <li><strong>Broker account details.</strong> The broker you use, a nickname for each account, and optionally the last four characters of the account number so you can tell accounts apart. We never store full account numbers in your account records, and we never ask for your broker login.</li>
            <li><strong>Imported files.</strong> When you import trades, we store the original file you upload (for example a CSV export from Charles Schwab, thinkorswim, Fidelity, Robinhood, Interactive Brokers, Webull, Tradovate or NinjaTrader) and its rows, so we can re-process it if our importer improves and so you can undo an import. Broker exports can contain more than trades, such as an account number. Please remove anything you don't want stored before uploading.</li>
            <li><strong>Journal content.</strong> The lists, setups, tags, notes, ratings, mood scores, journal entries and chart screenshots you add.</li>
            <li><strong>Billing information.</strong> TradeLab is free during early access. When paid plans launch, payments will be handled by our payment processor, [PAYMENT PROCESSOR, e.g. Stripe]. We will receive your plan, billing status, billing country and postal code, and the card brand and last four digits, but never your full card number.</li>
            <li><strong>Messages to us.</strong> Your name, email address and anything you include when you contact us, report a bug, answer a survey or send us feedback.</li>
          </ul>

          <h3>Information collected automatically</h3>
          <ul>
            <li><strong>Device and log data.</strong> Your IP address, browser and device type, operating system, pages and features used, the referring page, and the date and time of each request. Our hosting and database providers record this in server logs to keep the Service running and secure.</li>
            <li><strong>Approximate location.</strong> A country or region inferred from your IP address. We don't collect precise location.</li>
            <li><strong>Local storage.</strong> Small items stored in your browser to keep you signed in and remember your settings (see <a href="#cookies">Cookies and local storage</a>).</li>
          </ul>

          <h3>Sensitive information</h3>
          <p>Your trading history is financial information, and journal notes may reveal things about you. We treat all of it as confidential and use it only to provide the Service to you. We do not collect government ID numbers, full financial account numbers together with access credentials, precise location, biometric data or health data, and we ask that you don't put such information into notes or uploads.</p>
        </section>

        <section id="how-we-use" aria-labelledby="how-we-use-title">
          <h2 id="how-we-use-title">3. How we use information</h2>
          <ul>
            <li><strong>To provide the Service:</strong> create and secure your account, import and rebuild your trades from their fills, calculate P&amp;L and statistics, show charts, calendars and breakdowns, and store your journal and screenshots.</li>
            <li><strong>To apply your plan:</strong> enforce plan limits (for example, the number of trade lists you can create) and, once paid plans launch, process payments and manage subscriptions.</li>
            <li><strong>To support you:</strong> answer questions, fix problems with imports, and send service messages such as sign-in links, security alerts and notices about changes to our Terms or this policy.</li>
            <li><strong>To keep the Service safe:</strong> detect and prevent fraud, abuse, security incidents and violations of our Terms.</li>
            <li><strong>To improve the Service:</strong> understand which features are used and where things break, using aggregated or de-identified information wherever possible. We will not attempt to re-identify de-identified information.</li>
            <li><strong>To send product news</strong>, only if you opt in. Every marketing email has an unsubscribe link.</li>
            <li><strong>To comply with law:</strong> meet legal, tax and accounting obligations and respond to lawful requests.</li>
          </ul>
          <p>We do not use your trading data or journal content for advertising, we do not sell it, and we do not use it to train artificial intelligence or machine learning models. TradeLab's analytics describe your own past trades. We do not make automated decisions about you that produce legal or similarly significant effects.</p>
        </section>

        <section id="legal-bases" aria-labelledby="legal-bases-title">
          <h2 id="legal-bases-title">4. Legal bases for processing (EEA and UK)</h2>
          <p>If you are in the European Economic Area (EEA), the United Kingdom or Switzerland, we rely on these legal bases:</p>
          <ul>
            <li><strong>Performance of a contract</strong> (Article 6(1)(b) GDPR): to provide the Service you signed up for, including storing and analyzing your trades and processing payments.</li>
            <li><strong>Legitimate interests</strong> (Article 6(1)(f)): to secure the Service, prevent abuse, fix bugs and improve features, and answer messages sent to us. We weigh these interests against your rights, and you can object at any time.</li>
            <li><strong>Consent</strong> (Article 6(1)(a)): for optional marketing emails and any non-essential cookies we may introduce. You can withdraw consent at any time without affecting earlier processing.</li>
            <li><strong>Legal obligation</strong> (Article 6(1)(c)): to keep records required by tax and accounting law and to respond to lawful requests from authorities.</li>
          </ul>
        </section>

        <section id="sharing" aria-labelledby="sharing-title">
          <h2 id="sharing-title">5. How we share information</h2>
          <p>We share personal information only as described here.</p>
          <ul>
            <li><strong>Service providers (processors)</strong> that work on our behalf under contracts that limit their use of your information to providing services to us:
              <ul>
                <li>Supabase, Inc., for our database, authentication and file storage, hosted on Amazon Web Services in [HOSTING REGION].</li>
                <li>[WEBSITE HOSTING PROVIDER], to serve the website.</li>
                <li>[EMAIL PROVIDER], to send sign-in and service emails.</li>
                <li>[PAYMENT PROCESSOR, e.g. Stripe], to process payments once paid plans launch.</li>
              </ul>
            </li>
            <li><strong>Sign-in providers</strong>, such as Google, if you choose to sign in with them.</li>
            <li><strong>Legal and safety.</strong> When we believe in good faith that disclosure is required by law, subpoena or court order, or is needed to protect the rights, property or safety of TradeLab, our users or the public.</li>
            <li><strong>Business transfers.</strong> If we are involved in a merger, acquisition, financing or sale of assets, your information may be transferred as part of that deal. We will notify you before it becomes subject to a different privacy policy.</li>
            <li><strong>With your direction.</strong> When you ask us to, for example by sharing a trade or report publicly if we add that feature.</li>
          </ul>
          <p>We do not sell personal information and do not share it for cross-context behavioral advertising (targeted advertising), as those terms are defined by US state privacy laws. We have not done so in the past 12 months.</p>
          <p>We do not share your information with brokers. TradeLab is not affiliated with, endorsed by or connected to any broker named on our site.</p>
        </section>

        <section id="cookies" aria-labelledby="cookies-title">
          <h2 id="cookies-title">6. Cookies and local storage</h2>
          <p>We use only the cookies and browser storage needed to run the Service: to keep you signed in, protect your session and remember settings such as your theme. These are strictly necessary, so they don't require consent under EU and UK law.</p>
          <p>We don't use advertising cookies, cross-site tracking pixels or third-party analytics that build profiles across websites. If we add analytics or other non-essential cookies later, we will update this policy and, where the law requires it, ask for your consent first.</p>
          <p><strong>Global Privacy Control.</strong> We honor the Global Privacy Control (GPC) browser signal as a request to opt out of the sale or sharing of personal information. Because we don't sell or share personal information, no further action is needed on your part.</p>
          <p><strong>Do Not Track.</strong> There is no common standard for responding to "Do Not Track" signals. Since we don't track you across other websites, our practices are the same either way.</p>
        </section>

        <section id="retention" aria-labelledby="retention-title">
          <h2 id="retention-title">7. How long we keep information</h2>
          <p>We keep personal information only as long as we need it for the purposes in this policy.</p>
          <ul>
            <li><strong>Account, trading and journal data:</strong> for as long as your account is open. When you delete a trade, an import or your account, the related records are deleted from our live systems right away and from backups within [BACKUP RETENTION, e.g. 30 days].</li>
            <li><strong>Imported files and their rows:</strong> until you delete the import or your account.</li>
            <li><strong>Server and security logs:</strong> up to [LOG RETENTION, e.g. 90 days], unless needed to investigate an incident.</li>
            <li><strong>Billing records:</strong> as long as tax and accounting laws require, typically up to [BILLING RETENTION, e.g. 7 years].</li>
            <li><strong>Support messages:</strong> up to [SUPPORT RETENTION, e.g. 2 years] after the conversation ends.</li>
          </ul>
          <p>We may delete inactive free accounts after [INACTIVITY PERIOD, e.g. 24 months] without sign-in, after emailing you at least 30 days in advance.</p>
        </section>

        <section id="security" aria-labelledby="security-title">
          <h2 id="security-title">8. Security</h2>
          <p>We protect your information with measures appropriate to its sensitivity, including encryption in transit (TLS) and at rest, row-level access rules so that each account can read only its own records, private file storage, hashed passwords and limited staff access.</p>
          <p>No system is perfectly secure. Please use a strong, unique password and tell us right away at [CONTACT EMAIL] if you believe your account has been compromised. If a breach affects your personal information, we will notify you and the relevant authorities as the law requires.</p>
        </section>

        <section id="your-rights" aria-labelledby="your-rights-title">
          <h2 id="your-rights-title">9. Your choices and rights</h2>
          <p>Wherever you live, you can:</p>
          <ul>
            <li><strong>Access and update</strong> your account information in settings.</li>
            <li><strong>Export</strong> your trades and journal in a common, machine-readable format.</li>
            <li><strong>Delete</strong> individual trades, imports and screenshots, or your whole account.</li>
            <li><strong>Unsubscribe</strong> from marketing emails using the link in any of them. We will still send essential service messages.</li>
            <li><strong>Ask us</strong> for a copy of your information, a correction or deletion by emailing [CONTACT EMAIL] or using our <a href={resolve('/(site)/contact')}>contact form</a>.</li>
          </ul>
          <p>Depending on where you live, you may have more rights, described in the next sections. We extend these rights to all users where we reasonably can.</p>

          <h3>How we handle requests</h3>
          <p>To protect your account, we verify requests by confirming them through the email address on your account. You may use an authorized agent; we will ask for proof that you authorized them and may ask you to confirm your identity directly. We respond within one month in the EEA and UK and within 45 days elsewhere in the United States, and we will tell you if we need more time as the law allows. Requests are free unless they are clearly unfounded or excessive.</p>
          <p>We will not discriminate against you for exercising your rights, for example by denying the Service or charging a different price.</p>
        </section>

        <section id="eea-uk" aria-labelledby="eea-uk-title">
          <h2 id="eea-uk-title">10. EEA, UK and Swiss residents</h2>
          <p>Under the GDPR, the UK GDPR and the Swiss Federal Act on Data Protection, you have the right to:</p>
          <ul>
            <li>access your personal information and receive a copy;</li>
            <li>have inaccurate information corrected;</li>
            <li>have your information erased;</li>
            <li>restrict or object to our processing, including processing based on legitimate interests and any direct marketing;</li>
            <li>receive your information in a portable format and have it sent to another company;</li>
            <li>withdraw consent at any time, where we rely on consent; and</li>
            <li>not be subject to decisions based solely on automated processing that significantly affect you (we don't make such decisions).</li>
          </ul>
          <p>You can also lodge a complaint with your local data protection authority. In the UK this is the Information Commissioner's Office (ico.org.uk). We would appreciate the chance to address your concern first.</p>
          <p><strong>Representatives.</strong> Our EU representative under Article 27 GDPR is [EU REPRESENTATIVE NAME AND ADDRESS]. Our UK representative is [UK REPRESENTATIVE NAME AND ADDRESS].</p>
        </section>

        <section id="us-states" aria-labelledby="us-states-title">
          <h2 id="us-states-title">11. US state privacy rights</h2>
          <p>Residents of California, Colorado, Connecticut, Delaware, Indiana, Iowa, Kentucky, Maryland, Minnesota, Montana, Nebraska, New Hampshire, New Jersey, Oregon, Rhode Island, Tennessee, Texas, Utah, Virginia and other states with comprehensive privacy laws have the right to:</p>
          <ul>
            <li><strong>Know and access</strong> the personal information we have collected about you, including the categories and specific pieces, and get a copy in a portable format;</li>
            <li><strong>Correct</strong> inaccurate personal information;</li>
            <li><strong>Delete</strong> personal information we have collected from you;</li>
            <li><strong>Opt out</strong> of the sale of personal information, targeted advertising, and profiling in furtherance of decisions that produce legal or similarly significant effects. We do none of these;</li>
            <li><strong>Limit or consent to</strong> the use of sensitive personal information. We use sensitive information only to provide the Service you asked for;</li>
            <li>in some states, <strong>get a list of the third parties</strong> to which we have disclosed your personal information; and</li>
            <li><strong>Not be discriminated against</strong> for using these rights.</li>
          </ul>
          <p><strong>Appeals.</strong> If we decline your request, you can appeal by replying to our decision or emailing [CONTACT EMAIL] with the subject "Privacy appeal". We will respond within the time your state's law requires (generally 45 to 60 days). If you are not satisfied, you may contact your state attorney general.</p>
          <p><strong>Nevada.</strong> We do not sell covered information as defined by Nevada law.</p>
        </section>

        <section id="california" aria-labelledby="california-title">
          <h2 id="california-title">12. California notice at collection</h2>
          <p>This section supplements the rest of this policy for California residents, as required by the California Consumer Privacy Act as amended by the California Privacy Rights Act (CCPA). In the past 12 months we have collected the categories below, from the sources and for the purposes shown. We have disclosed each category only to the service providers listed in <a href="#sharing">How we share information</a>, for a business purpose, and have not sold or shared any of it.</p>

          <div class="legal-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Examples</th>
                  <th scope="col">Source</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Kept for</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Identifiers</td>
                  <td>Name, email, username, IP address, account ID</td>
                  <td>You, your device, sign-in providers</td>
                  <td>Provide and secure the Service, support</td>
                  <td>Life of the account; logs up to [LOG RETENTION]</td>
                </tr>
                <tr>
                  <td>Customer records</td>
                  <td>Billing details, last four of card or broker account</td>
                  <td>You, payment processor</td>
                  <td>Billing, telling accounts apart</td>
                  <td>As tax law requires</td>
                </tr>
                <tr>
                  <td>Commercial information</td>
                  <td>Plan, subscription and purchase history; trades and fills</td>
                  <td>You, your imports</td>
                  <td>Provide the Service and analytics, billing</td>
                  <td>Life of the account</td>
                </tr>
                <tr>
                  <td>Internet activity</td>
                  <td>Pages and features used, browser and device type</td>
                  <td>Your device</td>
                  <td>Security, debugging, improving features</td>
                  <td>Up to [LOG RETENTION]</td>
                </tr>
                <tr>
                  <td>Approximate location</td>
                  <td>Country or region from IP address</td>
                  <td>Your device</td>
                  <td>Security, legal compliance</td>
                  <td>Up to [LOG RETENTION]</td>
                </tr>
                <tr>
                  <td>Audio, electronic, visual</td>
                  <td>Chart screenshots and profile pictures you upload</td>
                  <td>You</td>
                  <td>Provide the Service</td>
                  <td>Until you delete them</td>
                </tr>
                <tr>
                  <td>Inferences</td>
                  <td>Your own performance statistics, such as win rate by setup</td>
                  <td>Calculated from your trades</td>
                  <td>Show you your analytics</td>
                  <td>Recalculated on demand</td>
                </tr>
                <tr>
                  <td>Sensitive personal information</td>
                  <td>Account login (email and password)</td>
                  <td>You</td>
                  <td>Sign-in and security only</td>
                  <td>Life of the account</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>We do not use or disclose sensitive personal information for purposes other than those permitted by section 7027(m) of the CCPA regulations, so we do not offer a separate right to limit. We do not knowingly sell or share the personal information of consumers under 16.</p>
          <p><strong>Shine the Light.</strong> California residents may ask once a year whether we disclosed personal information to third parties for their direct marketing purposes. We do not.</p>
          <p>To use your California rights, email [CONTACT EMAIL] or use our <a href={resolve('/(site)/contact')}>contact form</a> and choose "Privacy request".</p>
        </section>

        <section id="transfers" aria-labelledby="transfers-title">
          <h2 id="transfers-title">13. International transfers</h2>
          <p>We are based in [COUNTRY] and our providers may process information in the United States and other countries whose data protection laws differ from those where you live. When we transfer personal information out of the EEA, UK or Switzerland, we rely on an adequacy decision (such as the EU-U.S. Data Privacy Framework and its UK and Swiss extensions, where the recipient is certified), or on the European Commission's Standard Contractual Clauses with the UK Addendum, together with additional safeguards where needed. You can ask us for a copy of the relevant safeguards at [CONTACT EMAIL].</p>
        </section>

        <section id="children" aria-labelledby="children-title">
          <h2 id="children-title">14. Children's privacy</h2>
          <p>TradeLab is intended for adults. You must be at least 18 years old, or the age of majority where you live, to use it. The Service is not directed to children, and we do not knowingly collect personal information from children under 13, as defined by the US Children's Online Privacy Protection Act (COPPA), or from anyone under 16 in the EEA and UK.</p>
          <p>If we learn that we have collected information from a child, we will delete it and close the account. If you believe a child has given us information, please contact us at [CONTACT EMAIL].</p>
        </section>

        <section id="changes" aria-labelledby="changes-title">
          <h2 id="changes-title">15. Changes to this policy</h2>
          <p>We may update this policy as the Service or the law changes. We will change the "Last updated" date above, and if the changes are material we will tell you by email or in the app at least 30 days before they take effect. We review this policy at least once a year.</p>
        </section>

        <section id="contact" aria-labelledby="contact-title">
          <h2 id="contact-title">16. Contact us</h2>
          <p>For questions about this policy or to make a privacy request, contact:</p>
          <p>[COMPANY LEGAL NAME]<br>
            Attn: Privacy<br>
            [MAILING ADDRESS]<br>
            Email: [CONTACT EMAIL]</p>
          <p>You can also reach us through our <a href={resolve('/(site)/contact')}>contact form</a>.</p>
        </section>

      </article>
    </div>
  </div>
</div>

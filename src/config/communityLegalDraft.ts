/**
 * NÁVRH – texty neprešli právnikom.
 *
 * Doplnky do Terms a Privacy pre TallWoodMaker Community (zadanie-5,
 * časť 10). Od 18. 12. 2026 sú na webe: /terms bod 12 a /privacy bod 11
 * (texty sú priamo v tých stránkach, tento súbor nikto neimportuje).
 * Pri zmene uprav stránky, nie tento súbor. Na webe sú vynechané dve
 * poznámky v zátvorkách (počet dní záloh, doba uchovania u Anthropic).
 *
 * Čo má právnik posúdiť:
 *  1. Licenciu na obsah členov (rozsah, trvanie, čo po zmazaní).
 *  2. Stratu práva na odstúpenie pri okamžitom prístupe (checkbox pri
 *     platbe, rovnaký princíp ako dnes v bode 5.4 Terms).
 *  3. Cenu „navždy“ pre zakladajúcich členov: čo znamená „kým zostaneš“
 *     (prerušenie členstva = strata zakladajúcej ceny).
 *  4. Automatický preklad cez tretiu stranu (Anthropic) a prepis videí
 *     (Bunny) ako sprostredkovatelia; prenos mimo EÚ.
 *  5. Moderovanie, blokovanie člena a ukončenie členstva bez vrátenia
 *     pomernej časti.
 *  6. Vyhlásenie, že rady nie sú záruka (zodpovednosť).
 *  7. Súlad s nariadením DSA pre malé platformy (nahlasovanie obsahu,
 *     odôvodnenie zásahu, kontaktné miesto).
 */
export const COMMUNITY_LEGAL_DRAFT = {
  status: "NÁVRH" as const,

  terms: [
    {
      heading: "Community membership",
      text: [
        "TallWoodMaker Community is a paid members' area with posts, videos, downloads and comments. Membership is a monthly subscription billed in advance through Stripe. It renews every month until you cancel.",
        "Founding members (the first 100 paying members) pay €6 per month for as long as their membership runs without interruption. If a founding membership ends (cancellation, failed payment that is not resolved, or blocking), the founding price is not restored on a later membership. The regular price is €9 per month. Prices include VAT where it applies.",
        "You can cancel at any time in your profile under “Manage membership”. After cancelling you keep access until the end of the month you have paid for. Payments already made are not refunded, except where the law gives you that right.",
        "Access starts immediately after payment. By ticking the box at checkout you ask for immediate access and acknowledge that you lose your 14-day right of withdrawal once access begins.",
      ],
    },
    {
      heading: "Your content",
      text: [
        "You keep the rights to everything you post (texts, photos, drawings, files). You post only content that is yours or that you have the right to share, and that does not contain other people's personal data without their consent.",
        "By posting you give TallWoodMaker a non-exclusive, free licence, limited to running the community, to store, display, resize and translate your content for members for as long as it stays in the community. With your separate consent, or when the post is marked as shown publicly and you have agreed to it, a post may be shown on the public community page.",
        "You can delete any of your posts and comments at any time. You can delete your account in your profile; this removes your profile, posts, comments, results, guesses and photos, and ends your membership. Copies in backups are removed within the backup cycle (state the number of days).",
      ],
    },
    {
      heading: "Rules, moderation and blocking",
      text: [
        "The Community rules are part of these Terms. Members can report any post or comment. We may hide or delete content that breaks the rules or the law, and we may block a member who breaks them seriously or repeatedly. Blocking ends the membership; the current paid month is not refunded.",
        "If your content is hidden or deleted, or you are blocked, you can ask for the reason and object by e-mail to tom@tallwoodmaker.com.",
      ],
    },
    {
      heading: "Advice is not a guarantee",
      text: [
        "Posts, videos, answers and price examples in the community, from Tom or from members, are shared experience and not professional advice for your specific situation. You are responsible for checking them and for your own work, in particular for safety, electrics, load-bearing parts and anything fixed to a wall. Price examples describe one job in one country and are no promise of income.",
      ],
    },
    {
      heading: "Automatic translation and videos",
      text: [
        "Posts and comments are translated automatically so members can read them in their own language. Machine translation can contain mistakes; the original text is always available and is the one that counts.",
        "Videos in the community are for members only and may not be downloaded, recorded or shared outside the community.",
      ],
    },
  ],

  privacy: [
    {
      heading: "Community: what we process",
      text: [
        "Account and membership: your e-mail address, a sign-in identifier, your membership status, whether you are a founding member, and Stripe customer and subscription identifiers. Card details are handled by Stripe; we never see them.",
        "Profile: the name you choose, and optionally your country and your room (Home or Shop). Other members see them next to your posts.",
        "Content: your posts, comments, results, price guesses, reports, and the photos and files you upload. Location data is removed from photos when they are stored. A price guess is visible only to you; others see guesses only as anonymous totals.",
        "Legal basis: performance of the membership contract (Art. 6(1)(b) GDPR); our legitimate interest in keeping the community safe (moderation, reports, limits against abuse, Art. 6(1)(f)); your consent for optional e-mails about comments (Art. 6(1)(a)), which you can withdraw in your profile.",
      ],
    },
    {
      heading: "Community: who processes data for us",
      text: [
        "Stripe (payments), Supabase (database, sign-in and file storage), Vercel (hosting), Resend (e-mails).",
        "Anthropic (automatic translation): the text of posts and comments is sent to Anthropic's API to be translated. No name, e-mail address or other account data is sent with it. (State the retention period and the transfer mechanism from the provider's data processing agreement.)",
        "Bunny.net / BunnyWay d.o.o., Slovenia (video hosting and transcription): hosts Tom's videos and creates the transcript. When you watch a video, Bunny processes your IP address and technical data needed to deliver it.",
        "Where a provider processes data outside the EU/EEA, the transfer is based on the EU-US Data Privacy Framework or standard contractual clauses.",
      ],
    },
    {
      heading: "Community: how long we keep data and your choices",
      text: [
        "Your content stays until you delete it or delete your account. Deleting your account removes your profile, posts, comments, results, guesses and photos. Payment and invoice records are kept for the period required by accounting and tax law.",
        "E-mails: you get a welcome e-mail after payment and one e-mail when Tom answers your request, because they are part of the service. E-mails about comments on your posts are off unless you turn them on in your profile.",
        "You have the right of access, rectification, erasure, restriction, portability and objection, and the right to complain to the supervisory authority. Write to tom@tallwoodmaker.com.",
      ],
    },
  ],
};

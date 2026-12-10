/**
 * Generated from airmeishi-web `src/content/legal/` (also served at
 * creds.id/privacy and creds.id/terms). Do not edit by hand — change the web
 * source and run `bun scripts/export-legal-documents.ts <this folder>` there.
 */
/* eslint-disable max-lines -- generated, one file on purpose */
import type { LegalDocuments } from './types';

export const LEGAL_EFFECTIVE_DATE = "2026-12-09";
export const LEGAL_CONTACT_EMAIL = "gm@creds.id";

export const LEGAL_DOCUMENTS: LegalDocuments = {
  "en": {
    "privacy": {
      "intro": "This Privacy Policy explains how Savori Inc. (“Savori”, “we”, “us”) collects, uses, discloses and otherwise processes personal data in connection with creds (creds.id), formerly known as Solid(ar)ity. The App displays this same Policy. creds is designed to be local-first: much of its processing and storage takes place on your device, but its online features also rely on servers operated by us, by our service providers and by independent third parties. The key points below are a summary; the numbered sections set out the full Policy.",
      "highlights": [
        "Your Identity Keys are created on your device. The copy we store for Passkey sign-in is encrypted before it leaves your device and is designed to be decrypted only with your Passkey.",
        "What you publish, such as your Page, Checks, Witness Statements and Passport Statements, is public on Relays run by third parties, and copies others already hold cannot be recalled.",
        "Your passport chip is read and verified on your phone, and its contents are not sent to us or published; you may choose to send selected fields, such as your name, to a person you select through encrypted Private Exchange.",
        "Our servers hold a limited set of personal data, such as directory names, encrypted Root Vault records, creds Pro purchase bindings and request logs (sections 3 and 19).",
        "We do not sell personal data or use it for advertising, and the Website and the App contain no advertising, analytics or tracking tools.",
        "Cloud backup is off by default. If you turn it on, encrypted backups are stored in your own iCloud Drive or Google Drive.",
        "You can delete your account in the App under Settings or at creds.id/delete-account; section 22 explains what deletion can and cannot reach.",
        "Depending on where you live, you may have rights to access, correct, delete or obtain a copy of your personal data. Requests can be sent to gm@creds.id."
      ],
      "parts": [
        {
          "title": "About this Policy",
          "sections": [
            {
              "id": "scope",
              "title": "1. Who we are and what this Policy covers",
              "blocks": [
                {
                  "heading": "The controller"
                },
                "creds (creds.id), formerly known as Solid(ar)ity, is operated by Savori Inc., which is the controller of the personal data it processes through the Services as described in this Policy. You can contact us at gm@creds.id.",
                {
                  "heading": "Services covered"
                },
                "This Policy applies to the Website, to the creds app, version 2.0 and later, for iPhone and Android, and to the online services we operate for them, including the Name Directory, the Root Vault service, the creds Pro license service, the Notary and the resource proxies described in section 15. Earlier versions of the app, published under the Solid(ar)ity name, worked differently and are not covered by this Policy.",
                "What we process depends on the features you use and on your platform; viewing a Page does not by itself register a name, connect a Passkey or publish anything. On the Website you can view and publish Pages, claim a name, create an Identity with a Passkey, sign in, use Private Exchange and delete your account. The App adds link checks, Witness Statements, Passport Statements, cards and contacts, cloud backup and creds Pro; receiving credentials from issuers and presenting them to verifiers are available only in its developer mode.",
                {
                  "heading": "What this Policy does not cover"
                },
                "This Policy does not apply to services operated by others, even when the Services connect to them, such as Relays, app stores, passkey and cloud storage providers, Bluesky and other AT Protocol services, credential issuers and verifiers, and websites you link to or check; their own policies apply. Please read this Policy together with our Terms of Service."
              ]
            },
            {
              "id": "definitions",
              "title": "2. Definitions",
              "blocks": [
                "In this Policy, capitalized terms have the following meanings:",
                {
                  "list": [
                    "“App” means the creds mobile application for iPhone and Android, version 2.0 and later.",
                    "“Services” means the website at creds.id (the “Website”), the App and the online services we operate for them.",
                    "“Identity” means the cryptographic identity you create with the Services, represented by public identifiers such as a did:key identifier (“DID”) and a Nostr public key.",
                    "“Identity Keys” means the private keys of your Identity, which sign what you publish and authorize your requests to us.",
                    "“Recovery Phrase” means the words from which your Identity Keys can be restored.",
                    "“Passkey” means a WebAuthn credential held by your device, browser or password manager (your “passkey provider”), used to sign in and to unlock your Root Vault.",
                    "“Root Vault” means the encrypted record of your Recovery Phrase that we store so that you can sign in with a Passkey.",
                    "“Relay” means a server that stores and forwards Nostr events. Unless stated otherwise, Relays are operated by independent third parties.",
                    "“Page” means the public profile page you publish, signed with your Identity Keys.",
                    "“Name Directory” means our service that links a creds.id name to a public key and a list of Relays.",
                    "“Check” means a verification performed by the Services, such as confirming that a link on a Page carries the Page owner’s creds.id marker; a Check that you publish for a link on your own Page is a signed statement on Relays.",
                    "“Witness Statement” means a signed statement, published at your choice, that you checked a link on another person’s Page.",
                    "“Device Proof” means an attestation from Apple App Attest or Android Key Attestation that a statement was made by a genuine copy of the App on real hardware.",
                    "“Passport Statement” means a statement signed by your device key that a passport chip passing passive authentication was read for your public key.",
                    "“Private Exchange” means the feature that sends encrypted messages carrying information you select to a person you choose.",
                    "“creds Pro” means the optional paid subscription, and “Notary” means the creds.id service that witnesses the Pages of creds Pro subscribers.",
                    "“Personal data” means information relating to an identified or identifiable natural person, including public keys, DIDs, names and IP addresses that can be linked to you."
                  ]
                }
              ]
            },
            {
              "id": "overview",
              "title": "3. Categories of personal data we process",
              "blocks": [
                "The categories of personal data involved are summarized below; sections 4 to 13 describe each feature in detail.",
                {
                  "list": [
                    "Published content: your Page and any Checks, Witness Statements and Passport Statements you publish, with your public keys, signatures and signing times. This content is public.",
                    "Name Directory data: your creds.id name, public key and Relay list, the status and history of the name, and your signed requests.",
                    "Identity and Root Vault data: your public identifiers and, if you use a Passkey, an encrypted Root Vault record and the identifiers stored with it.",
                    "Purchase data: if you use the Notary, a store purchase identifier linked to your DID, your plan and its expiry, but not your payment details.",
                    "Communications: your email address and the emails and error reports you send us.",
                    "Technical data: IP addresses, requested URLs, request times, browser or device information and related logs.",
                    "Information on your device or in your browser, such as cards, contacts, credentials, passport-derived fields, Private Exchange records, drafts and settings, which is not available to us unless you send it to us.",
                    "Information from third parties: purchase confirmations from Apple or Google, and public information the Services retrieve from Relays, Bluesky and linked websites."
                  ]
                },
                "We do not collect health, precise location or biometric data; passport photos and Face ID checks are processed only on your device (sections 6 and 11)."
              ]
            }
          ]
        },
        {
          "title": "Information we process, by feature",
          "sections": [
            {
              "id": "public-content",
              "title": "4. Public Pages and Relays",
              "blocks": [
                {
                  "heading": "What becomes public"
                },
                "When you publish a Page, the fields you include, such as your display name, bio, links, avatar, listed identities, badges and layout, become public together with your public keys, DID, signatures and signing times. Your Nostr profile may also list your creds.id name and DID. Checks, Witness Statements and Passport Statements you publish are public too (section 6), as is an age claim, such as being at least 18, which the App publishes only after you confirm it. Do not publish information you want to keep private, or information about others without a legal basis.",
                {
                  "heading": "Avatars"
                },
                "An avatar from Bluesky or from a link is published as a web address signed into your Page, and the Website loads the image through our image proxy (section 15). A photo you choose from your photo library is copied into the App’s storage on your phone and is not signed into your Page, but it is included in your encrypted cloud backup if backup is on (section 10).",
                {
                  "heading": "How Pages are distributed"
                },
                "Pages and statements are distributed through public Relays. By default, the App and the Website use relay.damus.io, nos.lol and relay.primal.net, which are operated by third parties. Visitors and apps request your public keys and events from Relays to display and check your Page, and Relay operators can see these requests and the connecting IP addresses. If you connect a Bluesky account, the App also writes your signed Page to your AT Protocol repository (PDS), where it is publicly accessible.",
                {
                  "heading": "Restoring your account"
                },
                "If you restore your Identity with your Recovery Phrase on a device that has no Page, the App tries to retrieve your public Page from Relays and the Name Directory. Only if it finds the Page and the Page matches your DID and name does the App re-sign it and attempt to publish it again.",
                {
                  "heading": "Copies held by others"
                },
                "Others may copy, index or retain public content. Updating your Page, closing a QR code screen, signing out or requesting deletion does not recall copies already distributed."
              ]
            },
            {
              "id": "directory",
              "title": "5. The Name Directory",
              "blocks": [
                "If you claim a creds.id name, the Name Directory processes:",
                {
                  "list": [
                    "the name and the public key it points to",
                    "your Relay list",
                    "the status of the name and the times it was created, updated or released",
                    "rename and redirect information, including the redirect target and its expiry",
                    "how many times the name has been bound to a different key and when this last happened"
                  ]
                },
                "A name has 3 to 30 lowercase letters and digits, and each public key can hold one active name at a time. Some names are reserved, such as Website paths, brand names, administrative and mail-related terms, and platform names. You can rename once every 90 days, and the old name redirects to the new one for 90 days.",
                "The directory is public. Anyone can look up the public key and Relays a name points to, and the public history of a name shows its status, any redirect expiry, and how many times it has been bound to a different key and when this last happened. Directory responses may be cached for up to 5 minutes.",
                "Name records are not deleted on a schedule. After a rename or release, the record stays linked to your key, and only that key can claim the name again; after account deletion, the record stays but is linked to no key (section 22). We keep these records to prevent impersonation and to tell visitors when a name has moved to a different key.",
                "Requests to register, rename, release or recover a name must be signed with your Identity Keys. The directory logs each request, including the signed request, the action, the name, the public key and the time. Log entries are deleted every hour once they are older than 90 days, and entries signed by your key are deleted when you delete your account. This 90-day period applies only to the log."
              ]
            },
            {
              "id": "checks-witnesses",
              "title": "6. Link checks, Witness Statements and Passport Statements",
              "blocks": [
                {
                  "heading": "Checking a link"
                },
                "When the App checks a link on a Page, your phone itself fetches the linked public profile or website and looks for the Page owner’s creds.id marker, so that site receives a request from your phone, including your IP address. Nothing is published unless you choose to publish it. While the App is in the foreground, it re-checks the links behind your published Checks about every 30 days.",
                {
                  "heading": "Checks and Witness Statements"
                },
                "If you add a Check to a link on your own Page, or witness a link on another person’s Page, the App publishes a signed statement to public Relays, and anyone can see that you checked that Page. For creds Pro subscribers, confirming a Check can also send the Page to the Notary (section 12). Each statement contains:",
                {
                  "list": [
                    "the link checked and the creds.id name",
                    "the Page owner’s public key and your own public key",
                    "the time your phone checked the link",
                    "a Device Proof"
                  ]
                },
                {
                  "heading": "Device Proofs"
                },
                "On iPhone, the App obtains the Device Proof from Apple’s App Attest service, sending Apple a key identifier and a challenge derived from your Nostr public key. On Android, the proof is generated by the phone’s hardware-backed Keystore and chains to Google’s root certificate; the App does not contact Google to obtain it. A Device Proof shows that a genuine copy of the App on real hardware made the statement. It does not show who you are, and it is not a count of distinct people.",
                {
                  "heading": "Passport Statements"
                },
                "If you scan a passport with the App on a phone that supports NFC, the chip is read and verified on your phone. The passport’s name, number, photo and other chip data are not sent to us or published. The App keeps certain passport-derived fields, such as your name and nationality, in encrypted storage on your phone so that you can choose to share them through Private Exchange (section 7).",
                "You may then publish a Passport Statement, signed by your device key, stating that a chip passing passive authentication was read for your public key, whether the holder was at least 18, calculated on your phone from the date of birth on the chip when it was read, and when it was read and signed. The App re-signs it about every 30 days. Only if you opt in to being counted does it include a passport nullifier, a value derived from the chip that the issuing state, or anyone holding the chip data, could compute and link to your public key. A Passport Statement is not an identity verification by any government or by us.",
                {
                  "heading": "Checking on the Website"
                },
                "The Website checks published statements in your browser. To check whether an Android key has been revoked, it obtains Google’s public revocation list through creds.id without sending any individual certificate."
              ]
            },
            {
              "id": "private-exchange",
              "title": "7. Private Exchange",
              "blocks": [
                "Private Exchange lets you send a person you choose your contact details, selected passport-derived fields or a credential, and request such information from others. Passport-derived fields, such as your name or nationality, are sent only after you confirm them on a consent screen. A message may also carry a copy of your published Page so that the recipient can confirm who sent it.",
                "Messages are encrypted on your device using Nostr NIP-44 with gift wrap and are delivered through Relays, not through our servers. The content is encrypted for the recipient, but Relays can still see the connecting IP address, the recipient’s public key and the time on the outer envelope. By default, you receive messages at nos.lol and relay.primal.net, and messages you send go to the Relays the recipient has announced.",
                "So that others can reach you, the App (while in the foreground) and the Website (after you sign in) may publish the list of Relays at which you receive messages. That list is public.",
                "The App keeps a record of your exchanges in encrypted storage on your phone. The Website keeps an encrypted record of what you sent, and the identifiers of the related Relay events, in your browser’s storage; your unlocked keys and received messages are kept in memory only.",
                "Once delivered, information is under the recipient’s control. The recipient may keep, copy or forward it, and you cannot recall it."
              ]
            },
            {
              "id": "browser-storage",
              "title": "8. Browser storage and Passkeys",
              "blocks": [
                {
                  "heading": "What the Website keeps in your browser"
                },
                "The Website uses your browser’s local storage for:",
                {
                  "list": [
                    "Page drafts and information about their source and owner",
                    "your language and theme preferences",
                    "an encrypted Root Vault record waiting to be uploaded",
                    "the Private Exchange records described in section 7"
                  ]
                },
                "Drafts can remain after you leave the page, and they are not encrypted. The current Website does not write to IndexedDB, but older versions may have left Passkey-protected identity data there. Clearing site data in your browser removes these local copies, but not records we hold or copies held by your passkey provider.",
                {
                  "heading": "Creating an Identity and signing in with a Passkey"
                },
                "When you create an Identity on the Website with a compatible Passkey, such as one from Apple or Google, your browser generates the Recovery Phrase, encrypts it with key material from the Passkey and uploads it to us as a Root Vault record (section 9). To sign in, your browser fetches that record using a locator derived from your Passkey, decrypts it locally and keeps the unlocked Identity in memory to sign requests.",
                "The Passkeys of one Identity are linked by an owner index, which lets you list, rename and remove them; Passkey names are stored only in encrypted form. Your passkey provider may synchronize your Passkey across devices under its own settings and policy. We cannot replace a lost Recovery Phrase or guarantee access if you lose your Passkeys."
              ]
            },
            {
              "id": "mobile-vault",
              "title": "9. Identity Keys and the encrypted Root Vault",
              "blocks": [
                {
                  "heading": "On your phone"
                },
                "The App keeps your Recovery Phrase, your Nostr key and the key protecting its encrypted storage in your device’s secure storage: the Keychain on iPhone and Keystore-backed storage on Android. On iPhone, your Recovery Phrase can be synchronized through iCloud Keychain, and the key the App uses to sign for your Identity may also be stored as an item that iCloud Keychain can synchronize, depending on your Apple account settings.",
                {
                  "heading": "The Root Vault"
                },
                "If you connect a Passkey in the App, or create an Identity on the Website, we store a Root Vault record containing:",
                {
                  "list": [
                    "the ciphertext of your Recovery Phrase and, if you imported a separate Nostr private key, of that key",
                    "a locator derived by hashing your Passkey’s credential identifier",
                    "a hash of an owner secret that links the Passkeys of your Identity",
                    "your root DID, which we can read",
                    "encrypted Passkey metadata: its name, credential identifier, platform, device label, creation time and authenticator model (AAGUID)",
                    "the version of the record and the time it was created"
                  ]
                },
                "Your Recovery Phrase is encrypted and decrypted on your device with a key derived from your Passkey, so the Root Vault is designed to be unreadable to us. Listing your records requires the owner secret, and writing or deleting a record also requires a signature by your root Identity. Records do not expire automatically: we keep each record until you remove the Passkey or delete your account. Older records that were never added to the owner index may not be found when you delete your account; if you believe such a record remains, contact us.",
                "Device secure storage, iCloud Keychain and the Root Vault are separate locations, and the Root Vault is separate from the cloud backup of your cards and contacts (section 10). Encryption reduces exposure but does not guarantee protection against every compromise or loss."
              ]
            },
            {
              "id": "mobile-backups",
              "title": "10. Data on your phone, cloud backup and sync",
              "blocks": [
                {
                  "heading": "Data stored in the App"
                },
                "The App stores your settings, Page and draft data, cards, contacts, credentials, Private Exchange records, passport-derived fields, Passkey list and creds Pro status in encrypted storage on your phone, with cards and contacts encrypted a second time. Its files may also include your avatar photo, images, Wallet passes and exported files. When the App refreshes Pages you have saved, it queries Relays for their public keys, and the Recent Updates list is worked out on your phone.",
                {
                  "heading": "Cloud backup"
                },
                "Cloud backup is off by default. If you turn it on, the App stores encrypted backups in your own iCloud Drive or Google Drive, depending on your platform, and may use them to keep your devices in sync. A backup contains:",
                {
                  "list": [
                    "your cards, contacts and credentials",
                    "your Device Proofs",
                    "your Page and profile data and a snapshot of your public Page",
                    "the avatar photo stored in the App",
                    "selected preferences, such as which fields you share"
                  ]
                },
                "Backups do not contain your Identity Keys. They are encrypted with AES-GCM under a key derived from your Recovery Phrase, so you need that phrase to restore them. Automatic backups run at most once every 6 hours, and the App tries to keep the 3 most recent.",
                "For Google Drive, the App requests the drive.file permission, which is limited to files the App creates or opens, and receives your Google account email address when you sign in. On iPhone, if iCloud Drive is unavailable, a backup may be kept temporarily in the App’s storage on your phone. You can manage or delete cloud copies through your provider."
              ]
            },
            {
              "id": "permissions",
              "title": "11. Device permissions",
              "blocks": [
                "The App asks for access to a device feature when you use a function that needs it. You can change permissions in your device settings at any time; declining one disables only the related function.",
                {
                  "list": [
                    "Camera: to scan QR codes and read the machine-readable zone of a passport. Images are processed on your phone.",
                    "NFC: to read a passport chip, only when you reach that step.",
                    "Contacts: when you import contacts, to read their names, email addresses, phone numbers, companies, job titles and photos. On iPhone you can allow access to selected contacts only. Imported contacts are stored in the App and, if backup is on, in your encrypted backup.",
                    "Photos: to choose one photo for your avatar. On Android, the App uses the system photo picker without broad access to your media.",
                    "Face ID and other biometrics: to protect your keys and sensitive actions, including a separate check before account deletion. The operating system performs the check and tells the App only whether it succeeded."
                  ]
                },
                "The App does not use your location, microphone, Bluetooth or push notifications."
              ]
            },
            {
              "id": "purchases",
              "title": "12. creds Pro and the Notary",
              "blocks": [
                {
                  "heading": "Purchases"
                },
                "creds Pro is an annual subscription sold through the App Store or Google Play at the price shown in the store; its features are described in our Terms of Service. The store processes your payment and keeps your payment details, which we do not receive. The App confirms your subscription directly with the App Store or Google Play through the store’s purchase interface. If it cannot reach the store, the App keeps creds Pro features for up to 14 days after the end of the most recently confirmed subscription period, unless the store has reported that the subscription has ended.",
                "Only when you use the Notary does the App request a license from us. It sends your DID, your platform and the store’s purchase identifier, signed with your Identity. We verify the purchase with the App Store Server API or the Google Play Developer API without sending your DID, and issue a license that is valid for up to 7 days and no later than the expiry the store reports.",
                "When we issue a license, we create a purchase binding consisting of the purchase identifier (Apple’s original transaction identifier or Google’s purchase token, marked with the platform), your DID, the plan, its expiry and the time it was bound. We keep it until you delete your account or the binding is removed. A purchase can be moved to a different Identity only once 30 days have passed since it was first bound or last moved, unless the binding has been removed, for example because you deleted your account.",
                {
                  "heading": "The Notary"
                },
                "If the conditions are met, when a creds Pro subscriber confirms a Check on their own link, the App automatically sends the Notary a request containing the signed public Page, the creds.id name and the license, without a separate confirmation step. The Notary fetches the linked public profiles itself and, if its check succeeds, may publish its own signed statement to public Relays."
              ]
            },
            {
              "id": "support",
              "title": "13. Support requests and error reports",
              "blocks": [
                {
                  "heading": "Email"
                },
                "If you email gm@creds.id, we process your email address, message, attachments and our correspondence to handle your request. Our creds.id mailboxes are provided by Apple through iCloud Mail, and error reports are forwarded to a mailbox provided by Google (Gmail). Never send your Recovery Phrase, a private key or a Passkey secret; we will never ask you for them.",
                {
                  "heading": "Error reports"
                },
                "When something fails, the App can draft an error report addressed to err@creds.id. Nothing is sent unless you send it from your own mail app, and you can review and edit the draft first. The draft contains:",
                {
                  "list": [
                    "the time, a label for the screen and a short summary",
                    "the error code, the original error message and its technical trace",
                    "the App version and build, your platform and your system version"
                  ]
                },
                "The draft does not include your cards, contacts or credentials."
              ]
            }
          ]
        },
        {
          "title": "How we use and share information",
          "sections": [
            {
              "id": "purposes-legal-bases",
              "title": "14. Purposes and legal bases",
              "blocks": [
                "We process personal data only for the purposes described in this Policy. Where the applicable law, such as the GDPR or the UK GDPR, requires a legal basis, we rely on the following:",
                {
                  "list": [
                    "Contract: to provide the Services you request under our Terms of Service, such as publishing and displaying Pages, operating the Name Directory, storing your Root Vault, operating the Notary for creds Pro subscribers, including verifying their purchases, and deleting your account.",
                    "Legitimate interests: to secure the Services and prevent abuse, including through rate limiting, request logs, the directory log and replay protection; to keep name histories so that visitors are not misled when a name moves to a new key; to diagnose problems you report; and to establish, exercise or defend legal claims. You may object as described in section 21.",
                    "Consent: where we ask for it, such as for device permissions or optional disclosures like publishing an age claim, including a passport nullifier or sending passport-derived fields through Private Exchange. You may withdraw consent at any time without affecting earlier processing.",
                    "Legal obligations: to comply with applicable law, respond to lawful requests from authorities and keep records the law requires."
                  ]
                },
                {
                  "heading": "What we do not do"
                },
                "We do not sell personal data, use it for advertising or share it for cross-context behavioral advertising. We do not profile you, and we do not make decisions based solely on automated processing that produce legal effects concerning you or similarly significantly affect you. Automated technical checks, such as verifying signatures, purchases and passport chips, blocking reserved names and limiting request rates, determine only whether an operation succeeds; they do not evaluate you."
              ]
            },
            {
              "id": "hosting",
              "title": "15. Service providers, hosting and request information",
              "blocks": [
                {
                  "heading": "Service providers"
                },
                "The following service providers process personal data on our behalf:",
                {
                  "list": [
                    "Cloudflare: hosting of the Website and our online services (Pages and Workers), our D1 database, Durable Objects, caching, rate limiting and request logs;",
                    "Apple: our creds.id email, through iCloud Mail;",
                    "Google: the Gmail mailbox that receives forwarded error reports."
                  ]
                },
                "Apple and Google, as operators of the App Store and Google Play, process our purchase verification requests under their own terms and privacy policies.",
                {
                  "heading": "Request information"
                },
                "Requests to our services carry your IP address and technical information such as the requested URL, the time and your browser or device type, which we and Cloudflare use to deliver the Services, troubleshoot problems and prevent abuse:",
                {
                  "list": [
                    "Our API limits each IP address to 100 requests per minute.",
                    "Name registration and recovery are together limited to 5 requests per minute per IP address. These counters store request times keyed to the IP address and are cleared about 60 seconds after the last request.",
                    "Cloudflare’s Workers observability records requests to our API. These logs are kept for a limited period under Cloudflare’s settings."
                  ]
                },
                {
                  "heading": "Resources we fetch for you"
                },
                "Some public resources are fetched by our servers, so those sites receive the request from creds.id rather than from your browser. The results are cached for limited periods:",
                {
                  "list": [
                    "external avatar images: up to 7 days",
                    "share previews of a Page, built from its name and the Page on Relays: 60 seconds",
                    "YouTube channel lookups: 7 days; channel feeds: 30 minutes; video thumbnails: 24 hours",
                    "Google’s public Android attestation revocation list: 24 hours",
                    "Name Directory responses: up to 5 minutes"
                  ]
                },
                "Local-first design does not remove this network processing."
              ]
            },
            {
              "id": "tracking",
              "title": "16. Cookies, advertising and analytics",
              "blocks": [
                "The Website sets no application cookies and contains no advertising, visitor analytics or tracking scripts; its fonts are served with the site, and it uses the browser storage described in section 8. The App contains no advertising, analytics, crash-reporting, attribution or marketing software development kits.",
                "A YouTube or Spotify item on a Page loads only after you tap it, from youtube-nocookie.com or open.spotify.com under their own policies. Third-party websites, Relays, passkey providers and cloud storage providers may use their own cookies or storage.",
                "Because we do not track you across other websites or apps, Do Not Track and Global Privacy Control signals do not change how the Services operate. In any case, we do not sell personal data or share it for cross-context behavioral advertising."
              ]
            },
            {
              "id": "third-parties",
              "title": "17. Third-party services and disclosures",
              "blocks": [
                {
                  "heading": "Services your device contacts"
                },
                "Depending on the feature, your device connects directly to services we do not operate. Each receives what the function needs, including your IP address, and processes it under its own policy:",
                {
                  "list": [
                    "Relays, to read and publish Pages and statements and to deliver Private Exchange messages;",
                    "Bluesky and AT Protocol services, if you connect an account: the App locates your PDS and authorization server through DNS, plc.directory or your handle’s domain, signs in with OAuth (scope “atproto transition:generic”), keeps the tokens in your phone’s secure storage and writes your signed Page to your PDS; avatars are looked up at public.api.bsky.app;",
                    "DNS-over-HTTPS resolvers operated by Cloudflare and Google, and Ethereum Name Service lookups through Cloudflare’s Ethereum gateway and PublicNode, to check domains and names listed on a Page;",
                    "the websites you check, import from or preview, such as GitHub, X or Linktree; previews are stored only on your phone, and importing a credential may load its issuer’s metadata and logo;",
                    "Apple App Attest on iPhone, the App Store or Google Play for purchases, and Google Sign-In with Google Drive, or iCloud Drive, for cloud backup;",
                    "your passkey provider, when you create or use a Passkey;",
                    "in developer mode only, credential issuers and verifiers: the App sends an issuer an authorization or pre-authorized code, a PIN where required and proof of your DID; for a presentation you approve, it sends the verifier a signed presentation containing your DID, the approved credentials and request details such as the nonce and validity period."
                  ]
                },
                "When you view a Page on the Website, your browser may also contact Relays, DNS resolvers, Ethereum Name Service providers, Bluesky and GitHub to check the identities listed on it.",
                {
                  "heading": "Legal requirements and protection of rights"
                },
                "We may disclose personal data under our control where we believe in good faith that the law, a court order or a binding request from a competent authority requires it, or that disclosure is necessary to protect the rights, property or safety of our users, the public or Savori, or to prevent fraud or abuse. We cannot disclose information that exists only on your device, and for records encrypted so that we cannot read them, we cannot disclose their contents.",
                {
                  "heading": "Business transfers"
                },
                "If Savori undergoes a merger, acquisition, financing, reorganization, sale of assets or insolvency, personal data under our control may be transferred to the successor, which we will ask to protect it in line with this Policy; we will notify you where the law requires.",
                {
                  "heading": "No sale of personal data"
                },
                "We do not sell or rent personal data or disclose it to third parties for their own marketing. Beyond the cases in this Policy and those you direct, such as publishing information or sending it to a person you choose, we do not share personal data with third parties."
              ]
            },
            {
              "id": "international",
              "title": "18. International data transfers",
              "blocks": [
                "Our service providers, including Cloudflare, Apple and Google, process personal data in the United States and other countries where they operate. Cloudflare handles requests in data centers across its global network, so your requests may be processed outside your country. Our team may access personal data from Taiwan. The data protection laws of these countries may differ from those where you live.",
                "Where the law of your place of residence restricts international transfers of personal data, we transfer personal data only as that law permits. You may contact us to learn about the safeguards that apply.",
                "Content you publish to Relays, and information you send to people you choose, may be stored and distributed worldwide by parties we do not control."
              ]
            }
          ]
        },
        {
          "title": "Retention, security and your rights",
          "sections": [
            {
              "id": "retention",
              "title": "19. Retention",
              "blocks": [
                "We keep personal data only as long as needed for the purposes in this Policy, unless the law requires or permits a longer period, for example to establish, exercise or defend legal claims. Specifically:",
                {
                  "list": [
                    "Name records: no scheduled deletion, including after a rename, release or account deletion (section 5).",
                    "Directory operation log: entries are deleted every hour once older than 90 days, and entries signed by your key are deleted when you delete your account.",
                    "Identifiers of signed requests, kept to prevent a request from being replayed: deleted every hour after they expire.",
                    "Rate-limit counters for name registration and recovery: cleared about 60 seconds after the last request.",
                    "Root Vault records: until you remove the Passkey or delete your account (for older records, see section 9).",
                    "creds Pro purchase bindings: until you delete your account or remove the binding; each license is valid for up to 7 days.",
                    "Notary queue: for each subscriber who uses the Notary, the DID, Nostr public key, creds.id name, the links to re-check and the license expiry; deleted at the first scheduled check after the license expires (checks run about every 30 days).",
                    "Cached resources: for the periods listed in section 15.",
                    "Request logs: 7 days for our API services on Cloudflare; the Notary keeps none; other request data is processed by our hosting provider under its own settings.",
                    "Emails and error reports: as long as needed to handle them, and afterwards only as needed for security, record-keeping and legal obligations."
                  ]
                },
                "Information stored only on your device, in your browser or in your own cloud storage remains there until you or the provider delete it; for cloud backup, the App tries to keep the 3 most recent copies. Copies on Relays and with recipients are governed by those parties."
              ]
            },
            {
              "id": "security",
              "title": "20. Security",
              "blocks": [
                "We protect personal data with technical measures suited to its nature, including:",
                {
                  "list": [
                    "HTTPS and secure WebSockets (WSS) in transit, with HTTP Strict Transport Security, a Content Security Policy, a no-referrer policy and restrictions on camera, microphone and location access on the Website;",
                    "client-side encryption of the Root Vault with an AES-GCM key derived from your Passkey (WebAuthn PRF), with Passkey metadata encrypted separately;",
                    "encrypted storage in the App, AES-GCM encrypted backups, the iPhone Keychain and the Android Keystore, and NIP-44 encryption of Private Exchange messages;",
                    "signed requests: Name Directory changes require a valid Nostr signature (NIP-98); writing or deleting a Root Vault record and removing a creds Pro purchase binding require an ES256 signature by your root Identity that is bound to the specific request and valid for only a few minutes, and deletion requests are protected against replay;",
                    "rate limits and request size limits;",
                    "link checks and previews that use HTTPS only, refuse explicitly local or private network addresses and check each redirect;",
                    "verification of Apple and Google certificate chains in Device Proofs."
                  ]
                },
                "No method of transmission or storage is completely secure, and we cannot guarantee the security of information. Protect your Recovery Phrase, your devices and your passkey provider account: anyone who obtains your Recovery Phrase can control your Identity. If we become aware of a breach affecting personal data under our control, we will notify you and the relevant authorities where the law requires."
              ]
            },
            {
              "id": "rights-retention",
              "title": "21. Your choices and rights",
              "blocks": [
                {
                  "heading": "Your choices"
                },
                "You decide what to publish and can update or replace your Page at any time. You can also manage device permissions, cloud backup and Passkeys, clear browser storage, revoke the App’s access in your Bluesky account and cancel creds Pro with your app store. Uninstalling the App or clearing your browser does not erase every copy, and some App resets keep your Identity Keys.",
                {
                  "heading": "Your rights"
                },
                "Depending on the law that applies to you, you may have the right to:",
                {
                  "list": [
                    "access your personal data and receive a copy of it, including in a portable format",
                    "correct or complete inaccurate personal data",
                    "have your personal data deleted",
                    "restrict or object to processing, including processing based on legitimate interests",
                    "withdraw consent at any time",
                    "lodge a complaint with a data protection authority"
                  ]
                },
                "Section 24 adds information for Taiwan, Europe and the United States.",
                {
                  "heading": "How to exercise your rights"
                },
                "Many of these rights can be exercised directly in the Services, for example by editing your Page, removing a Passkey or deleting your account. For other requests, email gm@creds.id and state the name or public key concerned. Because accounts are identified by keys rather than email addresses, we may ask you to prove control of the Identity, for example by signing a message, before we act. We respond within the period required by applicable law. We cannot access information stored only on your device, and we can provide or delete encrypted records but not read them.",
                {
                  "heading": "Limits of deletion"
                },
                "Contacting us does not by itself delete anything. Content on Relays, statements held by others and information you have sent to recipients are outside our control, and we cannot guarantee their removal. Cloud backups and Passkeys must be managed with their providers."
              ]
            },
            {
              "id": "account-deletion",
              "title": "22. Deleting your account",
              "blocks": [
                {
                  "heading": "In the App"
                },
                "In the App, go to Settings, then Delete account. After you confirm and complete the authentication your device requires, such as Face ID, a fingerprint or your device passcode, the App uses the keys on your phone to:",
                {
                  "list": [
                    "publish empty replacements and Nostr deletion requests (NIP-09) to its default Relays for events of the kinds it publishes under your key, such as your Page, Checks and Witness Statements, and, where applicable, for its inbox Relay list; and remove your creds.id name and every did: alias, including any added by another app, from your Nostr profile, leaving other fields unchanged;",
                    "unlink every creds.id name your key holds, clear its Relays and redirects, and delete the directory log entries signed by your key;",
                    "delete every Root Vault record in your owner index, including those of Passkeys added on the Website;",
                    "delete the binding between your creds Pro purchase and your Identity;",
                    "in version 2.0.2 or later, use the Bluesky session on your phone to delete the copy of your Page in your PDS and revoke the App’s Bluesky authorization. If your Page links to Bluesky and this phone has no session, both steps require your action in Bluesky. You also need to delete the copy yourself if your Bluesky sign-in on this phone has expired, and revoke access yourself if your provider does not support revocation;",
                    "finally, erase your Identity Keys, cards, contacts, credentials, settings, files, caches and Bluesky session from the phone, and attempt to delete the Recovery Phrase synchronized through iCloud Keychain."
                  ]
                },
                "If an online step fails, the App tells you which one, keeps your keys and data and lets you try again. Steps with nothing to delete are marked as such. If no online step fails and the App finishes clearing its data from your phone, it reports the account as deleted and tells you if you still need to complete a step in Bluesky.",
                {
                  "heading": "On the Website"
                },
                "Go to creds.id/delete-account and sign in with a Passkey of the account. The Website uses your keys to run the Nostr, Name Directory, Root Vault and creds Pro purchase binding steps above. It includes your inbox Relay list only if the latest list it finds matches the one this browser published and recorded for your account. Any Bluesky cleanup is handled through your Bluesky provider. The Website then clears your drafts, pending uploads, Private Exchange records and session from that browser. It cannot erase data on your phone, and it does not clear your language and theme preferences or data an older version left in IndexedDB; clear the site data in your browser to remove them.",
                {
                  "heading": "How deletion requests are verified"
                },
                "Every account-deletion request that changes our records is signed with the account’s own keys and is accepted only once and only within a few minutes. We do not delete an account on the strength of an email alone. If you have lost both the App and your Passkeys, email gm@creds.id and we will explain how to sign a request with your Recovery Phrase. Without the keys, no one, including us, can show that records identified only by your keys belong to you, so we cannot delete those records; other information, such as emails you sent us, is handled as described in section 21.",
                {
                  "heading": "What remains after deletion"
                },
                {
                  "list": [
                    "Your former name stays in the Name Directory as a record linked to no key, and no one can register it for 7 days. After that, any key, including your original key, can register it under the general rules without priority, and the public history of the name shows that it has been bound again.",
                    "Relays are operated by others, and we cannot guarantee that they act on deletion requests. Copies already obtained by visitors, apps, caches or people you shared information with cannot be recalled.",
                    "Request logs are kept for a limited period under our hosting provider’s settings.",
                    "If you delete your account on the Website, in an App version earlier than 2.0.2 or on a phone without a Bluesky session, any existing Page copy in your PDS and any remaining App authorization stay in place. In these cases, or if the App directs you to Bluesky for either step, contact your Bluesky provider to remove any remaining Page copy or revoke any remaining authorization.",
                    "Backups in your iCloud Drive or Google Drive, a Recovery Phrase you wrote down or exported, and Passkeys held by your passkey provider remain under your control; remove them there.",
                    "Emails exchanged with us are not deleted by this process; ask us if you want them deleted."
                  ]
                },
                {
                  "heading": "Subscriptions"
                },
                "Deleting your account does not cancel a creds Pro subscription. Cancel it in your App Store or Google Play subscription settings; otherwise the store will continue to charge you. Apple and Google keep their own purchase records under their policies."
              ]
            },
            {
              "id": "minors",
              "title": "23. Children",
              "blocks": [
                "You must be at least 13 years old to use the Services. If the law where you live sets a higher minimum age for using services of this kind or for consenting to the processing of personal data, you must have reached that age. If you are under the age of majority where you live, you may use the Services only with the consent of your parent or legal guardian.",
                "The Services are not directed to children under 13, and we do not knowingly collect their personal data. We do not verify ages; the “at least 18” value in a Passport Statement is calculated by the App on your phone from the chip data and is not an age verification by us. If you believe that a child has given us personal data, or that a minor’s information has been published improperly, contact gm@creds.id and we will take the steps available to us for data under our control."
              ]
            },
            {
              "id": "regional",
              "title": "24. Additional disclosures by region",
              "blocks": [
                {
                  "heading": "Taiwan"
                },
                "Under Article 8 of Taiwan’s Personal Data Protection Act, we notify you as follows:",
                {
                  "list": [
                    "Collector: Savori Inc.",
                    "Purposes: (069) contracts, quasi-contracts and other legal relationships; (090) consumer and customer management and services; (135) information and communication services; (136) information, communication and database management; and (148) online shopping and other e-commerce services.",
                    "Categories: C001 identifiers of individuals, such as email addresses, public keys and DIDs, names, IP addresses and account identifiers; C002 financial identifiers, such as store purchase identifiers; C011 personal descriptions, such as the “at least 18” statement you choose to publish; and C091 goods or services obtained by the data subject, such as your creds Pro plan and its expiry.",
                    "Period: for as long as the specific purposes continue and for the periods described in section 19.",
                    "Areas: Taiwan and the countries in which our service providers are located or process data, such as the United States (section 18).",
                    "Recipients: Savori and its service providers (section 15); Apple or Google when we verify a purchase; the third parties your device contacts when you use a feature (section 17); and, for content you publish, the public.",
                    "Method: electronic means, including automated processing; support emails are also read by our staff.",
                    "Your rights under Article 3: to make an inquiry about or request to review your personal data, request a copy, request supplementation or correction, request that its collection, processing or use be stopped, and request its deletion, as described in section 21.",
                    "Choosing not to provide data: providing personal data is your choice, but without it you may be unable to use the related features, such as registering a name or using the Notary."
                  ]
                },
                {
                  "heading": "European Economic Area, United Kingdom and Switzerland"
                },
                "Where these laws apply, Savori is the controller and section 14 sets out our legal bases. Beyond the rights in section 21, you may receive your data in a portable format, object at any time to processing based on our legitimate interests and withdraw consent at any time. You may lodge a complaint with the supervisory authority where you live or work or where an alleged infringement occurred, such as the UK Information Commissioner’s Office or the Swiss Federal Data Protection and Information Commissioner.",
                {
                  "heading": "United States"
                },
                "Where U.S. state privacy laws, such as the California Consumer Privacy Act, apply to us, the following applies. In the past 12 months we have collected these categories of personal information:",
                {
                  "list": [
                    "identifiers, such as email addresses, public keys, DIDs, creds.id names, IP addresses and purchase identifiers;",
                    "commercial information, such as your creds Pro plan and its expiry;",
                    "internet or other electronic network activity information, such as request logs;",
                    "information you choose to publish, such as the content of your Page."
                  ]
                },
                "The sources are you and your devices, Apple and Google when we verify purchases, public sources such as Relays and the websites you link to, and our hosting provider’s logs. We use this information for the purposes in section 14 and disclose it for those purposes to our service providers and to Apple or Google; content you publish is disclosed to the public at your direction.",
                "We do not sell personal information or share it for cross-context behavioral advertising, including that of consumers under 16, and we do not use or disclose sensitive personal information for purposes other than those the law permits, such as providing and securing the Services you request.",
                "Subject to applicable law, you may request to know, access, delete and correct your personal information, and we will not discriminate against you for doing so. An authorized agent may act for you; we may require proof of the agent’s authority and ask you to verify your identity with us directly. If we decline a request, we will explain why and, where your state provides a right to appeal, how to appeal."
              ]
            },
            {
              "id": "changes-contact",
              "title": "25. Changes, language and contact",
              "blocks": [
                {
                  "heading": "Changes"
                },
                "We may update this Policy as the Services or the law change. The effective date shown with this Policy identifies the current version. We will publish updates on the Website and in later versions of the App and, where the law requires, give additional notice or obtain your consent before a change takes effect.",
                {
                  "heading": "Language"
                },
                "This Policy is available in English and Traditional Chinese, and both versions have the same meaning. If they are inconsistent, the Traditional Chinese version prevails to the extent permitted by applicable law.",
                {
                  "heading": "Contact"
                },
                "Questions and privacy requests can be sent to Savori Inc. at gm@creds.id. Error reports go to err@creds.id, as described in section 13."
              ]
            }
          ]
        }
      ]
    },
    "terms": {
      "intro": "These Terms of Service (the “Terms”) govern your access to and use of creds (creds.id), formerly known as Solid(ar)ity, which is provided by Savori Inc. (“Savori”, “we”, “us”). The Terms form a binding agreement between you and Savori. Please read them together with our Privacy Policy, which explains how we handle personal data. The key points below are a summary only; the numbered sections contain the full Terms and govern.",
      "highlights": [
        "These Terms are a binding agreement between you and Savori Inc. By using creds you accept them; if you do not agree, do not use it.",
        "You control your Identity and must safeguard your Recovery Phrase, Passkeys and devices. If you lose every means of access, we cannot restore your Identity.",
        "You keep ownership of your Content. Published Content is public, and copies already held by Relays or other people cannot be recalled.",
        "A Check, Witness Statement or Passport Statement confirms only a specific technical claim, not who a person is or whether they can be trusted.",
        "creds Pro is an annual subscription sold through the App Store or Google Play. It renews automatically until you cancel it with the store; deleting your account does not cancel it.",
        "These Terms are governed by the laws of the Republic of China (Taiwan) and do not limit your rights under mandatory consumer law or open-source licenses."
      ],
      "parts": [
        {
          "title": "The agreement",
          "sections": [
            {
              "id": "scope",
              "title": "1. About these Terms",
              "blocks": [
                "creds (creds.id), formerly known as Solid(ar)ity, is provided by Savori Inc. These Terms apply to the Services, which include the Website, the creds app for iPhone and Android, version 2.0 and later, the Name Directory, the Root Vault and creds Pro; capitalized terms are defined in section 2. The Services let you manage an Identity, publish and view Pages, register a Name, check identifiers and linked accounts, exchange cards and other information with people you choose, and back up your data. Available features depend on your platform, device and App version and, for some features, on Third-Party Services.",
                "By creating an Identity, registering a Name, publishing a Page, purchasing creds Pro or otherwise using the Services, you agree to these Terms. If you do not agree, you must not use the Services.",
                "Our Privacy Policy, a separate notice that you should read with these Terms, explains how we collect, process and use personal data. If you download the App or purchase creds Pro through the App Store or Google Play, that store’s terms also apply, as described in section 12.",
                "Earlier versions of the App, published under the Solid(ar)ity name, worked differently, and these Terms do not describe how they operate."
              ]
            },
            {
              "id": "definitions",
              "title": "2. Definitions",
              "blocks": [
                "In these Terms, the following terms have the meanings set out below:",
                {
                  "list": [
                    "“Services” means the Website, the App, the Name Directory, the Root Vault, creds Pro and the other products and services that we provide under the creds name.",
                    "“Website” means the website at creds.id and the interfaces that we operate at that domain.",
                    "“App” means the creds mobile application for iPhone and Android, version 2.0 and later, including its updates.",
                    "“Identity” means a cryptographic identity that you create or restore using the Services, represented by public keys and identifiers derived from them, such as a Nostr public key and a decentralized identifier (DID).",
                    "“Identity Keys” means the private keys that control an Identity, including keys derived from a Recovery Phrase and any Nostr private key that you import.",
                    "“Recovery Phrase” means the series of words generated for an Identity, from which the Identity Keys derived from it can be restored.",
                    "“Passkey” means a sign-in credential based on the WebAuthn standard, stored and managed by your device, browser or password manager.",
                    "“Root Vault” means an encrypted copy of your Recovery Phrase and, where applicable, an imported Nostr private key, encrypted on your device with a key derived from your Passkey and stored on our servers.",
                    "“Page” means a public profile that you create, sign with your Identity Keys and publish, and that others can view on the Website, for example at creds.id/@name, or in compatible applications.",
                    "“Relay” means a server on the Nostr network that stores and distributes signed events; Relays are generally operated by independent third parties.",
                    "“Name Directory” means the directory that we operate at creds.id, which associates Names with public keys and Relays.",
                    "“Name” means a name registered in the Name Directory, which serves as an identifier in the form name@creds.id (not an email address) and in the address creds.id/@name.",
                    "“Check” means a verification that the Services perform or display, including of signatures, Names, domain and link ownership, linked online accounts, device attestations and passport chips.",
                    "“Witness Statement” means a public statement, signed by the person making it and published to Relays, that the App, running on a phone with a valid device attestation, found an expected marker on a page or account at a particular time.",
                    "“Passport Statement” means a public statement that you may choose to publish, indicating that a passport chip which passed passive authentication was read by the App on such a phone, together with the limited information described in the Privacy Policy.",
                    "“creds Pro” means the paid annual subscription described in section 10.",
                    "“Content” means any information or material that you create, publish, upload, send, sign or store using the Services, such as Page content, images, cards and messages.",
                    "“Third-Party Services” means services, networks, websites and applications that we do not operate, such as Relays, app stores, cloud storage providers and Bluesky."
                  ]
                }
              ]
            },
            {
              "id": "eligibility",
              "title": "3. Eligibility",
              "blocks": [
                "You may use the Services only if:",
                {
                  "list": [
                    "you are at least 13 years old or, if the law where you live sets a higher minimum age for using services of this kind or for consenting to the processing of personal data, at least that age;",
                    "you have the legal capacity to enter into a binding contract with Savori or, if you have not reached the age of majority where you live, your parent or legal guardian has consented to your use of the Services and to these Terms; and",
                    "you are not barred from receiving the Services under the sanctions or export-control laws that apply to you or to us."
                  ]
                },
                "The Services are not directed at children under 13. If we learn that a person below the applicable minimum age is using a part of the Services under our control, we may restrict that use. A parent or guardian who believes that a child is using the Services without the required consent may contact us at gm@creds.id."
              ]
            }
          ]
        },
        {
          "title": "Using creds",
          "sections": [
            {
              "id": "keys-recovery",
              "title": "4. Your Identity, keys and recovery",
              "blocks": [
                {
                  "heading": "Self-custody"
                },
                "The Services are designed so that you, not Savori, control your Identity. Your Recovery Phrase and Identity Keys are generated on, or imported into, your device. Encrypted copies may also be held elsewhere, such as in the Root Vault if you use a Passkey, or in iCloud Keychain on iPhone. The Root Vault is encrypted on your device with a key derived from your Passkey and is designed so that only that Passkey can decrypt it. Optional data backups are encrypted and do not contain your Identity Keys.",
                {
                  "heading": "Your responsibilities"
                },
                "You are responsible for:",
                {
                  "list": [
                    "keeping your Recovery Phrase secret and safe, and never disclosing it to anyone, including anyone claiming to represent us (we will never ask you for it);",
                    "protecting the devices, Passkeys, password managers and accounts that you use with the Services, including any Apple or Google account that stores a Passkey, Keychain item or backup;",
                    "reviewing what you are asked to sign, publish or share before you approve it; and",
                    "using backup and recovery options with care, bearing in mind that the Root Vault and data backups have different contents and recovery requirements."
                  ]
                },
                {
                  "heading": "Loss and recovery"
                },
                "If you lose your Recovery Phrase and every other means of access, such as your device, your Passkey and any synchronized copies, we cannot restore your Identity, recover your Identity Keys or regain control of your Name or Pages for you. When you restore an Identity from its Recovery Phrase on a device that does not hold your Page, the App may retrieve your public Page from Relays and the Name Directory, check it, sign it again and attempt to republish it.",
                {
                  "heading": "Actions signed with your keys"
                },
                "Anyone who obtains your Recovery Phrase or Identity Keys can act as your Identity, and others will generally be unable to tell the difference. Content and actions signed with your Identity Keys will generally be treated as yours; this does not prevent you from showing that your keys were used without your authorization. If you believe that your keys have been compromised, stop using them and contact us; we cannot, however, revoke signatures already made or recall copies already published.",
                "These responsibilities do not relieve us of our own obligations under applicable law, including responsibility for defects in the Services or for our own misconduct. No cryptographic system, Passkey or backup method can guarantee protection against every loss, failure or attack."
              ]
            },
            {
              "id": "license",
              "title": "5. License to use the Services",
              "blocks": [
                "Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, non-sublicensable and revocable license to install and use the App on devices that you own or control and to access and use the Services for any lawful purpose consistent with these Terms, including commercial purposes such as presenting your business on a Page. Section 12 sets out additional terms for copies of the App obtained from the App Store.",
                {
                  "heading": "Open-source software"
                },
                "The source code of the App is published in a public repository under the Apache License, Version 2.0 (the “Apache License”). Your rights to use, reproduce, modify and distribute that code are governed by the Apache License, which prevails over these Terms to the extent of any conflict concerning that code. The App also includes open-source components made by others; their names, licenses and notices are listed in the App under Settings, Open-source licenses, and those licenses apply to the components they cover.",
                "Nothing in these Terms limits the rights that an open-source license grants you, including any right to modify, relink or reverse-engineer the software it covers. Where we publish other code under an open-source license, the license file in that code’s repository governs the rights it grants. Otherwise, these Terms do not license to you the source code of the Website or of our server software, and the fact that the App’s source code is open source does not mean that other software used to provide the Services is."
              ]
            },
            {
              "id": "names",
              "title": "6. Names",
              "blocks": [
                "You may register a Name for your Identity, subject to availability and to the rules below. Names are allocated on a first-come, first-served basis; we do not review whether you have a right to a particular name.",
                {
                  "list": [
                    "A Name must be 3 to 30 characters long and may contain only lowercase letters (a–z) and digits (0–9).",
                    "Each public key may hold only one active Name at a time.",
                    "Certain words are reserved and cannot be registered, including words used for Website paths, brand names, administrative and email-related terms, and names of platforms. We may update the reserved list.",
                    "You may change your Name no more than once every 90 days. After a change, your previous Name redirects to the new one for 90 days. The previous Name remains associated with your Identity and is not made available to others unless your account is deleted or the Name is disabled under this section.",
                    "Anyone can look up a Name and see its status, the end of any redirect period, how many times the Name has been bound to a different key and when this last happened."
                  ]
                },
                {
                  "heading": "Names after account deletion"
                },
                "If you delete your account, your Name and any previous Names that remain linked to your key are disconnected from that key, but their records are kept. No one can register them for 7 days after the deletion. After that, any key, including your former key, may register them on the same terms as anyone else, without priority, and the Name’s public history will show that it was bound again.",
                {
                  "heading": "Nature of a Name"
                },
                "A Name is an identifier provided as part of the Services. Registering a Name gives you no ownership of it and no property, trademark or other intellectual-property right in it, and does not establish any right to a name, brand or trademark that belongs to someone else.",
                {
                  "heading": "Our rights regarding Names"
                },
                "We may refuse to register, or may reserve, disable or block, a Name where required by law or by an order of a competent court or authority, in response to a valid complaint of trademark infringement or impersonation, or where reasonably necessary to prevent fraud, abuse or confusion. A Name that has been disabled or blocked may later become available to others. If you believe that we have restricted a Name in error, you may contact us as described in section 20."
              ]
            },
            {
              "id": "acceptable-use",
              "title": "7. Acceptable use",
              "blocks": [
                "You must use the Services lawfully and with respect for the rights, privacy and safety of others. You must not use the Services to do, attempt or help anyone else to do any of the following:",
                {
                  "list": [
                    "publish, send or store content that is unlawful, defamatory or fraudulent, or that infringes the intellectual-property, privacy or other rights of others;",
                    "create, publish, send or link to child sexual abuse material or any other content that sexually exploits or endangers children;",
                    "impersonate any person or organization or misrepresent your affiliation with them, including through a Name, Page, Witness Statement or linked account;",
                    "harass, threaten, intimidate or stalk others, or incite violence or hatred against them;",
                    "send spam or unsolicited bulk messages, or distribute malware or other harmful code;",
                    "collect or harvest personal information about others, including passport details or credentials, without authorization or by deception;",
                    "scan or read a passport that is not yours without the holder’s permission;",
                    "interfere with, disrupt or damage the Services, any Relay or any other system, gain unauthorized access to them, or circumvent rate limits or other technical restrictions;",
                    "register Names in bulk or by automated means, or register or hold Names in order to sell them or to keep others from using them;",
                    "misrepresent what a Name, signature, Check, Witness Statement or Passport Statement proves, or publish a Witness Statement for a page or account that you did not actually check;",
                    "modify or tamper with the App or its device attestation to produce false or misleading Checks, Witness Statements or Passport Statements; or",
                    "evade sanctions or export controls, or use the Services for the benefit of a person subject to them."
                  ]
                },
                "We have zero tolerance for child sexual exploitation and abuse. We will take appropriate action against such content in the parts of the Services under our control, which may include disabling Names, and we may report it and related information to law-enforcement authorities or other competent organizations.",
                "These rules do not prohibit lawful commercial use, criticism, parody, news reporting or other activities permitted by applicable law or an applicable open-source license. We may investigate suspected violations and act under sections 6 and 15. Because much of the Services operates on open networks, we can act only on the parts of the Services under our control."
              ]
            },
            {
              "id": "your-content",
              "title": "8. Your Content",
              "blocks": [
                {
                  "heading": "Ownership"
                },
                "You retain all rights that you have in your Content. You are responsible for your Content and must have the rights and permissions needed to publish, send or store it using the Services.",
                {
                  "heading": "License you grant us"
                },
                "You grant us a non-exclusive, worldwide, royalty-free license to host, store, reproduce, transmit, display and format your Content solely as necessary to provide, secure and maintain the Services and to carry out your sharing choices. This license does not transfer ownership or permit us to use your Content for advertising. It ends when your Content is no longer in the parts of the Services under our control, except to the extent that the law requires us to retain it.",
                {
                  "heading": "Public Content"
                },
                "When you publish Content, such as a Page, a Witness Statement or a Passport Statement, it is sent to public Relays, where anyone can access, copy and retain it; if you connect a Bluesky account, the App also writes your signed Page to your data server on the AT Protocol network. You can stop future publication and ask us to remove copies under our control, but copies already held by Relays, other services or other people cannot be recalled. Public availability of someone else’s Content does not by itself permit you to reuse it beyond what the law allows.",
                {
                  "heading": "Private exchanges and content sent to you"
                },
                "You can send contact details, selected passport details or credentials to people you choose in encrypted messages delivered through Relays. Once delivered, what you sent can be kept, copied or shared by the recipient, and we cannot recall it. Content that others send you is handled on your device. Blocking a pending card stops later cards from the same sender’s identifier on that device; a card received in person, for example through a QR code exchange, cannot be filtered in advance, but you can delete it from your contacts.",
                {
                  "heading": "Feedback"
                },
                "If you send us suggestions or other feedback about the Services, we may use it without restriction or obligation to you. This gives us no rights in your Content or personal data."
              ]
            },
            {
              "id": "checks",
              "title": "9. What Checks and statements mean",
              "blocks": [
                "A Check addresses only the specific technical claim shown, based on the information available when it was performed. For example, a signature check shows that content was signed with a particular key, and a link check shows that an expected marker was found at a linked address at that time. A Check does not by itself establish a person’s real-world identity, honesty, qualifications or safety, or any endorsement by us or anyone else.",
                "Checks can be incomplete, out of date or wrong, for example because a linked site has changed or a key has been compromised. The App may re-check links that you have published, approximately every 30 days while it is open, but a result may not reflect later changes. Use your own judgment before relying on a Check for an important decision.",
                {
                  "list": [
                    "A Witness Statement means that the App, running on a phone that produced a valid device attestation, found the expected marker at that time, and that the statement was signed with the witness’s key. It does not confirm who was operating the phone, and it does not mean that the witness knows the owner of the page or account. One phone can create many attested keys, so the number of Witness Statements is not the number of different people.",
                    "A Passport Statement means that a passport chip which passed passive authentication was read by the App on such a phone. It is not identity verification by a government or by us, and it does not confirm that the person who published it is the passport holder.",
                    "A statement from our notary service, available with creds Pro, means only that our service itself fetched the linked public profile and found the expected marker at that time. It is not identity verification, a legal notarization or an endorsement."
                  ]
                }
              ]
            },
            {
              "id": "paid-plan",
              "title": "10. creds Pro",
              "blocks": [
                {
                  "heading": "Purchase and billing"
                },
                "creds Pro is an annual subscription that you can purchase in the App through the App Store or Google Play. The price, applicable taxes and currency are those shown by the store at the time of purchase and may vary by country or region. Payment is processed by Apple or Google, not by us, and we do not receive your payment card details.",
                "The subscription renews automatically for another year, and the store charges the renewal price, unless you cancel it or turn off auto-renewal in your store account before the renewal date; for the App Store, you must do so at least 24 hours before the end of the current period. The exact timing is governed by each store’s terms. You can manage or cancel the subscription in your App Store or Google Play account settings, and cancellation takes effect at the end of the current period. Deleting your account or uninstalling the App does not cancel the subscription.",
                "If the store’s purchase page offers a free trial or introductory price, its availability, duration and conversion to a paid subscription are as shown on that page and governed by the store’s terms. If we change the price of creds Pro, the change applies to renewals under the store’s rules, which may require prior notice to you or your consent.",
                "Refunds are handled under the store’s policies: refund requests for App Store purchases must be made to Apple, and Google Play purchases are subject to Google Play’s refund policies. Nothing in these Terms affects any mandatory right under the consumer laws that apply to you to cancel, withdraw from or obtain a refund for a purchase.",
                {
                  "heading": "Identity binding and confirmation"
                },
                "On our servers, a purchase is associated with one Identity at a time and cannot be moved to a different Identity until 30 days after it was first bound to, or last moved to, its current Identity. The App confirms your subscription with the store from time to time. If it cannot do so, for example because your device is offline, Pro features remain available for 14 days after the last confirmed period ends and may then be paused until the subscription is confirmed again. This grace period does not apply if the store reports that your subscription has ended. To request statements from our notary service, the App also obtains a signed license from our servers, each valid for no more than 7 days and never beyond the expiry reported by the store. When your subscription ends, the App stops offering Pro features but does not delete Pro sections or designs that you have already published.",
                {
                  "heading": "Features"
                },
                "creds Pro currently includes:",
                {
                  "list": [
                    "advanced Page sections: Shop, Booking and Leave a Card;",
                    "custom fonts and background colors;",
                    "removal of creds.id branding and a custom footer; and",
                    "where eligible, a request to our notary service for its statement when you confirm a check of your own link."
                  ]
                },
                "When you confirm a check of your own link while creds Pro is active and the conditions are met, the App automatically sends our notary service a request containing your signed public Page, your Name and your license; the service fetches the linked public profile itself and may publish its own statement to public Relays. We may change the features included in creds Pro; if we remove a material feature during a period for which you have already paid, we will give notice where reasonably practicable, and your mandatory consumer rights are not affected."
              ]
            }
          ]
        },
        {
          "title": "Third parties and intellectual property",
          "sections": [
            {
              "id": "third-parties",
              "title": "11. Third-party services",
              "blocks": [
                "The Services interact with Third-Party Services, including Relays; Bluesky and the AT Protocol network; passkey providers; app stores; Apple’s App Attest service; iCloud and Google Drive; domain-name and Ethereum Name Service resolvers; credential issuers and verifiers that you choose to use; and the websites and accounts that you link to, check or import. Each operates under its own terms and privacy practices, which you are responsible for complying with when you use it through the Services.",
                "We do not control Third-Party Services and are not responsible for their availability, content or security or for how they handle your information. They may change, restrict or discontinue access, or retain copies of your Content, independently of us. A link to or integration with a Third-Party Service is not an endorsement. This section does not limit any responsibility that we have under applicable law for our own acts or omissions.",
                "If you connect a Bluesky account, you authorize the App to act on that account within the permissions that you grant when signing in, including writing your signed Page to your data server. You can revoke that authorization through Bluesky or your data server’s provider. When you delete your creds account in App version 2.0.2 or later, the App uses the Bluesky session on your phone to delete the copy of your Page from your data server and revoke its authorization where your provider supports revocation. Section 22 of the Privacy Policy explains when you need to complete either step yourself."
              ]
            },
            {
              "id": "app-stores",
              "title": "12. App Store and Google Play",
              "blocks": [
                "If you obtained the App from the Apple App Store, the following terms also apply and prevail over any conflicting provision of these Terms:",
                {
                  "list": [
                    "These Terms are concluded between you and Savori only, and not with Apple Inc. (“Apple”). Savori, not Apple, is solely responsible for the App and its content.",
                    "Your license to use the App is limited to a non-transferable license to use it on Apple-branded products that you own or control, as permitted by the Usage Rules set out in the Apple Media Services Terms and Conditions, except that the App may be accessed and used by other accounts associated with you via Family Sharing, volume purchasing or Legacy Contacts.",
                    "Savori is solely responsible for providing any maintenance and support services for the App, as specified in these Terms or as required by applicable law. Apple has no obligation whatsoever to furnish any maintenance or support services for the App.",
                    "Savori is responsible for any product warranties, whether express or implied by law, to the extent not effectively disclaimed. If the App fails to conform to any applicable warranty, you may notify Apple, and Apple will refund the purchase price of the App, if any. To the maximum extent permitted by applicable law, Apple has no other warranty obligation with respect to the App, and any other claims, losses, liabilities, damages, costs or expenses attributable to a failure to conform to a warranty are Savori’s sole responsibility rather than Apple’s.",
                    "Savori, not Apple, is responsible for addressing any claims by you or any third party relating to the App or your possession and use of it, including product liability claims, claims that the App fails to conform to any applicable legal or regulatory requirement, and claims arising under consumer protection, privacy or similar legislation.",
                    "If a third party claims that the App or your possession and use of it infringes that third party’s intellectual-property rights, Savori, not Apple, is solely responsible for the investigation, defense, settlement and discharge of that claim.",
                    "You represent and warrant that you are not located in a country that is subject to a U.S. Government embargo or that has been designated by the U.S. Government as a “terrorist supporting” country, and that you are not listed on any U.S. Government list of prohibited or restricted parties.",
                    "Questions, complaints and claims about the App should be directed to Savori Inc. at gm@creds.id.",
                    "You must comply with applicable third-party terms when using the App, for example the terms of your wireless data service.",
                    "Apple and Apple’s subsidiaries are third-party beneficiaries of these Terms. Upon your acceptance of these Terms, Apple will have the right, and will be deemed to have accepted the right, to enforce these Terms against you as a third-party beneficiary."
                  ]
                },
                "If you downloaded the App or purchased creds Pro through Google Play, the Google Play Terms of Service and related Google Play policies also apply. Where the terms of the App Store or Google Play conflict with these Terms regarding purchases or downloads made through that store, the store’s terms prevail for those matters."
              ]
            },
            {
              "id": "non-financial",
              "title": "13. Not a financial service",
              "blocks": [
                "creds is not a bank, payment institution, custodian, exchange or investment adviser. Identity Keys, Names, Pages and Checks do not hold funds or other assets for you, do not constitute financial, legal or investment advice, and do not guarantee any transaction or counterparty. A creds Pro subscription is paid to the relevant app store.",
                "Shop and Booking sections on a Page display products, prices, times and links that the Page owner chooses. Any purchase, booking or other transaction takes place between you and the relevant third party, and we are not a party to it. Do not send money, disclose secrets or enter into a transaction based only on a Check."
              ]
            },
            {
              "id": "intellectual-property",
              "title": "14. Intellectual property",
              "blocks": [
                {
                  "heading": "Our rights"
                },
                "Except for your Content and software licensed to you under open-source licenses, the Services, including the Website, our server software, designs, text and graphics, are owned by Savori or its licensors and protected by intellectual-property laws. These Terms transfer none of those rights to you, other than the limited license in section 5.",
                {
                  "heading": "Trademarks"
                },
                "The creds and Solid(ar)ity names, logos and other brand features belong to Savori or its licensors, and code licenses, including the Apache License, grant no right to use them. You may refer to the Services by name accurately and descriptively, but you may not use our brand features to suggest that we sponsor, endorse or are affiliated with you or your products without our prior written permission. Uses permitted by applicable law remain available."
              ]
            }
          ]
        },
        {
          "title": "Legal terms",
          "sections": [
            {
              "id": "availability-termination",
              "title": "15. Changes to the Services, suspension and termination",
              "blocks": [
                {
                  "heading": "Changes to the Services"
                },
                "We may add, change, restrict or discontinue features of the Services, including to maintain them, address security issues or abuse, or comply with legal obligations. Where a change materially and adversely affects your use of the Services, we will give reasonable notice where reasonably practicable and, where required by law, an opportunity to preserve your data. Features that the App marks as experimental or offers only in developer mode may be incomplete, may change or be withdrawn at any time, and should not be relied on for important purposes.",
                {
                  "heading": "Suspension and termination by us"
                },
                "We may suspend or restrict your access to the parts of the Services under our control, including by disabling a Name or declining to process requests from your Identity, if:",
                {
                  "list": [
                    "you materially or repeatedly breach these Terms, including section 7;",
                    "it is reasonably necessary to protect the security or integrity of the Services, other users or third parties;",
                    "we are required to do so by law or by an order of a competent court or authority; or",
                    "we discontinue the Services or the relevant feature."
                  ]
                },
                "Where reasonably practicable and lawful, we will make reasonable efforts to tell you the reason and give you an opportunity to respond. A suspension does not remove your Content from Relays or other Third-Party Services and does not affect your Identity Keys, which remain under your control.",
                {
                  "heading": "Ending your use"
                },
                "You may stop using the Services at any time and can delete your account in the App or on the Website; the Privacy Policy describes the deletion process and its limits. Stopping use, uninstalling the App or removing a Page does not by itself erase data on your device, in the Name Directory or Root Vault, in cloud backups or on Relays. If you have a creds Pro subscription, cancel it separately in your App Store or Google Play subscription settings. Whether your Bluesky authorization is revoked and the copy of your Page is deleted from your Bluesky data server depends on where and how you delete your account. See section 22 of the Privacy Policy.",
                {
                  "heading": "Survival"
                },
                "Provisions that by their nature should continue after your use of the Services ends will survive, including the license in section 8, to the extent and for as long as section 8 provides, the provisions on feedback in section 8, and sections 13, 14, 16, 17 and 19, together with your rights under open-source licenses."
              ]
            },
            {
              "id": "liability-rights",
              "title": "16. Disclaimers and limitation of liability",
              "blocks": [
                "To the extent permitted by applicable law, the Services are provided “as is” and “as available”. We do not warrant that the Services will be uninterrupted, error-free or compatible with every device or Third-Party Service, that Checks will be complete or accurate, or that the Services will meet your particular requirements or be fit for a particular purpose.",
                "To the extent permitted by applicable law, Savori is not liable for indirect, incidental or consequential damages arising out of or in connection with the Services or these Terms.",
                "Nothing in these Terms excludes or limits liability for intentional misconduct or gross negligence, including as provided in Article 222 of the Civil Code of the Republic of China (Taiwan); for fraud; for death or personal injury; or for any other liability that cannot be excluded or limited under applicable law. Nothing in these Terms affects mandatory consumer guarantees, remedies, data-protection rights or other rights that cannot be waived by contract. If you are a consumer, the limits in this section apply only to the extent permitted by the law of the place where you live."
              ]
            },
            {
              "id": "governing-law",
              "title": "17. Governing law and jurisdiction",
              "blocks": [
                "These Terms, and any dispute arising out of or in connection with them or the Services, are governed by the laws of the Republic of China (Taiwan), excluding its conflict-of-laws rules.",
                "You and Savori agree that the Taiwan Taipei District Court will be the court of first instance for any such dispute. If you are a consumer, however, this choice of law and court does not deprive you of the protection of the mandatory provisions of the law of the place where you live, and you may also bring proceedings in the courts of that place where its law allows.",
                "Before bringing proceedings, we encourage you to contact us at gm@creds.id so that we can try to resolve the matter informally. Doing so is not a precondition for bringing proceedings."
              ]
            },
            {
              "id": "changes",
              "title": "18. Changes to these Terms",
              "blocks": [
                "We may update these Terms from time to time, for example to reflect changes to the Services or to the law. We will publish the revised Terms on the Website, showing their effective date, and include them in later versions of the App.",
                "If a change is material, we will give reasonable notice before it takes effect where reasonably practicable, for example by posting a notice on the Website. Where applicable law requires your consent to a change, we will ask for it, and the change will apply to you only once you have given it.",
                "Revised Terms apply from their effective date and do not apply retroactively; they do not affect rights or obligations that arose before that date. If you continue to use the Services after revised Terms take effect, they apply to that use. If you do not agree to them, you should stop using the Services, and you may delete your account."
              ]
            },
            {
              "id": "general",
              "title": "19. General provisions",
              "blocks": [
                {
                  "heading": "Entire agreement"
                },
                "These Terms constitute the entire agreement between you and Savori concerning the Services. Except as stated in section 12 regarding Apple, no one other than you and Savori has rights under these Terms.",
                {
                  "heading": "Severability and waiver"
                },
                "If any provision of these Terms is held to be invalid or unenforceable, it will be enforced to the maximum extent permitted, and the remaining provisions will remain in full force and effect. A failure or delay in enforcing any provision is not a waiver of the right to enforce it later.",
                {
                  "heading": "Assignment"
                },
                "You may not assign or transfer your rights or obligations under these Terms without our prior written consent. We may assign or transfer these Terms, in whole or in part, in connection with a merger, acquisition, corporate reorganization or sale of all or part of our business or assets, provided that this does not reduce your rights under these Terms or applicable law.",
                {
                  "heading": "Events beyond our control"
                },
                "To the extent permitted by applicable law, we are not responsible for any delay or failure in performance caused by events beyond our reasonable control, such as natural disasters, epidemics, war, failures of public networks, Relays or utilities, or actions of governmental authorities.",
                {
                  "heading": "Language"
                },
                "These Terms are provided in English and Traditional Chinese, and both versions are intended to have the same meaning. If they are inconsistent, the Traditional Chinese version prevails to the extent permitted by applicable law.",
                {
                  "heading": "Notices"
                },
                "We may give you notices by posting them on the Website or making them available in the App or, if you have contacted us by email, by replying to you by email. You may give notices to us by email at gm@creds.id."
              ]
            },
            {
              "id": "contact-disputes",
              "title": "20. Contact, reports and complaints",
              "blocks": [
                "If you have questions about these Terms or the Services, contact Savori Inc. at gm@creds.id.",
                "To report a suspected violation of these Terms, such as impersonation, abuse of a Name, infringement of your rights or other unlawful content, email gm@creds.id with the relevant Name, Page address or other identifier, a description of the problem and, for an infringement report, the right concerned and how we can reach you. You can report child sexual exploitation or abuse to the same address; if a child is in immediate danger, contact your local law-enforcement authorities first.",
                "If you disagree with a decision that we have made about your Content, a Name or your use of the Services, or have any other complaint, you may ask us to reconsider it by writing to the same address. This does not limit your right to bring proceedings under section 17 or to contact a consumer-protection or data-protection authority.",
                "Contacting us does not by itself delete any data. Requests relating to your personal data are handled as described in the Privacy Policy."
              ]
            }
          ]
        }
      ]
    }
  },
  "zh-Hant": {
    "privacy": {
      "intro": "本隱私權政策（下稱「本政策」）說明 Savori Inc.（下稱「Savori」或「我們」）於提供 creds（creds.id，前身為 Solid(ar)ity）時，如何蒐集、處理、利用及揭露個人資料。本 App 內顯示者亦為本政策。creds 採本機優先（local-first）設計，大部分處理與儲存在您的裝置上進行，但線上功能仍須使用由我們、我們的服務提供者及獨立第三方營運之伺服器。以下重點摘要僅供參考，完整內容以編號條文為準。",
      "highlights": [
        "您的身分金鑰在您的裝置上產生。我們為通行密鑰登入而保存之副本，於離開您的裝置前即已加密，並設計為僅能以您的通行密鑰解密。",
        "您發布之內容，例如頁面、查驗、見證聲明及護照聲明，會公開於第三方營運之中繼站；他人已取得之副本無法收回。",
        "護照晶片在您的手機上讀取及驗證，其內容不會傳送給我們，亦不會公開；您得選擇透過加密之私密交換，將特定欄位（例如姓名）傳送給您指定之對象。",
        "我們的伺服器僅保存有限之個人資料，例如目錄名稱、加密之 Root Vault 紀錄、creds Pro 購買綁定及請求紀錄（見第 3 節及第 19 節）。",
        "我們不販售個人資料，亦不將其用於廣告；本網站及本 App 均未使用任何廣告、分析或追蹤工具。",
        "雲端備份預設為關閉。如您開啟，加密備份將存放於您自己的 iCloud Drive 或 Google Drive。",
        "您可於本 App 的「設定」中或前往 creds.id/delete-account 刪除帳號；第 22 節說明刪除所能及與不能及之範圍。",
        "依您所在地之法律，您可能享有查詢、更正、刪除您的個人資料或取得其複本等權利。請求可寄至 gm@creds.id。"
      ],
      "parts": [
        {
          "title": "關於本政策",
          "sections": [
            {
              "id": "scope",
              "title": "1. 我們是誰及本政策適用範圍",
              "blocks": [
                {
                  "heading": "控管者"
                },
                "creds（creds.id，前身為 Solid(ar)ity）由 Savori Inc. 營運。Savori 就其依本政策透過本服務處理之個人資料，為控管者（controller）。您可透過 gm@creds.id 與我們聯絡。",
                {
                  "heading": "適用之服務"
                },
                "本政策適用於本網站、iPhone 及 Android 版 creds App 2.0 以上版本，以及我們為其營運之線上服務，包括名稱目錄、Root Vault 服務、creds Pro 授權服務、Notary 及第 15 節所述之資源代理服務。先前以 Solid(ar)ity 名義發布之舊版 App 運作方式不同，不適用本政策。",
                "我們處理之資料取決於您使用之功能及平台；單純瀏覽頁面本身並不會註冊名稱、連接通行密鑰或發布任何內容。您可在本網站瀏覽及發布頁面、申請名稱、以通行密鑰建立身分、登入、使用私密交換及刪除帳號。本 App 另提供連結檢查、見證聲明、護照聲明、名片與聯絡人、雲端備份及 creds Pro；自發行者接收憑證及向驗證者出示憑證之功能，僅於本 App 之開發者模式中提供。",
                {
                  "heading": "本政策不適用之範圍"
                },
                "本政策不適用於他人營運之服務，即使本服務與其連線亦同，例如中繼站、應用程式商店、通行密鑰及雲端儲存供應商、Bluesky 及其他 AT Protocol 服務、憑證發行者與驗證者，以及您連結或檢查之網站；該等服務適用其自身之政策。請將本政策與我們的「服務條款」一併閱讀。"
              ]
            },
            {
              "id": "definitions",
              "title": "2. 定義",
              "blocks": [
                "本政策所用下列用語，定義如下：",
                {
                  "list": [
                    "「本 App」：指 iPhone 及 Android 版 creds 行動應用程式 2.0 以上版本。",
                    "「本服務」：指位於 creds.id 之網站（下稱「本網站」）、本 App，以及我們為其營運之線上服務。",
                    "「身分」：指您透過本服務建立之密碼學身分，以 did:key 識別碼（下稱「DID」）及 Nostr 公鑰等公開識別碼表示。",
                    "「身分金鑰」：指您身分之私鑰，用以簽署您發布之內容，並授權您向我們提出之請求。",
                    "「復原助記詞」：指可據以還原您身分金鑰之一組字詞。",
                    "「通行密鑰」（Passkey）：指由您的裝置、瀏覽器或密碼管理工具（下稱「通行密鑰供應商」）保存之 WebAuthn 憑證，用於登入及解鎖您的 Root Vault。",
                    "「Root Vault」：指我們為使您得以通行密鑰登入而保存之復原助記詞加密紀錄。",
                    "「中繼站」（Relay）：指儲存及轉送 Nostr 事件之伺服器。除另有說明外，中繼站均由獨立第三方營運。",
                    "「頁面」：指您發布、並以您的身分金鑰簽署之公開個人檔案頁面。",
                    "「名稱目錄」：指我們將 creds.id 名稱對應至公鑰及中繼站清單之服務。",
                    "「查驗」：指本服務所執行之驗證，例如確認頁面所列連結載有頁面擁有者之 creds.id 標記；您就自己頁面所列連結選擇發布之查驗，為發布至中繼站之簽署聲明。",
                    "「見證聲明」：指經您選擇而發布、表示您已檢查他人頁面上某一連結之簽署聲明。",
                    "「裝置證明」：指由 Apple App Attest 或 Android Key Attestation 出具，證明某一聲明係由在真實硬體上執行之正版 creds App 所作成之證明。",
                    "「護照聲明」：指由您的裝置金鑰簽署、表示已針對您的公鑰讀取一枚通過被動驗證（passive authentication）之護照晶片之聲明。",
                    "「私密交換」：指將載有您所選資訊之加密訊息，傳送給您指定對象之功能。",
                    "「creds Pro」：指選用之付費訂閱方案；「Notary」：指 creds.id 為 creds Pro 訂閱者之頁面提供見證之服務。",
                    "「個人資料」：指與已識別或可識別之自然人有關之資訊，包括可連結至您之公鑰、DID、名稱及 IP 位址。"
                  ]
                }
              ]
            },
            {
              "id": "overview",
              "title": "3. 我們處理之個人資料類別",
              "blocks": [
                "本服務涉及之個人資料類別摘要如下；第 4 節至第 13 節逐項說明各功能之處理方式。",
                {
                  "list": [
                    "發布之內容：您的頁面及您發布之查驗、見證聲明與護照聲明，連同您的公鑰、簽章及簽署時間。此等內容為公開。",
                    "名稱目錄資料：您的 creds.id 名稱、公鑰及中繼站清單、該名稱之狀態與歷程，以及您經簽署之請求。",
                    "身分及 Root Vault 資料：您的公開識別碼；如您使用通行密鑰，另包括加密之 Root Vault 紀錄及與其一併保存之識別資料。",
                    "購買資料：如您使用 Notary，為與您的 DID 連結之商店購買識別碼、方案及其到期時間，但不包括您的付款資料。",
                    "通訊資料：您的電子郵件地址，以及您寄給我們之電子郵件與錯誤回報。",
                    "技術資料：IP 位址、請求之網址、請求時間、瀏覽器或裝置資訊及相關紀錄。",
                    "儲存於您的裝置或瀏覽器之資訊，例如名片、聯絡人、憑證、護照衍生欄位、私密交換紀錄、草稿及設定；除非您將其傳送給我們，我們無從取得。",
                    "來自第三方之資訊：Apple 或 Google 之購買確認，以及本服務自中繼站、Bluesky 及所連結網站取得之公開資訊。"
                  ]
                },
                "我們不蒐集健康、精確位置或生物特徵資料；護照照片及 Face ID 驗證僅在您的裝置上處理（見第 6 節及第 11 節）。"
              ]
            }
          ]
        },
        {
          "title": "各項功能的個人資料處理",
          "sections": [
            {
              "id": "public-content",
              "title": "4. 公開頁面與中繼站",
              "blocks": [
                {
                  "heading": "會公開之內容"
                },
                "您發布頁面時，您所填入之欄位，例如顯示名稱、自我介紹、連結、頭像、所列身分、徽章及版面，將連同您的公鑰、DID、簽章及簽署時間一併公開。您的 Nostr 個人檔案亦可能列出您的 creds.id 名稱及 DID。您發布之查驗、見證聲明及護照聲明同樣公開（見第 6 節）；年齡聲明（例如已滿 18 歲）亦同，本 App 僅於您確認後始予發布。請勿發布您希望保密之資訊，亦勿於欠缺合法依據時發布他人之資訊。",
                {
                  "heading": "頭像"
                },
                "來自 Bluesky 或連結之頭像，係以簽入您頁面之網址形式發布，本網站並透過我們的圖片代理服務載入該圖片（見第 15 節）。您自相簿選取之照片，會複製至本 App 在您手機上之儲存空間，不會簽入您的頁面；惟如您開啟雲端備份，該照片將納入加密備份（見第 10 節）。",
                {
                  "heading": "頁面之傳遞方式"
                },
                "頁面及聲明透過公共中繼站傳遞。本 App 及本網站預設使用由第三方營運之 relay.damus.io、nos.lol 及 relay.primal.net。訪客及應用程式會向中繼站請求您的公鑰及事件，以顯示及檢查您的頁面；中繼站營運者可看到此等請求及連線之 IP 位址。如您連結 Bluesky 帳號，本 App 亦會將您經簽署之頁面寫入您的 AT Protocol 資料庫（PDS），任何人均可於該處公開存取。",
                {
                  "heading": "還原帳號"
                },
                "如您在沒有頁面之裝置上以復原助記詞還原身分，本 App 會嘗試自中繼站及名稱目錄取回您的公開頁面；僅於找到該頁面且其與您的 DID 及名稱相符時，本 App 始會重新簽署並嘗試重新發布。",
                {
                  "heading": "他人持有之副本"
                },
                "他人可能複製、建立索引或保留公開內容。更新頁面、關閉 QR code 畫面、登出或提出刪除請求，均無法收回已傳遞之副本。"
              ]
            },
            {
              "id": "directory",
              "title": "5. 名稱目錄",
              "blocks": [
                "如您申請 creds.id 名稱，名稱目錄將處理下列資料：",
                {
                  "list": [
                    "名稱及其指向之公鑰",
                    "您的中繼站清單",
                    "名稱之狀態，及其建立、更新或釋出之時間",
                    "更名及轉址資訊，包括轉址目標及其到期時間",
                    "名稱改綁至其他金鑰之次數，及最近一次改綁之時間"
                  ]
                },
                "名稱由 3 至 30 個小寫英文字母及數字組成，每一公鑰同一時間僅能持有一個使用中之名稱。部分名稱為保留字，例如網站路徑、品牌名稱、管理及郵件相關用語與平台名稱。您每 90 天得更名一次，舊名稱將轉址至新名稱，為期 90 天。",
                "名稱目錄為公開。任何人均可查詢名稱指向之公鑰及中繼站；名稱之公開歷程會顯示其狀態、轉址到期時間，以及其改綁至其他金鑰之次數及最近一次改綁之時間。目錄回應最長可能快取 5 分鐘。",
                "名稱紀錄並無排定之刪除時程。更名或釋出後，該紀錄仍與您的金鑰連結，且僅該金鑰得再次申請該名稱；刪除帳號後，該紀錄仍予保留，但不再連結任何金鑰（見第 22 節）。我們保留此等紀錄，係為防止冒用，並使訪客得知名稱已改綁至其他金鑰。",
                "註冊、更名、釋出或復原名稱之請求，均須以您的身分金鑰簽署。名稱目錄會記錄每一請求，包括經簽署之請求、操作類型、名稱、公鑰及時間。紀錄逾 90 天者每小時清除；您刪除帳號時，以您的金鑰簽署之紀錄亦會刪除。此 90 天期間僅適用於該操作紀錄。"
              ]
            },
            {
              "id": "checks-witnesses",
              "title": "6. 連結檢查、見證聲明與護照聲明",
              "blocks": [
                {
                  "heading": "檢查連結"
                },
                "本 App 檢查頁面上之連結時，係由您的手機自行擷取所連結之公開個人檔案或網站，並尋找頁面擁有者之 creds.id 標記；因此該網站會收到來自您手機之請求，包括您的 IP 位址。除非您選擇發布，不會公開任何內容。本 App 於前景執行時，約每 30 天會重新檢查您已發布查驗所對應之連結。",
                {
                  "heading": "查驗與見證聲明"
                },
                "如您為自己頁面上之連結加上查驗，或見證他人頁面上之連結，本 App 會將一則簽署聲明發布至公共中繼站，任何人均可看到您檢查過該頁面。就 creds Pro 訂閱者而言，確認查驗亦可能將頁面傳送至 Notary（見第 12 節）。每則聲明包含：",
                {
                  "list": [
                    "所檢查之連結及 creds.id 名稱",
                    "頁面擁有者之公鑰及您自己的公鑰",
                    "您的手機檢查該連結之時間",
                    "一份裝置證明"
                  ]
                },
                {
                  "heading": "裝置證明"
                },
                "在 iPhone 上，本 App 向 Apple 之 App Attest 服務取得裝置證明，並將金鑰識別碼及由您的 Nostr 公鑰衍生之挑戰值（challenge）傳送給 Apple。在 Android 上，該證明由手機以硬體保護之 Keystore 產生，並鏈結至 Google 之根憑證；本 App 不會為此與 Google 聯絡。裝置證明表示該聲明係由在真實硬體上執行之正版 creds App 作成，並不表示您是誰，亦非不同人數之計算。",
                {
                  "heading": "護照聲明"
                },
                "如您在支援 NFC 之手機上以本 App 掃描護照，晶片會在您的手機上讀取及驗證。護照上之姓名、號碼、照片及其他晶片資料，不會傳送給我們，亦不會公開。本 App 會將部分護照衍生欄位（例如姓名及國籍）加密儲存於您的手機，使您得選擇透過私密交換分享（見第 7 節）。",
                "其後，您得發布一則由您的裝置金鑰簽署之護照聲明，表明已針對您的公鑰讀取一枚通過被動驗證之晶片、持有人於讀取時是否已滿 18 歲（由您的手機依晶片上之出生日期計算），以及讀取與簽署之時間。本 App 約每 30 天重新簽署一次。僅於您選擇加入計數時，聲明始包含護照 nullifier；此值由晶片資料衍生，發照國或任何持有該晶片資料者均可計算並將其連結至您的公鑰。護照聲明並非任何政府或我們所為之身分驗證。",
                {
                  "heading": "於本網站上之檢查"
                },
                "本網站在您的瀏覽器中檢查已發布之聲明。為確認 Android 金鑰是否遭撤銷，本網站會透過 creds.id 取得 Google 之公開撤銷清單，且不傳送任何個別憑證。"
              ]
            },
            {
              "id": "private-exchange",
              "title": "7. 私密交換",
              "blocks": [
                "私密交換使您得將聯絡資料、選定之護照衍生欄位或憑證傳送給您指定之對象，並得向他人請求此類資訊。護照衍生欄位（例如姓名或國籍）須經您於同意畫面確認後始會傳送。訊息亦可能附上您已發布頁面之副本，以便收件人確認寄件者。",
                "訊息於您的裝置上以 Nostr NIP-44 及 gift wrap 格式加密，並經由中繼站傳遞，不經過我們的伺服器。訊息內容係為收件人加密，但中繼站仍可看到連線之 IP 位址、收件人之公鑰及外層信封上之時間。您預設於 nos.lol 及 relay.primal.net 接收訊息，您寄出之訊息則送至收件人所公告之中繼站。",
                "為使他人得以聯絡您，本 App（於前景執行時）及本網站（於您登入後）可能發布您接收訊息之中繼站清單。該清單為公開。",
                "本 App 會將您的交換紀錄加密儲存於您的手機。本網站會在您的瀏覽器儲存空間中，保存您所寄出內容之加密紀錄及相關中繼站事件之識別碼；已解鎖之金鑰及收到之訊息僅保存於記憶體中。",
                "資訊一經送達，即由收件人控制。收件人得保存、複製或轉寄，您無法收回。"
              ]
            },
            {
              "id": "browser-storage",
              "title": "8. 瀏覽器儲存與通行密鑰",
              "blocks": [
                {
                  "heading": "本網站在您的瀏覽器中保存之資料"
                },
                "本網站使用您瀏覽器之 local storage 保存：",
                {
                  "list": [
                    "頁面草稿及其來源與擁有者資訊",
                    "您的語言及主題偏好",
                    "等待上傳之加密 Root Vault 紀錄",
                    "第 7 節所述之私密交換紀錄"
                  ]
                },
                "草稿於您離開頁面後仍可能保留，且未經加密。現行網站不會寫入 IndexedDB，但舊版網站可能曾在其中留下受通行密鑰保護之身分資料。清除瀏覽器中之網站資料，可移除上述本機副本，但不會刪除我們保存之紀錄或通行密鑰供應商保存之副本。",
                {
                  "heading": "以通行密鑰建立身分及登入"
                },
                "您於本網站以相容之通行密鑰（例如 Apple 或 Google 之通行密鑰）建立身分時，您的瀏覽器會產生復原助記詞，以該通行密鑰之金鑰材料加密後，作為 Root Vault 紀錄上傳給我們（見第 9 節）。登入時，您的瀏覽器以由通行密鑰衍生之定位碼取得該紀錄，於本機解密，並將已解鎖之身分保存於記憶體中以簽署請求。",
                "同一身分之各通行密鑰以擁有者索引相互連結，使您得列出、重新命名及移除；通行密鑰名稱僅以加密形式保存。您的通行密鑰供應商可能依其自身之設定及政策，在您的各裝置間同步通行密鑰。我們無法補發遺失之復原助記詞，亦無法保證您在遺失通行密鑰後仍能存取。"
              ]
            },
            {
              "id": "mobile-vault",
              "title": "9. 身分金鑰與加密之 Root Vault",
              "blocks": [
                {
                  "heading": "在您的手機上"
                },
                "本 App 將您的復原助記詞、Nostr 金鑰及保護其加密儲存空間之金鑰，保存於裝置之安全儲存空間：在 iPhone 上為鑰匙圈（Keychain），在 Android 上為以 Keystore 保護之儲存空間。在 iPhone 上，您的復原助記詞可透過 iCloud Keychain 同步；本 App 為您的身分進行簽署之金鑰，亦可能以 iCloud Keychain 可同步之項目保存，視您的 Apple 帳號設定而定。",
                {
                  "heading": "Root Vault 紀錄"
                },
                "如您於本 App 連接通行密鑰，或於本網站建立身分，我們將保存一筆 Root Vault 紀錄，內容包括：",
                {
                  "list": [
                    "您的復原助記詞之密文；如您另行匯入 Nostr 私鑰，亦包括該私鑰之密文",
                    "將您通行密鑰之憑證識別碼雜湊後衍生之定位碼",
                    "用以連結您身分各通行密鑰之擁有者秘密值（owner secret）雜湊值",
                    "您的根 DID，我們可以讀取",
                    "加密之通行密鑰中繼資料：其名稱、憑證識別碼、平台、裝置標籤、建立時間及驗證器型號（AAGUID）",
                    "紀錄之版本及建立時間"
                  ]
                },
                "您的復原助記詞係於您的裝置上，以由通行密鑰衍生之金鑰加密及解密，因此 Root Vault 之設計使我們無法讀取其內容。列出您的紀錄須提供擁有者秘密值，寫入或刪除紀錄另須以您的根身分簽署。紀錄不會自動到期：每筆紀錄均保存至您移除該通行密鑰或刪除帳號為止。較舊且從未加入擁有者索引之紀錄，於您刪除帳號時可能無法找到；如您認為仍有此類紀錄，請與我們聯絡。",
                "裝置安全儲存空間、iCloud Keychain 及 Root Vault 為不同之儲存位置，Root Vault 亦有別於您的名片及聯絡人之雲端備份（見第 10 節）。加密可降低資料外洩之風險，但不保證可防範所有入侵或遺失。"
              ]
            },
            {
              "id": "mobile-backups",
              "title": "10. 手機上的資料、雲端備份與同步",
              "blocks": [
                {
                  "heading": "本 App 儲存之資料"
                },
                "本 App 將您的設定、頁面及草稿資料、名片、聯絡人、憑證、私密交換紀錄、護照衍生欄位、通行密鑰清單及 creds Pro 狀態，加密儲存於您的手機，名片及聯絡人並另行加密。本 App 之檔案亦可能包括您的頭像照片、圖片、Wallet 票卡及匯出之檔案。本 App 更新您已儲存之頁面時，會向中繼站查詢其公鑰；「最近更新」清單則於您的手機上計算。",
                {
                  "heading": "雲端備份"
                },
                "雲端備份預設為關閉。如您開啟，本 App 會依您的平台，將加密備份存放於您自己的 iCloud Drive 或 Google Drive，並可能用以同步您的各裝置。備份內容包括：",
                {
                  "list": [
                    "您的名片、聯絡人及憑證",
                    "您的裝置證明",
                    "您的頁面及個人檔案資料，以及公開頁面之快照",
                    "儲存於本 App 之頭像照片",
                    "選定之偏好設定，例如您分享哪些欄位"
                  ]
                },
                "備份不包含您的身分金鑰。備份以由您的復原助記詞衍生之金鑰進行 AES-GCM 加密，因此還原時須使用該復原助記詞。自動備份之間隔至少 6 小時，本 App 並會盡力保留最近 3 份備份。",
                "使用 Google Drive 時，本 App 會請求 drive.file 權限，該權限僅及於本 App 建立或開啟之檔案；您登入時，本 App 會取得您的 Google 帳號電子郵件地址。在 iPhone 上，如 iCloud Drive 無法使用，備份可能暫存於本 App 在您手機上之儲存空間。您可透過您的供應商管理或刪除雲端副本。"
              ]
            },
            {
              "id": "permissions",
              "title": "11. 裝置權限",
              "blocks": [
                "本 App 於您使用有此需要之功能時，始請求存取相應之裝置功能。您可隨時於裝置設定中變更權限；拒絕某項權限，僅會使相關功能無法使用。",
                {
                  "list": [
                    "相機：用於掃描 QR code 及讀取護照之機器可判讀區（MRZ）。影像於您的手機上處理。",
                    "NFC：用於讀取護照晶片，僅於您進行至該步驟時使用。",
                    "聯絡人：您匯入聯絡人時，用於讀取其姓名、電子郵件地址、電話號碼、公司、職稱及照片。在 iPhone 上，您可僅允許存取所選聯絡人。匯入之聯絡人儲存於本 App；如您開啟雲端備份，亦納入加密備份。",
                    "相簿：用於選取一張照片作為頭像。在 Android 上，本 App 使用系統照片選擇器，不會請求廣泛之媒體存取權限。",
                    "Face ID 及其他生物辨識：用於保護您的金鑰及敏感操作，包括刪除帳號前之另行驗證。驗證由作業系統執行，本 App 僅會得知驗證是否成功。"
                  ]
                },
                "本 App 不使用您的位置、麥克風、藍牙或推播通知。"
              ]
            },
            {
              "id": "purchases",
              "title": "12. creds Pro 與 Notary",
              "blocks": [
                {
                  "heading": "購買"
                },
                "creds Pro 為年訂閱方案，透過 App Store 或 Google Play 銷售，價格以商店顯示者為準；其功能內容見「服務條款」。付款由商店處理，您的付款資料亦由商店保存，我們不會取得。本 App 透過商店之購買介面，直接向 App Store 或 Google Play 確認您的訂閱。無法連線至商店時，本 App 會於最近一次確認之訂閱期間結束後，最長再保留 creds Pro 功能 14 天；但商店已回報訂閱結束者，不適用之。",
                "僅於您使用 Notary 時，本 App 始會向我們申請授權，並傳送經您的身分簽署之 DID、平台及商店購買識別碼。我們透過 App Store Server API 或 Google Play Developer API 驗證該筆購買，且不會向其傳送您的 DID；驗證後，我們核發有效期間最長 7 天、且不晚於商店所回報到期時間之授權。",
                "我們於核發授權時建立購買綁定，內容包括購買識別碼（Apple 之原始交易識別碼或 Google 之購買 token，並標示平台）、您的 DID、方案、到期時間及綁定時間，保存至您刪除帳號或綁定經移除為止。同一筆購買須自首次綁定或上次改綁之日起滿 30 天，始得改綁至其他身分；但綁定已移除者（例如因您刪除帳號），不在此限。",
                {
                  "heading": "Notary 見證服務"
                },
                "如符合條件，creds Pro 訂閱者確認自己連結之查驗時，本 App 會自動將包含經簽署之公開頁面、creds.id 名稱及授權之請求傳送至 Notary，不另行要求確認。Notary 會自行擷取所連結之公開個人檔案，並於檢查成功後，可能將其自身之簽署聲明發布至公共中繼站。"
              ]
            },
            {
              "id": "support",
              "title": "13. 客服請求與錯誤回報",
              "blocks": [
                {
                  "heading": "電子郵件"
                },
                "如您寄信至 gm@creds.id，我們會處理您的電子郵件地址、訊息內容、附件及相關往來通訊，以處理您的請求。我們的 creds.id 信箱由 Apple 透過 iCloud Mail 提供，錯誤回報則轉寄至由 Google 提供之信箱（Gmail）。請勿寄送您的復原助記詞、私鑰或通行密鑰之機密資料；我們絕不會向您索取。",
                {
                  "heading": "錯誤回報"
                },
                "發生錯誤時，本 App 可草擬一封寄至 err@creds.id 之錯誤回報。除非您自行以郵件 App 寄出，不會傳送任何內容；寄出前您可檢視及修改草稿。草稿包含：",
                {
                  "list": [
                    "時間、畫面標籤及簡短摘要",
                    "錯誤代碼、原始錯誤訊息及其技術追蹤資訊",
                    "本 App 之版本與建置編號、您的平台及系統版本"
                  ]
                },
                "草稿不包含您的名片、聯絡人或憑證。"
              ]
            }
          ]
        },
        {
          "title": "利用目的與資料分享",
          "sections": [
            {
              "id": "purposes-legal-bases",
              "title": "14. 利用目的與法律依據",
              "blocks": [
                "我們僅於本政策所述目的範圍內處理個人資料。如適用之法律（例如 GDPR 或英國 GDPR）要求具備法律依據，我們所依據者如下：",
                {
                  "list": [
                    "履行契約：依「服務條款」提供您所請求之本服務，例如發布及顯示頁面、營運名稱目錄、保存您的 Root Vault、為 creds Pro 訂閱者營運 Notary（包括驗證其購買），以及刪除您的帳號。",
                    "正當利益：維護本服務之安全並防止濫用，包括限制請求頻率、請求紀錄、名稱目錄操作紀錄及防重送機制；保存名稱歷程，避免訪客於名稱改綁新金鑰時受誤導；診斷您回報之問題；以及提出、行使法律上之請求或進行抗辯。您得依第 21 節提出異議。",
                    "同意：於我們請求您同意時，例如裝置權限，或發布年齡聲明、納入護照 nullifier、透過私密交換傳送護照衍生欄位等選擇性揭露。您得隨時撤回同意，但不影響撤回前之處理。",
                    "法定義務：遵守適用法律、回應主管機關之合法要求，以及保存法律所要求之紀錄。"
                  ]
                },
                {
                  "heading": "我們不從事之行為"
                },
                "我們不販售個人資料，不將其用於廣告，亦不為跨情境行為廣告而分享個人資料。我們不對您進行側寫（profiling），亦不作成僅基於自動化處理、對您產生法律效果或類似重大影響之決定。驗證簽章、購買及護照晶片、封鎖保留名稱及限制請求頻率等自動化技術檢查，僅決定某項操作是否成功，並不評估您個人。"
              ]
            },
            {
              "id": "hosting",
              "title": "15. 服務提供者、主機服務與請求資訊",
              "blocks": [
                {
                  "heading": "服務提供者"
                },
                "下列服務提供者受我們委託處理個人資料：",
                {
                  "list": [
                    "Cloudflare：本網站及我們線上服務之主機服務（Pages 及 Workers）、D1 資料庫、Durable Objects、快取、請求頻率限制及請求紀錄；",
                    "Apple：透過 iCloud Mail 提供我們的 creds.id 電子郵件；",
                    "Google：提供接收轉寄錯誤回報之 Gmail 信箱。"
                  ]
                },
                "Apple 及 Google 作為 App Store 及 Google Play 之營運者，依其自身之條款及隱私權政策處理我們的購買驗證請求。",
                {
                  "heading": "請求資訊"
                },
                "傳送至我們服務之請求，會帶有您的 IP 位址及技術資訊，例如所請求之網址、時間及您的瀏覽器或裝置類型；我們及 Cloudflare 使用此等資訊提供本服務、排除問題及防止濫用：",
                {
                  "list": [
                    "我們的 API 限制每一 IP 位址每分鐘最多 100 次請求。",
                    "名稱註冊及復原合計限制每一 IP 位址每分鐘 5 次請求。此等計數器以 IP 位址為鍵值記錄請求時間，並於最後一次請求約 60 秒後清除。",
                    "Cloudflare 之 Workers observability 會記錄傳送至我們 API 之請求；此等紀錄依 Cloudflare 之設定保存一段有限期間。"
                  ]
                },
                {
                  "heading": "我們代為擷取之資源"
                },
                "部分公開資源由我們的伺服器擷取，因此相關網站收到之請求來自 creds.id，而非您的瀏覽器。擷取結果僅快取一段有限期間：",
                {
                  "list": [
                    "外部頭像圖片：最長 7 天",
                    "依名稱及中繼站上之頁面產生之頁面分享預覽：60 秒",
                    "YouTube 頻道查詢：7 天；頻道動態：30 分鐘；影片縮圖：24 小時",
                    "Google 之 Android 金鑰證明公開撤銷清單：24 小時",
                    "名稱目錄回應：最長 5 分鐘"
                  ]
                },
                "本機優先之設計並不會免除此等網路處理。"
              ]
            },
            {
              "id": "tracking",
              "title": "16. Cookie、廣告與分析",
              "blocks": [
                "本網站不設定應用程式 cookie，亦未使用任何廣告、訪客分析或追蹤指令碼；網站字型隨網站一併提供，並使用第 8 節所述之瀏覽器儲存空間。本 App 未內建任何廣告、分析、當機回報、歸因或行銷用之軟體開發套件（SDK）。",
                "頁面上之 YouTube 或 Spotify 項目，須經您點按後始會載入，並由 youtube-nocookie.com 或 open.spotify.com 依其自身政策提供。第三方網站、中繼站、通行密鑰供應商及雲端儲存供應商，可能使用其自身之 cookie 或儲存空間。",
                "由於我們不會跨其他網站或應用程式追蹤您，「請勿追蹤」（Do Not Track）及「全球隱私控制」（Global Privacy Control）訊號不會改變本服務之運作方式。無論如何，我們均不販售個人資料，亦不為跨情境行為廣告而分享個人資料。"
              ]
            },
            {
              "id": "third-parties",
              "title": "17. 第三方服務與資料揭露",
              "blocks": [
                {
                  "heading": "您的裝置連線之服務"
                },
                "視所使用之功能，您的裝置會直接連線至非由我們營運之服務。各該服務會收到該功能所需之資訊（包括您的 IP 位址），並依其自身政策處理：",
                {
                  "list": [
                    "中繼站：用於讀取及發布頁面與聲明，並傳遞私密交換訊息；",
                    "Bluesky 及 AT Protocol 服務（如您連結帳號）：本 App 透過 DNS、plc.directory 或您 Bluesky 帳號名稱（handle）所屬之網域找出您的 PDS 及授權伺服器，以 OAuth（範圍為「atproto transition:generic」）登入，將取得之 token 保存於手機之安全儲存空間，並將您經簽署之頁面寫入您的 PDS；查詢頭像時會連線至 public.api.bsky.app；",
                    "由 Cloudflare 及 Google 營運之 DNS-over-HTTPS 解析服務，以及透過 Cloudflare Ethereum 閘道與 PublicNode 進行之 Ethereum Name Service 查詢，用於檢查頁面所列之網域及名稱；",
                    "您檢查、匯入或預覽之網站，例如 GitHub、X 或 Linktree；預覽結果僅儲存於您的手機，匯入憑證時亦可能載入其發行者之中繼資料及標誌；",
                    "iPhone 上之 Apple App Attest、用於購買之 App Store 或 Google Play，以及用於雲端備份之 Google 登入與 Google Drive，或 iCloud Drive；",
                    "您建立或使用通行密鑰時之通行密鑰供應商；",
                    "僅限開發者模式之憑證發行者及驗證者：本 App 會向發行者傳送授權碼或預先授權碼、必要時之 PIN 碼及您 DID 之證明；就您核准之出示請求，則向驗證者傳送經簽署之出示內容，其中包含您的 DID、經您核准之憑證，以及 nonce 與有效期間等請求細節。"
                  ]
                },
                "您於本網站瀏覽頁面時，您的瀏覽器亦可能連線至中繼站、DNS 解析服務、Ethereum Name Service 提供者、Bluesky 及 GitHub，以檢查該頁面所列之身分。",
                {
                  "heading": "依法揭露及權利保護"
                },
                "如我們善意相信，依法律、法院命令或主管機關具拘束力之要求須予揭露，或揭露係為保護使用者、公眾或 Savori 之權利、財產或安全，或為防止詐欺或濫用所必要，我們得揭露我們控制之個人資料。僅存在於您裝置上之資訊，我們無從揭露；經加密致我們無法讀取之紀錄，我們亦無法揭露其內容。",
                {
                  "heading": "企業交易"
                },
                "如 Savori 進行合併、收購、融資、組織重整、資產出售或進入破產程序，我們控制之個人資料可能移轉予承受者；我們將要求承受者依本政策保護該等資料，並於法律要求時通知您。",
                {
                  "heading": "不販售個人資料"
                },
                "我們不販售或出租個人資料，亦不將其揭露予第三方供其自身行銷之用。除本政策所述情形及依您指示者（例如發布資訊或將資訊傳送給您指定之對象）外，我們不與第三方分享個人資料。"
              ]
            },
            {
              "id": "international",
              "title": "18. 跨境傳輸",
              "blocks": [
                "我們的服務提供者（包括 Cloudflare、Apple 及 Google）於美國及其營運所在之其他國家處理個人資料。Cloudflare 透過其全球網路之資料中心處理請求，因此您的請求可能於您所在國家以外之地區處理。我們的團隊可能自臺灣存取個人資料。上述國家之個人資料保護法規，可能與您所在地不同。",
                "如您居住地之法律限制個人資料之跨境傳輸，我們僅於該法律允許之範圍內傳輸個人資料。您可與我們聯絡，瞭解所適用之保護措施。",
                "您發布至中繼站之內容，以及您傳送給指定對象之資訊，可能由我們無法控制之人在全球各地儲存及傳布。"
              ]
            }
          ]
        },
        {
          "title": "保存、安全與您的權利",
          "sections": [
            {
              "id": "retention",
              "title": "19. 保存期間",
              "blocks": [
                "我們僅於本政策所述目的所需期間內保存個人資料；但法律要求或允許保存更長期間者，例如為提出、行使法律上之請求或進行抗辯，不在此限。具體而言：",
                {
                  "list": [
                    "名稱紀錄：未設定刪除期限，更名、釋出或刪除帳號後亦同（見第 5 節）。",
                    "名稱目錄操作紀錄：逾 90 天者每小時清除；您刪除帳號時，以您的金鑰簽署之紀錄亦會刪除。",
                    "為防止請求遭重送而保存之簽署請求識別碼：於到期後每小時清除。",
                    "名稱註冊及復原之請求頻率計數器：於最後一次請求約 60 秒後清除。",
                    "Root Vault 紀錄：保存至您移除該通行密鑰或刪除帳號為止（較舊紀錄見第 9 節）。",
                    "creds Pro 購買綁定：保存至您刪除帳號或解除綁定為止；每份授權之有效期間最長 7 天。",
                    "Notary 排程資料：使用 Notary 之訂閱者之 DID、Nostr 公鑰、creds.id 名稱、待重新查驗之連結及授權到期時間；於授權到期後之首次排程查驗時刪除（查驗約每 30 日一次）。",
                    "快取資源：依第 15 節所列期間。",
                    "請求紀錄：我們於 Cloudflare 上之 API 服務保存 7 天；Notary 不保存請求紀錄；其他請求資料由主機服務供應商依其設定處理。",
                    "電子郵件及錯誤回報：於處理所需期間內保存，其後僅於安全、紀錄保存及法定義務所需範圍內保存。"
                  ]
                },
                "僅儲存於您的裝置、瀏覽器或您自己雲端儲存空間之資訊，會保留至您或該供應商刪除為止；就雲端備份而言，本 App 會盡力保留最近 3 份。中繼站上及收件人持有之副本，由各該當事人自行處理。"
              ]
            },
            {
              "id": "security",
              "title": "20. 安全措施",
              "blocks": [
                "我們依個人資料之性質，採取適當之技術措施予以保護，包括：",
                {
                  "list": [
                    "傳輸過程使用 HTTPS 及安全 WebSocket（WSS），本網站並採用 HTTP 嚴格傳輸安全（HSTS）、內容安全政策（CSP）、no-referrer 政策，以及相機、麥克風與位置存取之限制；",
                    "以由您的通行密鑰衍生（WebAuthn PRF）之 AES-GCM 金鑰，於您的裝置端加密 Root Vault，通行密鑰中繼資料並另行加密；",
                    "本 App 之加密儲存空間、以 AES-GCM 加密之備份、iPhone 鑰匙圈及 Android Keystore，以及以 NIP-44 加密之私密交換訊息；",
                    "經簽署之請求：名稱目錄之變更須具有效之 Nostr 簽章（NIP-98）；寫入或刪除 Root Vault 紀錄及移除 creds Pro 購買綁定，須由您的根身分以 ES256 簽署，該簽章綁定特定請求且僅於數分鐘內有效，刪除請求並受防重送保護；",
                    "請求頻率及請求大小之限制；",
                    "連結檢查及預覽僅使用 HTTPS、拒絕明示之本機或私有網路位址，並逐一檢查每次轉址；",
                    "驗證裝置證明中之 Apple 及 Google 憑證鏈。"
                  ]
                },
                "任何傳輸或儲存方式均非絕對安全，我們無法保證資訊之安全。請妥善保護您的復原助記詞、裝置及通行密鑰供應商帳號：任何取得您復原助記詞之人，均可控制您的身分。如我們知悉影響我們控制之個人資料之外洩事件，將於法律要求時通知您及相關主管機關。"
              ]
            },
            {
              "id": "rights-retention",
              "title": "21. 您的選擇與權利",
              "blocks": [
                {
                  "heading": "您的選擇"
                },
                "發布哪些內容由您決定，您亦可隨時更新或替換您的頁面。您並可管理裝置權限、雲端備份及通行密鑰、清除瀏覽器儲存空間、於您的 Bluesky 帳號撤銷本 App 之存取權限，以及透過應用程式商店取消 creds Pro。移除本 App 或清除瀏覽器並不會刪除所有副本，且部分 App 重設操作會保留您的身分金鑰。",
                {
                  "heading": "您的權利"
                },
                "依適用於您之法律，您可能享有下列權利：",
                {
                  "list": [
                    "查詢您的個人資料並取得其複本，包括以可攜之格式取得",
                    "更正或補充不正確之個人資料",
                    "請求刪除您的個人資料",
                    "限制處理或對處理提出異議，包括對基於正當利益之處理提出異議",
                    "隨時撤回同意",
                    "向個人資料保護主管機關提出申訴"
                  ]
                },
                "第 24 節另就臺灣、歐洲及美國提供補充說明。",
                {
                  "heading": "行使權利之方式"
                },
                "許多權利可直接於本服務中行使，例如編輯頁面、移除通行密鑰或刪除帳號。其他請求，請寄信至 gm@creds.id，並註明相關之名稱或公鑰。由於帳號係以金鑰而非電子郵件地址識別，我們於處理請求前，可能要求您證明您控制該身分，例如以該身分簽署一則訊息。我們將於適用法律規定之期間內回覆。我們無法存取僅儲存於您裝置上之資訊；就加密紀錄，我們得提供或刪除該紀錄，但無法讀取其內容。",
                {
                  "heading": "刪除之限制"
                },
                "與我們聯絡本身並不會刪除任何資料。中繼站上之內容、他人持有之聲明，以及您已傳送給收件人之資訊，均非我們所能控制，我們無法保證其移除。雲端備份及通行密鑰，須向各該供應商管理。"
              ]
            },
            {
              "id": "account-deletion",
              "title": "22. 刪除帳號",
              "blocks": [
                {
                  "heading": "於本 App 刪除"
                },
                "請於本 App 前往「設定」→「刪除帳號」。您確認並完成裝置所要求之驗證（例如 Face ID、指紋或裝置密碼）後，本 App 會使用您手機上之金鑰執行下列步驟：",
                {
                  "list": [
                    "向其預設中繼站發布空白替代內容及 Nostr 刪除請求（NIP-09），對象為本 App 以您的金鑰發布之各類事件，例如您的頁面、查驗及見證聲明，並於適用時包括其發布之收件中繼站清單；另自您的 Nostr 個人檔案移除您的 creds.id 名稱及所有 did: 別名（包括其他 App 加入者），其他欄位維持不變；",
                    "解除您的金鑰所持有之所有 creds.id 名稱之連結，清除其中繼站及轉址設定，並刪除以您的金鑰簽署之名稱目錄操作紀錄；",
                    "刪除您擁有者索引中之所有 Root Vault 紀錄，包括於本網站新增之通行密鑰之紀錄；",
                    "刪除您的 creds Pro 購買與您身分間之綁定；",
                    "自 2.0.2 版起，使用您手機上之 Bluesky 工作階段刪除您 PDS 中之頁面副本，並撤銷本 App 之 Bluesky 授權。如您的頁面連結 Bluesky 帳號，而此手機上沒有 Bluesky 工作階段，兩項步驟均須由您至 Bluesky 自行處理。如此手機上之 Bluesky 登入已失效，您須自行刪除頁面副本；如服務提供者不支援撤銷授權，您須自行撤銷；",
                    "最後，清除手機上之身分金鑰、名片、聯絡人、憑證、設定、檔案、快取及 Bluesky 工作階段，並嘗試刪除經 iCloud Keychain 同步之復原助記詞。"
                  ]
                },
                "如任一線上步驟失敗，本 App 會告知是哪一步驟，保留您的金鑰及資料，並讓您重試。無資料可刪除之步驟，會標示為無項目。如無線上步驟失敗，且本 App 已清除其在您手機上之資料，即會顯示帳號已刪除，並於仍有步驟須自行處理時，提示您前往 Bluesky。",
                {
                  "heading": "於本網站刪除"
                },
                "請前往 creds.id/delete-account，並以該帳號之通行密鑰登入。本網站會以您的金鑰執行上述 Nostr、名稱目錄、Root Vault 及 creds Pro 購買綁定之處理步驟。收件中繼站清單僅於查得之最新清單與此瀏覽器為該帳號發布並記錄之清單相符時，一併處理。Bluesky 相關步驟須透過您的 Bluesky 服務提供者辦理。本網站隨後清除該瀏覽器中之草稿、待上傳項目、私密交換紀錄及登入狀態。本網站無法清除您手機上之資料，亦不會清除語言與主題偏好或舊版網站留在 IndexedDB 中之資料；請清除瀏覽器中之網站資料以移除之。",
                {
                  "heading": "刪除請求之驗證"
                },
                "每一會變更我們紀錄之帳號刪除請求，均以該帳號自身之金鑰簽署，僅於數分鐘內有效，且僅能使用一次。我們不會僅憑一封電子郵件即刪除帳號。如您同時遺失本 App 及通行密鑰，請寄信至 gm@creds.id，我們將說明如何以復原助記詞簽署請求。如無金鑰，任何人（包括我們）均無法證明僅以您的金鑰識別之紀錄屬於您，因此我們無法刪除該等紀錄；其他資料（例如您寄給我們之電子郵件），依第 21 節處理。",
                {
                  "heading": "刪除後仍會保留之資料"
                },
                {
                  "list": [
                    "您原有之名稱，會以不連結任何金鑰之紀錄留存於名稱目錄，7 天內任何人均不得註冊。其後任何金鑰（包括您原本之金鑰）均得依一般規則註冊，並無優先權；該名稱之公開歷程會顯示其曾重新綁定。",
                    "中繼站由他人營運，我們無法保證其會依刪除請求處理。訪客、應用程式、快取或您曾分享資訊之對象已取得之副本，無法收回。",
                    "請求紀錄依主機服務供應商之設定保存一段有限期間。",
                    "如您於本網站、使用本 App 2.0.2 以前之版本，或在沒有 Bluesky 工作階段之手機上刪除帳號，您 PDS 中現有之頁面副本及本 App 尚未撤銷之授權均會保留。於上述情形，或本 App 提示您前往 Bluesky 處理任一步驟時，請洽您的 Bluesky 服務提供者，刪除仍保留之頁面副本或撤銷仍有效之授權。",
                    "您 iCloud Drive 或 Google Drive 中之備份、您抄寫或匯出之復原助記詞，以及通行密鑰供應商保存之通行密鑰，均由您控制；請於各該處移除。",
                    "您與我們往來之電子郵件，不會因此流程而刪除；如需刪除，請與我們聯絡。"
                  ]
                },
                {
                  "heading": "訂閱"
                },
                "刪除帳號不會取消 creds Pro 訂閱。請於 App Store 或 Google Play 之訂閱設定中取消，否則商店將繼續收費。Apple 及 Google 會依其政策保存其自身之購買紀錄。"
              ]
            },
            {
              "id": "minors",
              "title": "23. 兒童與未成年人",
              "blocks": [
                "您須年滿 13 歲始得使用本服務；如您居住地法律就使用此類服務或同意個人資料之處理另定較高之最低年齡，您須達該年齡。如您未滿所在地之成年年齡，須經您的法定代理人同意，始得使用本服務。",
                "本服務並非以未滿 13 歲之兒童為對象，我們亦不會在知情之情況下蒐集其個人資料。我們不驗證使用者之年齡；護照聲明中之「已滿 18 歲」值，係由本 App 依晶片資料於您的手機上計算，並非我們所為之年齡驗證。如您認為有兒童向我們提供個人資料，或未成年人之資訊遭不當公開，請寄信至 gm@creds.id，我們將就我們控制之資料採取可行之措施。"
              ]
            },
            {
              "id": "regional",
              "title": "24. 地區補充揭露",
              "blocks": [
                {
                  "heading": "臺灣"
                },
                "依個人資料保護法第 8 條規定，茲告知下列事項：",
                {
                  "list": [
                    "蒐集者名稱：Savori Inc.",
                    "蒐集之目的：〇六九 契約、類似契約或其他法律關係事務；〇九〇 消費者、客戶管理與服務；一三五 資（通）訊服務；一三六 資（通）訊與資料庫管理；一四八 網路購物及其他電子商務服務。",
                    "個人資料之類別：C001 辨識個人者（例如電子郵件地址、公鑰與 DID、名稱、IP 位址及帳號識別碼）；C002 辨識財務者（例如商店購買識別碼）；C011 個人描述（例如您選擇發布之「已滿 18 歲」聲明）；C091 資料主體所取得之財貨或服務（例如您的 creds Pro 方案及其到期時間）。",
                    "個人資料利用之期間：特定目的存續期間，以及第 19 節所列之保存期間。",
                    "個人資料利用之地區：臺灣，以及我們的服務提供者所在或處理資料之國家，例如美國（見第 18 節）。",
                    "個人資料利用之對象：Savori 及受託處理者（見第 15 節）；我們驗證購買時之 Apple 或 Google；您使用功能時，您的裝置所聯絡之第三方（見第 17 節）；您發布之內容，其對象為公眾。",
                    "個人資料利用之方式：以電子方式處理，包括自動化處理；您的客服來信，亦由我們的人員閱覽處理。",
                    "依個人資料保護法第 3 條，您得就您的個人資料行使下列權利：查詢或請求閱覽、請求製給複製本、請求補充或更正、請求停止蒐集、處理或利用，以及請求刪除；行使方式見第 21 節。",
                    "不提供個人資料之影響：您得自由選擇是否提供個人資料；惟如不提供，您可能無法使用相關功能，例如註冊名稱或使用 Notary。"
                  ]
                },
                {
                  "heading": "歐洲經濟區、英國及瑞士"
                },
                "於該等地區之法律適用時，Savori 為控管者，我們的法律依據見第 14 節。除第 21 節所列權利外，您並得以可攜格式取得您的資料、隨時對基於我們正當利益之處理提出異議，以及隨時撤回同意。您得向您居住地、工作地或涉嫌侵害發生地之監管機關提出申訴，例如英國資訊委員辦公室（ICO）或瑞士聯邦資料保護暨資訊委員（FDPIC）。",
                {
                  "heading": "美國"
                },
                "於美國各州隱私法律（例如加州消費者隱私法）適用於我們時，下列說明適用之。過去 12 個月內，我們蒐集之個人資訊類別如下：",
                {
                  "list": [
                    "識別資料，例如電子郵件地址、公鑰、DID、creds.id 名稱、IP 位址及購買識別碼；",
                    "商業資訊，例如您的 creds Pro 方案及其到期時間；",
                    "網際網路或其他電子網路活動資訊，例如請求紀錄；",
                    "您選擇發布之資訊，例如您頁面之內容。"
                  ]
                },
                "上述資訊之來源為您及您的裝置、我們驗證購買時之 Apple 及 Google、中繼站及您連結之網站等公開來源，以及我們主機服務供應商之紀錄。我們依第 14 節所述目的使用此等資訊，並為該等目的揭露予我們的服務提供者及 Apple 或 Google；您發布之內容，則依您的指示向公眾揭露。",
                "我們不販售個人資訊，亦不為跨情境行為廣告而分享個人資訊，未滿 16 歲消費者之個人資訊亦同；我們使用或揭露敏感個人資訊，僅限於法律允許之目的，例如提供您所請求之本服務及維護其安全。",
                "在適用法律之範圍內，您得請求知悉、存取、刪除及更正您的個人資訊，我們不會因您行使此等權利而給予差別待遇。您得委由授權代理人代為行使；我們可能要求代理人提出授權證明，並請您直接向我們驗證身分。如我們拒絕您的請求，將說明理由；如您所在州提供申訴（appeal）權利，並將說明申訴方式。"
              ]
            },
            {
              "id": "changes-contact",
              "title": "25. 政策變更、語言版本與聯絡方式",
              "blocks": [
                {
                  "heading": "政策變更"
                },
                "我們可能因本服務或法律之變動而更新本政策。本政策所示之生效日，用以識別現行版本。我們將於本網站及其後之本 App 版本公布更新內容，並於法律要求時，於變更生效前另行通知或取得您的同意。",
                {
                  "heading": "語言版本"
                },
                "本政策備有英文及繁體中文版本，兩者意義相同；如有不一致，於適用法律允許之範圍內，以繁體中文版本為準。",
                {
                  "heading": "聯絡方式"
                },
                "如對本政策有任何疑問，或欲提出隱私相關請求，請寄信至 Savori Inc.：gm@creds.id。錯誤回報請寄至 err@creds.id（見第 13 節）。"
              ]
            }
          ]
        }
      ]
    },
    "terms": {
      "intro": "本服務條款（下稱「本條款」）規範您存取及使用 creds（creds.id，前身為 Solid(ar)ity）之相關事項；creds 由 Savori Inc.（下稱「Savori」或「我們」）提供。本條款構成您與 Savori 之間具有拘束力之契約。請連同說明我們如何處理個人資料之隱私權政策一併詳閱。以下重點僅為摘要，完整內容以編號條文為準。",
      "highlights": [
        "本條款是您與 Savori Inc. 之間具有拘束力的契約。您使用 creds 即表示接受本條款；如不同意，請勿使用。",
        "您的身分由您自行掌控，您應妥善保管復原助記詞、通行密鑰及裝置。如所有存取方式均已遺失，我們無法為您復原身分。",
        "您保有內容的所有權。已發布的內容即屬公開，中繼站或他人已持有的副本無法收回。",
        "查驗、見證聲明或護照聲明僅確認特定的技術聲明，並不確認某人是誰，也不代表對方值得信任。",
        "creds Pro 是經 App Store 或 Google Play 銷售的年訂閱方案，在您向商店取消前會自動續訂；刪除帳號不會取消訂閱。",
        "本條款以中華民國（臺灣）法律為準據法，且不限制您依強制性消費者保護法規或開源授權享有的權利。"
      ],
      "parts": [
        {
          "title": "契約",
          "sections": [
            {
              "id": "scope",
              "title": "1. 關於本條款",
              "blocks": [
                "creds（creds.id，前身為 Solid(ar)ity）由 Savori Inc. 提供。本條款適用於本服務，包括本網站、iPhone 與 Android 版 creds App 2.0 以上版本、名稱目錄、Root Vault 及 creds Pro；本條款所用之定義用語，詳見第 2 條。您可透過本服務管理身分、發布及瀏覽頁面、註冊名稱、查驗識別碼與連結之帳號、與您選定之人交換名片及其他資訊，以及備份您的資料。可使用之功能依平台、裝置及 App 版本而定，部分功能並取決於第三方服務。",
                "您建立身分、註冊名稱、發布頁面、購買 creds Pro 或以其他方式使用本服務，即表示您同意本條款。如您不同意本條款，不得使用本服務。",
                "隱私權政策說明我們如何蒐集、處理及利用個人資料，係獨立於本條款之告知文件，請與本條款一併閱讀。您如透過 App Store 或 Google Play 下載 App 或購買 creds Pro，亦適用該商店之條款，詳見第 12 條。",
                "過去以 Solid(ar)ity 名稱發布之舊版 App 運作方式不同，本條款並未說明其運作方式。"
              ]
            },
            {
              "id": "definitions",
              "title": "2. 定義",
              "blocks": [
                "本條款所用下列用語，定義如下：",
                {
                  "list": [
                    "「本服務」：指本網站、App、名稱目錄、Root Vault、creds Pro，以及我們以 creds 名義提供之其他產品與服務。",
                    "「本網站」：指位於 creds.id 之網站，及我們於該網域營運之介面。",
                    "「App」：指 iPhone 與 Android 版 creds 行動應用程式 2.0 以上版本，包括其更新版本。",
                    "「身分」：指您使用本服務建立或復原之密碼學身分，以公鑰及由公鑰衍生之識別碼表示，例如 Nostr 公鑰及去中心化識別碼（DID）。",
                    "「身分金鑰」：指控制身分之私鑰，包括由復原助記詞衍生之金鑰，以及您匯入之任何 Nostr 私鑰。",
                    "「復原助記詞」：指為身分產生之一組字詞（Recovery Phrase），可據以復原由其衍生之身分金鑰。",
                    "「通行密鑰」：指以 WebAuthn 標準為基礎、由您的裝置、瀏覽器或密碼管理工具儲存及管理之登入憑證（passkey）。",
                    "「Root Vault」：指您的復原助記詞及（如適用）匯入之 Nostr 私鑰之加密副本，係於您的裝置上以由通行密鑰衍生之金鑰加密後，儲存於我們的伺服器。",
                    "「頁面」：指您建立、以身分金鑰簽署並發布之公開個人檔案，他人可於本網站（例如 creds.id/@name）或相容之應用程式瀏覽。",
                    "「中繼站」：指 Nostr 網路上儲存及轉發已簽署事件之伺服器（relay）；中繼站通常由獨立第三方營運。",
                    "「名稱目錄」：指我們於 creds.id 營運、將名稱對應至公鑰及中繼站之目錄。",
                    "「名稱」：指於名稱目錄註冊之名稱，可作為 name@creds.id 形式之識別碼（並非電子郵件地址），並用於 creds.id/@name 網址。",
                    "「查驗」：指本服務執行或顯示之驗證，包括對簽章、名稱、網域與連結所有權、連結之線上帳號、裝置證明及護照晶片之驗證。",
                    "「見證聲明」：指由作出聲明之人簽署並發布至中繼站之公開聲明，表示在具有效裝置證明之手機上執行之 App，於特定時間在某網頁或帳號上找到預期之標記。",
                    "「護照聲明」：指您得選擇發布之公開聲明，表示 App 在前述手機上讀取了一枚通過被動驗證（passive authentication）之護照晶片，並附有隱私權政策所述之有限資訊。",
                    "「creds Pro」：指第 10 條所述之付費年訂閱方案。",
                    "「內容」：指您使用本服務建立、發布、上傳、傳送、簽署或儲存之任何資訊或素材，例如頁面內容、圖片、名片及訊息。",
                    "「第三方服務」：指非由我們營運之服務、網路、網站及應用程式，例如中繼站、應用程式商店、雲端儲存服務供應商及 Bluesky。"
                  ]
                }
              ]
            },
            {
              "id": "eligibility",
              "title": "3. 使用資格",
              "blocks": [
                "您須符合下列條件，始得使用本服務：",
                {
                  "list": [
                    "年滿 13 歲；如您居住地法律就使用此類服務或同意個人資料之處理另定較高之最低年齡，須達該年齡；",
                    "具有與 Savori 訂立有拘束力契約之行為能力；如您未達居住地之成年年齡，須經您的法定代理人同意您使用本服務及本條款；及",
                    "您未依適用於您或我們之制裁或出口管制法規，被禁止接受本服務。"
                  ]
                },
                "本服務並非以未滿 13 歲之兒童為對象。如我們得知未達適用最低年齡之人正在使用本服務中由我們控制之部分，我們得限制其使用。父母或監護人如認為兒童未經必要同意而使用本服務，得寄信至 gm@creds.id 與我們聯絡。"
              ]
            }
          ]
        },
        {
          "title": "使用本服務",
          "sections": [
            {
              "id": "keys-recovery",
              "title": "4. 您的身分、金鑰與復原",
              "blocks": [
                {
                  "heading": "自行保管"
                },
                "本服務之設計使您（而非 Savori）掌控您的身分。您的復原助記詞及身分金鑰係在您的裝置上產生或匯入。加密副本亦可能存放於其他位置，例如您使用通行密鑰時之 Root Vault，或 iPhone 上之 iCloud Keychain。Root Vault 係於您的裝置上以由通行密鑰衍生之金鑰加密，其設計使僅該通行密鑰能將其解密。選用之資料備份均經加密，且不含您的身分金鑰。",
                {
                  "heading": "您的責任"
                },
                "您應負責：",
                {
                  "list": [
                    "妥善保管復原助記詞並予以保密，不向任何人揭露，包括自稱代表我們之人（我們絕不會向您索取復原助記詞）；",
                    "保護您用於本服務之裝置、通行密鑰、密碼管理工具及帳號，包括儲存通行密鑰、鑰匙圈項目或備份之 Apple 或 Google 帳號；",
                    "在核准前，確認您被要求簽署、發布或分享之內容；及",
                    "審慎使用備份與復原選項，並留意 Root Vault 與資料備份之內容及復原條件各不相同。"
                  ]
                },
                {
                  "heading": "遺失與復原"
                },
                "如您遺失復原助記詞及所有其他存取方式（例如裝置、通行密鑰及任何同步副本），我們無法為您復原身分、取回身分金鑰，或重新取得名稱或頁面之控制權。您在未存有頁面之裝置上以復原助記詞復原身分時，App 可能從中繼站及名稱目錄取回您的公開頁面，經核對後重新簽署，並嘗試重新發布。",
                {
                  "heading": "以您的金鑰簽署之行為"
                },
                "任何取得您復原助記詞或身分金鑰之人，均可以您的身分行事，他人通常無從分辨。以您的身分金鑰簽署之內容及行為，原則上將視為您所為；惟此不妨礙您證明您的金鑰係未經您授權而遭使用。如您認為金鑰已遭洩漏，請停止使用並與我們聯絡；惟我們無法撤銷已作成之簽章，亦無法收回已發布之副本。",
                "前述責任不免除我們依適用法律應負之義務，包括對本服務瑕疵或我們自身不當行為之責任。任何密碼學系統、通行密鑰或備份方式，均無法保證防範所有遺失、故障或攻擊。"
              ]
            },
            {
              "id": "license",
              "title": "5. 本服務之使用授權",
              "blocks": [
                "在您遵守本條款之前提下，我們授予您有限、非專屬、不可轉讓、不可再授權且可撤銷之授權，使您得於您擁有或控制之裝置上安裝及使用 App，並得為符合本條款之任何合法目的存取及使用本服務，包括於頁面上介紹您的事業等商業目的。自 App Store 取得之 App，另適用第 12 條之額外條款。",
                {
                  "heading": "開源軟體"
                },
                "App 之原始碼係依 Apache License 2.0（下稱「Apache 授權」）發布於公開的程式碼儲存庫（repository）。您使用、重製、修改及散布該原始碼之權利，依 Apache 授權定之；就該原始碼而言，Apache 授權與本條款牴觸時，以 Apache 授權為準。App 亦包含他人開發之開源元件，其名稱、授權及聲明列於 App 之「設定」→「開源授權」，該等授權繼續適用於其所涵蓋之元件。",
                "本條款不限制任何開源授權賦予您之權利，包括對其所涵蓋軟體進行修改、重新連結或還原工程之權利。我們以開源授權公開之其他程式碼，其授權範圍依該程式碼儲存庫中之授權檔案定之。除此之外，本條款並未將本網站或我們伺服器軟體之原始碼授權予您；App 原始碼為開源，不代表用以提供本服務之其他軟體亦為開源。"
              ]
            },
            {
              "id": "names",
              "title": "6. 名稱",
              "blocks": [
                "您得為您的身分註冊名稱，惟須視名稱是否可用，並遵守下列規則。名稱採先申請先取得原則；我們不審查您是否有權使用特定名稱。",
                {
                  "list": [
                    "名稱長度須為 3 至 30 個字元，且僅得包含小寫英文字母（a–z）及數字（0–9）。",
                    "每把公鑰同一時間僅得持有一個啟用中之名稱。",
                    "特定字詞為保留字，不得註冊，包括本網站路徑、品牌名稱、管理及電子郵件相關用語，以及平台名稱。我們得更新保留字清單。",
                    "您每 90 天至多得變更名稱一次。變更後，原名稱於 90 天內會轉址至新名稱。原名稱仍與您的身分相關聯，除您的帳號已刪除或該名稱依本條遭停用外，不會開放他人註冊。",
                    "任何人均可查詢名稱，並看到其狀態、轉址期限屆滿時間、該名稱曾重新綁定至其他金鑰之次數，以及最近一次重新綁定之時間。"
                  ]
                },
                {
                  "heading": "帳號刪除後之名稱"
                },
                "如您刪除帳號，您的名稱及任何仍與您的金鑰連結之先前名稱，將與該金鑰解除連結，但其紀錄會保留。刪除後 7 天內，任何人均不得註冊該等名稱；7 天後，任何金鑰（包括您原本的金鑰）均得依一般規則註冊該等名稱，並無優先權；該名稱之公開紀錄將顯示其曾重新綁定。",
                {
                  "heading": "名稱之性質"
                },
                "名稱是本服務提供之識別碼。註冊名稱不使您取得該名稱之所有權，亦不使您就該名稱取得任何財產權、商標權或其他智慧財產權，亦不因此對屬於他人之姓名、品牌或商標取得任何權利。",
                {
                  "heading": "我們對名稱之權利"
                },
                "如法律或有管轄權之法院或機關命令要求、接獲有效之商標侵權或冒用申訴，或為防止詐欺、濫用或混淆而合理必要時，我們得拒絕註冊名稱，或保留、停用或封鎖名稱。遭停用或封鎖之名稱，日後可能開放他人註冊。如您認為我們對名稱之限制有誤，得依第 20 條與我們聯絡。"
              ]
            },
            {
              "id": "acceptable-use",
              "title": "7. 使用規範",
              "blocks": [
                "您應合法使用本服務，並尊重他人之權利、隱私及安全。您不得利用本服務從事、試圖從事或協助他人從事下列行為：",
                {
                  "list": [
                    "發布、傳送或儲存違法、誹謗或詐欺之內容，或侵害他人智慧財產權、隱私或其他權利之內容；",
                    "製作、發布、傳送或連結至兒童性虐待內容，或其他對兒童進行性剝削或危害兒童之內容；",
                    "冒用任何個人或組織，或不實表示您與其之關係，包括透過名稱、頁面、見證聲明或連結之帳號為之；",
                    "騷擾、威脅、恐嚇或跟蹤他人，或煽動對他人之暴力或仇恨；",
                    "發送垃圾訊息或未經請求之大量訊息，或散布惡意程式或其他有害程式碼；",
                    "未經授權或以欺騙方式蒐集或擷取他人之個人資料，包括護照資料或憑證；",
                    "未經持有人同意，掃描或讀取非屬您本人之護照；",
                    "干擾、中斷或損害本服務、任何中繼站或其他系統，未經授權存取前述系統，或規避流量限制或其他技術限制；",
                    "大量或以自動化方式註冊名稱，或為出售名稱或阻止他人使用而註冊或持有名稱；",
                    "不實表示名稱、簽章、查驗、見證聲明或護照聲明所證明之事項，或就您未實際查驗之網頁或帳號發布見證聲明；",
                    "修改或竄改 App 或其裝置證明，以產生不實或誤導之查驗、見證聲明或護照聲明；或",
                    "規避制裁或出口管制，或為受制裁或出口管制之人之利益使用本服務。"
                  ]
                },
                "我們對兒童性剝削與性虐待採取零容忍。本服務中由我們控制之部分如出現此類內容，我們將採取適當措施（可能包括停用名稱），並得將該內容及相關資訊通報執法機關或其他權責機構。",
                "前述規範不禁止合法之商業使用、評論、諷刺模仿、新聞報導，或適用法律或適用之開源授權所允許之其他行為。我們得調查疑似違規行為，並依第 6 條及第 15 條採取措施。由於本服務多數運作於開放網路上，我們僅能就本服務中由我們控制之部分採取行動。"
              ]
            },
            {
              "id": "your-content",
              "title": "8. 您的內容",
              "blocks": [
                {
                  "heading": "所有權"
                },
                "您保有您對內容享有之一切權利。您應對您的內容負責，並應具備使用本服務發布、傳送或儲存該內容所需之權利及許可。",
                {
                  "heading": "您授予我們之授權"
                },
                "您授予我們非專屬、全球、免權利金之授權，僅於提供、保護及維護本服務及執行您的分享選擇所必要之範圍內，代管、儲存、重製、傳輸、展示您的內容及調整其格式。此授權不移轉所有權，亦不允許我們將您的內容用於廣告。您的內容不再存在於本服務中由我們控制之部分時，此授權即告終止，但法律要求我們保留者，不在此限。",
                {
                  "heading": "公開內容"
                },
                "您發布之內容（例如頁面、見證聲明或護照聲明）會傳送至公開中繼站，任何人均可存取、複製及保留；如您連結 Bluesky 帳號，App 亦會將您已簽署之頁面寫入您在 AT Protocol 網路上之資料伺服器。您可停止後續發布，並要求我們移除由我們控制之副本，但中繼站、其他服務或他人已持有之副本無法收回。他人之內容可公開取得，並不當然使您得於法律允許範圍外再利用該內容。",
                {
                  "heading": "私密交換與他人傳給您之內容"
                },
                "您可透過經中繼站傳遞之加密訊息，將聯絡資料、選定之護照資料或憑證傳送給您選定之人。送達後，收件人可保留、複製或分享您所傳送之內容，我們無法收回。他人傳給您之內容在您的裝置上處理。封鎖待處理名片後，該裝置會擋下同一寄件者識別碼之後續名片；當面收到之名片（例如透過 QR code 交換）無法事先過濾，但您可從聯絡人中刪除。",
                {
                  "heading": "回饋意見"
                },
                "如您就本服務向我們提出建議或其他回饋意見，我們得不受限制地加以利用，且對您不負任何義務。此並不使我們就您的內容或個人資料取得任何權利。"
              ]
            },
            {
              "id": "checks",
              "title": "9. 查驗與各類聲明之意義",
              "blocks": [
                "查驗僅針對所顯示之特定技術聲明，並以執行當時可得之資訊為依據。例如，簽章查驗顯示內容係以特定金鑰簽署；連結查驗顯示當時於所連結之網址找到預期之標記。查驗本身並不證明某人在現實中之身分、誠信、資格或安全性，亦不代表我們或任何人為其背書。",
                "查驗可能不完整、過時或有誤，例如所連結之網站已變更或金鑰已遭洩漏。App 開啟時，可能約每 30 天重新查驗您已發布之連結，但查驗結果未必反映其後之變動。就重要決定倚賴查驗結果前，請自行審慎判斷。",
                {
                  "list": [
                    "見證聲明表示：在產生有效裝置證明之手機上執行之 App，於當時找到預期之標記，且該聲明係以見證人之金鑰簽署。見證聲明無法確認當時操作手機之人為誰，亦不表示見證人認識該網頁或帳號之擁有者。一支手機可產生多把經證明之金鑰，因此見證聲明之數量不等於不同的人數。",
                    "護照聲明表示：App 在前述手機上讀取了一枚通過被動驗證之護照晶片。護照聲明並非政府或我們所為之身分驗證，亦不能確認發布者即為護照持有人。",
                    "我們的 Notary 見證服務所作之聲明（creds Pro 功能），僅表示該服務於當時自行擷取所連結之公開個人檔案，並找到預期之標記；其並非身分驗證、法律上之公證或背書。"
                  ]
                }
              ]
            },
            {
              "id": "paid-plan",
              "title": "10. creds Pro 付費方案",
              "blocks": [
                {
                  "heading": "購買與計費"
                },
                "creds Pro 為年訂閱方案，您可於 App 內透過 App Store 或 Google Play 購買。價格、適用稅費及幣別，以購買時商店所顯示者為準，並可能因國家或地區而異。款項由 Apple 或 Google 處理，而非由我們處理，我們亦不會取得您的支付卡資料。",
                "除非您於續訂日前在商店帳號中取消訂閱或關閉自動續訂，訂閱將自動續訂一年，並由商店收取續訂費用；於 App Store，您須於當期屆滿至少 24 小時前為之。確切時點依各商店條款定之。您可於 App Store 或 Google Play 之帳號設定中管理或取消訂閱，取消於當期屆滿時生效。刪除帳號或移除 App，均不會取消訂閱。",
                "如商店購買畫面提供免費試用或優惠價格，其提供與否、期間及轉為付費訂閱之方式，以該畫面所示為準，並依商店條款處理。如我們調整 creds Pro 之價格，調整後之價格依商店規則適用於續訂；商店規則可能要求事先通知您或取得您的同意。",
                "退款依商店政策處理：App Store 購買之退款申請應向 Apple 提出，Google Play 購買則適用 Google Play 之退款政策。本條款不影響您依適用之消費者保護法規，就購買享有之解除、撤回或退款等強制性權利。",
                {
                  "heading": "身分綁定與訂閱確認"
                },
                "在我們的伺服器上，一筆購買同一時間僅綁定於一個身分，且須自其首次綁定或最近一次改綁至目前身分之時起滿 30 天，始得改綁至其他身分。App 會不定期向商店確認您的訂閱；如無法確認（例如裝置離線），Pro 功能於最近一次確認之期間屆滿後仍可使用 14 天，其後可能暫停，直至再次確認訂閱為止。如商店回報您的訂閱已終止，則不適用此寬限期。為向我們的 Notary 見證服務申請聲明，App 亦會向我們的伺服器取得經簽署之授權，每份授權之效期不超過 7 天，且不會超過商店回報之到期時間。訂閱終止時，App 將停止提供 Pro 功能，但不會刪除您已發布之 Pro 區塊或設計。",
                {
                  "heading": "功能"
                },
                "creds Pro 目前包括：",
                {
                  "list": [
                    "頁面進階區塊：「商店」、「預約」及「訪客留卡」；",
                    "自訂字體與背景色；",
                    "移除 creds.id 品牌標記並自訂頁尾；及",
                    "符合條件時，於您確認自己連結之查驗後，向我們的 Notary 見證服務請求其聲明。"
                  ]
                },
                "於 creds Pro 有效期間，您確認自己連結之查驗後，若符合條件，App 會自動向我們的 Notary 見證服務送出請求，內含您已簽署之公開頁面、名稱及授權；該服務會自行擷取所連結之公開個人檔案，並可能將其聲明發布至公開中繼站。我們得調整 creds Pro 所含之功能；如於您已付費之期間內移除重要功能，我們將於合理可行時通知您，且不影響您依法享有之強制性消費者權利。"
              ]
            }
          ]
        },
        {
          "title": "第三方與智慧財產權",
          "sections": [
            {
              "id": "third-parties",
              "title": "11. 第三方服務",
              "blocks": [
                "本服務會與第三方服務互動，包括：中繼站；Bluesky 及 AT Protocol 網路；通行密鑰供應商；應用程式商店；Apple 之 App Attest 服務；iCloud 及 Google Drive；網域名稱及以太坊名稱服務（ENS）解析服務；您選擇使用之憑證發行者及驗證者；以及您連結、查驗或匯入之網站與帳號。各第三方服務均依其自身之條款及隱私權做法營運，您透過本服務使用時，應負責遵守該等條款。",
                "我們不控制第三方服務，對其可用性、內容、安全性或其處理您資訊之方式，概不負責。第三方服務可能獨立於我們變更、限制或終止存取，或保留您內容之副本。連結至或整合第三方服務，不代表我們為其背書。本條不限制我們依適用法律就自身作為或不作為應負之責任。",
                "如您連結 Bluesky 帳號，即授權 App 於您登入時同意之權限範圍內代表該帳號行事，包括將您已簽署之頁面寫入您的資料伺服器。您可透過 Bluesky 或您資料伺服器之供應商撤銷該授權。如您於本 App 2.0.2 或更新版本刪除 creds 帳號，本 App 會使用您手機上之 Bluesky 工作階段刪除您資料伺服器上之頁面副本，並於供應商支援時撤銷本 App 之授權。須由您自行處理任一步驟之情形，詳見隱私權政策第 22 節。"
              ]
            },
            {
              "id": "app-stores",
              "title": "12. App Store 與 Google Play",
              "blocks": [
                "如您自 Apple App Store 取得 App，下列條款亦適用，且於與本條款其他規定牴觸時優先適用：",
                {
                  "list": [
                    "本條款僅於您與 Savori 之間成立，而非與 Apple Inc.（下稱「Apple」）成立。App 及其內容由 Savori 而非 Apple 單獨負責。",
                    "您使用 App 之授權，僅限於依「Apple 媒體服務條款與約定」（Apple Media Services Terms and Conditions）所定之「使用規則」，在您擁有或控制之 Apple 品牌產品上使用 App 之不可轉讓授權；但 App 得經由「家人共享」、大量購買或「遺產聯絡人」，由與您相關聯之其他帳號存取及使用。",
                    "App 之維護及支援服務，由 Savori 依本條款或適用法律之規定單獨負責提供。Apple 對 App 不負提供任何維護或支援服務之義務。",
                    "對於未經有效排除之任何明示或依法默示之產品保固，由 Savori 負責。如 App 不符合任何適用之保固，您得通知 Apple，Apple 將退還 App 之購買價款（如有）。在適用法律允許之最大範圍內，Apple 就 App 不負其他保固義務；因不符合保固而生之其他請求、損失、責任、損害、費用或支出，由 Savori 單獨負責，而非由 Apple 負責。",
                    "您或任何第三人就 App 或您持有及使用 App 所提出之請求，包括產品責任請求、主張 App 不符合適用法律或法規要求之請求，以及依消費者保護、隱私或類似法規提出之請求，均由 Savori 而非 Apple 負責處理。",
                    "如第三人主張 App 或您持有及使用 App 侵害其智慧財產權，該主張之調查、抗辯、和解及清償，由 Savori 而非 Apple 單獨負責。",
                    "您聲明並保證，您並非位於受美國政府禁運或經美國政府指定為「支持恐怖主義」之國家，且未列於美國政府任何禁止或限制交易對象名單。",
                    "有關 App 之問題、申訴及請求，請向 Savori Inc. 提出，聯絡信箱為 gm@creds.id。",
                    "您使用 App 時，應遵守適用之第三方條款，例如您的行動上網服務條款。",
                    "Apple 及其子公司為本條款之第三方受益人。您接受本條款後，Apple 即有權（並視為已接受該權利）以第三方受益人身分對您執行本條款。"
                  ]
                },
                "如您自 Google Play 下載 App 或購買 creds Pro，亦適用「Google Play 服務條款」及相關 Google Play 政策。App Store 或 Google Play 之條款就經由該商店之購買或下載事項與本條款牴觸時，該等事項以商店條款為準。"
              ]
            },
            {
              "id": "non-financial",
              "title": "13. 非金融服務",
              "blocks": [
                "creds 並非銀行、支付機構、保管機構、交易所或投資顧問。身分金鑰、名稱、頁面及查驗，均不為您保管資金或其他資產，不構成財務、法律或投資建議，亦不擔保任何交易或交易相對人。creds Pro 訂閱款項係支付予相關應用程式商店。",
                "頁面上之「商店」及「預約」區塊，顯示頁面擁有者選擇之商品、價格、時段及連結。任何購買、預約或其他交易，均於您與相關第三人之間進行，我們並非交易當事人。請勿僅依查驗結果匯款、揭露機密或進行交易。"
              ]
            },
            {
              "id": "intellectual-property",
              "title": "14. 智慧財產權",
              "blocks": [
                {
                  "heading": "我們的權利"
                },
                "除您的內容及依開源授權授予您之軟體外，本服務（包括本網站、我們的伺服器軟體、設計、文字及圖像）均屬 Savori 或其授權人所有，並受智慧財產權法律保護。除第 5 條之有限授權外，本條款並未將前述任何權利移轉予您。",
                {
                  "heading": "商標"
                },
                "creds 及 Solid(ar)ity 之名稱、標誌及其他品牌特徵屬於 Savori 或其授權人，程式碼授權（包括 Apache 授權）均未授予使用該等品牌特徵之權利。您得以正確、描述性之方式提及本服務名稱，但未經我們事先書面同意，不得以暗示我們贊助、背書您或您的產品或與您有關聯之方式，使用我們的品牌特徵。適用法律允許之使用，不受影響。"
              ]
            }
          ]
        },
        {
          "title": "法律條款",
          "sections": [
            {
              "id": "availability-termination",
              "title": "15. 服務變更、停權與終止",
              "blocks": [
                {
                  "heading": "服務變更"
                },
                "我們得新增、變更、限制或停止本服務之功能，包括為維護本服務、處理安全問題或濫用，或履行法律義務。如變更對您使用本服務造成重大不利影響，我們將於合理可行時給予合理通知，並於法律要求時提供保存資料之機會。App 標示為實驗性或僅於「開發者模式」提供之功能，可能尚不完整，並可能隨時變更或撤除，不應倚賴其處理重要事務。",
                {
                  "heading": "我們所為之停權與終止"
                },
                "有下列情形之一者，我們得暫停或限制您存取本服務中由我們控制之部分，包括停用名稱或拒絕處理來自您身分之請求：",
                {
                  "list": [
                    "您重大或屢次違反本條款，包括第 7 條；",
                    "為保護本服務、其他使用者或第三人之安全或完整性而合理必要；",
                    "法律或有管轄權之法院或機關命令要求我們為之；或",
                    "我們停止提供本服務或相關功能。"
                  ]
                },
                "於合理可行且法律允許時，我們將盡合理努力告知您理由，並給予您回應之機會。停權不會使您的內容自中繼站或其他第三方服務移除，亦不影響仍由您掌控之身分金鑰。",
                {
                  "heading": "停止使用"
                },
                "您得隨時停止使用本服務，並可於 App 或本網站刪除帳號；刪除流程及其限制，詳見隱私權政策。停止使用、移除 App 或移除頁面，本身並不會清除您裝置上、名稱目錄或 Root Vault 中、雲端備份內或中繼站上之資料。如您訂閱 creds Pro，請另於 App Store 或 Google Play 之訂閱設定中取消。Bluesky 授權是否一併撤銷，以及您 Bluesky 資料伺服器上之頁面副本是否一併刪除，取決於您於何處及以何種方式刪除帳號。詳見隱私權政策第 22 節。",
                {
                  "heading": "條款之存續"
                },
                "依其性質應於您停止使用本服務後繼續有效之規定，於停止使用後仍繼續有效，包括第 8 條之授權（於第 8 條所定之範圍及期間內）、第 8 條有關回饋意見之規定，以及第 13 條、第 14 條、第 16 條、第 17 條及第 19 條；您依開源授權享有之權利亦同。"
              ]
            },
            {
              "id": "liability-rights",
              "title": "16. 免責聲明與責任限制",
              "blocks": [
                "在適用法律允許之範圍內，本服務係以「現狀」及「現有」之基礎提供。我們不保證本服務不中斷、無錯誤或與所有裝置或第三方服務相容，不保證查驗完整或正確，亦不保證本服務符合您的特定需求或適合特定目的。",
                "在適用法律允許之範圍內，Savori 對因本服務或本條款所生或與之相關之間接、附帶或衍生性損害，不負賠償責任。",
                "本條款不排除或限制下列責任：故意或重大過失之責任（包括中華民國（臺灣）民法第 222 條之規定）；詐欺之責任；致人死亡或身體傷害之責任；以及依適用法律不得排除或限制之其他責任。本條款不影響強制性之消費者保障、救濟、資料保護權利，或其他不得以契約拋棄之權利。如您為消費者，本條之限制僅於您居住地法律允許之範圍內適用。"
              ]
            },
            {
              "id": "governing-law",
              "title": "17. 準據法與管轄法院",
              "blocks": [
                "本條款及因本條款或本服務所生或與之相關之一切爭議，均以中華民國（臺灣）法律為準據法，並排除其衝突法規則之適用。",
                "您與 Savori 同意，就前述爭議以臺灣臺北地方法院為第一審管轄法院。惟如您為消費者，前述準據法及管轄法院之約定，不剝奪您依居住地法律之強制規定所享有之保護；您亦得於居住地法律允許時，向居住地之法院起訴。",
                "於提起訴訟前，我們鼓勵您先寄信至 gm@creds.id 與我們聯絡，以嘗試協商解決爭議。惟此並非提起訴訟之前提要件。"
              ]
            },
            {
              "id": "changes",
              "title": "18. 本條款之變更",
              "blocks": [
                "我們得不時更新本條款，例如為反映本服務或法律之變更。我們將於本網站公布修訂後之條款並標示其生效日，並納入其後之 App 版本。",
                "如屬重大變更，我們將於合理可行時，在變更生效前給予合理通知，例如於本網站公告。依適用法律須取得您同意之變更，我們將徵求您的同意，且該變更於您同意後始對您適用。",
                "修訂後之條款自生效日起適用，不溯及既往，亦不影響生效日前已發生之權利或義務。修訂後之條款生效後，您繼續使用本服務者，該使用即適用修訂後之條款。如您不同意，應停止使用本服務，並得刪除帳號。"
              ]
            },
            {
              "id": "general",
              "title": "19. 一般條款",
              "blocks": [
                {
                  "heading": "完整合意"
                },
                "本條款構成您與 Savori 之間就本服務之完整合意。除第 12 條有關 Apple 之規定外，您與 Savori 以外之人均不因本條款而取得任何權利。",
                {
                  "heading": "可分割性與不棄權"
                },
                "本條款之任何規定經認定無效或無法執行時，該規定仍於允許之最大範圍內執行，其餘規定繼續完全有效。未行使或遲延行使任何規定之權利，不構成日後行使該權利之拋棄。",
                {
                  "heading": "轉讓"
                },
                "未經我們事先書面同意，您不得轉讓或移轉您依本條款享有之權利或負擔之義務。於合併、收購、公司重組或出售全部或部分營業或資產時，我們得全部或部分轉讓或移轉本條款，但不得因此減損您依本條款或適用法律享有之權利。",
                {
                  "heading": "不可抗力"
                },
                "在適用法律允許之範圍內，因超出我們合理控制範圍之事件（例如天災、疫情、戰爭、公共網路、中繼站或公用事業故障，或政府機關之行為）所致之遲延或未能履行，我們不負責任。",
                {
                  "heading": "語言版本"
                },
                "本條款提供英文及繁體中文版本，兩種版本旨在具有相同意義。兩者不一致時，在適用法律允許之範圍內，以繁體中文版本為準。",
                {
                  "heading": "通知"
                },
                "我們得以在本網站公告或於 App 中提供之方式通知您；如您曾以電子郵件與我們聯絡，亦得以電子郵件回覆之方式通知您。您得寄送電子郵件至 gm@creds.id 通知我們。"
              ]
            },
            {
              "id": "contact-disputes",
              "title": "20. 聯絡、檢舉與申訴",
              "blocks": [
                "如對本條款或本服務有任何疑問，請寄信至 gm@creds.id 與 Savori Inc. 聯絡。",
                "如欲檢舉疑似違反本條款之行為，例如冒用、濫用名稱、侵害您的權利或其他違法內容，請寄信至 gm@creds.id，並提供相關名稱、頁面網址或其他識別資訊及問題說明；如為侵權檢舉，並請說明受侵害之權利及您的聯絡方式。兒童性剝削或性虐待亦可寄至同一信箱檢舉；如兒童正處於立即危險，請先聯絡當地執法機關。",
                "如您不同意我們就您的內容、名稱或您使用本服務所作之決定，或有其他申訴，得寄信至同一信箱，請求我們重新考量。此不限制您依第 17 條提起訴訟，或向消費者保護或個人資料保護主管機關陳情之權利。",
                "與我們聯絡本身不會刪除任何資料。有關您個人資料之請求，依隱私權政策所述方式處理。"
              ]
            }
          ]
        }
      ]
    }
  }
};

import { LegalDocument } from "../src/components/LegalDocument";

export default function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Privacy Policy"
      lastUpdated="August 15, 2026"
      intro="Identify Studio Engine is a diagnostic assessment and enrollment platform built for Passionate Potential, helping Junior High School students (ages 12–18) discover their strengths across four pathways and enroll in a matching program of lessons and mentor coaching. This policy explains what information we collect through the app, why we collect it, and how it's protected."
      sections={[
        {
          heading: "Information we collect",
          body: "Account information you give us at sign-up (name, email, date of birth, and phone number if you add one); your parent or guardian's email and their confirmation of consent; your answers to the IDENTIFY Assessment and the pathway scores calculated from them; the lessons, modules, and mentor sessions you're enrolled in and your progress through them; in-app notifications sent to you; and a profile photo, if you choose to add one. We only collect what's needed to run the assessment, personalize your program, and keep a parent or guardian informed.",
        },
        {
          heading: "Why we're allowed to collect a minor's information",
          body: "Because this app is built for students aged 12 to 18, we require a parent or guardian's email address and explicit confirmation of consent before an account can be created — that's the checkbox on the sign-up screen. A parent or guardian can ask us for a copy of, or the deletion of, their student's data at any time (see \"Contact us\" below).",
        },
        {
          heading: "How we use your information",
          body: "To run the assessment and calculate your pathway scores; to automatically enroll you in the mandatory and pathway-specific modules that match your result; to let your mentor, and your linked parent/guardian, see your progress; to send you in-app notifications about your assessment, enrollment, and sessions; and, in aggregate only (never by singling you out), to improve the accuracy of the assessment over time.",
        },
        {
          heading: "Who can see your information",
          body: "Access is role-based. You can always see your own data. A parent or guardian linked to your account sees a read-only view of your results and progress — never any other student's. Mentors see the students assigned to them. Admins can manage account and content data to keep the platform running. We do not sell your information, and we do not share it with advertisers.",
        },
        {
          heading: "How we store and protect your information",
          body: "Your data is stored with Supabase, a hosted database and authentication provider (Postgres + Supabase Auth). Passwords are hashed by Supabase Auth — we never see or store your plain-text password. Our backend uses two levels of access internally: a narrow, user-scoped key for everything you do day-to-day, and a small set of administrative operations (like account management) that require elevated access, used only where the narrow key genuinely can't do the job.",
        },
        {
          heading: "How long we keep your information",
          body: "We keep your account and assessment data for as long as your account stays active. If you or your parent/guardian would like your account and data deleted, contact us and we'll remove it, except where we're required to retain limited records for legal or safety reasons.",
        },
        {
          heading: "Your rights",
          body: "You (or your parent/guardian) can ask us to: give you a copy of your data, correct anything inaccurate, delete your account and data, or withdraw parental consent, which deactivates the student account. Reach out any time — see \"Contact us\" below.",
        },
        {
          heading: "Changes to this policy",
          body: "We may update this policy as the app evolves, and we'll update the date at the top of this page whenever we do. As noted above, this document hasn't yet received final sign-off from Passionate Potential — treat it as our best-effort, good-faith description of current data practices rather than a finalized legal document.",
        },
        {
          heading: "Contact us",
          body: "Questions about this policy or your data can be sent through your mentor or through the support option in your account settings.",
        },
      ]}
    />
  );
}

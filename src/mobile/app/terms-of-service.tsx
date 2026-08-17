import { LegalDocument } from "../src/components/LegalDocument";

export default function TermsOfService() {
  return (
    <LegalDocument
      title="Terms of Service"
      lastUpdated="August 15, 2026"
      intro="These terms cover your use of Identify Studio Engine, the diagnostic assessment and enrollment app built for Passionate Potential. By creating an account you agree to these terms and to our Privacy Policy. If you don't agree, please don't use the app."
      sections={[
        {
          heading: "Who can use this app",
          body: "Identify Studio Engine is built for Junior High School students aged 12 to 18. If you're under 18, a parent or guardian must confirm consent during sign-up before you can use the app.",
        },
        {
          heading: "Your account",
          body: "You're responsible for the accuracy of the information you provide (name, date of birth, contact details) and for keeping your password confidential. Tell us right away if you think someone else has access to your account.",
        },
        {
          heading: "The assessment and your results",
          body: "The IDENTIFY Assessment estimates your strengths across four pathways — SMET, Music & Creative Arts, Movement, and Academic Excellence — based on your answers. It's a guide for personalizing your program, not a professional psychological, medical, or career assessment, and shouldn't be treated as one. Your primary pathway and secondary strengths determine which lessons, mentor sessions, and classes you're automatically enrolled in.",
        },
        {
          heading: "Acceptable use",
          body: "Use the app only for its intended purpose. Don't try to access another student's account or data, misrepresent your identity or age, or interfere with the app's normal operation.",
        },
        {
          heading: "Program enrollment and mentor sessions",
          body: "Modules, lessons, and mentor sessions offered through the app are part of the program you're enrolled in based on your assessment result. Availability of specific lessons, mentors, or physical classes may vary and isn't guaranteed.",
        },
        {
          heading: "Changes and termination",
          body: "We may update the app, these terms, or your enrollment as the program develops. A parent or guardian may withdraw consent and request account closure at any time — see our Privacy Policy for how.",
        },
        {
          heading: "Disclaimer",
          body: "The app, including pathway scoring and program placement, is provided \"as is\" while still in active development. Some parts of it — including pathway names and the exact scoring rules — are placeholders pending final confirmation from Passionate Potential, and may change.",
        },
        {
          heading: "Governing law",
          body: "These terms are governed by the laws of Ghana.",
        },
        {
          heading: "Contact us",
          body: "Questions about these terms can be sent through your mentor or through the support option in your account settings.",
        },
      ]}
    />
  );
}

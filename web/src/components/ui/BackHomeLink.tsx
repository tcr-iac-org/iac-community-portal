import { ButtonLink } from "./Button";

/** The floating "← Back to Home Page" pill most pages carry. */
export function BackHomeLink({ label = "← Back to Home Page" }: { label?: string }) {
  return (
    <ButtonLink variant="floating" href="/">
      {label}
    </ButtonLink>
  );
}
